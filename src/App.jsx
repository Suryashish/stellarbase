import { useState } from 'react';
import FeedbackPage from './pages/FeedbackPage';
import { connectWallet } from './lib/stellar';

function App() {
  const [address, setAddress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleConnect = async () => {
    try {
      setLoading(true);
      setError(null);
      const addr = await connectWallet();
      if (addr) {
        setAddress(addr);
      } else {
        setError("Wallet connection failed or was rejected.");
      }
    } catch (err) {
      console.error("Connection error:", err);
      setError("Failed to connect wallet. Make sure Freestyle is installed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans">
      {/* Navbar / Top Bar */}
      <nav className="border-b border-[var(--accent)] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 neobrutal-panel flex items-center justify-center">
              <span className="font-black text-lg">S</span>
            </div>
            <span className="font-bold text-lg tracking-tight">Stellar Feedback</span>
          </div>

          <button
            onClick={handleConnect}
            disabled={loading || address}
            className={`neobrutal-btn ${address ? 'opacity-70 cursor-default' : ''}`}
          >
            {loading ? 'Connecting...' : (address && typeof address === 'string') ? `Connected: ${address.slice(0, 4)}...${address.slice(-4)}` : 'Connect Wallet'}
          </button>
        </div>
      </nav>

      {/* Error Banner */}
      {error && (
        <div className="max-w-7xl mx-auto px-6 mt-6">
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-center gap-3">
            <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm font-medium">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto hover:text-white">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="py-8">
        <FeedbackPage 
          address={address} 
          setLoading={setLoading} 
          loading={loading} 
          setError={setError} 
        />
      </main>
    </div>
  );
}

export default App;
