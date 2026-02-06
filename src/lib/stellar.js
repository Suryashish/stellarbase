import {
    isAllowed,
    setAllowed,
    getUserInfo,
    signTransaction,
    requestAccess,
} from "@stellar/freighter-api";
import {
    Account,
    Address,
    Asset,
    Contract,
    Keypair,
    Networks,
    rpc,
    TransactionBuilder,
    xdr,
    scValToNative,
    nativeToScVal,
} from "@stellar/stellar-sdk";

const FEEDBACK_CONTRACT_ID = "CBK6DMOHM7I7G3IDNQS7JAJOCJ4XVO5SLXP6KHQAWNVTKW5YHETSE5UA";
const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;

const server = new rpc.Server(RPC_URL);

// sanity check
if (typeof window !== 'undefined' && !window.Buffer) {
    console.warn("Buffer is missing! Stellar SDK may crash.");
}

export const connectWallet = async () => {
    try {
        const result = await requestAccess();
        
        if (typeof result === 'string') {
            return result;
        }
        
        // Handle case where it returns an object (older versions or specific environments)
        if (result && typeof result === 'object') {
            if (result.address) return result.address;
            if (result.publicKey) return result.publicKey;
        }

        // If something else was returned but permission might be granted, try getUserInfo
        const userInfo = await getUserInfo();
        if (userInfo && userInfo.publicKey) {
            return userInfo.publicKey;
        }
        
        return null;
    } catch (e) {
        console.error("connectWallet error:", e);
        return null;
    }
};

const invokeReadOnly = async (contractId, method, args = []) => {
    try {
        const contract = new Contract(contractId);
        // Use a funded demo address for simulations
        const DEMO_ADDRESS = "GDGOZDTERHFZM46RBZDUZUZMYKCCHK4CFXW42SBKOMCBNZ2VRT6XKWW6";
        const sourceAccount = new Account(DEMO_ADDRESS, "0");
        const tx = new TransactionBuilder(
            sourceAccount,
            { fee: "100", networkPassphrase: NETWORK_PASSPHRASE }
        )
            .addOperation(contract.call(method, ...args))
            .setTimeout(0)
            .build();

        const simulation = await server.simulateTransaction(tx);

        if (rpc.Api.isSimulationSuccess(simulation)) {
            const retval = simulation.result.retval;
            if (!retval) return null;

            try {
                console.log(`Retval for ${method}:`, retval, typeof retval);

                // Force re-serialization to ensure proper XDR object
                let properScVal;
                if (typeof retval === 'string') {
                    properScVal = xdr.ScVal.fromXDR(retval, 'base64');
                } else if (retval && typeof retval.switch !== 'function' && typeof retval.toXDR === 'function') {
                    // It has data but lost prototype methods? Try to regen via toXDR
                    const xdrString = retval.toXDR('base64');
                    properScVal = xdr.ScVal.fromXDR(xdrString, 'base64');
                } else {
                    properScVal = retval;
                }

                return scValToNative(properScVal);
            } catch (convErr) {
                console.error(`Conversion error for ${method}:`, convErr, convErr.stack);
                // Last resort: try to extract raw value if it's a simple type
                if (retval._value !== undefined) return retval._value;
                return null;
            }
        }
        throw new Error(`Simulation failed for ${method}`);
    } catch (e) {
        console.error(`[Stellar Service] Error in invokeReadOnly for method ${method}:`, e);
        if (e.stack) console.error(e.stack);
        throw e;
    }
};

// Helper to check for transaction success
const checkTx = async (hash, attempts = 0) => {
    const tx = await server.getTransaction(hash);
    if (tx.status === "SUCCESS") return tx;
    if (tx.status === "FAILED") throw new Error(`Transaction failed: ${JSON.stringify(tx.resultXdr)}`);
    if (attempts > 30) throw new Error("Transaction timed out");
    await new Promise(resolve => setTimeout(resolve, 2000));
    return checkTx(hash, attempts + 1);
};

// --- Feedback Contract Functions ---
export const sendFeedback = async (userAddress, message) => {
    return await invokeContract(FEEDBACK_CONTRACT_ID, userAddress, "send_feedback", [
        { type: "string", value: message },
    ]);
};

export const fetchFeedback = async (feedbackId) => {
    try {
        const feedback = await invokeReadOnly(FEEDBACK_CONTRACT_ID, "fetch_feedback", [
            nativeToScVal(feedbackId, { type: "u64" })
        ]);
        return feedback;
    } catch (e) {
        console.error("Error fetching feedback:", e);
        return null;
    }
};

const invokeContract = async (contractId, userAddress, method, args) => {
    try {
        const account = await server.getAccount(userAddress);
        const contract = new Contract(contractId);

        const scArgs = args.map(arg => {
            switch (arg.type) {
                case "i128":
                    return nativeToScVal(BigInt(arg.value), { type: "i128" });
                case "u64":
                    return nativeToScVal(Number(arg.value), { type: "u64" });
                case "address":
                    return new Address(arg.value).toScVal();
                case "bool":
                    return nativeToScVal(!!arg.value, { type: "bool" });
                case "string":
                    return nativeToScVal(arg.value, { type: "string" });
                default:
                    return nativeToScVal(arg.value, { type: arg.type });
            }
        });

        let tx = new TransactionBuilder(account, {
            fee: "10000",
            networkPassphrase: NETWORK_PASSPHRASE,
        })
            .addOperation(contract.call(method, ...scArgs))
            .setTimeout(30)
            .build();

        // Use prepareTransaction (simulates + assembles)
        tx = await server.prepareTransaction(tx);

        const { signedTxXdr } = await signTransaction(tx.toXDR(), {
            networkPassphrase: NETWORK_PASSPHRASE,
        });

        const sentTx = await server.sendTransaction(
            TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE)
        );

        if (sentTx.status === "PENDING") {
            return await checkTx(sentTx.hash);
        }

        if (sentTx.status === "ERROR") {
            console.error("Transaction Error Detail:", sentTx);
            throw new Error(`Transaction failed: ${sentTx.errorResultXdr || "Check console for detail"}`);
        }

        return sentTx;
    } catch (e) {
        console.error(`[invokeContract] Error originating in stellar.js calling ${method}:`, e);
        throw e;
    }
};
