import React, { useEffect, useState } from 'react';
import { X, Loader2, AlertTriangle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { explainAnomaly } from '../../lib/api';

export default function ExplainAnomalyModal({ anomaly, isOpen, onClose }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !anomaly) {
      setData(null);
      setError('');
      return;
    }

    const fetchExplanation = async () => {
      setIsLoading(true);
      setError('');
      try {
        const res = await explainAnomaly(anomaly.id);
        setData(res);
      } catch (err) {
        setError(err.message || 'Failed to generate explanation');
      } finally {
        setIsLoading(false);
      }
    };

    fetchExplanation();
  }, [isOpen, anomaly]);

  if (!isOpen || !anomaly) return null;

  const tx = anomaly.transactions || {};
  const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-stone-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 bg-stone-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <AlertTriangle size={15} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Anomaly Explanation</h3>
              <p className="text-[11px] text-stone-400">Why this transaction was flagged</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto font-sans">
          {/* Transaction Summary */}
          <div className="p-4 bg-stone-950/60 rounded-xl border border-white/5">
            <div className="flex justify-between items-start gap-4">
              <div className="min-w-0">
                <p className="text-xs text-stone-500 font-mono">{tx.date}</p>
                <h4 className="text-sm font-semibold text-white mt-0.5 truncate">
                  {tx.description || tx.raw_description}
                </h4>
                <span className="inline-block mt-1.5 text-[11px] px-2 py-0.5 rounded-md bg-stone-800/80 text-stone-300 border border-white/5">
                  {tx.category || 'Uncategorized'}
                </span>
              </div>
              <p className="text-lg font-bold text-rose-400 font-mono shrink-0">
                {fmtINR(tx.amount)}
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-3">
              <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              <p className="text-xs text-stone-400">Analyzing transaction context...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300">
              {error}
            </div>
          ) : data ? (
            <div className="space-y-4">
              {data.metrics && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 bg-stone-950/60 rounded-xl border border-white/5">
                    <span className="text-[10px] uppercase tracking-wider font-medium text-stone-500">
                      Category Avg
                    </span>
                    <p className="text-sm font-semibold text-stone-200 font-mono mt-1">
                      {fmtINR(data.metrics.category_avg)}
                    </p>
                  </div>
                  <div className="p-3.5 bg-stone-950/60 rounded-xl border border-white/5">
                    <span className="text-[10px] uppercase tracking-wider font-medium text-stone-500">
                      Deviation
                    </span>
                    <p className="text-sm font-semibold text-rose-400 font-mono mt-1">
                      {data.metrics.multiplier}× typical
                    </p>
                  </div>
                </div>
              )}

              {/* Rendered Markdown Explanation */}
              <div className="p-4 bg-stone-950/60 border border-white/5 rounded-xl space-y-2.5">
                <p className="text-xs font-semibold text-stone-300">Assessment</p>
                <div className="text-xs text-stone-300 leading-relaxed space-y-2.5">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ children }) => <p className="leading-relaxed text-stone-300">{children}</p>,
                      strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
                      ul: ({ children }) => <ul className="space-y-2 pl-4 list-disc marker:text-stone-500">{children}</ul>,
                      ol: ({ children }) => <ol className="space-y-2 pl-4 list-decimal marker:text-stone-500">{children}</ol>,
                      li: ({ children }) => <li className="leading-relaxed text-stone-300">{children}</li>,
                      code: ({ children }) => (
                        <code className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200 font-mono text-[11px]">
                          {children}
                        </code>
                      ),
                    }}
                  >
                    {data.explanation || ''}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/5 bg-stone-950/40 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded-xl border border-white/5 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
