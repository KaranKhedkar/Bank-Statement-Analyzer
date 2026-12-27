import React, { useMemo, useEffect, useState } from 'react';
import {
  DollarSign, TrendingUp, AlertTriangle, Activity,
  ArrowDownRight, ArrowUpRight
} from 'lucide-react';
import {
  ComposedChart, Area, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import StatCard from '../components/widgets/StatCard';
import { useAppStore } from '../store/useAppStore';

// Cohesive, high-contrast dark-fintech palette (zero repeating colors)
const CHART_COLORS = [
  '#6366f1', // Indigo (primary spend)
  '#38bdf8', // Sky
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#f43f5e', // Rose
  '#64748b', // Slate (Other)
];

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

export default function Overview() {
  const {
    transactions,
    categoryData,
    forecastData,
    anomalies,
    fetchForecast,
    fetchAnomalies
  } = useAppStore();

  const [chartMode, setChartMode] = useState('forecast'); // 'forecast' | 'cashflow'
  const [activeSlice, setActiveSlice] = useState(null);

  useEffect(() => {
    if (transactions.length > 0) {
      if (Object.keys(forecastData).length === 0) fetchForecast();
      if (anomalies.length === 0) fetchAnomalies();
    }
  }, [transactions.length, forecastData, anomalies.length, fetchForecast, fetchAnomalies]);

  const { kpis, forecastChartData, cashflowChartData, pieData, totalPieSpend } = useMemo(() => {
    if (!transactions.length) {
      return { kpis: null, forecastChartData: [], cashflowChartData: [], pieData: [], totalPieSpend: 0 };
    }

    const validDates = transactions.map((t) => new Date(t.date).getTime()).filter((t) => !Number.isNaN(t));
    const maxDate = validDates.length > 0 ? new Date(Math.max(...validDates)) : new Date();
    const thirtyDaysAgo = new Date(maxDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(maxDate.getTime() - 60 * 24 * 60 * 60 * 1000);

    let spend30d = 0;
    let spendPrev30d = 0;
    const histMap = {};
    const cashMap = {};

    transactions.forEach((t) => {
      const amt = Number(t.amount) || 0;
      const month = String(t.date || '').substring(0, 7);
      if (month.length === 7) {
        if (!cashMap[month]) cashMap[month] = { rawKey: month, month: fmtMonthLabel(month), income: 0, expense: 0 };
        if (t.type === 'credit') cashMap[month].income += amt;
        else if (t.type === 'debit') cashMap[month].expense += amt;
      }

      if (t.type !== 'debit') return;
      const tDate = new Date(t.date);
      if (tDate >= thirtyDaysAgo) spend30d += amt;
      else if (tDate >= sixtyDaysAgo && tDate < thirtyDaysAgo) spendPrev30d += amt;
      if (month.length === 7) histMap[month] = (histMap[month] || 0) + amt;
    });

    const spendTrend = spendPrev30d ? ((spend30d - spendPrev30d) / spendPrev30d) * 100 : 0;

    let predictedNextMonth = 0;
    const futMap = {};
    if (Object.keys(forecastData).length > 0) {
      const firstCat = Object.values(forecastData)[0];
      const nextMonthStr = firstCat?.[0]?.month;
      Object.values(forecastData).forEach((preds) => {
        if (!Array.isArray(preds)) return;
        preds.forEach((p) => {
          const month = p.month.substring(0, 7);
          futMap[month] = (futMap[month] || 0) + (p.predicted_amount || 0);
          if (nextMonthStr && p.month === nextMonthStr) predictedNextMonth += p.predicted_amount || 0;
        });
      });
    }

    const categorizedCount = transactions.filter((t) => t.category && t.category !== 'Uncategorized').length;
    const catCoverage = (categorizedCount / transactions.length) * 100;

    const sortedCategories = [...categoryData].sort((a, b) => b.spend - a.spend);
    const totalPie = sortedCategories.reduce((s, c) => s + c.spend, 0);
    const topPie = sortedCategories.slice(0, 5).map((c) => ({ name: c.name, value: Math.round(c.spend) }));
    if (sortedCategories.length > 5) {
      const otherSpend = sortedCategories.slice(5).reduce((sum, c) => sum + c.spend, 0);
      if (otherSpend > 0) topPie.push({ name: 'Other', value: Math.round(otherSpend) });
    }

    const lastHistKey = Object.keys(histMap).sort().pop();
    const validFutKeys = Object.keys(futMap).filter((k) => !lastHistKey || k > lastHistKey).sort();
    const allMonths = Array.from(new Set([...Object.keys(histMap), ...validFutKeys])).sort();

    const mergedTrend = allMonths.map((m) => {
      const actual = histMap[m] !== undefined ? Math.round(histMap[m]) : null;
      let predicted = validFutKeys.includes(m) ? Math.round(futMap[m]) : null;
      if (m === lastHistKey && actual !== null) predicted = actual;
      return { rawKey: m, month: fmtMonthLabel(m), actual, predicted };
    });

    const cashflowArr = Object.values(cashMap)
      .sort((a, b) => a.rawKey.localeCompare(b.rawKey))
      .map((d) => ({ ...d, income: Math.round(d.income), expense: Math.round(d.expense) }));

    return {
      kpis: {
        spend30d,
        spendTrend,
        predictedNextMonth,
        catCoverage,
        pendingAnomalies: anomalies.filter((a) => a.status === 'pending').length
      },
      forecastChartData: mergedTrend,
      cashflowChartData: cashflowArr,
      pieData: topPie,
      totalPieSpend: totalPie,
    };
  }, [transactions, categoryData, forecastData, anomalies]);

  if (!kpis) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] space-y-4">
        <Activity className="w-10 h-10 text-stone-700" />
        <p className="text-stone-400 text-sm font-medium">Upload a bank statement to generate your dashboard.</p>
      </div>
    );
  }

  const statCardsData = [
    {
      id: 1,
      title: 'Total Spend (30d)',
      value: fmtINR(kpis.spend30d),
      icon: DollarSign,
      iconColor: 'text-stone-300',
      iconBg: 'bg-stone-800 border-white/5',
      badgeNode: (
        <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md border tabular-nums ${kpis.spendTrend > 0 ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'}`}>
          {kpis.spendTrend > 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {Math.abs(kpis.spendTrend).toFixed(1)}%
        </span>
      )
    },
    {
      id: 2,
      title: 'Predicted Next Month',
      value: kpis.predictedNextMonth > 0 ? fmtINR(kpis.predictedNextMonth) : 'Pending...',
      icon: TrendingUp,
      iconColor: 'text-sky-400',
      iconBg: 'bg-sky-500/10 border-sky-500/20',
    },
    {
      id: 3,
      title: 'Action Required',
      value: kpis.pendingAnomalies.toString(),
      valueSuffix: 'flags',
      icon: AlertTriangle,
      iconColor: kpis.pendingAnomalies > 0 ? 'text-rose-400' : 'text-emerald-400',
      iconBg: kpis.pendingAnomalies > 0 ? 'bg-rose-500/10 border-rose-500/20' : 'bg-emerald-500/10 border-emerald-500/20',
    },
    {
      id: 4,
      title: 'Categorized',
      value: `${kpis.catCoverage.toFixed(1)}%`,
      valueSuffix: 'cov',
      icon: Activity,
      iconColor: 'text-indigo-400',
      iconBg: 'bg-indigo-500/10 border-indigo-500/20',
    }
  ];

  const activeDatum = activeSlice !== null ? pieData[activeSlice] : pieData[0];
  const activePct = activeDatum && totalPieSpend > 0 ? ((activeDatum.value / totalPieSpend) * 100).toFixed(1) : '0.0';

  const ForecastTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-stone-950/95 backdrop-blur-md border border-white/10 px-3.5 py-2.5 rounded-xl shadow-2xl min-w-[170px]">
        <p className="text-[11px] font-medium text-stone-400 mb-2">{label}</p>
        <div className="space-y-1.5">
          {payload.filter((e) => e.value !== null && e.value !== undefined).map((entry) => (
            <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs">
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

  const CashflowTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const inc = payload.find((p) => p.dataKey === 'income')?.value || 0;
    const exp = payload.find((p) => p.dataKey === 'expense')?.value || 0;
    const net = inc - exp;
    return (
      <div className="bg-stone-950/95 backdrop-blur-md border border-white/10 px-3.5 py-2.5 rounded-xl shadow-2xl min-w-[185px]">
        <p className="text-[11px] font-medium text-stone-400 mb-2">{label}</p>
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
    <div className="space-y-6 pb-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCardsData.map((card) => (
          <StatCard key={card.id} {...card} />
        ))}
      </div>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Primary Chart Card */}
        <div className="lg:col-span-2 bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-semibold text-white tracking-tight">
                {chartMode === 'forecast' ? 'Spend Timeline' : 'Monthly Cashflow'}
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                {chartMode === 'forecast'
                  ? 'Actual spending with dashed forecast'
                  : 'Income vs. debit expenditure per month'}
              </p>
            </div>

            <div className="flex items-center bg-stone-950/70 border border-white/5 rounded-lg p-1 self-start sm:self-auto">
              {[
                { id: 'forecast', label: 'Forecast' },
                { id: 'cashflow', label: 'Cashflow' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setChartMode(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    chartMode === t.id
                      ? 'bg-stone-800 text-white border border-white/10'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-[310px] w-full min-w-0">
            <ResponsiveContainer width="100%" height={310} minWidth={0}>
              {chartMode === 'forecast' ? (
                <ComposedChart data={forecastChartData} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                  <defs>
                    <linearGradient id="ovActualGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    stroke="#57534e"
                    tick={{ fill: '#78716c', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={28}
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
                  <Tooltip content={<ForecastTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeWidth: 1, strokeDasharray: '3 3' }} />
                  <Area
                    type="monotone"
                    dataKey="actual"
                    name="Actual"
                    stroke="#6366f1"
                    strokeWidth={2.2}
                    fill="url(#ovActualGrad)"
                    dot={false}
                    activeDot={{ r: 4.5, fill: '#818cf8', stroke: '#0c0a09', strokeWidth: 2 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Forecast"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    activeDot={{ r: 4.5, fill: '#38bdf8', stroke: '#0c0a09', strokeWidth: 2 }}
                    connectNulls
                  />
                </ComposedChart>
              ) : (
                <BarChart data={cashflowChartData} margin={{ top: 8, right: 12, bottom: 4, left: 0 }} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    stroke="#57534e"
                    tick={{ fill: '#78716c', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={28}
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
                  <Tooltip content={<CashflowTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="income" name="Income" fill="#10b981" fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="expense" name="Expense" fill="#6366f1" fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Minimal inline legend */}
          <div className="flex items-center gap-5 pt-4 mt-2 border-t border-white/5 text-xs text-stone-400">
            {chartMode === 'forecast' ? (
              <>
                <span className="flex items-center gap-2">
                  <span className="w-3 h-0.5 rounded-full bg-indigo-500" /> Actual Spend
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-sky-400" /> Forecast
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/85" /> Income
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500/85" /> Expense
                </span>
              </>
            )}
          </div>
        </div>

        {/* Expense Breakdown Donut */}
        <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-white tracking-tight">Expense Breakdown</h2>
            <p className="text-xs text-stone-400 mt-0.5">Top categories by spend</p>
          </div>

          <div className="relative h-[210px] w-full flex items-center justify-center min-w-0">
            <div className="absolute text-center pointer-events-none z-10 px-4">
              <p className="text-[10px] uppercase tracking-wider font-medium text-stone-500 truncate max-w-[120px]">
                {activeDatum?.name || 'Total'}
              </p>
              <p className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                {fmtCompactINR(activeDatum?.value || 0)}
              </p>
              <p className="text-[11px] text-stone-400 font-mono tabular-nums">{activePct}%</p>
            </div>

            <ResponsiveContainer width="100%" height={210} minWidth={0}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={68}
                  outerRadius={92}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                  onMouseEnter={(_, idx) => setActiveSlice(idx)}
                  onMouseLeave={() => setActiveSlice(null)}
                >
                  {pieData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      fillOpacity={activeSlice === null || activeSlice === idx ? 1 : 0.3}
                      className="transition-opacity duration-200 cursor-pointer outline-none"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Synced Legend List */}
          <div className="mt-4 pt-3 border-t border-white/5 space-y-2">
            {pieData.map((entry, idx) => {
              const pct = totalPieSpend > 0 ? ((entry.value / totalPieSpend) * 100).toFixed(1) : '0.0';
              const isHighlighted = activeSlice === idx;
              return (
                <div
                  key={entry.name}
                  onMouseEnter={() => setActiveSlice(idx)}
                  onMouseLeave={() => setActiveSlice(null)}
                  className={`flex items-center justify-between text-xs px-2 py-1 rounded-lg transition-colors cursor-default ${
                    isHighlighted ? 'bg-white/5' : ''
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="text-stone-300 truncate">{entry.name}</span>
                  </span>
                  <span className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                    <span className="text-stone-500 text-[11px]">{pct}%</span>
                    <span className="text-stone-200 font-medium">{fmtCompactINR(entry.value)}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
