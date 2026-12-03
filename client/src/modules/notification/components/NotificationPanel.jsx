import React, { useState } from 'react';
import { CheckCheck, BellOff, Radio, ExternalLink, Filter } from 'lucide-react';
import NotificationItem from './NotificationItem';
import { useSocket } from '../../../context/SocketContext';

export default function NotificationPanel({ onClose, onOpenHistoryModal }) {
  const { 
    notifications, 
    unreadCount, 
    isConnected, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification 
  } = useSocket();

  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'unread' | 'critical'

  const filteredNotifications = notifications.filter((notif) => {
    if (activeFilter === 'unread') return !notif.isRead;
    if (activeFilter === 'critical') return notif.severity === 'critical';
    return true;
  });

  return (
    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden flex flex-col max-h-[540px] animate-in fade-in slide-in-from-top-2 duration-200">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 text-[11px] font-extrabold bg-rose-100 text-rose-700 rounded-full">
              {unreadCount} new
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Real-time status indicator */}
          <div
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
              isConnected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}
            title={isConnected ? 'Real-time WebSocket active' : 'Connecting to real-time service'}
          >
            <Radio className={`w-3 h-3 ${isConnected ? 'animate-pulse' : ''}`} />
            {isConnected ? 'LIVE' : 'SYNCING'}
          </div>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              title="Mark all as read"
              className="text-xs font-semibold text-slate-600 hover:text-blue-600 flex items-center gap-1 transition px-1.5 py-0.5 rounded hover:bg-slate-200"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">Mark all</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-2 bg-slate-100/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
        <button
          onClick={() => setActiveFilter('all')}
          className={`flex-1 py-1 px-2 rounded-lg text-center transition ${
            activeFilter === 'all'
              ? 'bg-white text-slate-900 shadow-xs font-bold'
              : 'hover:bg-slate-200 text-slate-600'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setActiveFilter('unread')}
          className={`flex-1 py-1 px-2 rounded-lg text-center transition ${
            activeFilter === 'unread'
              ? 'bg-white text-slate-900 shadow-xs font-bold'
              : 'hover:bg-slate-200 text-slate-600'
          }`}
        >
          Unread ({unreadCount})
        </button>
        <button
          onClick={() => setActiveFilter('critical')}
          className={`flex-1 py-1 px-2 rounded-lg text-center transition ${
            activeFilter === 'critical'
              ? 'bg-white text-rose-700 shadow-xs font-bold'
              : 'hover:bg-slate-200 text-slate-600'
          }`}
        >
          Critical
        </button>
      </div>

      {/* List Container */}
      <div className="overflow-y-auto flex-1 p-3 space-y-2.5 divide-y divide-transparent">
        {filteredNotifications.length > 0 ? (
          filteredNotifications.map((notif) => (
            <NotificationItem
              key={notif._id || notif.id}
              notification={notif}
              onMarkRead={markAsRead}
              onDelete={deleteNotification}
            />
          ))
        ) : (
          <div className="py-12 flex flex-col items-center justify-center text-center text-slate-400">
            <BellOff className="w-10 h-10 mb-2 stroke-1 text-slate-300" />
            <p className="text-xs font-medium">No {activeFilter !== 'all' ? activeFilter : ''} notifications</p>
            <p className="text-[11px] text-slate-400 mt-0.5">You are up to date on relief coordination alerts.</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
        <button
          onClick={() => {
            if (onClose) onClose();
            if (onOpenHistoryModal) onOpenHistoryModal();
          }}
          className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1.5 transition"
        >
          <span>View Full Notification History</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
        <span className="text-[10px] text-slate-400">LifeLink Real-Time</span>
      </div>
    </div>
  );
}
