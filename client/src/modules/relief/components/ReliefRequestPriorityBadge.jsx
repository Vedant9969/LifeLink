import React from 'react';

const PRIORITY_CONFIG = {
  P1_URGENT: {
    label: 'P1 - Urgent',
    bg: 'bg-rose-100 text-rose-800 border-rose-300',
    dot: 'bg-rose-600 animate-ping'
  },
  P2_HIGH: {
    label: 'P2 - High',
    bg: 'bg-amber-100 text-amber-800 border-amber-300',
    dot: 'bg-amber-600'
  },
  P3_NORMAL: {
    label: 'P3 - Normal',
    bg: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: 'bg-slate-500'
  }
};

export default function ReliefRequestPriorityBadge({ priority }) {
  const config = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.P2_HIGH;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${config.bg}`}>
      <span className="relative flex h-2 w-2">
        {priority === 'P1_URGENT' && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${config.dot}`} />
      </span>
      <span>{config.label}</span>
    </span>
  );
}
