import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from 'lucide-react';
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { useAppStore } from '../store/useAppStore';

const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const fmtCompactINR = (val) => {
  const n = Number(val || 0);
  if (n >= 100000) return `₹${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return `₹${n.toFixed(0)}`;
};

export default function Forecast() {
  const [timeframe, setTimeframe] = useState('all');
  const { transactions, forecastData, fetchForecast, isForecastLoading } = useAppStore();
  const hasFetched = useRef(false);

  useEffect(() => {
    if (transactions.length > 0 && !hasFetched.current && Object.keys(forecastData).length === 0) {
      hasFetched.current = true;
      fetchForecast('all');
    }
  }, [transactions.length, forecastData, fetchForecast]);

  const { chartData, kpis, drivers } = useMemo(() => {
    if (!transactions.length || !forecastData || Object.keys(forecastData).length === 0) {
      return { chartData: [], kpis: {}, drivers: [] };
    }

    const debitDates = transactions
      .filter((tx) => tx.type === 'debit' && tx.date)
      .map((tx) => new Date(tx.date).getTime())
      .filter((t) => !Number.isNaN(t));
    const anchorMs = debitDates.length > 0 ? Math.max(...debitDates) : Date.now();
    const lookbackDays = timeframe === '30d' ? 30 : timeframe === '90d' ? 90 : Infinity;
    const cutoffDate = lookbackDays === Infinity ? null : new Date(anchorMs - lookbackDays * 24 * 60 * 60 * 1000);
    const horizonMonths = timeframe === '30d' ? 1 : timeframe === '90d' ? 3 : 6;

    const fullHistMap = {};
    const histMap = {};
    transactions.forEach((tx) => {
      if (tx.type !== 'debit') return;
      const date = new Date(tx.date);
      if (Number.isNaN(date.getTime())) return;
      const mKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const amt = Number(tx.amount) || 0;
      fullHistMap[mKey] = (fullHistMap[mKey] || 0) + amt;
      if (cutoffDate && date < cutoffDate) return;
      histMap[mKey] = (histMap[mKey] || 0) + amt;
    });

    const futMap = {};
    Object.values(forecastData).forEach((predictions) => {
      if (!Array.isArray(predictions)) return;
      predictions.slice(0, horizonMonths).forEach((p) => {
        const mKey = p.month.substring(0, 7);
        if (!futMap[mKey]) futMap[mKey] = { predicted: 0, lower: 0, upper: 0 };
        futMap[mKey].predicted += p.predicted_amount || 0;
        futMap[mKey].lower += p.lower_bound || 0;
        futMap[mKey].upper += p.upper_bound || 0;
      });
    });

    const sortedHistKeys = Object.keys(fullHistMap).sort();
    const lastHistKey = sortedHistKeys[sortedHistKeys.length - 1];
    const validFutKeys = Object.keys(futMap).filter((k) => !lastHistKey || k > lastHistKey).sort();
    const allKeys = Array.from(new Set([...Object.keys(histMap), ...validFutKeys])).sort();

    const combined = allKeys.map((key) => {
      const date = new Date(`${key}-02`);
      const label = `${date.toLocaleString('default', { month: 'short' })} '${date.getFullYear().toString().slice(-2)}`;
      const actual = histMap[key] ?? null;
      let predicted = validFutKeys.includes(key) ? futMap[key]?.predicted ?? null : null;
      let range = validFutKeys.includes(key) && futMap[key]
        ? [Math.round(futMap[key].lower), Math.round(futMap[key].upper)]
        : null;

      if (key === lastHistKey && actual !== null) {
        predicted = actual;
        range = [Math.round(actual), Math.round(actual)];
      }

      return {
        month: label,
        actual: actual !== null ? Math.round(actual) : null,
        predicted: predicted !== null ? Math.round(predicted) : null,
        range,
        rawKey: key,
      };
    });

    const sortedFutKeys = validFutKeys.length ? validFutKeys : Object.keys(futMap).sort();
    const totalProjected = sortedFutKeys.reduce((sum, k) => sum + (futMap[k]?.predicted || 0), 0);
    const compareKeys = sortedHistKeys.slice(-Math.max(1, sortedFutKeys.length));
    const compareActual = compareKeys.reduce((sum, k) => sum + (fullHistMap[k] || 0), 0);
    const periodTrend = compareActual ? ((totalProjected - compareActual) / compareActual) * 100 : 0;

    const modelNames = {
      seasonal_naive: 'Seasonal Naive',
      hurdle_intermittent: 'Hurdle',
      prophet_full: 'Prophet',
      prophet_basic: 'Prophet Flat',
      weighted_avg: 'Weighted Avg',
    };
    const usedModels = Array.from(
      new Set(Object.values(forecastData).map((preds) => preds?.[0]?.model).filter(Boolean))
    );
    const activeEngine =
      usedModels.length === 1
        ? modelNames[usedModels[0]] || usedModels[0]
        : usedModels.length > 1
        ? 'Adaptive'
        : '—';

    const driverList = Object.entries(forecastData)
      .map(([category, preds]) => {
        if (!preds || preds.length === 0) return null;
        const slice = preds.slice(0, horizonMonths);
        const proj = slice.reduce((s, p) => s + (p.predicted_amount || 0), 0);
        const avgTotal = (preds[0].hist_avg || 1) * slice.length;
        const trendPct = ((proj - avgTotal) / avgTotal) * 100;
        const perMo = proj / slice.length;

        return {
          category,
          model: modelNames[preds[0].model] || preds[0].model || '—',
          trend: `${trendPct > 0 ? '+' : ''}${trendPct.toFixed(1)}%`,
          amount: fmtINR(proj),
          direction: trendPct > 0 ? 'up' : 'down',
          impact: perMo > 10000 ? 'High' : perMo > 4000 ? 'Medium' : 'Low',
          rawAmount: proj,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.rawAmount - a.rawAmount);

    const horizonLabel = timeframe === '30d' ? 'Next 1 Mo' : timeframe === '90d' ? 'Next 3 Mo' : 'Next 6 Mo';
    const trendLabel = timeframe === '30d' ? 'Trajectory (MoM)' : timeframe === '90d' ? 'vs. Previous 3m' : 'vs. Previous 6m';

    return {
      chartData: combined,
      kpis: {
        projected: totalProjected,
        trend: periodTrend,
        horizonLabel,
        trendLabel,
        engine: activeEngine,
        lastHistMonth: combined.find((d) => d.rawKey === lastHistKey)?.month,
      },
      drivers: driverList,
    };
  }, [transactions, forecastData, timeframe]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const row = payload[0]?.payload;
    if (!row) return null;
    const hasForecast = row.predicted !== null && row.actual === null;
    return (
      <div className="bg-stone-950/95 backdrop-blur-md border border-white/10 px-3.5 py-2.5 rounded-xl shadow-2xl min-w-[185px]">
        <p className="text-[11px] font-medium text-stone-400 mb-2">{label}</p>
        <div className="space-y-1.5 text-xs">
          {row.actual !== null && (
            <div className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-stone-300">
                <span className="w-2 h-2 rounded-full bg-indigo-500" /> Actual
              </span>
              <span className="font-mono font-semibold text-white tabular-nums">{fmtINR(row.actual)}</span>
            </div>
          )}
          {row.predicted !== null && (hasForecast || row.actual === null) && (
            <div className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-stone-300">
                <span className="w-2 h-2 rounded-full bg-sky-400" /> Forecast
              </span>
              <span className="font-mono font-semibold text-sky-300 tabular-nums">{fmtINR(row.predicted)}</span>
            </div>
          )}
          {hasForecast && row.range && (
            <div className="pt-1.5 mt-1 border-t border-white/10 flex items-center justify-between gap-4 text-[11px]">
              <span className="text-stone-500">Range</span>
              <span className="font-mono text-stone-300 tabular-nums">
                {fmtCompactINR(row.range[0])} – {fmtCompactINR(row.range[1])}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (isForecastLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-3">
        <Loader2 className="w-7 h-7 text-indigo-400 animate-spin" />
        <p className="text-stone-400 text-sm">Generating forecast...</p>
      </div>
    );
  }

  if (!chartData.length) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-3">
        <Activity className="w-8 h-8 text-stone-600" />
        <p className="text-stone-400 text-sm">No data available for this timeframe.</p>
      </div>
    );
  }

  const impactStyles = {
    High: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    Medium: 'text-amber-300 bg-amber-500/10 border-amber-500/20',
    Low: 'text-stone-400 bg-stone-800 border-white/5',
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Forecast</h1>
          <p className="text-stone-400 mt-1 text-sm">Adaptive monthly expenditure forecast</p>
        </div>

        <div className="flex items-center bg-stone-900 border border-white/10 rounded-lg p-1">
          {['30d', '90d', 'all'].map((period) => (
            <button
              key={period}
              onClick={() => setTimeframe(period)}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer uppercase ${
                timeframe === period ? 'bg-stone-800 text-white border border-white/10' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              {period}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        <div className="bg-stone-900/50 p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">Projected Spend ({kpis.horizonLabel})</h3>
          <p className="text-3xl font-bold text-white font-mono tabular-nums mt-2">{fmtINR(kpis.projected)}</p>
        </div>
        <div className="bg-stone-900/50 p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">{kpis.trendLabel}</h3>
          <p className={`text-2xl font-bold font-mono tabular-nums mt-2 flex items-center gap-1 ${kpis.trend > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {kpis.trend > 0 ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
            {Math.abs(kpis.trend).toFixed(1)}%
          </p>
        </div>
        <div className="bg-stone-900/50 p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
          <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">Active Engine</h3>
          <p className="text-2xl font-bold text-white mt-2">{kpis.engine || '—'}</p>
        </div>
      </div>

      {/* Main Forecast Chart */}
      <div className="bg-stone-900/50 p-6 rounded-2xl border border-white/5">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white tracking-tight">Expenditure Projection</h2>
            <p className="text-xs text-stone-400 mt-0.5">Actual spending history with forecast and typical range</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-stone-400">
            <span className="flex items-center gap-2">
              <span className="w-3 h-0.5 rounded-full bg-indigo-500" /> Actual
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-sky-400" /> Forecast
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-400/20 border border-sky-400/30" /> Range
            </span>
          </div>
        </div>

        <div className="w-full min-h-[380px] min-w-0">
          <ResponsiveContainer width="100%" height={380} minWidth={0}>
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, bottom: 4, left: 0 }}>
              <defs>
                <linearGradient id="fcActualGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey="month"
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
                dy={8}
              />
              <YAxis
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={fmtCompactINR}
                width={56}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeDasharray: '3 3' }} />
              {kpis.lastHistMonth && (
                <ReferenceLine
                  x={kpis.lastHistMonth}
                  stroke="rgba(255,255,255,0.18)"
                  strokeDasharray="3 3"
                  label={{ value: 'Forecast', position: 'insideTopRight', fill: '#a8a29e', fontSize: 10 }}
                />
              )}
              <Area type="monotone" dataKey="range" fill="#38bdf8" fillOpacity={0.1} stroke="none" connectNulls />
              <Area
                type="monotone"
                dataKey="actual"
                stroke="#6366f1"
                strokeWidth={2.3}
                fill="url(#fcActualGrad)"
                dot={false}
                activeDot={{ r: 4.5, fill: '#818cf8', stroke: '#0c0a09', strokeWidth: 2 }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="predicted"
                stroke="#38bdf8"
                strokeWidth={2.2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={{ r: 4.5, fill: '#38bdf8', stroke: '#0c0a09', strokeWidth: 2 }}
                connectNulls
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Forecast Drivers Table */}
      <div className="bg-stone-900/50 rounded-2xl border border-white/5 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Forecast Drivers</h2>
          <span className="text-xs font-mono text-stone-500">{kpis.horizonLabel}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-stone-500 text-[10px] font-semibold uppercase tracking-wider bg-stone-950/40">
              <tr>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Model</th>
                <th className="px-6 py-3.5 text-right">Projected</th>
                <th className="px-6 py-3.5 text-right">vs. Avg</th>
                <th className="px-6 py-3.5 text-right">Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {drivers.map((item) => (
                <tr key={item.category} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-3.5 text-stone-200 font-medium text-xs">{item.category}</td>
                  <td className="px-6 py-3.5 text-stone-500 font-mono text-[11px]">{item.model}</td>
                  <td className="px-6 py-3.5 text-stone-200 font-mono tabular-nums text-right text-xs">{item.amount}</td>
                  <td className={`px-6 py-3.5 text-right font-mono tabular-nums text-xs ${item.direction === 'up' ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {item.trend}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md border ${impactStyles[item.impact]}`}>
                      {item.impact}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
