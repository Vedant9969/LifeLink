import React from 'react';
import { 
  AlertCircle, 
  Clock, 
  CheckCircle2, 
  UserCheck, 
  Activity, 
  CheckCheck, 
  XCircle, 
  Ban 
} from 'lucide-react';

const STATUS_CONFIG = {
  reported: {
    label: 'Reported',
    bg: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: AlertCircle
  },
  under_review: {
    label: 'Under Review',
    bg: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock
  },
  verified: {
    label: 'Verified',
    bg: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: CheckCircle2
  },
  assigned: {
    label: 'Assigned',
    bg: 'bg-purple-50 text-purple-700 border-purple-200',
    icon: UserCheck
  },
  in_progress: {
    label: 'In Progress',
    bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Activity
  },
  resolved: {
    label: 'Resolved',
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCheck
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: Ban
  },
  rejected: {
    label: 'Rejected',
    bg: 'bg-rose-100 text-rose-800 border-rose-300',
    icon: XCircle
  }
};

export default function EmergencyStatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || 'Unknown',
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: AlertCircle
  };

  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${config.bg}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{config.label}</span>
    </span>
  );
}
