import React from "react";

export default function Logo({ size = 32, showText = true }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="shrink-0 rounded-xl bg-linear-to-br from-indigo-500 via-indigo-600 to-purple-600 p-[1px] shadow-[0_0_16px_rgba(99,102,241,0.32)]"
        style={{ width: size, height: size }}
      >
        <div className="w-full h-full bg-stone-950 rounded-[11px] flex items-center justify-center">
          <svg
            width={Math.round(size * 0.6)}
            height={Math.round(size * 0.6)}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="finsightGrad" x1="2" y1="20" x2="22" y2="4" gradientUnits="userSpaceOnUse">
                <stop stopColor="#818cf8" />
                <stop offset="1" stopColor="#c084fc" />
              </linearGradient>
            </defs>
            {/* Three ascending analytical bars forming a subtle pulse */}
            <rect x="3" y="13" width="3.2" height="7" rx="1.6" fill="#6366f1" fillOpacity="0.55" />
            <rect x="9.4" y="9" width="3.2" height="11" rx="1.6" fill="#818cf8" fillOpacity="0.8" />
            <rect x="15.8" y="4.5" width="3.2" height="15.5" rx="1.6" fill="url(#finsightGrad)" />
            {/* Sleek upward insight line with spark dot */}
            <path
              d="M3.5 11.5L10.5 7.2L14.5 9.4L20.2 3.8"
              stroke="url(#finsightGrad)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="20.4" cy="3.8" r="1.8" fill="#e9d5ff" />
          </svg>
        </div>
      </div>

      {showText && (
        <span className="font-bold text-[15px] text-white tracking-tight">
          FinSight
        </span>
      )}
    </div>
  );
}
