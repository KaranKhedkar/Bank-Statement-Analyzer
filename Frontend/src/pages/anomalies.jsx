import React, { useEffect, useState, useMemo } from 'react';
import {
  Check,
  X,
  Loader2,
  ShieldAlert,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Info
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import ExplainAnomalyModal from '../components/widgets/ExplainAnomalyModal';

const getScoreStyle = (score) => {
  if (score >= 0.9) return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
  if (score >= 0.8) return 'text-amber-300 bg-amber-500/10 border-amber-500/20';
  return 'text-indigo-300 bg-indigo-500/10 border-indigo-500/20';
};

export default function Anomalies() {
  const {
    anomalies,
    fetchAnomalies,
    updateAnomalyStatus,
    runDetection,
    isAnomaliesLoading,
    isProcessing,
    hasFetchedAnomalies,
  } = useAppStore();

  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedAnomalyForAi, setSelectedAnomalyForAi] = useState(null);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  const itemsPerPage = 10;

  useEffect(() => {
    if (anomalies.length === 0 && !hasFetchedAnomalies) {
      fetchAnomalies();
    }
  }, [anomalies.length, hasFetchedAnomalies, fetchAnomalies]);

  const pendingItems = useMemo(
    () => anomalies.filter((a) => a.status === 'pending'),
    [anomalies]
  );

  const totalPages = Math.max(1, Math.ceil(pendingItems.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedItems = pendingItems.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [pendingItems.length, totalPages, currentPage]);

  const handleDetect = async () => {
    setError('');
    try {
      await runDetection();
      setCurrentPage(1);
    } catch (err) {
      setError(err.message || 'Detection failed');
    }
  };

  const openAiExplanation = (anomaly) => {
    setSelectedAnomalyForAi(anomaly);
    setIsAiModalOpen(true);
  };

  const fmt = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  if (isAnomaliesLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-3">
        <Loader2 className="w-7 h-7 text-indigo-400 animate-spin" />
        <p className="text-stone-400 text-sm">Loading anomalies...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Anomalies</h1>
          <p className="text-stone-400 mt-1 text-sm">
            Out-of-pattern transactions flagged for review.
          </p>
        </div>
        <button
          onClick={handleDetect}
          disabled={isProcessing}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg border border-indigo-500/40 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isProcessing ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          {isProcessing ? 'Running...' : 'Run Detection'}
        </button>
      </div>

      {error && (
        <p className="text-xs text-rose-400 font-mono bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">Total Flagged</h3>
          <p className="text-3xl font-bold text-white font-mono tabular-nums mt-2">{anomalies.length}</p>
          <p className="text-[11px] text-stone-500 mt-1">across uploaded statements</p>
        </div>
        <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">Pending Review</h3>
          <p className={`text-3xl font-bold font-mono tabular-nums mt-2 ${pendingItems.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {pendingItems.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">awaiting confirmation</p>
        </div>
        <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">Model</h3>
          <p className="text-2xl font-bold text-white mt-2">Isolation Forest</p>
          <p className="text-[11px] text-stone-500 mt-1">Amount & category robust z-score</p>
        </div>
      </div>

      {/* Review Queue Table */}
      <div className="bg-stone-900/50 backdrop-blur-md rounded-2xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">Review Queue</h2>
          <div className="flex items-center gap-4 text-[11px] text-stone-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> High (≥0.9)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> Moderate (≥0.8)
            </span>
          </div>
        </div>

        {pendingItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <ShieldAlert size={32} className="text-emerald-500/40" />
            <p className="text-stone-400 text-xs">
              {anomalies.length === 0
                ? 'Run detection to scan your transactions for outliers.'
                : 'All flagged transactions have been reviewed.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-stone-950/40 border-b border-white/5 text-stone-500 text-[10px] font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Transaction</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5 text-right">Amount</th>
                    <th className="px-6 py-3.5 text-center">Score</th>
                    <th className="px-6 py-3.5">Reason</th>
                    <th className="px-6 py-3.5 text-center">Details</th>
                    <th className="px-6 py-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {paginatedItems.map((anomaly) => {
                    const tx = anomaly.transactions || {};
                    return (
                      <tr key={anomaly.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-3.5">
                          <p className="font-medium text-stone-200 truncate max-w-[260px]">{tx.description || '—'}</p>
                          <p className="text-[11px] text-stone-500 font-mono tabular-nums mt-0.5">{tx.date || '—'}</p>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="text-[11px] font-medium text-stone-300 bg-stone-800/80 border border-white/5 px-2 py-0.5 rounded-md">
                            {tx.category || 'Uncategorized'}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-semibold text-rose-400 tabular-nums">
                          {fmt(tx.amount)}
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold font-mono tabular-nums ${getScoreStyle(anomaly.anomaly_score)}`}>
                            {anomaly.anomaly_score?.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-stone-400 text-[11px] max-w-xs truncate">
                          {anomaly.reason}
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <button
                            onClick={() => openAiExplanation(anomaly)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-800/80 hover:bg-stone-700 border border-white/10 text-stone-200 text-[11px] font-medium rounded-md transition-colors cursor-pointer"
                          >
                            <Info size={12} className="text-stone-400" />
                            <span>Explain</span>
                          </button>
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <div className="flex justify-center gap-1.5">
                            <button
                              onClick={() => updateAnomalyStatus(anomaly.id, 'dismissed')}
                              className="p-1.5 rounded-md hover:bg-emerald-500/10 text-stone-400 hover:text-emerald-400 border border-transparent hover:border-emerald-500/20 transition-colors cursor-pointer"
                              title="Dismiss / Legitimate"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => updateAnomalyStatus(anomaly.id, 'confirmed')}
                              className="p-1.5 rounded-md hover:bg-rose-500/10 text-stone-400 hover:text-rose-400 border border-transparent hover:border-rose-500/20 transition-colors cursor-pointer"
                              title="Confirm Outlier"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-6 py-3.5 border-t border-white/5 bg-stone-950/30 flex items-center justify-between">
                <p className="text-xs text-stone-500 font-mono tabular-nums">
                  Page {currentPage} / {totalPages}
                </p>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setCurrentPage((p) => p - 1)}
                    disabled={currentPage === 1}
                    className="p-1.5 bg-stone-900 border border-white/10 rounded-md text-stone-300 disabled:opacity-30 cursor-pointer hover:bg-stone-800 transition-colors"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    onClick={() => setCurrentPage((p) => p + 1)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 bg-stone-900 border border-white/10 rounded-md text-stone-300 disabled:opacity-30 cursor-pointer hover:bg-stone-800 transition-colors"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ExplainAnomalyModal
        anomaly={selectedAnomalyForAi}
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
      />
    </div>
  );
}
