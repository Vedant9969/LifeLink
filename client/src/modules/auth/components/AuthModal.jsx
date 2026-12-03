import React, { useState } from 'react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import { X, ShieldAlert } from 'lucide-react';

export default function AuthModal({ isOpen, onClose, initialView = 'login' }) {
  const [view, setView] = useState(initialView);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-slate-100 p-6 sm:p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tab Header */}
        <div className="flex border-b border-slate-200 mb-6">
          <button
            type="button"
            onClick={() => setView('login')}
            className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
              view === 'login'
                ? 'border-rose-600 text-rose-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setView('register')}
            className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
              view === 'register'
                ? 'border-rose-600 text-rose-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        {view === 'login' ? (
          <LoginForm onSuccess={onClose} onSwitchToRegister={() => setView('register')} />
        ) : (
          <RegisterForm onSuccess={onClose} onSwitchToLogin={() => setView('login')} />
        )}
      </div>
    </div>
  );
}
