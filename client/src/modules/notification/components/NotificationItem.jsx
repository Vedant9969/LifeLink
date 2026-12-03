import React from 'react';
import { 
  AlertCircle, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  Trash2, 
  Check, 
  Clock 
} from 'lucide-react';

const formatTimeAgo = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

const getSeverityIcon = (severity) => {
  switch (severity) {
    case 'critical':
      return <AlertCircle className="w-4 h-4 text-rose-600" />;
    case 'warning':
      return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    case 'success':
      return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
    case 'info':
    default:
      return <Info className="w-4 h-4 text-blue-500" />;
  }
};

const getSeverityStyles = (severity, isRead) => {
  if (isRead) return 'bg-white hover:bg-slate-50 border-slate-100';
  switch (severity) {
    case 'critical':
      return 'bg-rose-50/70 hover:bg-rose-50 border-rose-200';
    case 'warning':
      return 'bg-amber-50/70 hover:bg-amber-50 border-amber-200';
    case 'success':
      return 'bg-emerald-50/70 hover:bg-emerald-50 border-emerald-200';
    case 'info':
    default:
      return 'bg-blue-50/70 hover:bg-blue-50 border-blue-200';
  }
};

export default function NotificationItem({ notification, onMarkRead, onDelete }) {
  const isRead = notification.isRead;
  const id = notification._id || notification.id;

  return (
    <div
      className={`p-3.5 rounded-xl border transition flex items-start gap-3 relative group ${getSeverityStyles(
        notification.severity,
        isRead
      )}`}
    >
      {/* Unread indicator dot */}
      {!isRead && (
        <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-4 left-2 ring-2 ring-white" />
      )}

      {/* Severity Icon */}
      <div className={`mt-0.5 p-1.5 rounded-lg bg-white shadow-xs shrink-0 ${!isRead ? 'ml-2' : ''}`}>
        {getSeverityIcon(notification.severity)}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4
            className={`text-xs font-bold leading-tight truncate ${
              isRead ? 'text-slate-700' : 'text-slate-900 font-extrabold'
            }`}
          >
            {notification.title}
          </h4>
          <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0">
            <Clock className="w-3 h-3" />
            {formatTimeAgo(notification.createdAt)}
          </span>
        </div>

        <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
          {notification.message}
        </p>

        {/* Action buttons */}
        <div className="mt-2.5 flex items-center justify-end gap-1.5 opacity-90 group-hover:opacity-100 transition">
          {!isRead && (
            <button
              onClick={() => onMarkRead(id)}
              title="Mark as read"
              className="px-2 py-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-100/50 rounded-md transition flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              Mark read
            </button>
          )}

          <button
            onClick={() => onDelete(id)}
            title="Delete notification"
            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
