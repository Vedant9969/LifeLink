import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Boxes, 
  Plus, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  SendHorizontal, 
  ShieldCheck, 
  AlertCircle 
} from 'lucide-react';
import ResourceCard from './ResourceCard';
import ResourceFilters from './ResourceFilters';
import ResourceFormModal from './ResourceFormModal';
import ResourceStockModal from './ResourceStockModal';
import ResourceAllocationModal from './ResourceAllocationModal';
import ResourceDetailsModal from './ResourceDetailsModal';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';

export default function ResourceInventorySection({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const canManage = isAuthenticated && ['admin', 'ngo', 'hospital'].includes(user?.role);

  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedStockResource, setSelectedStockResource] = useState(null);
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [selectedAllocateResource, setSelectedAllocateResource] = useState(null);
  const [allocationModalOpen, setAllocationModalOpen] = useState(false);
  const [selectedDetailsId, setSelectedDetailsId] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // Filters state
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    condition: '',
    lowStock: false,
    availableOnly: false
  });

  const fetchResources = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.category) params.append('category', filters.category);
      if (filters.condition) params.append('condition', filters.condition);
      if (filters.lowStock) params.append('lowStock', 'true');
      if (filters.availableOnly) params.append('availableOnly', 'true');
      params.append('limit', '50');

      const res = await api.get(`/resources?${params.toString()}`);
      if (res.success && res.data?.resources) {
        setResources(res.data.resources);
      } else {
        setResources([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch inventory supplies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, [filters, isAuthenticated]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      category: '',
      condition: '',
      lowStock: false,
      availableOnly: false
    });
  };

  const handleOpenStock = (res) => {
    setSelectedStockResource(res);
    setStockModalOpen(true);
  };

  const handleOpenAllocate = (res) => {
    setSelectedAllocateResource(res);
    setAllocationModalOpen(true);
  };

  const handleOpenDetails = (res) => {
    setSelectedDetailsId(res._id);
    setDetailsModalOpen(true);
  };

  // KPI Calculations
  const totalStockUnits = resources.reduce((acc, r) => acc + (r.quantity || 0), 0);
  const totalAvailableUnits = resources.reduce((acc, r) => acc + (r.availableQuantity || 0), 0);
  const totalReservedUnits = resources.reduce((acc, r) => acc + (r.reservedQuantity || 0), 0);
  const lowStockCount = resources.filter((r) => r.availableQuantity <= (r.minimumStockLevel || 10)).length;

  return (
    <section className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              Supply Logistics
            </span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2">
            <span>Resources & Supply Inventory</span>
            <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
              {resources.length} items
            </span>
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Track disaster rations, drinking water stockpiles, medical trauma equipment, and reserve supplies with verified audit trails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchResources}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition disabled:opacity-50"
            title="Refresh inventory"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {canManage && (
            <button
              onClick={() => setFormModalOpen(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 shadow-sm shadow-indigo-200"
            >
              <Plus className="w-4 h-4" />
              <span>Add Resource</span>
            </button>
          )}
        </div>
      </div>

      {/* Aggregate KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">UNIQUE SUPPLY LINES</span>
          <div className="flex items-center gap-2 mt-1">
            <Boxes className="w-4 h-4 text-indigo-600" />
            <span className="text-xl font-black text-slate-900">{resources.length}</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">AVAILABLE STOCK</span>
          <div className="flex items-center gap-2 mt-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="text-xl font-black text-emerald-600">{totalAvailableUnits}</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">RESERVED FOR MISSIONS</span>
          <div className="flex items-center gap-2 mt-1">
            <SendHorizontal className="w-4 h-4 text-amber-600" />
            <span className="text-xl font-black text-amber-600">{totalReservedUnits}</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">LOW STOCK ALERTS</span>
          <div className="flex items-center gap-2 mt-1">
            <AlertTriangle className={`w-4 h-4 ${lowStockCount > 0 ? 'text-rose-600' : 'text-slate-400'}`} />
            <span className={`text-xl font-black ${lowStockCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {lowStockCount}
            </span>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <ResourceFilters 
        filters={filters} 
        onChange={handleFilterChange} 
        onReset={handleResetFilters} 
      />

      {/* Grid of Resource Cards */}
      {loading ? (
        <div className="py-16 text-center text-slate-400 text-xs">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
          <span>Syncing inventory supplies...</span>
        </div>
      ) : error ? (
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-2">
          <AlertCircle className="w-6 h-6 text-rose-600 mx-auto" />
          <p className="text-xs font-semibold text-rose-800">{error}</p>
        </div>
      ) : resources.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800">No Inventory Items Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No disaster resources match your current filter parameters. Clear filters or intake new supplies into inventory.
            </p>
          </div>
          {canManage && (
            <button
              onClick={() => setFormModalOpen(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition"
            >
              Log First Supply Item
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {resources.map((resource) => (
            <ResourceCard
              key={resource._id}
              resource={resource}
              onViewDetails={handleOpenDetails}
              onManageStock={handleOpenStock}
              onAllocate={handleOpenAllocate}
              canManage={canManage}
            />
          ))}
        </div>
      )}

      {/* Add Resource Modal */}
      <ResourceFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSuccess={fetchResources}
      />

      {/* Stock Management Modal */}
      <ResourceStockModal
        isOpen={stockModalOpen}
        onClose={() => setStockModalOpen(false)}
        resource={selectedStockResource}
        onSuccess={fetchResources}
      />

      {/* Resource Allocation Modal */}
      <ResourceAllocationModal
        isOpen={allocationModalOpen}
        onClose={() => setAllocationModalOpen(false)}
        resource={selectedAllocateResource}
        onSuccess={fetchResources}
      />

      {/* Audit History Details Modal */}
      <ResourceDetailsModal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        resourceId={selectedDetailsId}
        onRefresh={fetchResources}
        canManage={canManage}
      />
    </section>
  );
}
