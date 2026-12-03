import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useSocket } from '../../../context/SocketContext';
import analyticsService from '../../../services/analytics.service';
import KpiCard from './KpiCard';
import CommandCenterMap from './CommandCenterMap';
import EmergencyAnalytics from './EmergencyAnalytics';
import ReliefRequestAnalytics from './ReliefRequestAnalytics';
import VolunteerAnalytics from './VolunteerAnalytics';
import ResourceAnalytics from './ResourceAnalytics';
import ReliefCenterAnalytics from './ReliefCenterAnalytics';
import ActivityTimeline from './ActivityTimeline';
import { 
  ShieldAlert, 
  Activity, 
  RefreshCw, 
  Layers, 
  Radio, 
  AlertTriangle, 
  Truck, 
  Users, 
  Package, 
  Building2, 
  Calendar, 
  Filter, 
  Lock, 
  LogIn, 
  CheckCircle2, 
  Eye 
} from 'lucide-react';

export default function AdminDashboard({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const { socket, isConnected } = useSocket();

  // Active view tab
  const [activeTab, setActiveTab] = useState('overview'); // overview, map, incidents, logistics, timeline

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Date filters
  const [dateRange, setDateRange] = useState('all'); // 'all', 'today', '7d', '14d', '30d'

  // Domain data
  const [summaryData, setSummaryData] = useState(null);
  const [emergencyData, setEmergencyData] = useState(null);
  const [reliefData, setReliefData] = useState(null);
  const [volunteerData, setVolunteerData] = useState(null);
  const [resourceData, setResourceData] = useState(null);
  const [reliefCenterData, setReliefCenterData] = useState(null);
  const [activityData, setActivityData] = useState({ activities: [], meta: { page: 1, limit: 15, total: 0, pages: 1 } });
  const [mapEntities, setMapEntities] = useState({ emergencies: [], reliefCenters: [], resources: [], volunteers: [] });

  // Calculate filter dates
  const getFilterParams = useCallback(() => {
    if (dateRange === 'all') return {};
    const now = new Date();
    let from = new Date();
    if (dateRange === 'today') {
      from.setHours(0, 0, 0, 0);
    } else if (dateRange === '7d') {
      from.setDate(now.getDate() - 7);
    } else if (dateRange === '14d') {
      from.setDate(now.getDate() - 14);
    } else if (dateRange === '30d') {
      from.setDate(now.getDate() - 30);
    }
    return { from: from.toISOString(), to: now.toISOString() };
  }, [dateRange]);

  // Load all analytics data
  const fetchAllAnalytics = useCallback(async (isSilent = false) => {
    if (!isAuthenticated) return;
    if (user?.role === 'victim') return;

    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const filterParams = getFilterParams();

      const [
        summaryRes,
        emRes,
        rrRes,
        volRes,
        resRes,
        rcRes,
        actRes,
        mapRes
      ] = await Promise.all([
        analyticsService.getDashboardSummary(),
        analyticsService.getEmergencyAnalytics(filterParams),
        analyticsService.getReliefRequestAnalytics(filterParams),
        analyticsService.getVolunteerAnalytics(),
        analyticsService.getResourceAnalytics(),
        analyticsService.getReliefCenterAnalytics(),
        analyticsService.getActivityTimeline({ page: 1, limit: 15 }),
        analyticsService.getMapEntities()
      ]);

      setSummaryData(summaryRes);
      setEmergencyData(emRes);
      setReliefData(rrRes);
      setVolunteerData(volRes);
      setResourceData(resRes);
      setReliefCenterData(rcRes);
      setActivityData(actRes);
      setMapEntities(mapRes);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Failed to aggregate command center analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated, user?.role, getFilterParams]);

  // Initial fetch and date filter changes
  useEffect(() => {
    fetchAllAnalytics();
  }, [fetchAllAnalytics]);

  // Real-time socket event listeners for auto-refresh
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleRealtimeUpdate = () => {
      // Auto-refresh in background without full UI flickering
      fetchAllAnalytics(true);
    };

    socket.on('emergency:new', handleRealtimeUpdate);
    socket.on('emergency:updated', handleRealtimeUpdate);
    socket.on('relief:created', handleRealtimeUpdate);
    socket.on('relief:updated', handleRealtimeUpdate);
    socket.on('notification:new', handleRealtimeUpdate);

    return () => {
      socket.off('emergency:new', handleRealtimeUpdate);
      socket.off('emergency:updated', handleRealtimeUpdate);
      socket.off('relief:created', handleRealtimeUpdate);
      socket.off('relief:updated', handleRealtimeUpdate);
      socket.off('notification:new', handleRealtimeUpdate);
    };
  }, [socket, isConnected, fetchAllAnalytics]);

  // Pagination for activity timeline
  const handleTimelinePageChange = async (newPage) => {
    try {
      const actRes = await analyticsService.getActivityTimeline({ page: newPage, limit: 15 });
      setActivityData(actRes);
    } catch (err) {
      console.error('Failed to change timeline page:', err);
    }
  };

  // 1. Unauthenticated state
  if (!isAuthenticated) {
    return (
      <section className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            Command Center Access Restricted
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            The LifeLink Real-Time Command Center and Multi-Domain Analytics Dashboard requires authentication. Please log in with an authorized operational account (Administrator, NGO Coordinator, Hospital Manager, or Volunteer).
          </p>
        </div>
        <button
          onClick={() => onOpenAuth && onOpenAuth('login')}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow transition"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign In to Access Command Center</span>
        </button>
      </section>
    );
  }

  // 2. Role-restricted state for victims
  if (user?.role === 'victim') {
    return (
      <section className="bg-rose-50/50 rounded-3xl p-8 sm:p-12 border border-rose-200 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-rose-950">
            Victim Account — Restricted View
          </h2>
          <p className="text-xs sm:text-sm text-rose-700 leading-relaxed">
            Victim accounts have access to SOS Emergency Reporting, Active Relief Requests, and Personal Status Updates. High-level disaster command telemetry is reserved for incident coordinators and first responders.
          </p>
        </div>
        <div className="text-xs text-rose-600 font-medium">
          Logged in as: <strong className="font-bold">{user.name}</strong> ({user.role.toUpperCase()})
        </div>
      </section>
    );
  }

  const em = summaryData?.emergencies || {};
  const rr = summaryData?.reliefRequests || {};
  const vol = summaryData?.volunteers || {};
  const res = summaryData?.resources || {};
  const rc = summaryData?.reliefCenters || {};

  return (
    <section className="space-y-8">
      {/* Top Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-200">
                <Activity className="w-4 h-4" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                Disaster Operations Command Center
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700">
                Live Intelligence
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              Live multi-domain situational awareness, aggregate telemetry, and operational intelligence
            </p>
          </div>

          {/* Real-Time Sync & Date Filter Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Live Socket Real-Time Indicator */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              isConnected ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}>
              <Radio className={`w-3.5 h-3.5 ${isConnected ? 'animate-pulse' : ''}`} />
              <span>{isConnected ? 'Real-Time Connected' : 'Connecting...'}</span>
            </div>

            {/* Date filter dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-xl text-xs font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-500 ml-1" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 outline-none pr-2 py-0.5 cursor-pointer"
              >
                <option value="all">All Time</option>
                <option value="today">Today (24h)</option>
                <option value="7d">Last 7 Days</option>
                <option value="14d">Last 14 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
            </div>

            {/* Manual Refresh button */}
            <button
              onClick={() => fetchAllAnalytics(false)}
              disabled={loading || refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition disabled:opacity-50 shadow-sm"
              title="Refresh All Analytics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing || loading ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* 8 Primary Command Center KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4">
          <KpiCard
            title="Total Incidents"
            value={em.total}
            subtitle={`${em.active || 0} active`}
            icon={AlertTriangle}
            theme="rose"
            badge={em.critical > 0 ? `${em.critical} CRIT` : null}
            badgeTheme="rose"
            loading={loading}
          />
          <KpiCard
            title="Active Threats"
            value={em.active}
            subtitle={`${em.high || 0} high threat`}
            icon={ShieldAlert}
            theme="amber"
            loading={loading}
          />
          <KpiCard
            title="Pending Relief"
            value={rr.pending}
            subtitle={`${rr.active || 0} active tasks`}
            icon={Truck}
            theme="blue"
            badge={rr.pending > 0 ? 'NEEDS TRIAGE' : null}
            badgeTheme="amber"
            loading={loading}
          />
          <KpiCard
            title="Fulfilled Aid"
            value={rr.fulfilled}
            subtitle={`of ${rr.total || 0} total`}
            icon={CheckCircle2}
            theme="emerald"
            loading={loading}
          />
          <KpiCard
            title="Field Responders"
            value={vol.available}
            subtitle={`${vol.busy || 0} on assignment`}
            icon={Users}
            theme="indigo"
            badge={`${vol.total || 0} Total`}
            badgeTheme="indigo"
            loading={loading}
          />
          <KpiCard
            title="Total Bed Capacity"
            value={rc.totalCapacity}
            subtitle={`${rc.availableCapacity || 0} beds free`}
            icon={Building2}
            theme="purple"
            loading={loading}
          />
          <KpiCard
            title="Occupancy Rate"
            value={`${rc.occupancyRate || 0}%`}
            subtitle={`${rc.fullCenters || 0} shelters full`}
            icon={Activity}
            theme={rc.occupancyRate >= 80 ? 'rose' : 'slate'}
            badge={rc.fullCenters > 0 ? `${rc.fullCenters} FULL` : null}
            badgeTheme="rose"
            loading={loading}
          />
          <KpiCard
            title="Stock Inventory"
            value={res.totalAvailableStock}
            subtitle={`${res.lowStockCount || 0} low stock`}
            icon={Package}
            theme={res.lowStockCount > 0 ? 'amber' : 'emerald'}
            badge={res.lowStockCount > 0 ? 'LOW STOCK' : null}
            badgeTheme="amber"
            loading={loading}
          />
        </div>

        {/* View Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          {[
            { id: 'overview', label: 'Command Overview', icon: Layers },
            { id: 'map', label: 'GIS Live Map', icon: Activity },
            { id: 'incidents', label: 'Incident Telemetry', icon: AlertTriangle },
            { id: 'logistics', label: 'Resources & Shelters', icon: Package },
            { id: 'timeline', label: 'Audit Timeline', icon: RefreshCw }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Command Overview (Composite) */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Interactive GIS Command Map */}
          <CommandCenterMap mapData={mapEntities} loading={loading} />

          {/* Quick Dual Analytics Breakdowns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <EmergencyAnalytics data={emergencyData} loading={loading} />
            <ReliefRequestAnalytics data={reliefData} loading={loading} />
          </div>

          {/* Operational Timeline preview */}
          <ActivityTimeline
            activities={activityData.activities}
            meta={activityData.meta}
            loading={loading}
            onPageChange={handleTimelinePageChange}
          />
        </div>
      )}

      {/* Tab 2: Full GIS Command Map */}
      {activeTab === 'map' && (
        <div className="space-y-6">
          <CommandCenterMap mapData={mapEntities} loading={loading} />
        </div>
      )}

      {/* Tab 3: Incident Telemetry & Relief Requests */}
      {activeTab === 'incidents' && (
        <div className="space-y-8">
          <EmergencyAnalytics data={emergencyData} loading={loading} />
          <ReliefRequestAnalytics data={reliefData} loading={loading} />
        </div>
      )}

      {/* Tab 4: Logistics, Shelters & Volunteers */}
      {activeTab === 'logistics' && (
        <div className="space-y-8">
          <ResourceAnalytics data={resourceData} loading={loading} />
          <ReliefCenterAnalytics data={reliefCenterData} loading={loading} />
          <VolunteerAnalytics data={volunteerData} loading={loading} />
        </div>
      )}

      {/* Tab 5: Operational Audit Timeline */}
      {activeTab === 'timeline' && (
        <div className="space-y-6">
          <ActivityTimeline
            activities={activityData.activities}
            meta={activityData.meta}
            loading={loading}
            onPageChange={handleTimelinePageChange}
          />
        </div>
      )}
    </section>
  );
}
