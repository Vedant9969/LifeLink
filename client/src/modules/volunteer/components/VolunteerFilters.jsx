import React from 'react';
import { Search, Filter, RefreshCw, X } from 'lucide-react';

const SKILL_CATEGORIES = [
  { value: '', label: 'All Skill Categories' },
  { value: 'medical', label: 'Medical Assistance' },
  { value: 'rescue', label: 'Search & Rescue' },
  { value: 'evacuation', label: 'Evacuation' },
  { value: 'food_distribution', label: 'Food Distribution' },
  { value: 'transportation', label: 'Transportation' },
  { value: 'shelter_support', label: 'Shelter Support' },
  { value: 'first_aid', label: 'First Aid' },
  { value: 'logistics', label: 'Logistics' },
  { value: 'communication', label: 'Communications' }
];

const ASSISTANCE_TYPES = [
  { value: '', label: 'All Assistance Types' },
  { value: 'rescue', label: 'Rescue' },
  { value: 'medical', label: 'Medical' },
  { value: 'food', label: 'Food' },
  { value: 'water', label: 'Water' },
  { value: 'shelter', label: 'Shelter' },
  { value: 'evacuation', label: 'Evacuation' },
  { value: 'transportation', label: 'Transportation' }
];

export default function VolunteerFilters({ filters, setFilters, onReset }) {
  const handleChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.availabilityStatus || filters.assistanceType
  );

  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search volunteers or skills..."
            value={filters.search}
            onChange={(e) => handleChange('search', e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
          />
        </div>

        {/* Availability dropdown */}
        <select
          value={filters.availabilityStatus}
          onChange={(e) => handleChange('availabilityStatus', e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
        >
          <option value="">All Availability Statuses</option>
          <option value="available">Available for Duty</option>
          <option value="busy">On Active Mission (Busy)</option>
          <option value="unavailable">Off-Duty / Unavailable</option>
        </select>

        {/* Skill category dropdown */}
        <select
          value={filters.category}
          onChange={(e) => handleChange('category', e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
        >
          {SKILL_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>

        {/* Assistance type dropdown */}
        <select
          value={filters.assistanceType}
          onChange={(e) => handleChange('assistanceType', e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
        >
          {ASSISTANCE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      {hasActiveFilters && (
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500">Filters applied</span>
          <button
            onClick={onReset}
            className="text-amber-600 hover:text-amber-700 font-semibold flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear Filters</span>
          </button>
        </div>
      )}
    </div>
  );
}
