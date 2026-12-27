import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  PieChart,
  TrendingUp,
  ShieldAlert,
  UploadCloud,
  LayoutDashboard,
  MessageSquare,
} from "lucide-react";
import Logo from "../components/ui/Logo";

const features = [
  {
    icon: PieChart,
    iconColor: "text-indigo-400",
    iconBg: "bg-indigo-500/10 border-indigo-500/20",
    title: "Smart Categorization",
    description:
      "Automatically cleans messy bank and UPI narrations into structured spending categories.",
  },
  {
    icon: TrendingUp,
    iconColor: "text-teal-400",
    iconBg: "bg-teal-500/10 border-teal-500/20",
    title: "Expense Forecasting",
    description:
      "Projects upcoming monthly spending with practical ranges to help you plan ahead.",
  },
  {
    icon: ShieldAlert,
    iconColor: "text-rose-400",
    iconBg: "bg-rose-500/10 border-rose-500/20",
    title: "Anomaly Alerts",
    description:
      "Flags unusually large or out-of-pattern transactions with clear explanations to review.",
  },
  {
    icon: MessageSquare,
    iconColor: "text-indigo-400",
    iconBg: "bg-indigo-500/10 border-indigo-500/20",
    title: "AI Financial Copilot",
    description:
      "Ask questions about your spending, compare months, and run savings what-if scenarios.",
  },
];

const steps = [
  {
    icon: UploadCloud,
    step: "01",
    title: "Upload statement",
    description: "Drop a PDF or CSV bank statement securely.",
  },
  {
    icon: LayoutDashboard,
    step: "02",
    title: "Explore dashboard",
    description: "Review categories, trends, forecasts, and flagged spends.",
  },
  {
    icon: MessageSquare,
    step: "03",
    title: "Ask Copilot",
    description: "Get exact answers and charts directly from your data.",
  },
];

export default function Homepage() {
  return (
    <div className="min-h-screen bg-stone-950 text-stone-300 font-sans selection:bg-indigo-500/30 selection:text-indigo-200 flex flex-col relative overflow-x-hidden">
      {/* Subtle Grid & Ambient Glow (matches Auth page) */}
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,#000_65%,transparent_110%)] pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[36rem] h-[20rem] bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none" />

      {/* ── Navbar ── */}
      <nav className="relative z-20 border-b border-white/5 bg-stone-950/60 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="cursor-pointer">
            <Logo size={32} showText={true} />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/auth"
              className="text-xs font-medium text-stone-400 hover:text-stone-200 px-3 py-1.5 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/dashboard/overview"
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-xl border border-indigo-500/40 transition-colors"
            >
              <span>Dashboard</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Main Content ── */}
      <main className="relative z-10 flex-1 max-w-5xl mx-auto w-full px-6">
        {/* Hero */}
        <section className="py-24 sm:py-28 text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12] max-w-2xl mx-auto">
            Make sense of your{" "}
            <span className="text-indigo-400">bank statements</span>
          </h1>
          <p className="mt-5 text-sm sm:text-base text-stone-400 max-w-lg mx-auto leading-relaxed">
            Upload a PDF or CSV statement to categorize transactions, spot unusual spending, forecast upcoming months, and chat with your financial data.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/auth"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-6 py-3 rounded-xl border border-indigo-500/40 transition-colors"
            >
              <span>Get Started</span>
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/dashboard/overview"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-stone-900/70 hover:bg-stone-800/80 text-stone-300 hover:text-white text-sm font-medium px-6 py-3 rounded-xl border border-white/10 transition-colors"
            >
              <span>Open Dashboard</span>
            </Link>
          </div>
        </section>

        {/* Features */}
        <section className="pb-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-stone-900/50 backdrop-blur-md border border-white/5 rounded-2xl p-5 space-y-3"
                >
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center ${item.iconBg}`}
                  >
                    <Icon size={17} className={item.iconColor} />
                  </div>
                  <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                  <p className="text-xs text-stone-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section className="pb-24 pt-12 border-t border-white/5">
          <h2 className="text-center text-xs font-semibold text-stone-500 uppercase tracking-widest mb-10">
            How it works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.step} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-stone-900/70 border border-white/5 flex items-center justify-center shrink-0">
                    <Icon size={16} className="text-stone-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      <span className="text-stone-500 font-mono text-xs mr-1.5">{s.step}</span>
                      {s.title}
                    </p>
                    <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                      {s.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t border-white/5 bg-stone-950/60 py-6">
        <div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span className="font-medium text-stone-400">FinSight</span>
          <div className="flex items-center gap-5">
            <Link to="/auth" className="hover:text-stone-300 transition-colors">
              Sign In
            </Link>
            <Link to="/dashboard/overview" className="hover:text-stone-300 transition-colors">
              Dashboard
            </Link>
            <a
              href="https://github.com/KaranKhedkar/Bank-Statement-Analyzer"
              target="_blank"
              rel="noreferrer"
              className="hover:text-stone-300 transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
