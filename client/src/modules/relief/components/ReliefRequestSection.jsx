import React, { useState, useEffect } from 'react';
import ReliefRequestCard from './ReliefRequestCard';
import ReliefRequestFilters from './ReliefRequestFilters';
import ReliefRequestFormModal from './ReliefRequestFormModal';
import ReliefRequestDetailsModal from './ReliefRequestDetailsModal';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { 
  Package, 
  Plus, 
  RefreshCw, 
  Inbox, 
  ShieldAlert, 
  CheckCircle2,
  Lock,
  UserCheck
} from 'lucide-react';

export default function ReliefRequestSection({ onOpenAuth, externalEmergency, onClearExternalEmergency }) {
  const { user, isAuthenticated } = useAuth();

  const [reliefRequests, setReliefRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'my'

  // Filter state
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    assistanceType: ''
  });

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [prefilledEmergency, setPrefilledEmergency] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const canCreate = user && ['admin', 'ngo', 'hospital'].includes(user.role);

  useEffect(() => {
    if (externalEmergency) {
      setPrefilledEmergency(externalEmergency);
      setCreateModalOpen(true);
    }
  }, [externalEmergency]);

  const fetchReliefRequests = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      setError(null);
      setReliefRequests([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const endpoint = activeTab === 'my' ? '/relief-requests/my' : '/relief-requests';
      
      const queryParams = new URLSearchParams();
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.priority) queryParams.append('priority', filters.priority);
      if (filters.assistanceType) queryParams.append('assistanceType', filters.assistanceType);
      if (filters.search) queryParams.append('search', filters.search);

      const url = `${endpoint}?${queryParams.toString()}`;
      const res = await api.get(url);

      if (res.success && res.data?.reliefRequests) {
        setReliefRequests(res.data.reliefRequests);
      } else {
        setReliefRequests([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch relief requests');
      setReliefRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReliefRequests();
  }, [activeTab, filters, isAuthenticated]);

  const handleCreateClick = () => {
    if (!isAuthenticated) {
      if (onOpenAuth) onOpenAuth('login');
      return;
    }
    if (!canCreate) {
      alert('Only NGOs, Hospitals, and Administrators can authorize and issue formal relief requests.');
      return;
    }
    setPrefilledEmergency(null);
    setCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setCreateModalOpen(false);
    setPrefilledEmergency(null);
    if (onClearExternalEmergency) onClearExternalEmergency();
  };

  const handleRequestCreated = (newRequest) => {
    setReliefRequests((prev) => [newRequest, ...prev]);
    fetchReliefRequests();
    handleCloseCreateModal();
  };

  const handleViewDetails = (req) => {
    setSelectedRequest(req);
    setDetailsModalOpen(true);
  };

  const handleStatusUpdated = (updatedReq) => {
    setReliefRequests((prev) =>
      prev.map((r) => (r._id === updatedReq._id ? updatedReq : r))
    );
    setSelectedRequest(updatedReq);
  };

  const handleRequestCancelled = (id) => {
    setReliefRequests((prev) => prev.filter((r) => r._id !== id));
    setDetailsModalOpen(false);
  };

  return (
    <section className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              Relief Operations
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              Field Missions
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Coordinating resource distribution, rescue missions, and supply allocations for verified emergencies
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchReliefRequests}
            disabled={loading}
            className="p-2.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-50 transition"
            title="Refresh relief requests list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {canCreate && (
            <button
              onClick={handleCreateClick}
              className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold shadow-md shadow-amber-200 transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Create Relief Request</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <ReliefRequestFilters
        filters={filters}
        onFilterChange={setFilters}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isAuthenticated={isAuthenticated}
      />

      {/* Error display */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 space-y-1">
          <p className="font-bold">Error loading relief requests:</p>
          <p>{error}</p>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin text-amber-500" />
          <span className="text-xs font-medium">Loading relief missions...</span>
        </div>
      ) : !isAuthenticated ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Authentication Required</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Please log in with an authorized account (Admin, NGO, Hospital, or Volunteer) to view and manage relief missions and supply requests.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              onClick={() => onOpenAuth && onOpenAuth('login')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md transition"
            >
              <UserCheck className="w-4 h-4" />
              <span>Log In to View</span>
            </button>
            <button
              onClick={() => onOpenAuth && onOpenAuth('register')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
            >
              <span>Create Account</span>
            </button>
          </div>
        </div>
      ) : reliefRequests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <Inbox className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Relief Requests Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {activeTab === 'my'
              ? "No relief requests associated with your account or organization yet."
              : 'No relief operations match the current filter criteria.'}
          </p>
          {canCreate && (
            <button
              onClick={handleCreateClick}
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold shadow-md shadow-amber-200 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Relief Request</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reliefRequests.map((req) => (
            <ReliefRequestCard
              key={req._id}
              reliefRequest={req}
              currentUserId={user?._id}
              userRole={user?.role}
              onViewDetails={handleViewDetails}
              onCancelRequest={() => handleRequestCancelled(req._id)}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      <ReliefRequestFormModal
        isOpen={createModalOpen}
        onClose={handleCloseCreateModal}
        prefilledEmergency={prefilledEmergency}
        onReliefRequestCreated={handleRequestCreated}
      />

      {/* Details Modal */}
      <ReliefRequestDetailsModal
        reliefRequest={selectedRequest}
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        currentUserId={user?._id}
        userRole={user?.role}
        onStatusUpdated={handleStatusUpdated}
        onReliefRequestCancelled={handleRequestCancelled}
      />
    </section>
  );
}
