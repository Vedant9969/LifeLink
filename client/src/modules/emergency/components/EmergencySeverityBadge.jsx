import React from 'react';

const SEVERITY_CONFIG = {
  critical: {
    label: 'Critical',
    bg: 'bg-rose-100 text-rose-800 border-rose-300',
    dot: 'bg-rose-600 animate-ping'
  },
  high: {
    label: 'High Priority',
    bg: 'bg-orange-100 text-orange-800 border-orange-300',
    dot: 'bg-orange-600'
  },
  medium: {
    label: 'Medium',
    bg: 'bg-amber-100 text-amber-800 border-amber-300',
    dot: 'bg-amber-600'
  },
  low: {
    label: 'Low',
    bg: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: 'bg-slate-500'
  }
};

export default function EmergencySeverityBadge({ severity }) {
  const config = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.medium;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${config.bg}`}>
      <span className="relative flex h-2 w-2">
        {severity === 'critical' && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dot}`} />
      </span>
      <span>{config.label}</span>
    </span>
  );
}
