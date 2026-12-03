import React from 'react';
import EmergencyStatusBadge from './EmergencyStatusBadge';
import EmergencySeverityBadge from './EmergencySeverityBadge';
import { MapPin, Users, Clock, Shield, Eye, Trash2, CheckCircle } from 'lucide-react';

const TYPE_ICONS = {
  medical: '🚑',
  trapped: '🆘',
  food_water: '🍞',
  shelter: '⛺',
  evacuation: '🚶',
  other: '⚠️'
};

export default function EmergencyCard({ 
  emergency, 
  currentUserId, 
  userRole, 
  onViewDetails, 
  onCancelEmergency,
  onQuickVerify 
}) {
  const isOwner = emergency.reportedBy?._id === currentUserId || emergency.reportedBy === currentUserId;
  const isAdmin = userRole === 'admin';
  const isNgo = userRole === 'ngo';
  const canCancel = (isOwner || isAdmin) && ['reported', 'under_review'].includes(emergency.status);
  const canTriage = (isAdmin || isNgo) && emergency.status === 'reported';

  const timeAgo = (dateString) => {
    const diffMs = Date.now() - new Date(dateString).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between space-y-4">
      {/* Top badges */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xl" title={emergency.emergencyType}>
              {TYPE_ICONS[emergency.emergencyType] || '⚠️'}
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {emergency.emergencyType?.replace('_', ' ')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <EmergencySeverityBadge severity={emergency.severity} />
            <EmergencyStatusBadge status={emergency.status} />
          </div>
        </div>

        {/* Title & Description */}
        <div>
          <h3 className="text-base font-black text-slate-900 leading-snug line-clamp-1">
            {emergency.title}
          </h3>
          <p className="text-xs text-slate-600 line-clamp-2 mt-1 leading-relaxed">
            {emergency.description}
          </p>
        </div>
      </div>

      {/* Meta details */}
      <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-500">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 truncate" title={emergency.address}>
            <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
            <span className="truncate">{emergency.address || `${emergency.location.coordinates[1].toFixed(4)}, ${emergency.location.coordinates[0].toFixed(4)}`}</span>
          </span>

          <span className="flex items-center gap-1 flex-shrink-0 font-medium">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{emergency.peopleAffected} affected</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{timeAgo(emergency.createdAt)}</span>
          </span>

          {emergency.reportedBy?.name && (
            <span className="truncate">
              Reported by: <strong className="text-slate-600">{emergency.reportedBy.name}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-2 flex items-center justify-between gap-2">
        <button
          onClick={() => onViewDetails(emergency)}
          className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Details & Timeline</span>
        </button>

        {canTriage && onQuickVerify && (
          <button
            onClick={() => onQuickVerify(emergency)}
            title="Fast-Track Triage (Verify Incident)"
            className="py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold transition flex items-center gap-1"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Verify</span>
          </button>
        )}

        {canCancel && onCancelEmergency && (
          <button
            onClick={() => onCancelEmergency(emergency)}
            title="Cancel this emergency report"
            className="p-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
