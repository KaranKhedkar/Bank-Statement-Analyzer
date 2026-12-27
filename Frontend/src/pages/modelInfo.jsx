import React from "react";
import { Network, Activity, ShieldAlert } from "lucide-react";

const models = [
  {
    icon: Network,
    iconColor: "text-indigo-400",
    iconBg: "bg-indigo-500/10 border-indigo-500/20",
    title: "Transaction Categorization",
    subtitle: "Rules + FastEmbed + Groq Fallback",
    metrics: [
      { label: "End-to-End Accuracy", value: "94.39%" },
      { label: "Weighted F1 (18-cat)", value: "0.9366" },
      { label: "Local CPU Coverage", value: "99.49%" },
      { label: "Local Merchants F1", value: "0.9740" },
    ],
  },
  {
    icon: Activity,
    iconColor: "text-sky-400",
    iconBg: "bg-sky-500/10 border-sky-500/20",
    title: "Expense Forecasting",
    subtitle: "Seasonal Naive / Hurdle / Prophet",
    metrics: [
      { label: "Total WAPE (12–23m)", value: "40.70%" },
      { label: "Total MAE", value: "₹15,343" },
      { label: "Horizon", value: "6 Months" },
      { label: "Seasonal Naive Latency", value: "1.50 ms" },
    ],
  },
  {
    icon: ShieldAlert,
    iconColor: "text-rose-400",
    iconBg: "bg-rose-500/10 border-rose-500/20",
    title: "Anomaly Detection",
    subtitle: "Isolation Forest (pos_cat_robust_z)",
    metrics: [
      { label: "F1 (10-seed VAL)", value: "0.7382 ± 0.017" },
      { label: "PR-AUC (seed=42)", value: "0.6120" },
      { label: "ROC-AUC (seed=42)", value: "0.9839" },
      { label: "Avg Latency (696 txns)", value: "298 ms" },
    ],
  },
];

export default function ModelInfo() {
  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Model Benchmarks</h1>
        <p className="text-stone-400 mt-1 text-sm">
          Verified offline evaluation results across 981 SBI statement transactions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {models.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.title}
              className="bg-stone-900/50 backdrop-blur-md rounded-2xl border border-white/5 flex flex-col"
            >
              <div className="p-6 border-b border-white/5">
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center mb-4 ${m.iconBg}`}
                >
                  <Icon size={17} className={m.iconColor} />
                </div>
                <h2 className="text-base font-semibold text-white tracking-tight">{m.title}</h2>
                <p className="text-xs text-stone-500 font-mono mt-1">{m.subtitle}</p>
              </div>

              <div className="p-6 flex flex-col gap-3.5 flex-1">
                {m.metrics.map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="text-xs text-stone-400">{row.label}</span>
                    <span className="text-sm font-mono font-semibold text-stone-200 tabular-nums">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
