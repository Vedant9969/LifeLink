import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../services/api';
import { Shield, ShieldAlert, ShieldCheck, Lock, Play, RefreshCw, CheckCircle, XCircle } from 'lucide-react';

export default function RoleGuardDemo() {
  const { user, isAuthenticated } = useAuth();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const testAdminRoute = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.get('/auth/admin-check');
      setTestResult({
        success: true,
        statusCode: res.statusCode || 200,
        message: res.message,
        data: res.data
      });
    } catch (err) {
      setTestResult({
        success: false,
        statusCode: err.statusCode || 403,
        message: err.message || 'Access Denied',
        error: err
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Role-Based Access Control (RBAC) Verifier</h3>
            <p className="text-xs text-slate-500">Live test against restricted endpoint: <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px]">GET /api/v1/auth/admin-check</code></p>
          </div>
        </div>

        <button
          onClick={testAdminRoute}
          disabled={testing}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition shadow-sm disabled:opacity-50"
        >
          {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          <span>Test Restricted Route</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Current Session State</span>
          {isAuthenticated ? (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Authenticated:</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Yes
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">User:</span>
                <span className="text-slate-900">{user.name} ({user.email})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Assigned Role:</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700">
                  {user.role}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-slate-500 italic flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-400" />
              <span>No user authenticated (Public/Unauthenticated visitor). Testing will return HTTP 401.</span>
            </div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Live RBAC Test Output</span>
          {testResult ? (
            <div className={`space-y-1 p-2.5 rounded-lg border ${
              testResult.success 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              <div className="flex items-center gap-1.5 font-bold">
                {testResult.success ? <ShieldCheck className="w-4 h-4 text-emerald-600" /> : <ShieldAlert className="w-4 h-4 text-rose-600" />}
                <span>HTTP {testResult.statusCode}: {testResult.success ? 'Access Granted' : 'Access Forbidden / Denied'}</span>
              </div>
              <p className="text-[11px]">{testResult.message}</p>
            </div>
          ) : (
            <p className="text-slate-400 italic">Click "Test Restricted Route" above to send request with current token.</p>
          )}
        </div>
      </div>
    </div>
  );
}
