import React from 'react';
import { CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';

const AVAILABILITY_CONFIG = {
  available: {
    label: 'Available for Duty',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20',
    dotColor: 'bg-emerald-500',
    icon: CheckCircle2
  },
  busy: {
    label: 'On Active Mission',
    color: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/20',
    dotColor: 'bg-amber-500',
    icon: Clock
  },
  unavailable: {
    label: 'Unavailable / Off-Duty',
    color: 'bg-slate-100 text-slate-600 border-slate-200 ring-slate-400/20',
    dotColor: 'bg-slate-400',
    icon: XCircle
  }
};

export default function VolunteerAvailabilityBadge({ status = 'available', isAvailable = true, size = 'md' }) {
  const effectiveStatus = (!isAvailable && status === 'available') ? 'unavailable' : (status || 'available');
  const config = AVAILABILITY_CONFIG[effectiveStatus] || AVAILABILITY_CONFIG.available;
  const Icon = config.icon;

  const sizeClasses = size === 'sm' 
    ? 'px-2 py-0.5 text-[11px]' 
    : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 font-medium border rounded-full shadow-xs ${config.color} ${sizeClasses}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dotColor} ${effectiveStatus === 'available' ? 'animate-pulse' : ''}`} />
      <Icon className="w-3 h-3" />
      <span>{config.label}</span>
    </span>
  );
}
