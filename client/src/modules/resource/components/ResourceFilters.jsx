import React from 'react';
import { Search, RotateCcw, AlertTriangle, CheckSquare, Square } from 'lucide-react';

const CATEGORIES = [
  { value: '', label: 'All Resource Categories' },
  { value: 'food', label: 'Food Rations' },
  { value: 'water', label: 'Clean Drinking Water' },
  { value: 'medicine', label: 'Medicine & Pharmaceuticals' },
  { value: 'medical_equipment', label: 'Medical Equipment & Trauma' },
  { value: 'clothing', label: 'Clothing & Warm Blankets' },
  { value: 'shelter', label: 'Shelter Kits & Tarps' },
  { value: 'hygiene', label: 'Hygiene & Sanitation' },
  { value: 'rescue_equipment', label: 'Rescue Equipment & Boats' },
  { value: 'transportation', label: 'Transportation & Fuel' },
  { value: 'communication', label: 'Communication Gear' },
  { value: 'other', label: 'Other Relief Items' }
];

export default function ResourceFilters({ filters, onChange, onReset }) {
  const hasActiveFilters = filters.search || filters.category || filters.condition || filters.lowStock || filters.availableOnly;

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
            placeholder="Search resources by name, unit, description, or supply source..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filters.category || ''}
            onChange={(e) => onChange('category', e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={filters.condition || ''}
            onChange={(e) => onChange('condition', e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
          >
            <option value="">All Conditions</option>
            <option value="new">New</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="expiring_soon">Expiring Soon</option>
          </select>

          {/* Low Stock Filter Button */}
          <button
            onClick={() => onChange('lowStock', !filters.lowStock)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 ${
              filters.lowStock
                ? 'bg-amber-50 text-amber-800 border-amber-300'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${filters.lowStock ? 'text-amber-600' : 'text-slate-400'}`} />
            <span>Low Stock Alerts</span>
          </button>

          {/* Available Only Filter Button */}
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
            <span>In Stock Only</span>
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
