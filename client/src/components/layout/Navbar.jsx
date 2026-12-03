import React from 'react';
import { ShieldAlert, LifeBuoy, Radio, User, LogOut, LogIn, UserPlus, Layers, Activity } from 'lucide-react';
import CloudStatusBadge from '../common/CloudStatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import NotificationBell from '../../modules/notification/components/NotificationBell';
import ToastAlert from '../../modules/notification/components/ToastAlert';

export default function Navbar({ 
  onOpenAuth, 
  onOpenProfile, 
  onOpenEmergencyReport,
  activeView = 'operations',
  onSelectView
}) {
  const { user, isAuthenticated, logout } = useAuth();
  const { isConnected } = useSocket();

  const handleSosClick = () => {
    if (!isAuthenticated) {
      if (onOpenAuth) onOpenAuth('login');
    } else {
      if (onOpenEmergencyReport) onOpenEmergencyReport();
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-md shadow-rose-200">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-slate-900">LifeLink</span>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700 rounded-full">
                Disaster Relief
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium hidden sm:block">
              Cloud-Based Real-Time Coordination Platform
            </p>
          </div>
        </div>

        {/* Center / Navigation Tabs */}
        <div className="hidden md:flex items-center gap-2 text-xs font-bold">
          <button
            onClick={() => onSelectView && onSelectView('operations')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition ${
              activeView === 'operations'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Field Operations</span>
          </button>

          <button
            onClick={() => onSelectView && onSelectView('command-center')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition ${
              activeView === 'command-center'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Command Center</span>
          </button>

          <div className={`flex items-center gap-1.5 pl-3 border-l border-slate-200 ${isConnected ? 'text-emerald-600' : 'text-amber-600'}`}>
            <Radio className={`w-3.5 h-3.5 ${isConnected ? 'animate-pulse' : ''}`} />
            <span className="text-[11px] font-semibold">
              {isConnected ? 'Real-Time Connected' : 'Connecting...'}
            </span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <CloudStatusBadge />

          {/* Real-Time Notification Center */}
          {isAuthenticated && <NotificationBell />}
          
          {/* Authenticated vs Unauthenticated State */}
          {isAuthenticated && user ? (
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <button
                onClick={onOpenProfile}
                title="View & Edit Profile"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                <div className="w-6 h-6 rounded-lg bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                  {user.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold leading-tight text-slate-900 truncate max-w-[100px]">
                    {user.name}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                    {user.role}
                  </span>
                </div>
              </button>

              <button
                onClick={logout}
                title="Sign Out"
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2 border-l border-slate-200 pl-2 sm:pl-3">
              <button
                onClick={() => onOpenAuth('login')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign In</span>
              </button>

              <button
                onClick={() => onOpenAuth('register')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Register</span>
              </button>
            </div>
          )}

          {/* SOS Emergency Button Trigger */}
          <button
            onClick={handleSosClick}
            className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-200 transition active:scale-95 ml-1"
          >
            <LifeBuoy className="w-4 h-4 animate-spin-slow" />
            <span className="hidden sm:inline">SOS REPORT</span>
          </button>
        </div>
      </div>
      <ToastAlert />
    </header>
  );
}
