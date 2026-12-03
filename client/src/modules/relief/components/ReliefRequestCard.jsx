import React from 'react';
import ReliefRequestStatusBadge from './ReliefRequestStatusBadge';
import ReliefRequestPriorityBadge from './ReliefRequestPriorityBadge';
import { Package, MapPin, Clock, Eye, Trash2, Shield, User, ArrowRight } from 'lucide-react';

const CATEGORY_ICONS = {
  rescue: '🆘',
  medical: '🚑',
  water: '💧',
  food: '🍞',
  shelter: '⛺',
  evacuation: '🚶',
  clothing: '🧥',
  other: '📦'
};

export default function ReliefRequestCard({ 
  reliefRequest, 
  currentUserId, 
  userRole, 
  onViewDetails, 
  onCancelRequest 
}) {
  const isCreator = reliefRequest.requestedBy?._id === currentUserId || reliefRequest.requestedBy === currentUserId;
  const isAdmin = userRole === 'admin';
  const canCancel = (isCreator || isAdmin) && ['pending', 'approved'].includes(reliefRequest.status);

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
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xl" title={reliefRequest.assistanceType}>
              {CATEGORY_ICONS[reliefRequest.assistanceType] || '📦'}
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {reliefRequest.assistanceType}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <ReliefRequestPriorityBadge priority={reliefRequest.priority} />
            <ReliefRequestStatusBadge status={reliefRequest.status} />
          </div>
        </div>

        {/* Title & Description */}
        <div>
          <h3 className="text-base font-black text-slate-900 leading-snug line-clamp-1">
            {reliefRequest.title}
          </h3>
          <p className="text-xs text-slate-600 line-clamp-2 mt-1 leading-relaxed">
            {reliefRequest.description}
          </p>
        </div>

        {/* Resource Items Preview */}
        {reliefRequest.requestedItems && reliefRequest.requestedItems.length > 0 && (
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex flex-wrap gap-1.5">
            {reliefRequest.requestedItems.slice(0, 3).map((item, idx) => (
              <span key={idx} className="px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[11px] font-semibold text-slate-700">
                {item.name} <span className="text-amber-700 font-mono">({item.quantity} {item.unit})</span>
              </span>
            ))}
            {reliefRequest.requestedItems.length > 3 && (
              <span className="text-[10px] text-slate-400 self-center">
                +{reliefRequest.requestedItems.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Meta Details */}
      <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 truncate" title={reliefRequest.location?.address}>
            <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
            <span className="truncate">{reliefRequest.location?.address || 'Location Coordinates'}</span>
          </span>

          <span className="flex items-center gap-1 text-[11px] text-slate-400 flex-shrink-0">
            <Clock className="w-3 h-3" />
            <span>{timeAgo(reliefRequest.createdAt)}</span>
          </span>
        </div>

        {reliefRequest.requestedBy?.name && (
          <div className="flex items-center justify-between text-[11px]">
            <span className="truncate text-slate-500">
              Agency: <strong className="text-slate-700">{reliefRequest.requestedBy.organization || reliefRequest.requestedBy.name}</strong>
            </span>
            {reliefRequest.assignedTo?.name && (
              <span className="text-purple-700 font-medium truncate">
                Assigned: {reliefRequest.assignedTo.name}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="pt-2 flex items-center justify-between gap-2">
        <button
          onClick={() => onViewDetails(reliefRequest)}
          className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Inspect Request</span>
        </button>

        {canCancel && onCancelRequest && (
          <button
            onClick={() => onCancelRequest(reliefRequest)}
            title="Cancel this relief request"
            className="p-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
