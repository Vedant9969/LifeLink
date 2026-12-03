import React, { useState, useEffect } from 'react';
import EmergencyCard from './EmergencyCard';
import EmergencyFilters from './EmergencyFilters';
import EmergencyReportModal from './EmergencyReportModal';
import EmergencyDetailsModal from './EmergencyDetailsModal';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { 
  AlertTriangle, 
  Plus, 
  RefreshCw, 
  Inbox, 
  LifeBuoy, 
  CheckCircle2,
  Filter,
  Lock,
  UserCheck
} from 'lucide-react';

export default function EmergencySection({ onOpenAuth, onCreateReliefRequest }) {
  const { user, isAuthenticated } = useAuth();

  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'my'

  // Filter state
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    severity: '',
    emergencyType: ''
  });

  // Modals state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedEmergency, setSelectedEmergency] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const fetchEmergencies = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      setError(null);
      setEmergencies([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const endpoint = activeTab === 'my' ? '/emergencies/my' : '/emergencies';
      
      const queryParams = new URLSearchParams();
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.severity) queryParams.append('severity', filters.severity);
      if (filters.emergencyType) queryParams.append('emergencyType', filters.emergencyType);
      if (filters.search) queryParams.append('search', filters.search);

      const url = `${endpoint}?${queryParams.toString()}`;
      const res = await api.get(url);

      if (res.success && res.data?.emergencies) {
        setEmergencies(res.data.emergencies);
      } else {
        setEmergencies([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch emergency reports');
      setEmergencies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmergencies();
  }, [activeTab, filters, isAuthenticated]);

  const handleCreateClick = () => {
    if (!isAuthenticated) {
      if (onOpenAuth) onOpenAuth('login');
      return;
    }
    setReportModalOpen(true);
  };

  const handleEmergencyCreated = (newEmergency) => {
    setEmergencies((prev) => [newEmergency, ...prev]);
    fetchEmergencies();
  };

  const handleViewDetails = (emerg) => {
    setSelectedEmergency(emerg);
    setDetailsModalOpen(true);
  };

  const handleStatusUpdated = (updatedEmerg) => {
    setEmergencies((prev) =>
      prev.map((e) => (e._id === updatedEmerg._id ? updatedEmerg : e))
    );
    setSelectedEmergency(updatedEmerg);
  };

  const handleEmergencyCancelled = (id) => {
    setEmergencies((prev) => prev.filter((e) => e._id !== id));
    setDetailsModalOpen(false);
  };

  const handleQuickVerify = async (emerg) => {
    try {
      const res = await api.patch(`/emergencies/${emerg._id}/status`, {
        status: 'verified',
        priority: 'P1_URGENT',
        notes: 'Fast-track verified by official triage'
      });
      if (res.success) {
        handleStatusUpdated(res.data.emergency);
      }
    } catch (err) {
      alert('Verification failed: ' + err.message);
    }
  };

  return (
    <section className="space-y-5">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              Emergency Management
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
              Live Incidents
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Real-time geospatial incident reporting, triage verification, and response tracking
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchEmergencies}
            disabled={loading}
            className="p-2.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-50 transition"
            title="Refresh emergencies list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleCreateClick}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-200 transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Report New Emergency</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <EmergencyFilters
        filters={filters}
        onFilterChange={setFilters}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isAuthenticated={isAuthenticated}
      />

      {/* Error notification */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 space-y-1">
          <p className="font-bold">Error loading emergencies:</p>
          <p>{error}</p>
        </div>
      )}

      {/* Cards list / Grid */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin text-rose-500" />
          <span className="text-xs font-medium">Loading incident reports...</span>
        </div>
      ) : !isAuthenticated ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Authentication Required</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Please log in or register an account to view active emergency reports, broadcast SOS incidents, and track field rescue operations.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              onClick={() => onOpenAuth && onOpenAuth('login')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-200 transition"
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
      ) : emergencies.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Inbox className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Emergency Incidents Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {activeTab === 'my'
              ? "You haven't reported any emergencies yet. If you are in distress, click below."
              : 'No incidents match your current filter parameters or no active emergencies logged.'}
          </p>
          <button
            onClick={handleCreateClick}
            className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-200 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Report First Emergency Incident</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {emergencies.map((emerg) => (
            <EmergencyCard
              key={emerg._id}
              emergency={emerg}
              currentUserId={user?._id}
              userRole={user?.role}
              onViewDetails={handleViewDetails}
              onCancelEmergency={() => handleEmergencyCancelled(emerg._id)}
              onQuickVerify={handleQuickVerify}
            />
          ))}
        </div>
      )}

      {/* Report Modal */}
      <EmergencyReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        onEmergencyCreated={handleEmergencyCreated}
      />

      {/* Details Modal */}
      <EmergencyDetailsModal
        emergency={selectedEmergency}
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        currentUserId={user?._id}
        userRole={user?.role}
        onStatusUpdated={handleStatusUpdated}
        onEmergencyCancelled={handleEmergencyCancelled}
        onCreateReliefRequest={onCreateReliefRequest}
      />
    </section>
  );
}
