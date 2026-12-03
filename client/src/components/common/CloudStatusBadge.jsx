import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { Cloud, CloudOff, RefreshCw, Database } from 'lucide-react';

export default function CloudStatusBadge() {
  const [status, setStatus] = useState({
    loading: true,
    healthy: false,
    database: 'checking',
    latency: null,
    uptime: null,
    error: null,
  });

  const checkHealth = async () => {
    setStatus((prev) => ({ ...prev, loading: true }));
    const startTime = Date.now();
    try {
      const res = await api.get('/health');
      const latency = Date.now() - startTime;
      setStatus({
        loading: false,
        healthy: res.success && res.data.status === 'healthy',
        database: res.data?.cloud?.database || 'unknown',
        latency,
        uptime: res.data?.uptimeSeconds,
        error: null,
      });
    } catch (err) {
      setStatus({
        loading: false,
        healthy: false,
        database: 'disconnected',
        latency: null,
        uptime: null,
        error: err.message || 'API unreachable',
      });
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 30000); // 30s probe
    return () => clearInterval(interval);
  }, []);

  if (status.loading && status.latency === null) {
    return (
      <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium animate-pulse">
        <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-500" />
        <span>Probing API...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={checkHealth}
        title="Click to check API Health"
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors shadow-sm ${
          status.healthy
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
        }`}
      >
        {status.healthy ? (
          <Cloud className="w-3.5 h-3.5 text-emerald-600" />
        ) : (
          <CloudOff className="w-3.5 h-3.5 text-rose-600" />
        )}

        <span className="font-semibold">
          {status.healthy ? 'API: Online' : 'API: Offline'}
        </span>

        {status.latency !== null && (
          <span className="text-[10px] opacity-75">({status.latency}ms)</span>
        )}

        <span className="flex items-center gap-1 pl-1 border-l border-current/20 text-[10px]">
          <Database className="w-3 h-3" />
          <span className="capitalize">{status.database}</span>
        </span>
      </button>
    </div>
  );
}
