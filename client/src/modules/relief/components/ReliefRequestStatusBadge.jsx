import React from 'react';
import { 
  Clock, 
  CheckCircle, 
  UserCheck, 
  Activity, 
  CheckCheck, 
  Archive, 
  Ban 
} from 'lucide-react';

const STATUS_CONFIG = {
  pending: {
    label: 'Pending Review',
    bg: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock
  },
  approved: {
    label: 'Approved for Dispatch',
    bg: 'bg-blue-50 text-blue-800 border-blue-200',
    icon: CheckCircle
  },
  assigned: {
    label: 'Assigned',
    bg: 'bg-purple-50 text-purple-800 border-purple-200',
    icon: UserCheck
  },
  in_progress: {
    label: 'In Transit / Progress',
    bg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    icon: Activity
  },
  fulfilled: {
    label: 'Fulfilled',
    bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCheck
  },
  closed: {
    label: 'Closed',
    bg: 'bg-slate-100 text-slate-700 border-slate-300',
    icon: Archive
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: Ban
  }
};

export default function ReliefRequestStatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || 'Unknown',
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Clock
  };

  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${config.bg}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{config.label}</span>
    </span>
  );
}
