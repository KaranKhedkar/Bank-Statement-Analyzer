import React from 'react';
import { useLocation } from 'react-router-dom';

export default function Header() {
  const location = useLocation();

  const pageTitles = {
    '/dashboard/overview': 'Overview',
    '/dashboard/upload': 'Upload Data',
    '/dashboard/transactions': 'Transactions',
    '/dashboard/categories': 'Categories',
    '/dashboard/forecast': 'Forecast',
    '/dashboard/anomalies': 'Anomalies',
    '/dashboard/copilot': 'AI Copilot',
    '/dashboard/model-info': 'Model Benchmarks',
  };

  const currentTitle = pageTitles[location.pathname] || 'Dashboard';

  return (
    <header className="h-16 bg-stone-950/70 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-8 shrink-0 font-sans z-20 sticky top-0">
      <h1 className="text-base font-semibold text-white tracking-tight truncate">
        {currentTitle}
      </h1>
    </header>
  );
}
