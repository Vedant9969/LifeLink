import React from 'react';
import { 
  Activity, 
  AlertTriangle, 
  Truck, 
  Bell, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  User 
} from 'lucide-react';

const ACTION_CONFIGS = {
  emergency: {
    icon: AlertTriangle,
    badgeBg: 'bg-rose-100 text-rose-800 border-rose-200',
    iconBg: 'bg-rose-600 text-white'
  },
  relief_request: {
    icon: Truck,
    badgeBg: 'bg-blue-100 text-blue-800 border-blue-200',
    iconBg: 'bg-blue-600 text-white'
  },
  notification: {
    icon: Bell,
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    iconBg: 'bg-amber-500 text-white'
  }
};

export default function ActivityTimeline({
  activities = [],
  meta = { page: 1, limit: 20, total: 0, pages: 1 },
  loading = false,
  onPageChange
}) {
  const formatTime = (ts) => {
    if (!ts) return 'Recent';
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + d.toLocaleDateString();
    } catch {
      return 'Just now';
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Operational Activity Audit Log</h3>
          </div>
          <p className="text-xs text-slate-500">Cross-domain chronological timeline of disaster operations</p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="text-slate-400">Total Events: <strong className="text-slate-700">{meta.total}</strong></span>
          <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
            <button
              onClick={() => onPageChange && onPageChange(meta.page - 1)}
              disabled={meta.page <= 1 || loading}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-mono text-[11px] text-slate-600">
              {meta.page} / {meta.pages || 1}
            </span>
            <button
              onClick={() => onPageChange && onPageChange(meta.page + 1)}
              disabled={meta.page >= meta.pages || loading}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 transition"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 py-6 animate-pulse">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="w-3/4 h-3.5 bg-slate-200 rounded" />
                <div className="w-1/2 h-2.5 bg-slate-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400 font-medium">
          No operational activity logged yet
        </div>
      ) : (
        <div className="relative pl-6 space-y-4 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
          {activities.map((act) => {
            const conf = ACTION_CONFIGS[act.entityType] || ACTION_CONFIGS.emergency;
            const Icon = conf.icon;

            return (
              <div key={act.id} className="relative group flex items-start gap-3">
                {/* Timeline Dot Icon */}
                <div className={`absolute -left-6 mt-0.5 w-6 h-6 rounded-full ${conf.iconBg} flex items-center justify-center ring-4 ring-white shadow-sm shrink-0`}>
                  <Icon className="w-3 h-3" />
                </div>

                {/* Event Content Card */}
                <div className="flex-1 bg-slate-50 hover:bg-slate-100/80 rounded-xl p-3 border border-slate-100 transition space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${conf.badgeBg}`}>
                        {act.entityType?.replace('_', ' ')}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 truncate max-w-sm">
                        {act.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400 shrink-0">
                      <Clock className="w-3 h-3" />
                      <span>{formatTime(act.timestamp)}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {act.description}
                  </p>

                  {act.actor && (
                    <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                      <User className="w-3 h-3 text-slate-400" />
                      <span>Action by: <strong className="text-slate-700">{act.actor.name}</strong> ({act.actor.role})</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
