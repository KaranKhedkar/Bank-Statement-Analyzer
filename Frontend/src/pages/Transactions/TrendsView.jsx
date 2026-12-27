import React, { useState, useMemo } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const fmtCompactINR = (val) => {
  const n = Number(val || 0);
  const abs = Math.abs(n);
  if (abs >= 100000) return `₹${(n / 100000).toFixed(abs >= 1000000 ? 0 : 1)}L`;
  if (abs >= 1000) return `₹${(n / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return `₹${n.toFixed(0)}`;
};
const fmtMonthLabel = (ym) => {
  const d = new Date(`${ym}-02`);
  return `${d.toLocaleString('default', { month: 'short' })} '${String(d.getFullYear()).slice(-2)}`;
};
const fmtShortDate = (iso) => {
  const parts = String(iso || '').split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : iso;
};

export default function TrendsView({ data }) {
  const [barTimeframe, setBarTimeframe] = useState('monthly');

  const { kpis, chartData, monthlyData, insights, gradientOffset } = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    const dailyMap = {};
    const monthlyMap = {};
    let peakSpend = { date: null, amount: 0 };
    let highestInflow = { date: null, amount: 0 };

    const sorted = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
    const hasRealBalance = sorted.some(
      (tx) => tx.balance !== null && tx.balance !== undefined && Number(tx.balance) !== 0
    );
    let runningNet = 0;

    sorted.forEach((tx) => {
      const dDate = tx.date;
      const mDate = String(dDate || '').substring(0, 7);
      const amount = Number(tx.amount) || 0;
      const isCredit = tx.type === 'credit';

      if (isCredit) {
        totalIncome += amount;
        runningNet += amount;
      } else {
        totalExpense += amount;
        runningNet -= amount;
      }

      if (!dailyMap[dDate]) dailyMap[dDate] = { date: dDate, income: 0, expense: 0, balance: 0 };
      if (mDate.length === 7 && !monthlyMap[mDate]) {
        monthlyMap[mDate] = { date: mDate, label: fmtMonthLabel(mDate), income: 0, expense: 0 };
      }

      if (isCredit) {
        dailyMap[dDate].income += amount;
        if (monthlyMap[mDate]) monthlyMap[mDate].income += amount;
        if (amount > highestInflow.amount) highestInflow = { date: dDate, amount };
      } else {
        dailyMap[dDate].expense += amount;
        if (monthlyMap[mDate]) monthlyMap[mDate].expense += amount;
        if (amount > peakSpend.amount) peakSpend = { date: dDate, amount };
      }

      dailyMap[dDate].balance = hasRealBalance ? Number(tx.balance || 0) : runningNet;
    });

    const dailyArr = Object.values(dailyMap);
    const maxBal = Math.max(...dailyArr.map((d) => d.balance), 0);
    const minBal = Math.min(...dailyArr.map((d) => d.balance), 0);
    const offset =
      minBal >= 0 ? 1 : maxBal <= 0 ? 0 : maxBal / (maxBal - minBal);
    const avgMonthlySpend = Object.keys(monthlyMap).length
      ? totalExpense / Object.keys(monthlyMap).length
      : 0;

    return {
      kpis: { income: totalIncome, expense: totalExpense, net: totalIncome - totalExpense },
      chartData: dailyArr,
      monthlyData: Object.values(monthlyMap).sort((a, b) => a.date.localeCompare(b.date)),
      insights: {
        peakSpend,
        highestInflow,
        avgMonthlySpend,
        totalTxns: data.length,
        hasNegative: minBal < 0,
        hasRealBalance,
      },
      gradientOffset: offset,
    };
  }, [data]);

  const activeBarData = barTimeframe === 'daily' ? chartData : monthlyData;

  const BalanceTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const val = payload[0].value;
    return (
      <div className="bg-stone-950/95 backdrop-blur-md border border-white/10 px-3.5 py-2.5 rounded-xl shadow-2xl min-w-[170px]">
        <p className="text-[11px] font-medium text-stone-400 mb-2 font-mono">{label}</p>
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-2 text-stone-300">
            <span className={`w-2 h-2 rounded-full ${val >= 0 ? 'bg-indigo-500' : 'bg-rose-500'}`} />
            Balance
          </span>
          <span className={`font-mono font-semibold tabular-nums ${val >= 0 ? 'text-white' : 'text-rose-400'}`}>
            {fmtINR(val)}
          </span>
        </div>
      </div>
    );
  };

  const BarTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const inc = payload.find((p) => p.dataKey === 'income')?.value || 0;
    const exp = payload.find((p) => p.dataKey === 'expense')?.value || 0;
    const net = inc - exp;
    return (
      <div className="bg-stone-950/95 backdrop-blur-md border border-white/10 px-3.5 py-2.5 rounded-xl shadow-2xl min-w-[185px]">
        <p className="text-[11px] font-medium text-stone-400 mb-2 font-mono">
          {barTimeframe === 'monthly' ? fmtMonthLabel(label) : label}
        </p>
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-stone-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Income
            </span>
            <span className="font-mono font-semibold text-white tabular-nums">{fmtINR(inc)}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-stone-300">
              <span className="w-2 h-2 rounded-full bg-indigo-500" /> Expense
            </span>
            <span className="font-mono font-semibold text-white tabular-nums">{fmtINR(exp)}</span>
          </div>
          <div className="pt-1.5 mt-1 border-t border-white/10 flex items-center justify-between gap-4">
            <span className="text-stone-400">Net</span>
            <span className={`font-mono font-semibold tabular-nums ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {net >= 0 ? '+' : '−'}{fmtINR(Math.abs(net))}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">Net Position</h3>
          <p className={`text-3xl font-bold font-mono tabular-nums mt-2 ${kpis.net < 0 ? 'text-rose-400' : 'text-white'}`}>
            {kpis.net < 0 ? '−' : ''}{fmtINR(Math.abs(kpis.net))}
          </p>
        </div>

        <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">Total Inflow</h3>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
              <ArrowUpRight size={12} /> Income
            </span>
          </div>
          <p className="text-3xl font-bold text-white font-mono tabular-nums mt-2">{fmtINR(kpis.income)}</p>
        </div>

        <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">Total Outflow</h3>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
              <ArrowDownRight size={12} /> Expense
            </span>
          </div>
          <p className="text-3xl font-bold text-white font-mono tabular-nums mt-2">{fmtINR(kpis.expense)}</p>
        </div>
      </div>

      {/* Balance Trajectory + Key Insights */}
      <div className="bg-stone-900/50 backdrop-blur-md rounded-2xl border border-white/5 overflow-hidden flex flex-col lg:flex-row">
        <div className="flex-1 p-6 lg:border-r border-white/5 min-w-0">
          <div className="mb-6">
            <h2 className="text-base font-semibold text-white tracking-tight">
              {insights.hasRealBalance ? 'Balance Trajectory' : 'Cumulative Cashflow'}
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              {insights.hasRealBalance
                ? 'Closing account balance across statement history'
                : 'Cumulative net flow (closing balance column not present in upload)'}
            </p>
          </div>
          <div className="h-[290px] w-full min-w-0">
            <ResponsiveContainer width="100%" height={290} minWidth={0}>
              <AreaChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <defs>
                  <linearGradient id="txBalStroke" x1="0" y1="0" x2="0" y2="1">
                    <stop offset={gradientOffset} stopColor="#6366f1" stopOpacity={1} />
                    <stop offset={gradientOffset} stopColor="#f43f5e" stopOpacity={1} />
                  </linearGradient>
                  <linearGradient id="txBalFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.26} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#57534e"
                  tick={{ fill: '#78716c', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={32}
                  dy={8}
                  tickFormatter={fmtShortDate}
                />
                <YAxis
                  stroke="#57534e"
                  tick={{ fill: '#78716c', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={fmtCompactINR}
                  width={56}
                />
                <Tooltip
                  content={<BalanceTooltip />}
                  cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeDasharray: '3 3' }}
                />
                {insights.hasNegative && (
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />
                )}
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="url(#txBalStroke)"
                  strokeWidth={2.2}
                  fill="url(#txBalFill)"
                  dot={false}
                  activeDot={{ r: 4.5, fill: '#818cf8', stroke: '#0c0a09', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="w-full lg:w-72 bg-stone-950/30 p-6 flex flex-col gap-5 shrink-0">
          <h3 className="text-[10px] font-semibold text-stone-500 uppercase tracking-widest">
            Key Highlights
          </h3>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-stone-400">
              <TrendingDown size={13} className="text-rose-400" />
              <span className="text-xs">Peak Spend Txn</span>
            </div>
            <p className="text-lg font-bold text-white font-mono tabular-nums">
              {fmtINR(insights.peakSpend.amount)}
            </p>
            <p className="text-[11px] text-stone-500 font-mono">{insights.peakSpend.date || '—'}</p>
          </div>

          <div className="space-y-1 pt-4 border-t border-white/5">
            <div className="flex items-center gap-2 text-stone-400">
              <TrendingUp size={13} className="text-emerald-400" />
              <span className="text-xs">Highest Inflow Txn</span>
            </div>
            <p className="text-lg font-bold text-white font-mono tabular-nums">
              {fmtINR(insights.highestInflow.amount)}
            </p>
            <p className="text-[11px] text-stone-500 font-mono">{insights.highestInflow.date || '—'}</p>
          </div>

          <div className="space-y-1 pt-4 border-t border-white/5 mt-auto">
            <span className="text-xs text-stone-400">Avg Monthly Outflow</span>
            <p className="text-base font-semibold text-stone-200 font-mono tabular-nums">
              {fmtINR(insights.avgMonthlySpend)}
            </p>
            <p className="text-[11px] text-stone-500 tabular-nums">
              {insights.totalTxns.toLocaleString('en-IN')} total transactions
            </p>
          </div>
        </div>
      </div>

      {/* Income vs Expense Grouped Bar Chart */}
      <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5">
        <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-base font-semibold text-white tracking-tight">Income vs. Expense</h2>
            <p className="text-xs text-stone-400 mt-0.5">Credits and debits side by side</p>
          </div>

          <div className="flex items-center bg-stone-950/70 border border-white/5 rounded-lg p-1">
            {['daily', 'monthly'].map((tf) => (
              <button
                key={tf}
                onClick={() => setBarTimeframe(tf)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer capitalize ${
                  barTimeframe === tf
                    ? 'bg-stone-800 text-white border border-white/10'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[290px] w-full min-w-0">
          <ResponsiveContainer width="100%" height={290} minWidth={0}>
            <BarChart data={activeBarData} margin={{ top: 8, right: 12, bottom: 4, left: 0 }} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={28}
                dy={8}
                tickFormatter={(val) => (barTimeframe === 'daily' ? fmtShortDate(val) : fmtMonthLabel(val))}
              />
              <YAxis
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={fmtCompactINR}
                width={56}
              />
              <Tooltip content={<BarTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="income" name="Income" fill="#10b981" fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={18} />
              <Bar dataKey="expense" name="Expense" fill="#6366f1" fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center gap-5 pt-4 mt-2 border-t border-white/5 text-xs text-stone-400">
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/85" /> Income
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500/85" /> Expense
          </span>
        </div>
      </div>
    </div>
  );
}
