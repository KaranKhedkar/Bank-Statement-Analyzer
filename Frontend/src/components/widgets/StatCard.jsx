import React from "react";

export default function StatCard({
  title,
  value,
  valueSuffix,
  badgeNode,
}) {
  return (
    <div className="bg-stone-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 hover:border-white/10 transition-colors flex flex-col justify-between">
      <div className="flex items-center justify-between gap-3 mb-2">
        <h3 className="text-stone-400 text-xs font-medium uppercase tracking-wider">
          {title}
        </h3>
        {badgeNode && <div className="shrink-0">{badgeNode}</div>}
      </div>

      <p className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-mono tabular-nums">
        {value}
        {valueSuffix && (
          <span className="text-xs font-sans font-normal text-stone-500 ml-1.5">
            {valueSuffix}
          </span>
        )}
      </p>
    </div>
  );
}
