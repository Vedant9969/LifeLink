import React from 'react';
import { Search, RotateCcw, Package, UserCheck, Globe } from 'lucide-react';

export default function ReliefRequestFilters({ 
  filters, 
  onFilterChange, 
  activeTab, 
  onTabChange, 
  isAuthenticated 
}) {
  const handleInputChange = (field, value) => {
    onFilterChange({ ...filters, [field]: value });
  };

  const handleReset = () => {
    onFilterChange({
      search: '',
      status: '',
      priority: '',
      assistanceType: ''
    });
  };

  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
      {/* Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTabChange('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'all'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>All Relief Operations</span>
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => onTabChange('my')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'my'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>My Organization / Assigned</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 font-semibold"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Filters</span>
        </button>
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => handleInputChange('search', e.target.value)}
            placeholder="Search relief missions..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div>
          <select
            value={filters.status || ''}
            onChange={(e) => handleInputChange('status', e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-amber-500"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved for Dispatch</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="fulfilled">Fulfilled</option>
            <option value="closed">Closed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <select
            value={filters.priority || ''}
            onChange={(e) => handleInputChange('priority', e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-amber-500"
          >
            <option value="">All Priorities</option>
            <option value="P1_URGENT">P1 - Urgent</option>
            <option value="P2_HIGH">P2 - High</option>
            <option value="P3_NORMAL">P3 - Normal</option>
          </select>
        </div>

        <div>
          <select
            value={filters.assistanceType || ''}
            onChange={(e) => handleInputChange('assistanceType', e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-amber-500"
          >
            <option value="">All Categories</option>
            <option value="rescue">Rescue Operations</option>
            <option value="medical">Medical Assistance</option>
            <option value="water">Water Supply</option>
            <option value="food">Food Supplies</option>
            <option value="shelter">Shelter & Tents</option>
            <option value="evacuation">Evacuation</option>
            <option value="clothing">Clothing & Blankets</option>
            <option value="other">Other Supplies</option>
          </select>
        </div>
      </div>
    </div>
  );
}
