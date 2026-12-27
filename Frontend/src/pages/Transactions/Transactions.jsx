import React, { useEffect, useState } from 'react';
import { LayoutDashboard, TableProperties, Loader2 } from 'lucide-react';
import TrendsView from './TrendsView';
import LedgerView from './LedgerView';
import { useAppStore } from '../../store/useAppStore';
import { fetchAllTransactions } from '../../lib/api';

export default function Transactions() {
  const [activeView, setActiveView] = useState('trends');
  const { transactions, setTransactions } = useAppStore();
  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (transactions && transactions.length > 0) return;
      if (hasFetched) return;
      setIsLoading(true);
      try {
        const data = await fetchAllTransactions(true);
        if (data) setTransactions(data);
      } catch (err) {
        console.error('Failed to fetch transactions:', err);
      } finally {
        setIsLoading(false);
        setHasFetched(true);
      }
    };
    fetchData();
  }, [transactions, setTransactions, hasFetched]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-3">
        <Loader2 className="w-7 h-7 text-indigo-400 animate-spin" />
        <p className="text-stone-400 text-sm">Loading transactions...</p>
      </div>
    );
  }

  if (!transactions || transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-stone-900/30 rounded-2xl border border-white/5">
        <p className="text-stone-400 text-sm">No transaction data found. Upload a statement to view transactions.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Transactions</h1>
          <p className="text-stone-400 mt-1 text-sm">
            Cashflow insights and searchable ledger across {transactions.length.toLocaleString('en-IN')} records.
          </p>
        </div>

        <div className="flex items-center bg-stone-900/80 border border-white/5 rounded-lg p-1">
          <button
            onClick={() => setActiveView('trends')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeView === 'trends'
                ? 'bg-stone-800 text-white border border-white/10'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <LayoutDashboard size={13} /> Insights
          </button>
          <button
            onClick={() => setActiveView('ledger')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeView === 'ledger'
                ? 'bg-stone-800 text-white border border-white/10'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <TableProperties size={13} /> Ledger
          </button>
        </div>
      </div>

      {activeView === 'trends' ? (
        <TrendsView data={transactions} />
      ) : (
        <LedgerView data={transactions} />
      )}
    </div>
  );
}
