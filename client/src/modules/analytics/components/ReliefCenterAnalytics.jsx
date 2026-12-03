import React from 'react';
import DistributionBarChart from './DistributionBarChart';
import { Building2, AlertTriangle, Users, Bed } from 'lucide-react';

const CENTER_TYPE_COLORS = {
  shelter: 'blue',
  camp: 'amber',
  medical_clinic: 'red',
  food_distribution: 'emerald',
  warehouse: 'indigo'
};

export default function ReliefCenterAnalytics({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="h-24 bg-slate-100 rounded-xl" />
          <div className="h-24 bg-slate-100 rounded-xl" />
          <div className="h-24 bg-slate-100 rounded-xl" />
          <div className="h-24 bg-slate-100 rounded-xl" />
        </div>
      </div>
    );
  }

  const { summary = {}, typeDistribution = {}, capacityAlerts = [] } = data;

  const typeData = Object.entries(typeDistribution)
    .filter(([_, t]) => t.count > 0 || t.capacity > 0)
    .map(([typeKey, t]) => ({
      key: typeKey,
      label: typeKey.replace('_', ' '),
      value: t.capacity,
      color: CENTER_TYPE_COLORS[typeKey] || 'indigo'
    }));

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Operating Facilities</span>
          <div className="text-xl font-black text-slate-900 mt-1">{summary.totalCenters || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-200 bg-blue-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-blue-700 uppercase">Total Bed Capacity</span>
          <div className="text-xl font-black text-blue-700 mt-1">{(summary.totalCapacity || 0).toLocaleString()}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-indigo-700 uppercase">Current Occupancy</span>
          <div className="text-xl font-black text-indigo-700 mt-1">{(summary.totalOccupancy || 0).toLocaleString()}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-amber-700 uppercase">Overall Occupancy Rate</span>
          <div className="text-xl font-black text-amber-700 mt-1">{summary.overallOccupancyRate || 0}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Center Type Capacity */}
        <DistributionBarChart
          title="Bed Capacity by Facility Type"
          subtitle="Distribution of total shelter capacity"
          data={typeData}
          totalValue={summary.totalCapacity}
          emptyMessage="No relief center facilities registered"
        />

        {/* Capacity Alert Warnings Table */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">Shelter Capacity Warnings</h3>
              </div>
              <p className="text-xs text-slate-500">Facilities at or exceeding 80% occupancy threshold</p>
            </div>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              {capacityAlerts.length} shelters
            </span>
          </div>

          {capacityAlerts.length === 0 ? (
            <div className="py-12 text-center text-xs text-emerald-600 font-semibold flex flex-col items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">✓</span>
              All shelters currently operating within safe capacity limits
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-medium">
                    <th className="pb-2">Facility Name</th>
                    <th className="pb-2">Type</th>
                    <th className="pb-2 text-right">Occupancy</th>
                    <th className="pb-2 text-right">Avail</th>
                    <th className="pb-2 text-right">Utilization</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {capacityAlerts.map((c) => {
                    const rate = c.capacity > 0 ? Math.round((c.currentOccupancy / c.capacity) * 100) : 0;
                    const isFull = rate >= 100 || c.status === 'full';
                    return (
                      <tr key={c._id} className="hover:bg-amber-50/30 transition">
                        <td className="py-2.5 font-bold text-slate-900 pr-2">
                          {c.name}
                          <div className="text-[10px] text-slate-400 font-normal truncate max-w-[160px]">
                            {c.address}
                          </div>
                        </td>
                        <td className="py-2.5 capitalize text-slate-600">{c.centerType?.replace('_', ' ')}</td>
                        <td className="py-2.5 text-right font-mono font-bold text-slate-900">
                          {c.currentOccupancy} / {c.capacity}
                        </td>
                        <td className="py-2.5 text-right font-mono text-slate-500">
                          {c.availableCapacity}
                        </td>
                        <td className="py-2.5 text-right">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isFull 
                              ? 'bg-rose-600 text-white' 
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {rate}% {isFull ? 'FULL' : ''}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
