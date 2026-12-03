import React from 'react';
import DistributionBarChart from './DistributionBarChart';
import { Users, Award, CheckCircle2, Clock } from 'lucide-react';

const AVAILABILITY_COLORS = {
  available: 'emerald',
  busy: 'amber',
  unavailable: 'slate'
};

const SKILL_COLORS = {
  medical: 'red',
  rescue: 'rose',
  logistics: 'blue',
  driving: 'amber',
  technical: 'purple',
  general: 'emerald'
};

export default function VolunteerAnalytics({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
        <div className="h-64 bg-slate-100 rounded-2xl" />
        <div className="h-64 bg-slate-100 rounded-2xl" />
      </div>
    );
  }

  const { summary = {}, availabilityDistribution = {}, skillsDistribution = {} } = data;

  const availabilityData = Object.entries(availabilityDistribution).map(([st, count]) => ({
    key: st,
    label: st,
    value: count,
    color: AVAILABILITY_COLORS[st] || 'blue'
  }));

  const skillsData = Object.entries(skillsDistribution).map(([skill, count]) => ({
    key: skill,
    label: skill.replace('_', ' '),
    value: count,
    color: SKILL_COLORS[skill] || 'indigo'
  }));

  const totalSkillsCount = skillsData.reduce((sum, s) => sum + s.value, 0);

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Registered Volunteers</span>
          <div className="text-xl font-black text-slate-900 mt-1">{summary.total || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase">Ready For Dispatch</span>
          <div className="text-xl font-black text-emerald-700 mt-1">{summary.available || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-amber-700 uppercase">Currently On Mission</span>
          <div className="text-xl font-black text-amber-700 mt-1">{summary.busy || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-indigo-700 uppercase">Completed Missions</span>
          <div className="text-xl font-black text-indigo-700 mt-1">{summary.completedDeployments || 0}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Availability Status */}
        <DistributionBarChart
          title="Responder Readiness & Availability"
          subtitle="Real-time operational status"
          data={availabilityData}
          totalValue={summary.total}
          emptyMessage="No volunteer profiles registered"
        />

        {/* Skills Breakdown */}
        <DistributionBarChart
          title="Volunteer Skill Capabilities"
          subtitle="Certified proficiencies across field corps"
          data={skillsData}
          totalValue={totalSkillsCount}
          emptyMessage="No volunteer skills recorded"
        />
      </div>
    </div>
  );
}
