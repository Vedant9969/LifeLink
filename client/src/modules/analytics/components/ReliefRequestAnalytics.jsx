import React from 'react';
import DistributionBarChart from './DistributionBarChart';
import TrendLineChart from './TrendLineChart';

const PRIORITY_COLORS = {
  P1_URGENT: 'rose',
  P2_HIGH: 'amber',
  P3_NORMAL: 'blue',
  P4_LOW: 'slate'
};

const ASSISTANCE_COLORS = {
  rescue: 'rose',
  medical: 'red',
  food: 'amber',
  water: 'cyan',
  shelter: 'indigo',
  logistics: 'slate'
};

export default function ReliefRequestAnalytics({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
        <div className="h-64 bg-slate-100 rounded-2xl" />
        <div className="h-64 bg-slate-100 rounded-2xl" />
      </div>
    );
  }

  const { summary = {}, statusDistribution = {}, assistanceTypeDistribution = {}, priorityDistribution = {}, trends = [] } = data;

  const priorityData = Object.entries(priorityDistribution).map(([p, count]) => ({
    key: p,
    label: p.replace('_', ' '),
    value: count,
    color: PRIORITY_COLORS[p] || 'blue'
  }));

  const assistanceData = Object.entries(assistanceTypeDistribution).map(([type, count]) => ({
    key: type,
    label: type,
    value: count,
    color: ASSISTANCE_COLORS[type] || 'indigo'
  }));

  const activeCount = (summary.pending || 0) + (summary.approved || 0) + (summary.assigned || 0) + (summary.in_progress || 0);

  return (
    <div className="space-y-6">
      {/* Sub-summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Requests</span>
          <div className="text-xl font-black text-slate-900 mt-1">{summary.total || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-amber-700 uppercase">Pending Triage</span>
          <div className="text-xl font-black text-amber-700 mt-1">{summary.pending || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-indigo-700 uppercase">Active Execution</span>
          <div className="text-xl font-black text-indigo-700 mt-1">{activeCount}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase">Fulfilled</span>
          <div className="text-xl font-black text-emerald-700 mt-1">{summary.fulfilled || 0}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Priority breakdown */}
        <DistributionBarChart
          title="Relief Request Priority Triage"
          subtitle="Severity and urgency distribution"
          data={priorityData}
          totalValue={summary.total}
          emptyMessage="No relief requests recorded"
        />

        {/* Assistance type breakdown */}
        <DistributionBarChart
          title="Assistance Category Breakdown"
          subtitle="Required resources and field support"
          data={assistanceData}
          totalValue={summary.total}
          emptyMessage="No assistance categories recorded"
        />
      </div>

      {/* Velocity Trend */}
      <div>
        <TrendLineChart
          title="14-Day Relief Request Volume"
          subtitle="Daily volume of incoming aid requests"
          data={trends}
          lineColor="#2563eb"
        />
      </div>
    </div>
  );
}
