import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useSocket } from '../../../context/SocketContext';

const getSeverityIcon = (severity) => {
  switch (severity) {
    case 'critical':
      return <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />;
    case 'warning':
      return <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />;
    case 'success':
      return <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />;
    case 'info':
    default:
      return <Info className="w-5 h-5 text-blue-500 shrink-0" />;
  }
};

const getSeverityStyles = (severity) => {
  switch (severity) {
    case 'critical':
      return 'border-rose-300 bg-rose-50 text-slate-900 shadow-rose-200/50';
    case 'warning':
      return 'border-amber-300 bg-amber-50 text-slate-900 shadow-amber-200/50';
    case 'success':
      return 'border-emerald-300 bg-emerald-50 text-slate-900 shadow-emerald-200/50';
    case 'info':
    default:
      return 'border-blue-300 bg-blue-50 text-slate-900 shadow-blue-200/50';
  }
};

export default function ToastAlert() {
  const { toasts, dismissToast } = useSocket();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto p-3.5 rounded-2xl border shadow-xl flex items-start gap-3 backdrop-blur-md transition-all transform animate-in slide-in-from-right-4 duration-200 ${getSeverityStyles(
            toast.severity
          )}`}
        >
          {getSeverityIcon(toast.severity)}
          <div className="flex-1 min-w-0">
            <h5 className="text-xs font-bold text-slate-900 leading-tight">
              {toast.title}
            </h5>
            {toast.message && (
              <p className="text-xs text-slate-600 mt-1 leading-relaxed line-clamp-3">
                {toast.message}
              </p>
            )}
          </div>
          <button
            onClick={() => dismissToast(toast.id)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-black/5 transition shrink-0"
            title="Dismiss alert"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
