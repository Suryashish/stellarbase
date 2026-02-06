import { useState } from 'react';
import { sendFeedback, fetchFeedback } from '../lib/stellar';

export default function FeedbackPage({ address, setLoading, loading, setError }) {
  const [message, setMessage] = useState('');
  const [feedbackId, setFeedbackId] = useState('');
  const [fetchedFeedback, setFetchedFeedback] = useState(null);
  const [submittedId, setSubmittedId] = useState(null);

  const handleSendFeedback = async () => {
    if (!address) {
      setError('Please connect your wallet first');
      return;
    }
    if (!message.trim()) {
      setError('Please enter a feedback message');
      return;
    }
    
    setError(null);
    setLoading(true);

    try {
      const result = await sendFeedback(address, message);
      
      // Show simple success message — contract returns fb_id on-chain
      if (result && result.resultMetaXdr) {
        setSubmittedId('Submitted successfully! Check transaction for ID.');
      }

      setMessage('');
    } catch (err) {
      console.error('Send feedback error:', err);
      setError(`Failed to send feedback: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFetchFeedback = async () => {
    if (!feedbackId || isNaN(feedbackId) || Number(feedbackId) <= 0) {
      setError('Please enter a valid feedback ID (positive number)');
      return;
    }
    
    setError(null);
    setLoading(true);

    try {
      const result = await fetchFeedback(Number(feedbackId));
      
      if (result && result.fb_id !== 0) {
        setFetchedFeedback(result);
      } else {
        setFetchedFeedback(null);
        setError('Feedback not found or invalid ID');
      }
    } catch (err) {
      console.error('Fetch feedback error:', err);
      setError(`Failed to fetch feedback: ${err.message || 'Unknown error'}`);
      setFetchedFeedback(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[1000px] mx-auto px-6 pb-12 relative">

      {/* Header */}
      <div className="text-center mb-12 pt-8">
        <h1 className="text-3xl md:text-4xl font-extrabold text-[var(--text)] mb-2 tracking-tight">
          Anonymous Feedback
        </h1>
        <p className="muted text-sm md:text-base max-w-xl mx-auto">
          Submit feedback anonymously or retrieve past feedback by ID. Stored immutably on Stellar.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Send Feedback Card */}
        <div className="neobrutal-panel p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 neobrutal-panel flex items-center justify-center">
              <span className="font-extrabold">✉</span>
            </div>
            <h2 className="text-xl font-extrabold text-[var(--text)]">Submit Feedback</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block muted text-xs font-bold uppercase tracking-wider mb-2">
                Your Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter your feedback anonymously..."
                className="w-full bg-[var(--panel)] border-4 border-[var(--accent)] rounded p-4 text-[var(--text)] placeholder:muted focus:outline-none min-h-[120px] resize-none"
                disabled={loading}
              />
              <p className="muted text-xs mt-2">
                Stored on-chain with a unique ID.
              </p>
            </div>

            <button
              onClick={handleSendFeedback}
              disabled={loading || !address || !message.trim()}
              className="w-full neobrutal-btn disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? (
                <>
                  <span className="animate-spin inline-block w-5 h-5 mr-3 border-2 border-[var(--accent)] border-t-transparent rounded-full" />
                  Sending...
                </>
              ) : (
                'Send Feedback'
              )}
            </button>
          </div>
        </div>

        {/* Fetch Feedback Card */}
        <div className="neobrutal-panel p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 neobrutal-panel flex items-center justify-center">
              <span className="font-extrabold">🔎</span>
            </div>
            <h2 className="text-xl font-extrabold text-[var(--text)]">Retrieve Feedback</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-text-dim text-xs font-bold uppercase tracking-wider mb-2">
                Feedback ID
              </label>
              <input
                type="number"
                value={feedbackId}
                onChange={(e) => setFeedbackId(e.target.value)}
                placeholder="Enter feedback ID..."
                className="w-full bg-[var(--panel)] border-4 border-[var(--accent)] rounded p-3 text-[var(--text)] placeholder:muted focus:outline-none"
                disabled={loading}
                min="1"
              />
            </div>

            <button
              onClick={handleFetchFeedback}
              disabled={loading || !feedbackId}
              className="w-full neobrutal-btn disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? (
                <>
                  <span className="animate-spin inline-block w-5 h-5 mr-3 border-2 border-[var(--accent)] border-t-transparent rounded-full" />
                  Fetching...
                </>
              ) : (
                'Fetch Feedback'
              )}
            </button>

            {fetchedFeedback && (
              <div className="mt-4 p-4 border-4 border-[var(--accent)] rounded">
                <div className="flex items-center justify-between">
                  <span className="muted text-xs font-bold uppercase tracking-wider">ID</span>
                  <span className="font-extrabold text-lg">#{fetchedFeedback.fb_id}</span>
                </div>
                <div className="border-t mt-3 pt-3">
                  <span className="muted text-xs font-bold uppercase tracking-wider block mb-2">Message</span>
                  <p className="text-[var(--text)] text-sm leading-relaxed break-words">
                    {fetchedFeedback.message}
                  </p>
                </div>
              </div>
            )}

            {fetchedFeedback === null && feedbackId && !loading && (
            //   <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 mt-4">
            //     <p className="text-red-400 text-sm">
            //       No feedback found with ID #{feedbackId}
            //     </p>
            //   </div>
            <div></div>
            )}
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="mt-12 neobrutal-panel p-6">
        <h3 className="text-lg font-extrabold text-[var(--text)] mb-4 tracking-tight">How It Works</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="w-8 h-8 neobrutal-panel flex items-center justify-center font-extrabold text-sm mb-2">1</div>
            <h4 className="text-[var(--text)] font-bold text-sm">Submit Anonymously</h4>
            <p className="muted text-xs leading-relaxed">Connect your wallet and submit feedback. Content remains anonymous.</p>
          </div>
          <div className="space-y-2">
            <div className="w-8 h-8 neobrutal-panel flex items-center justify-center font-extrabold text-sm mb-2">2</div>
            <h4 className="text-[var(--text)] font-bold text-sm">Get Your ID</h4>
            <p className="muted text-xs leading-relaxed">Each feedback receives an ID. Save it to retrieve later.</p>
          </div>
          <div className="space-y-2">
            <div className="w-8 h-8 neobrutal-panel flex items-center justify-center font-extrabold text-sm mb-2">3</div>
            <h4 className="text-[var(--text)] font-bold text-sm">Permanent Storage</h4>
            <p className="muted text-xs leading-relaxed">All feedback stored immutably on Stellar.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
