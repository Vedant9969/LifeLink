import React from 'react';

const THEMES = {
  rose: {
    bg: 'bg-rose-50/70',
    border: 'border-rose-200',
    text: 'text-rose-700',
    iconBg: 'bg-rose-600 text-white',
    badge: 'bg-rose-100 text-rose-800'
  },
  amber: {
    bg: 'bg-amber-50/70',
    border: 'border-amber-200',
    text: 'text-amber-700',
    iconBg: 'bg-amber-500 text-white',
    badge: 'bg-amber-100 text-amber-800'
  },
  emerald: {
    bg: 'bg-emerald-50/70',
    border: 'border-emerald-200',
    text: 'text-emerald-700',
    iconBg: 'bg-emerald-600 text-white',
    badge: 'bg-emerald-100 text-emerald-800'
  },
  blue: {
    bg: 'bg-blue-50/70',
    border: 'border-blue-200',
    text: 'text-blue-700',
    iconBg: 'bg-blue-600 text-white',
    badge: 'bg-blue-100 text-blue-800'
  },
  purple: {
    bg: 'bg-purple-50/70',
    border: 'border-purple-200',
    text: 'text-purple-700',
    iconBg: 'bg-purple-600 text-white',
    badge: 'bg-purple-100 text-purple-800'
  },
  indigo: {
    bg: 'bg-indigo-50/70',
    border: 'border-indigo-200',
    text: 'text-indigo-700',
    iconBg: 'bg-indigo-600 text-white',
    badge: 'bg-indigo-100 text-indigo-800'
  },
  slate: {
    bg: 'bg-slate-50',
    border: 'border-slate-200',
    text: 'text-slate-800',
    iconBg: 'bg-slate-700 text-white',
    badge: 'bg-slate-200 text-slate-700'
  }
};

export default function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  theme = 'blue',
  badge,
  badgeTheme,
  loading = false
}) {
  const t = THEMES[theme] || THEMES.blue;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm animate-pulse space-y-3">
        <div className="flex items-center justify-between">
          <div className="w-9 h-9 rounded-xl bg-slate-200" />
          <div className="w-16 h-4 rounded bg-slate-100" />
        </div>
        <div className="w-20 h-7 rounded bg-slate-200" />
        <div className="w-28 h-3.5 rounded bg-slate-100" />
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-2xl p-5 border ${t.border} shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3 relative overflow-hidden group`}>
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl ${t.iconBg} flex items-center justify-center shadow-md shadow-slate-200/50`}>
          {Icon && <Icon className="w-5 h-5" />}
        </div>
        {badge && (
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeTheme ? (THEMES[badgeTheme]?.badge || t.badge) : t.badge}`}>
            {badge}
          </span>
        )}
      </div>

      <div>
        <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {typeof value === 'number' ? value.toLocaleString() : (value || '0')}
        </div>
        <div className="text-xs font-bold text-slate-700 mt-0.5">{title}</div>
        {subtitle && (
          <div className="text-[11px] text-slate-500 font-medium mt-1 truncate">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
