import React, { useState, useRef, useEffect } from 'react';
import { Bell } from 'lucide-react';
import NotificationBadge from './NotificationBadge';
import NotificationPanel from './NotificationPanel';
import NotificationHistoryModal from './NotificationHistoryModal';
import { useSocket } from '../../../context/SocketContext';

export default function NotificationBell() {
  const { unreadCount } = useSocket();
  const [panelOpen, setPanelOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const containerRef = useRef(null);

  // Close panel on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setPanelOpen(false);
      }
    };

    if (panelOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [panelOpen]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setPanelOpen(!panelOpen)}
        title="Live Notifications & Alerts"
        className={`relative p-2 rounded-xl transition ${
          panelOpen
            ? 'bg-slate-200 text-slate-900'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`}
      >
        <Bell className="w-5 h-5" />
        <NotificationBadge count={unreadCount} />
      </button>

      {/* Dropdown Panel */}
      {panelOpen && (
        <NotificationPanel
          onClose={() => setPanelOpen(false)}
          onOpenHistoryModal={() => setHistoryModalOpen(true)}
        />
      )}

      {/* Full History Modal */}
      <NotificationHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
      />
    </div>
  );
}
