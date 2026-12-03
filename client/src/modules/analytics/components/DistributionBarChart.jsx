import React from 'react';

const COLOR_PALETTES = {
  rose: 'bg-rose-500',
  red: 'bg-red-500',
  amber: 'bg-amber-500',
  yellow: 'bg-yellow-400',
  emerald: 'bg-emerald-500',
  green: 'bg-green-500',
  blue: 'bg-blue-500',
  indigo: 'bg-indigo-500',
  purple: 'bg-purple-500',
  cyan: 'bg-cyan-500',
  slate: 'bg-slate-400'
};

export default function DistributionBarChart({
  title,
  subtitle,
  data = [], // Array of { label, value, color, key }
  totalValue = null,
  emptyMessage = 'No data available'
}) {
  const total = totalValue !== null 
    ? totalValue 
    : data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
      {(title || subtitle) && (
        <div className="border-b border-slate-100 pb-3">
          {title && <h3 className="text-sm font-bold text-slate-900">{title}</h3>}
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      )}

      {data.length === 0 || total === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 font-medium">
          {emptyMessage}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Segmented top bar */}
          <div className="h-3.5 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
            {data.map((item, idx) => {
              const val = Number(item.value) || 0;
              const pct = total > 0 ? (val / total) * 100 : 0;
              if (pct <= 0) return null;
              const colorCls = COLOR_PALETTES[item.color] || 'bg-indigo-500';
              return (
                <div
                  key={item.key || item.label || idx}
                  style={{ width: `${pct}%` }}
                  className={`${colorCls} transition-all duration-500 hover:opacity-90`}
                  title={`${item.label}: ${val.toLocaleString()} (${pct.toFixed(1)}%)`}
                />
              );
            })}
          </div>

          {/* List items with label, count, bar, and % */}
          <div className="space-y-2.5 pt-1">
            {data.map((item, idx) => {
              const val = Number(item.value) || 0;
              const pct = total > 0 ? (val / total) * 100 : 0;
              const colorCls = COLOR_PALETTES[item.color] || 'bg-indigo-500';

              return (
                <div key={item.key || item.label || idx} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-[120px]">
                    <span className={`w-2.5 h-2.5 rounded-full ${colorCls} shrink-0`} />
                    <span className="font-medium text-slate-700 capitalize truncate">
                      {item.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-24 sm:w-36 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${colorCls} rounded-full transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-bold text-slate-900 w-10 text-right font-mono">
                      {val.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-400 w-12 text-right font-mono">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
