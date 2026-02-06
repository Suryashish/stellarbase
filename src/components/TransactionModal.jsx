import React from 'react';

export default function TransactionModal({ isOpen, onClose, txHash, title }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20">
      <div 
        className="neobrutal-panel max-w-md w-full relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 text-center p-6">
          <h3 className="text-xl font-extrabold text-[var(--text)]">{title}</h3>
          
          <div className="flex justify-center py-4">
            {!txHash ? (
              <div className="relative">
                <div className="w-12 h-12 border-4 border-[var(--accent)] rounded-full animate-spin"></div>
              </div>
            ) : (
              <div className="w-12 h-12 bg-[var(--panel)] rounded-full flex items-center justify-center border-4 border-[var(--accent)] text-[var(--text)]">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-[var(--text)] font-bold text-base">
              {!txHash ? 'Confirming Transaction...' : 'Transaction Submitted!'}
            </p>
            <p className="muted text-sm">
              {!txHash 
                ? 'Please sign the transaction in your wallet.' 
                : 'Your transaction has been successfully processed.'}
            </p>
          </div>

          {txHash && (
            <div className="pt-2">
              <a 
                href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[var(--accent)] transition-colors text-sm font-bold uppercase tracking-wider"
              >
                View on Explorer
              </a>
            </div>
          )}
          
          <button
              onClick={onClose}
              className="absolute top-3 right-3 muted"
          >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
          </button>

        </div>
      </div>
    </div>
  );
}
