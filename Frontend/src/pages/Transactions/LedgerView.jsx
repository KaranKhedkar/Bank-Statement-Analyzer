import React, { useState, useMemo } from 'react';
import { Search, Download, ArrowRight, X } from 'lucide-react';

const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function LedgerView({ data }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'debit' | 'credit'
  const [page, setPage] = useState(1);
  const PER_PAGE = 20;

  const categories = useMemo(() => {
    const cats = [...new Set(data.map((tx) => tx.category).filter(Boolean))].sort();
    return ['All', ...cats];
  }, [data]);

  const filtered = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    return data.filter((tx) => {
      const matchSearch =
        !search ||
        tx.description?.toLowerCase().includes(search) ||
        tx.raw_description?.toLowerCase().includes(search) ||
        tx.category?.toLowerCase().includes(search);
      const matchCategory = selectedCategory === 'All' || tx.category === selectedCategory;
      const matchType = typeFilter === 'all' || tx.type === typeFilter;
      return matchSearch && matchCategory && matchType;
    });
  }, [data, searchTerm, selectedCategory, typeFilter]);

  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));

  const handleExportCSV = () => {
    if (!filtered.length) return;
    const headers = ['Date', 'Description', 'Raw Description', 'Category', 'Type', 'Amount'];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((tx) => [
      escape(tx.date),
      escape(tx.description),
      escape(tx.raw_description),
      escape(tx.category || 'Uncategorized'),
      escape(tx.type),
      Number(tx.amount || 0).toFixed(2),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsight-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-stone-900/50 backdrop-blur-md rounded-2xl border border-white/5 overflow-hidden flex flex-col">
      {/* Toolbar */}
      <div className="p-4 border-b border-white/5 bg-stone-950/30 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
            <input
              type="text"
              placeholder="Search description, raw text, or category..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              className="w-full bg-stone-900/80 border border-white/10 focus:border-indigo-500/50 rounded-lg pl-9 pr-8 py-2 text-xs text-stone-200 placeholder:text-stone-500 outline-none transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => { setSearchTerm(''); setPage(1); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-stone-950/70 border border-white/5 rounded-lg p-1">
              {['all', 'debit', 'credit'].map((t) => (
                <button
                  key={t}
                  onClick={() => { setTypeFilter(t); setPage(1); }}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer capitalize ${
                    typeFilter === t ? 'bg-stone-800 text-white border border-white/10' : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <button
              onClick={handleExportCSV}
              disabled={!filtered.length}
              className="flex items-center gap-1.5 px-3 py-2 bg-stone-900/80 border border-white/10 hover:border-white/20 text-stone-300 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-40"
            >
              <Download size={13} /> Export CSV
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => { setSelectedCategory(cat); setPage(1); }}
              className={`shrink-0 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-stone-800 text-white border-white/15'
                  : 'bg-transparent text-stone-400 border-white/5 hover:text-stone-200 hover:border-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs whitespace-nowrap">
          <thead className="bg-stone-950/40 border-b border-white/5 text-stone-500 font-semibold text-[10px] uppercase tracking-wider">
            <tr>
              <th className="px-6 py-3.5">Date</th>
              <th className="px-6 py-3.5">Raw Description</th>
              <th className="px-2 py-3.5 w-6"></th>
              <th className="px-6 py-3.5">Cleaned</th>
              <th className="px-6 py-3.5">Category</th>
              <th className="px-6 py-3.5 text-right">Amount</th>
              <th className="px-6 py-3.5 text-center">Type</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-16 text-center text-stone-500 text-xs">
                  No transactions match your filters.
                </td>
              </tr>
            ) : (
              paginated.map((tx) => (
                <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-6 py-3.5 text-stone-400 font-mono tabular-nums">{tx.date}</td>
                  <td className="px-6 py-3.5">
                    <div
                      className="max-w-[260px] truncate font-mono text-[11px] text-stone-500 bg-stone-950/60 px-2 py-1 rounded border border-white/5"
                      title={tx.raw_description}
                    >
                      {tx.raw_description || '—'}
                    </div>
                  </td>
                  <td className="px-2 py-3.5 text-center text-stone-700 group-hover:text-stone-400 transition-colors">
                    <ArrowRight size={13} className="mx-auto" />
                  </td>
                  <td className="px-6 py-3.5">
                    <span className="font-medium text-stone-200 max-w-[260px] truncate block" title={tx.description}>
                      {tx.description || '—'}
                    </span>
                  </td>
                  <td className="px-6 py-3.5">
                    <span className="text-[11px] font-medium text-stone-300 bg-stone-800/80 border border-white/5 px-2 py-0.5 rounded-md">
                      {tx.category || 'Uncategorized'}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <span className={`font-mono font-medium tabular-nums ${tx.type === 'credit' ? 'text-emerald-400' : 'text-stone-200'}`}>
                      {tx.type === 'credit' ? '+' : '−'}{fmtINR(tx.amount)}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-center">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border capitalize ${
                        tx.type === 'credit'
                          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                          : 'text-stone-400 bg-stone-800/70 border-white/5'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-6 py-3.5 border-t border-white/5 bg-stone-950/30 flex items-center justify-between">
        <span className="text-xs text-stone-500 tabular-nums">
          {filtered.length === 0
            ? '0 records'
            : `Showing ${(page - 1) * PER_PAGE + 1}–${Math.min(page * PER_PAGE, filtered.length)} of ${filtered.length.toLocaleString('en-IN')}`}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 bg-stone-900 border border-white/10 rounded-md text-xs font-medium text-stone-300 hover:bg-stone-800 disabled:opacity-30 cursor-pointer transition-colors"
          >
            Prev
          </button>
          <span className="px-2.5 text-xs text-stone-400 font-mono tabular-nums">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 bg-stone-900 border border-white/10 rounded-md text-xs font-medium text-stone-300 hover:bg-stone-800 disabled:opacity-30 cursor-pointer transition-colors"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
