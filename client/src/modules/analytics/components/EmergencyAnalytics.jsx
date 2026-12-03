import React from 'react';
import DistributionBarChart from './DistributionBarChart';
import TrendLineChart from './TrendLineChart';
import { AlertTriangle, ShieldCheck, Flame, Users } from 'lucide-react';

const SEVERITY_COLORS = {
  critical: 'rose',
  high: 'amber',
  medium: 'blue',
  low: 'slate'
};

const STATUS_COLORS = {
  reported: 'amber',
  verified: 'indigo',
  assigned: 'blue',
  in_progress: 'cyan',
  resolved: 'emerald',
  cancelled: 'slate',
  rejected: 'rose'
};

export default function EmergencyAnalytics({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
        <div className="h-64 bg-slate-100 rounded-2xl" />
        <div className="h-64 bg-slate-100 rounded-2xl" />
        <div className="h-64 bg-slate-100 rounded-2xl" />
      </div>
    );
  }

  const { summary = {}, statusDistribution = {}, severityDistribution = {}, typeDistribution = {}, trends = [] } = data;

  // Format severity distribution for chart
  const severityData = Object.entries(severityDistribution).map(([sev, count]) => ({
    key: sev,
    label: sev,
    value: count,
    color: SEVERITY_COLORS[sev] || 'slate'
  }));

  // Format status distribution for chart
  const statusData = Object.entries(statusDistribution).map(([st, count]) => ({
    key: st,
    label: st.replace('_', ' '),
    value: count,
    color: STATUS_COLORS[st] || 'blue'
  }));

  // Format type distribution
  const typeData = Object.entries(typeDistribution)
    .filter(([_, count]) => count > 0)
    .map(([type, count]) => ({
      key: type,
      label: type,
      value: count,
      color: 'indigo'
    }));

  return (
    <div className="space-y-6">
      {/* Sub-summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Incidents</span>
          <div className="text-xl font-black text-slate-900 mt-1">{summary.total || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-rose-700 uppercase">Active / Unresolved</span>
          <div className="text-xl font-black text-rose-700 mt-1">{summary.active || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase">Resolved</span>
          <div className="text-xl font-black text-emerald-700 mt-1">{summary.resolved || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">People Affected</span>
          <div className="text-xl font-black text-slate-900 mt-1">{(summary.totalPeopleAffected || 0).toLocaleString()}</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Severity Distribution */}
        <DistributionBarChart
          title="Incident Severity Breakdown"
          subtitle="Threat classification of reported emergencies"
          data={severityData}
          totalValue={summary.total}
          emptyMessage="No emergencies reported"
        />

        {/* Status Lifecycle Distribution */}
        <DistributionBarChart
          title="Incident Lifecycle Status"
          subtitle="Triage and response progress"
          data={statusData}
          totalValue={summary.total}
          emptyMessage="No status updates available"
        />
      </div>

      {/* Trend and Category Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TrendLineChart
            title="14-Day Emergency Velocity"
            subtitle="Daily new emergency reports over the last two weeks"
            data={trends}
            lineColor="#e11d48"
          />
        </div>
        <div>
          <DistributionBarChart
            title="Disaster Category Breakdown"
            subtitle="Types of hazard events"
            data={typeData}
            totalValue={summary.total}
            emptyMessage="No category records"
          />
        </div>
      </div>
    </div>
  );
}
