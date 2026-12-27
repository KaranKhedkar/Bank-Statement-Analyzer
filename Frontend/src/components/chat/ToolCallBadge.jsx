import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Search, TrendingUp, AlertTriangle, Cpu, Sliders, RefreshCw, BarChart3 } from 'lucide-react';

const getToolIcon = (name) => {
  switch (name) {
    case 'get_spending_summary':
      return <BarChart3 size={12} className="text-indigo-400" />;
    case 'search_transactions':
      return <Search size={12} className="text-sky-400" />;
    case 'compare_periods':
      return <RefreshCw size={12} className="text-emerald-400" />;
    case 'get_anomalies_analysis':
      return <AlertTriangle size={12} className="text-rose-400" />;
    case 'get_forecast_data':
      return <TrendingUp size={12} className="text-sky-400" />;
    case 'simulate_what_if':
      return <Sliders size={12} className="text-indigo-400" />;
    default:
      return <Cpu size={12} className="text-stone-400" />;
  }
};

const formatToolLabel = (name) => name.replace(/_/g, ' ');

export default function ToolCallBadge({ toolCalls }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!toolCalls || toolCalls.length === 0) return null;

  return (
    <div className="mb-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1 bg-stone-950/70 hover:bg-stone-950 border border-white/5 hover:border-white/10 rounded-lg text-[11px] text-stone-400 transition-colors cursor-pointer"
      >
        <span className="font-mono text-stone-300">
          {toolCalls.length} {toolCalls.length === 1 ? 'query' : 'queries'}
        </span>
        <div className="flex items-center gap-1">
          {toolCalls.map((tc, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-stone-900 rounded text-[10px] text-stone-400 border border-white/5"
              title={tc.name}
            >
              {getToolIcon(tc.name)}
              <span className="truncate max-w-[110px]">{formatToolLabel(tc.name)}</span>
            </span>
          ))}
        </div>
        {isOpen ? <ChevronDown size={12} className="text-stone-500" /> : <ChevronRight size={12} className="text-stone-500" />}
      </button>

      {isOpen && (
        <div className="mt-2 space-y-1.5 pl-3 border-l border-white/10 text-[11px] font-mono">
          {toolCalls.map((tc, idx) => (
            <div key={idx} className="p-2.5 bg-stone-950/70 rounded-xl border border-white/5 space-y-1">
              <div className="flex items-center justify-between text-stone-200 font-medium">
                <span className="flex items-center gap-1.5">
                  {getToolIcon(tc.name)}
                  {tc.name}
                </span>
                <span className="text-[10px] text-stone-500">done</span>
              </div>

              {tc.args && Object.keys(tc.args).length > 0 && (
                <div className="text-stone-400 break-all">
                  <span className="text-stone-500">args: </span>
                  <code className="text-stone-300">{JSON.stringify(tc.args)}</code>
                </div>
              )}

              {tc.result_summary && (
                <div className="text-stone-400">
                  <span className="text-stone-500">result: </span>
                  <span className="text-stone-300">{tc.result_summary}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
