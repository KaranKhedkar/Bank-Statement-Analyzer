import React, { useState } from 'react';
import { Sliders, RotateCcw, Send, Loader2 } from 'lucide-react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAppStore } from '../../store/useAppStore';
import { runNaturalWhatIfSimulation } from '../../lib/api';

const PRESET_QUERIES = [
  'Cut dining by 25% and invest ₹5000 per month in a 12% index fund',
  'Reduce shopping by 50% and entertainment by 20%',
  'What if I stop all miscellaneous spending and invest ₹10000 at 8%?',
];

const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const fmtCompactINR = (val) => {
  const n = Number(val || 0);
  if (n >= 100000) return `₹${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return `₹${n.toFixed(0)}`;
};

export default function WhatIfSimulator() {
  const { transactions } = useAppStore();

  const [query, setQuery] = useState('');
  const [simResult, setSimResult] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [error, setError] = useState(null);

  const handleSimulate = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim() || !transactions.length) return;

    setIsSimulating(true);
    setError(null);
    try {
      const result = await runNaturalWhatIfSimulation(query);
      setSimResult(result);
    } catch (err) {
      setError(err.message || 'Failed to run simulation. Try phrasing it differently.');
      console.error(err);
    } finally {
      setIsSimulating(false);
    }
  };

  const resetSimulation = () => {
    setSimResult(null);
    setQuery('');
    setError(null);
  };

  const chartData =
    simResult?.timeline?.map((item) => ({
      month: item.month_label,
      baselineSpend: item.baseline_spend,
      simulatedSpend: item.simulated_spend,
      cumulativeSaved: item.cumulative_cash_saved,
      investedValue: item.cumulative_invested_value,
    })) || [];

  const SimTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-stone-950/95 backdrop-blur-md border border-white/10 px-3.5 py-2.5 rounded-xl shadow-2xl min-w-[185px]">
        <p className="text-[11px] font-medium text-stone-400 mb-2">{label}</p>
        <div className="space-y-1.5 text-xs">
          {payload.map((entry) => (
            <div key={entry.dataKey} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-stone-300">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}
              </span>
              <span className="font-mono font-semibold text-white tabular-nums">{fmtINR(entry.value)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-stone-900/50 backdrop-blur-md border border-white/5 rounded-2xl overflow-hidden flex flex-col min-h-[680px]">
      {/* Toolbar */}
      <div className="px-6 py-3.5 border-b border-white/5 bg-stone-950/30 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-white">What-If Simulator</h2>
          <p className="text-xs text-stone-400 mt-0.5">Model spending cuts and projected savings</p>
        </div>
        {simResult && (
          <button
            onClick={resetSimulation}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800/80 hover:bg-stone-700 text-stone-200 text-xs font-medium rounded-lg transition-colors border border-white/10 cursor-pointer"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {!simResult ? (
          <div className="h-full flex flex-col items-center justify-center max-w-xl mx-auto py-16 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-11 h-11 rounded-xl bg-stone-950/70 border border-white/10 flex items-center justify-center mx-auto mb-3">
                <Sliders className="text-indigo-400 w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-white tracking-tight">Test a savings scenario</h3>
              <p className="text-xs text-stone-400 max-w-md mx-auto leading-relaxed">
                Describe a spending reduction and optional monthly investment return to project cash saved over time.
              </p>
            </div>

            <form onSubmit={handleSimulate} className="w-full">
              <div className="bg-stone-950/70 border border-white/10 focus-within:border-indigo-500/50 rounded-xl p-1.5 flex items-center gap-2 transition-colors">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g., Cut shopping by 30% and invest ₹5000 at 12%"
                  disabled={isSimulating}
                  className="flex-1 bg-transparent border-none outline-none text-xs text-stone-200 placeholder:text-stone-500 px-3 py-2 disabled:opacity-50"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!query.trim() || isSimulating}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-stone-800 disabled:text-stone-500 text-white p-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                >
                  {isSimulating ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                </button>
              </div>
              {error && <p className="text-xs text-rose-400 mt-3 text-center">{error}</p>}
            </form>

            <div className="w-full pt-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-2.5 text-center">
                Examples
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {PRESET_QUERIES.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => setQuery(q)}
                    disabled={isSimulating}
                    className="px-3 py-1.5 bg-stone-950/60 hover:bg-stone-800 border border-white/5 hover:border-white/15 rounded-lg text-[11px] text-stone-300 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 pb-4">
            {/* Summary */}
            <div className="bg-stone-950/60 border border-white/5 rounded-xl p-4">
              <p className="text-xs font-semibold text-white mb-1">Scenario Summary</p>
              <p className="text-xs text-stone-400 leading-relaxed">{simResult.summary}</p>
            </div>

            {/* KPI Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-stone-950/50 p-5 rounded-2xl border border-white/5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">Cash Freed Up</p>
                <p className="text-2xl font-bold text-emerald-400 font-mono tabular-nums mt-2">
                  {fmtINR(simResult.monthly_cash_freed_up)}
                  <span className="text-xs text-stone-500 font-sans font-normal ml-1">/mo</span>
                </p>
                <p className="text-[11px] text-stone-500 mt-1.5 tabular-nums">
                  {fmtINR(simResult.annual_projected_savings)} per year
                </p>
              </div>

              <div className="bg-stone-950/50 p-5 rounded-2xl border border-white/5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">New Monthly Spend</p>
                <p className="text-2xl font-bold text-white font-mono tabular-nums mt-2">
                  {fmtINR(simResult.simulated_monthly_spend)}
                </p>
                <p className="text-[11px] text-stone-500 mt-1.5 tabular-nums">
                  Down from {fmtINR(simResult.baseline_monthly_spend)}
                </p>
              </div>

              <div className="bg-stone-950/50 p-5 rounded-2xl border border-white/5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">Projected Portfolio</p>
                <p className="text-2xl font-bold text-sky-400 font-mono tabular-nums mt-2">
                  {fmtINR(chartData[chartData.length - 1]?.investedValue)}
                </p>
                <p className="text-[11px] text-stone-500 mt-1.5 tabular-nums">
                  {simResult.timeline?.length}m at {simResult.expected_annual_return_pct}% p.a.
                </p>
              </div>
            </div>

            {/* Chart */}
            <div className="bg-stone-950/50 p-6 rounded-2xl border border-white/5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                <div>
                  <h3 className="text-sm font-semibold text-white">Projected Wealth Trajectory</h3>
                  <p className="text-xs text-stone-400 mt-0.5">Cumulative savings vs. compounded portfolio value</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-stone-400">
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-0.5 rounded-full bg-emerald-500" /> Cash Saved
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-0.5 rounded-full bg-sky-400" /> Invested Value
                  </span>
                </div>
              </div>

              <div className="h-[280px] w-full min-w-0">
                <ResponsiveContainer width="100%" height={280} minWidth={0}>
                  <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="simSavedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                    <XAxis
                      dataKey="month"
                      stroke="#57534e"
                      tick={{ fill: '#78716c', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={24}
                      dy={8}
                    />
                    <YAxis
                      stroke="#57534e"
                      tick={{ fill: '#78716c', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={fmtCompactINR}
                      width={54}
                    />
                    <Tooltip
                      content={<SimTooltip />}
                      cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeDasharray: '3 3' }}
                    />
                    <Area
                      type="monotone"
                      name="Cash Saved"
                      dataKey="cumulativeSaved"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#simSavedGrad)"
                      dot={false}
                      activeDot={{ r: 4, fill: '#10b981', stroke: '#0c0a09', strokeWidth: 2 }}
                    />
                    <Line
                      type="monotone"
                      name="Invested Value"
                      dataKey="investedValue"
                      stroke="#38bdf8"
                      strokeWidth={2.2}
                      dot={false}
                      activeDot={{ r: 4.5, fill: '#38bdf8', stroke: '#0c0a09', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Adjustments Table */}
            {simResult.adjustments?.length > 0 && (
              <div className="bg-stone-950/50 border border-white/5 rounded-2xl overflow-hidden">
                <div className="px-6 py-3.5 border-b border-white/5">
                  <h3 className="text-sm font-semibold text-white">Applied Adjustments</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-950/60 text-stone-500 text-[10px] font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3">Category</th>
                        <th className="px-6 py-3 text-right">Reduction</th>
                        <th className="px-6 py-3 text-right">Saved / Mo</th>
                        <th className="px-6 py-3 text-right">New Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {simResult.adjustments.map((adj, i) => (
                        <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-6 py-3 font-medium text-stone-200">{adj.category}</td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums text-rose-400">−{adj.percentage_change}%</td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums text-emerald-400">+{fmtINR(adj.monthly_amount_saved)}</td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums text-stone-300">{fmtINR(adj.new_monthly_spend)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
