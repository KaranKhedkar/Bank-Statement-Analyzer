import React, { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../store/useAppStore';
import { fetchAllTransactions } from '../lib/api';

// Distinct 7-color palette for Top 6 + Other (zero repeating slices)
const DONUT_COLORS = [
  '#6366f1', // Indigo
  '#38bdf8', // Sky
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#f43f5e', // Rose
  '#06b6d4', // Cyan
  '#64748b', // Slate (Other)
];

const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const fmtCompactINR = (val) => {
  const n = Number(val || 0);
  if (n >= 100000) return `₹${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return `₹${n.toFixed(0)}`;
};

export default function Categories() {
  const { categoryData, setTransactions } = useAppStore();
  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [activeKey, setActiveKey] = useState(null);

  useEffect(() => {
    const fetchExistingData = async () => {
      if (categoryData && categoryData.length > 0) return;
      if (hasFetched) return;

      setIsLoading(true);
      try {
        const data = await fetchAllTransactions(false);
        if (data) setTransactions(data);
      } catch (err) {
        console.error('Failed to fetch data on refresh:', err);
      } finally {
        setIsLoading(false);
        setHasFetched(true);
      }
    };

    fetchExistingData();
  }, [categoryData, setTransactions, hasFetched]);

  const { sorted, donutData, colorByName, totalSpend, maxSpend } = useMemo(() => {
    const list = [...categoryData].sort((a, b) => b.spend - a.spend);
    const total = list.reduce((acc, c) => acc + c.spend, 0);
    const max = list.length > 0 ? list[0].spend : 0;

    const colors = {};
    list.slice(0, 6).forEach((c, i) => {
      colors[c.name] = DONUT_COLORS[i];
    });
    list.slice(6).forEach((c) => {
      colors[c.name] = DONUT_COLORS[6];
    });

    const donut = list.slice(0, 6).map((c) => ({
      key: c.name,
      name: c.name,
      value: Math.round(c.spend),
    }));
    if (list.length > 6) {
      const rest = list.slice(6).reduce((s, c) => s + c.spend, 0);
      if (rest > 0) donut.push({ key: '__other__', name: 'Other Categories', value: Math.round(rest) });
    }

    return { sorted: list, donutData: donut, colorByName: colors, totalSpend: total, maxSpend: max };
  }, [categoryData]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-3">
        <Loader2 className="w-7 h-7 text-indigo-400 animate-spin" />
        <p className="text-stone-400 text-sm">Loading categories...</p>
      </div>
    );
  }

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-stone-900/30 rounded-2xl border border-white/5">
        <p className="text-stone-400 text-sm">No transaction data found. Upload a statement to view categories.</p>
      </div>
    );
  }

  const activeCategory = activeKey
    ? sorted.find((c) => c.name === activeKey) ||
      (activeKey === '__other__'
        ? { name: 'Other Categories', spend: donutData.find((d) => d.key === '__other__')?.value || 0 }
        : null)
    : null;
  const centerLabel = activeCategory ? activeCategory.name : 'Total Spend';
  const centerValue = activeCategory ? activeCategory.spend : totalSpend;
  const centerPct = activeCategory && totalSpend > 0
    ? `${((activeCategory.spend / totalSpend) * 100).toFixed(1)}% share`
    : `${sorted.length} active categories`;

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Categories</h1>
        <p className="text-stone-400 mt-1 text-sm">
          Spending breakdown across {sorted.length} active categories.
        </p>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 6 + Other Interactive Donut */}
        <div className="lg:col-span-1 bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-white tracking-tight">Spend Share</h2>
            <p className="text-xs text-stone-400 mt-0.5">Top 6 categories + remaining</p>
          </div>

          <div className="relative h-[250px] w-full flex items-center justify-center min-w-0">
            <div className="absolute text-center pointer-events-none z-10 px-4">
              <p className="text-[10px] uppercase tracking-wider font-medium text-stone-500 truncate max-w-[130px]">
                {centerLabel}
              </p>
              <p className="text-2xl font-bold text-white font-mono tabular-nums mt-0.5">
                {fmtCompactINR(centerValue)}
              </p>
              <p className="text-[11px] text-stone-400 mt-0.5 tabular-nums">{centerPct}</p>
            </div>

            <ResponsiveContainer width="100%" height={250} minWidth={0}>
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={78}
                  outerRadius={106}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                  onMouseEnter={(_, idx) => setActiveKey(donutData[idx]?.key || null)}
                  onMouseLeave={() => setActiveKey(null)}
                >
                  {donutData.map((entry, idx) => {
                    const isActive =
                      activeKey === null ||
                      activeKey === entry.key ||
                      (entry.key === '__other__' && sorted.slice(6).some((c) => c.name === activeKey));
                    return (
                      <Cell
                        key={entry.key}
                        fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        fillOpacity={isActive ? 1 : 0.25}
                        className="transition-opacity duration-200 cursor-pointer outline-none"
                      />
                    );
                  })}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-white/5 space-y-1.5">
            {donutData.map((d, idx) => {
              const pct = totalSpend > 0 ? ((d.value / totalSpend) * 100).toFixed(1) : '0.0';
              return (
                <div
                  key={d.key}
                  onMouseEnter={() => setActiveKey(d.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  className={`flex items-center justify-between text-xs px-2 py-1 rounded-lg transition-colors cursor-default ${
                    activeKey === d.key ? 'bg-white/5' : ''
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: DONUT_COLORS[idx] }} />
                    <span className="text-stone-300 truncate">{d.name}</span>
                  </span>
                  <span className="font-mono tabular-nums text-stone-400">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Full Category Bar List */}
        <div className="lg:col-span-2 bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 flex flex-col">
          <div className="mb-5 pb-4 border-b border-white/5 flex items-baseline justify-between">
            <div>
              <h2 className="text-base font-semibold text-white tracking-tight">Category Breakdown</h2>
              <p className="text-xs text-stone-400 mt-0.5">All debit categories sorted by total spend</p>
            </div>
            <span className="text-xs font-mono text-stone-400 tabular-nums">
              Total {fmtINR(totalSpend)}
            </span>
          </div>

          <div className="space-y-3.5 max-h-[430px] overflow-y-auto pr-2">
            {sorted.map((cat) => {
              const widthPct = maxSpend > 0 ? (cat.spend / maxSpend) * 100 : 0;
              const sharePct = totalSpend > 0 ? ((cat.spend / totalSpend) * 100).toFixed(1) : '0.0';
              const color = colorByName[cat.name] || DONUT_COLORS[6];
              const dimmed = activeKey !== null && activeKey !== cat.name && !(activeKey === '__other__' && sorted.slice(6).includes(cat));

              return (
                <div
                  key={cat.name}
                  onMouseEnter={() => setActiveKey(cat.name)}
                  onMouseLeave={() => setActiveKey(null)}
                  className={`p-2.5 -mx-2.5 rounded-xl transition-all cursor-default ${
                    activeKey === cat.name ? 'bg-white/[0.04]' : ''
                  } ${dimmed ? 'opacity-45' : 'opacity-100'}`}
                >
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <span className="text-sm font-medium text-stone-200 truncate">{cat.name}</span>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
                      <span className="text-xs text-stone-500 hidden sm:inline w-16 text-right">
                        {cat.count} txns
                      </span>
                      <span className="text-xs text-stone-400 w-12 text-right">{sharePct}%</span>
                      <span className="text-sm font-semibold text-stone-100 w-24 text-right">
                        {fmtINR(cat.spend)}
                      </span>
                    </div>
                  </div>

                  <div className="h-1.5 w-full bg-stone-950 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${widthPct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
