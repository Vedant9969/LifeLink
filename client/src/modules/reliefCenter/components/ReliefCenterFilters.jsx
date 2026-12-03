import React from 'react';
import { Search, Filter, RotateCcw, CheckSquare, Square } from 'lucide-react';

const CENTER_TYPES = [
  { value: '', label: 'All Facility Types' },
  { value: 'shelter', label: 'Safe Shelters' },
  { value: 'warehouse', label: 'Logistics Warehouses' },
  { value: 'medical_clinic', label: 'Field Medical Clinics' },
  { value: 'distribution_hub', label: 'Distribution Hubs' },
  { value: 'food_kitchen', label: 'Community Food Kitchens' },
  { value: 'staging_area', label: 'Emergency Staging Areas' },
  { value: 'other', label: 'Other Facilities' }
];

export default function ReliefCenterFilters({ filters, onChange, onReset }) {
  const hasActiveFilters = filters.search || filters.centerType || filters.status || filters.availableOnly;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-sm">
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => onChange('search', e.target.value)}
            placeholder="Search relief center by name, city, address or facilities..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filters.centerType || ''}
            onChange={(e) => onChange('centerType', e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
          >
            {CENTER_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            value={filters.status || ''}
            onChange={(e) => onChange('status', e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
          >
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="full">Full / At Capacity</option>
          </select>

          {/* Available Capacity Only Toggle */}
          <button
            onClick={() => onChange('availableOnly', !filters.availableOnly)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
              filters.availableOnly
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {filters.availableOnly ? (
              <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Square className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>Available Spots Only</span>
          </button>

          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200 transition inline-flex items-center gap-1"
              title="Clear all filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
