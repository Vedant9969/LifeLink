import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  MapPin, 
  Plus, 
  RefreshCw, 
  Map, 
  LayoutGrid, 
  Users, 
  Home, 
  ShieldCheck, 
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import ReliefCenterCard from './ReliefCenterCard';
import ReliefCenterFilters from './ReliefCenterFilters';
import ReliefCenterFormModal from './ReliefCenterFormModal';
import ReliefCenterDetailsModal from './ReliefCenterDetailsModal';
import ReliefCenterMap from './ReliefCenterMap';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';

export default function ReliefCenterSection({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const canRegister = isAuthenticated && ['admin', 'ngo'].includes(user?.role);
  const canManage = isAuthenticated && ['admin', 'ngo', 'hospital'].includes(user?.role);

  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // View mode: 'grid' vs 'map'
  const [viewMode, setViewMode] = useState('grid');
  const [focusedCenter, setFocusedCenter] = useState(null);

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState(null);
  const [selectedCenterId, setSelectedCenterId] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // Filters state
  const [filters, setFilters] = useState({
    search: '',
    centerType: '',
    status: '',
    availableOnly: false
  });

  const fetchReliefCenters = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.centerType) params.append('centerType', filters.centerType);
      if (filters.status) params.append('status', filters.status);
      if (filters.availableOnly) params.append('availableOnly', 'true');
      params.append('limit', '50');

      const res = await api.get(`/relief-centers?${params.toString()}`);
      if (res.success && res.data?.centers) {
        setCenters(res.data.centers);
      } else {
        setCenters([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch relief centers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReliefCenters();
  }, [filters, isAuthenticated]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      centerType: '',
      status: '',
      availableOnly: false
    });
  };

  const handleLocateOnMap = (center) => {
    setFocusedCenter(center);
    setViewMode('map');
  };

  const handleOpenDetails = (center) => {
    setSelectedCenterId(center._id);
    setDetailsModalOpen(true);
  };

  // Aggregated capacity stats
  const totalCapacity = centers.reduce((acc, c) => acc + (c.capacity || 0), 0);
  const totalOccupied = centers.reduce((acc, c) => acc + (c.currentOccupancy || 0), 0);
  const totalAvailable = centers.reduce((acc, c) => acc + (c.availableCapacity || 0), 0);

  return (
    <section className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Shelters & Facilities
            </span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2">
            <span>Relief Centers & Safe Havens</span>
            <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
              {centers.length} facilities
            </span>
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Live capacity monitoring, occupancy tracking, and geospatial discovery for evacuation shelters, field clinics, and warehouses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View switcher */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                viewMode === 'grid' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                viewMode === 'map' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Map className="w-3.5 h-3.5 text-rose-500" />
              <span>GIS Map</span>
            </button>
          </div>

          <button
            onClick={fetchReliefCenters}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition disabled:opacity-50"
            title="Refresh relief centers"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {canRegister && (
            <button
              onClick={() => {
                setEditingCenter(null);
                setFormModalOpen(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 shadow-sm shadow-indigo-200"
            >
              <Plus className="w-4 h-4" />
              <span>Register Center</span>
            </button>
          )}
        </div>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">FACILITIES LOGGED</span>
          <div className="flex items-center gap-2 mt-1">
            <Building2 className="w-4 h-4 text-indigo-600" />
            <span className="text-xl font-black text-slate-900">{centers.length}</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">TOTAL BED CAPACITY</span>
          <div className="flex items-center gap-2 mt-1">
            <Home className="w-4 h-4 text-slate-600" />
            <span className="text-xl font-black text-slate-900">{totalCapacity}</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">CURRENTLY OCCUPIED</span>
          <div className="flex items-center gap-2 mt-1">
            <Users className="w-4 h-4 text-amber-600" />
            <span className="text-xl font-black text-slate-900">{totalOccupied}</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">AVAILABLE SPOTS</span>
          <div className="flex items-center gap-2 mt-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="text-xl font-black text-emerald-600">{totalAvailable}</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <ReliefCenterFilters 
        filters={filters} 
        onChange={handleFilterChange} 
        onReset={handleResetFilters} 
      />

      {/* Main Content: Map View or Grid View */}
      {viewMode === 'map' ? (
        <div className="space-y-2">
          <ReliefCenterMap 
            centers={centers} 
            focusedCenter={focusedCenter} 
            onSelectCenter={handleOpenDetails} 
          />
        </div>
      ) : (
        <>
          {loading ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
              <span>Loading relief centers...</span>
            </div>
          ) : error ? (
            <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-2">
              <AlertCircle className="w-6 h-6 text-rose-600 mx-auto" />
              <p className="text-xs font-semibold text-rose-800">{error}</p>
            </div>
          ) : centers.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-800">No Relief Centers Found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No relief facilities match your current query filters. Reset filters or register a new shelter.
                </p>
              </div>
              {canRegister && (
                <button
                  onClick={() => setFormModalOpen(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Register First Center
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {centers.map((center) => (
                <ReliefCenterCard
                  key={center._id}
                  center={center}
                  onViewDetails={handleOpenDetails}
                  onUpdateOccupancy={handleOpenDetails}
                  onLocateOnMap={handleLocateOnMap}
                  canManage={canManage}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Register / Edit Modal */}
      <ReliefCenterFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSuccess={fetchReliefCenters}
        initialData={editingCenter}
      />

      {/* Details & Capacity Management Modal */}
      <ReliefCenterDetailsModal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        centerId={selectedCenterId}
        canManage={canManage}
        onRefresh={fetchReliefCenters}
      />
    </section>
  );
}
