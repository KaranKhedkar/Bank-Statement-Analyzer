import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  UploadCloud,
  ReceiptText,
  TrendingUp,
  ShieldAlert,
  LogOut,
  Settings,
  MessageSquare,
  PieChart
} from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import Logo from "../ui/Logo";

export default function Sidebar() {
  const navigate = useNavigate();
  const { logout } = useAppStore();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const navItems = [
    { path: "/dashboard/overview", label: "Overview", icon: LayoutDashboard },
    { path: "/dashboard/copilot", label: "AI Copilot", icon: MessageSquare },
    { path: "/dashboard/upload", label: "Upload Data", icon: UploadCloud },
    { path: "/dashboard/transactions", label: "Transactions", icon: ReceiptText },
    { path: "/dashboard/categories", label: "Categories", icon: PieChart },
    { path: "/dashboard/forecast", label: "Forecast", icon: TrendingUp },
    { path: "/dashboard/anomalies", label: "Anomalies", icon: ShieldAlert },
  ];

  return (
    <aside className="w-60 h-screen bg-stone-950/70 backdrop-blur-xl border-r border-white/5 flex flex-col font-sans shrink-0 relative z-20">
      {/* Brand */}
      <div className="h-16 flex items-center px-5 border-b border-white/5">
        <Link to="/dashboard/overview" className="cursor-pointer">
          <Logo size={28} showText={true} />
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
        <p className="px-3 mb-3 text-[10px] font-semibold tracking-widest text-stone-500 uppercase">
          Workspace
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `
                w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors border
                ${
                  isActive
                    ? "bg-white/[0.06] text-white border-white/10"
                    : "text-stone-400 border-transparent hover:bg-white/[0.03] hover:text-stone-200"
                }
              `}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={16}
                    className={isActive ? "text-indigo-400" : "text-stone-500"}
                    strokeWidth={isActive ? 2.1 : 1.8}
                  />
                  <span className="flex-1 text-left">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-white/5">
        <div className="flex items-center gap-1.5">
          <button
            className="flex-1 flex items-center justify-center py-2 text-stone-400 hover:bg-white/[0.04] hover:text-stone-200 rounded-lg transition-colors border border-transparent hover:border-white/5 cursor-pointer"
            title="Settings"
          >
            <Settings size={15} />
          </button>

          <button
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center py-2 text-stone-400 hover:bg-rose-500/10 hover:text-rose-400 rounded-lg transition-colors border border-transparent hover:border-rose-500/20 cursor-pointer"
            title="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
