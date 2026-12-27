import React from 'react';
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

// Cohesive dark-fintech palette matching Overview, Categories & Forecast
const CHART_COLORS = [
  '#6366f1', // Indigo
  '#38bdf8', // Sky
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#f43f5e', // Rose
  '#06b6d4', // Cyan
  '#64748b', // Slate
];

const fmtINR = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '₹0';
  return `₹${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

const fmtCompactINR = (val) => {
  const n = Number(val || 0);
  const abs = Math.abs(n);
  if (abs >= 100000) return `₹${(n / 100000).toFixed(abs >= 1000000 ? 0 : 1)}L`;
  if (abs >= 1000) return `₹${(n / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return `₹${n.toFixed(0)}`;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-stone-950/95 backdrop-blur-md border border-white/10 px-3.5 py-2.5 rounded-xl shadow-2xl min-w-[160px]">
      {label && <p className="text-[11px] font-medium text-stone-400 mb-2">{label}</p>}
      <div className="space-y-1.5 text-xs">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-stone-300 capitalize">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || entry.fill }}
              />
              {entry.name}
            </span>
            <span className="text-white font-mono font-semibold tabular-nums">{fmtINR(entry.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function DynamicChartRenderer({ chart }) {
  if (!chart || !chart.data || chart.data.length === 0) return null;

  const {
    type = 'bar',
    title,
    data,
    xKey = 'name',
    yKeys = [{ key: 'value', name: 'Amount', color: '#6366f1' }],
  } = chart;

  return (
    <div className="my-3 p-4 bg-stone-950/70 border border-white/5 rounded-2xl">
      {title && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h4 className="text-xs font-semibold text-stone-200 tracking-tight">{title}</h4>
          <span className="text-[10px] text-stone-500 font-mono uppercase">{type}</span>
        </div>
      )}

      <div className="w-full h-56 min-h-[220px] min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {type === 'pie' ? (
            <PieChart>
              <Tooltip content={<CustomTooltip />} />
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={76}
                paddingAngle={2}
                dataKey={yKeys[0]?.key || 'value'}
                nameKey={xKey}
                stroke="none"
              >
                {data.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', color: '#a8a29e', paddingTop: '6px' }} />
            </PieChart>
          ) : type === 'line' ? (
            <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey={xKey}
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={fmtCompactINR}
                width={52}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeDasharray: '3 3' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', color: '#a8a29e' }} />
              {yKeys.map((yk, idx) => (
                <Line
                  key={yk.key}
                  type="monotone"
                  dataKey={yk.key}
                  name={yk.name || yk.key}
                  stroke={yk.color || CHART_COLORS[idx % CHART_COLORS.length]}
                  strokeWidth={2.2}
                  dot={false}
                  activeDot={{ r: 4, stroke: '#0c0a09', strokeWidth: 2 }}
                />
              ))}
            </LineChart>
          ) : type === 'area' ? (
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="copilotAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey={xKey}
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={fmtCompactINR}
                width={52}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeDasharray: '3 3' }} />
              <Area
                type="monotone"
                dataKey={yKeys[0]?.key || 'value'}
                name={yKeys[0]?.name || 'Amount'}
                stroke="#6366f1"
                strokeWidth={2.2}
                fill="url(#copilotAreaGrad)"
                dot={false}
                activeDot={{ r: 4, fill: '#818cf8', stroke: '#0c0a09', strokeWidth: 2 }}
              />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey={xKey}
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={20}
              />
              <YAxis
                stroke="#57534e"
                tick={{ fill: '#78716c', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={fmtCompactINR}
                width={52}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', color: '#a8a29e' }} />
              {yKeys.map((yk, idx) => (
                <Bar
                  key={yk.key}
                  dataKey={yk.key}
                  name={yk.name || yk.key}
                  fill={yk.color || CHART_COLORS[idx % CHART_COLORS.length]}
                  fillOpacity={0.85}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
