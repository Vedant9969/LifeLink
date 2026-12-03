import React, { useState, useEffect } from 'react';
import VolunteerProfileCard from './VolunteerProfileCard';
import VolunteerProfileModal from './VolunteerProfileModal';
import VolunteerCard from './VolunteerCard';
import VolunteerFilters from './VolunteerFilters';
import VolunteerDetailsModal from './VolunteerDetailsModal';
import ReliefRequestCard from '../../relief/components/ReliefRequestCard';
import ReliefRequestDetailsModal from '../../relief/components/ReliefRequestDetailsModal';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { 
  Users, 
  Sparkles, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  RefreshCw, 
  Inbox, 
  ShieldCheck,
  AlertCircle,
  PackageCheck
} from 'lucide-react';

export default function VolunteerSection({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();

  const isVolunteer = user?.role === 'volunteer';
  const isCoordinator = user && ['admin', 'ngo', 'hospital'].includes(user.role);

  // Volunteer Own Profile State
  const [ownProfile, setOwnProfile] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [assignedMissions, setAssignedMissions] = useState([]);
  const [loadingMissions, setLoadingMissions] = useState(false);

  // Coordinator Directory State
  const [volunteers, setVolunteers] = useState([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [directoryError, setDirectoryError] = useState(null);
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // Selected Relief Request for mission details
  const [selectedMission, setSelectedMission] = useState(null);
  const [missionModalOpen, setMissionModalOpen] = useState(false);

  // Filter state
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    availabilityStatus: '',
    assistanceType: ''
  });

  // Fetch Own Profile & Missions for Volunteers
  const fetchOwnVolunteerData = async () => {
    if (!isAuthenticated || !isVolunteer) return;
    try {
      const res = await api.get('/volunteers/me');
      if (res.success && res.data?.profile) {
        setOwnProfile(res.data.profile);
      }
    } catch (err) {
      console.error('Failed to fetch volunteer profile:', err);
    }

    // Fetch assigned relief requests
    setLoadingMissions(true);
    try {
      const res = await api.get('/relief-requests/my');
      if (res.success && res.data?.reliefRequests) {
        setAssignedMissions(res.data.reliefRequests);
      }
    } catch (err) {
      console.error('Failed to fetch assigned relief requests:', err);
    } finally {
      setLoadingMissions(false);
    }
  };

  // Fetch Volunteer Directory for Coordinators
  const fetchVolunteerDirectory = async () => {
    if (!isAuthenticated || !isCoordinator) return;
    setLoadingDirectory(true);
    setDirectoryError(null);

    try {
      const queryParams = new URLSearchParams();
      if (filters.search) queryParams.append('search', filters.search);
      if (filters.category) queryParams.append('category', filters.category);
      if (filters.availabilityStatus) queryParams.append('availabilityStatus', filters.availabilityStatus);
      if (filters.assistanceType) queryParams.append('assistanceType', filters.assistanceType);

      const res = await api.get(`/volunteers?${queryParams.toString()}`);
      if (res.success && res.data?.volunteers) {
        setVolunteers(res.data.volunteers);
      } else {
        setVolunteers([]);
      }
    } catch (err) {
      setDirectoryError(err.message || 'Failed to fetch volunteer network');
      setVolunteers([]);
    } finally {
      setLoadingDirectory(false);
    }
  };

  useEffect(() => {
    if (isVolunteer) {
      fetchOwnVolunteerData();
    } else if (isCoordinator) {
      fetchVolunteerDirectory();
    }
  }, [isAuthenticated, user?.role, filters]);

  const handleResetFilters = () => {
    setFilters({
      search: '',
      category: '',
      availabilityStatus: '',
      assistanceType: ''
    });
  };

  const handleViewVolunteerDetails = (v) => {
    setSelectedVolunteer(v);
    setDetailsModalOpen(true);
  };

  const handleViewMission = (mission) => {
    setSelectedMission(mission);
    setMissionModalOpen(true);
  };

  const handleMissionStatusUpdated = (updated) => {
    setAssignedMissions((prev) =>
      prev.map((m) => (m._id === updated._id ? updated : m))
    );
    setSelectedMission(updated);
    fetchOwnVolunteerData(); // Refresh profile stats
  };

  return (
    <section className="space-y-6">
      {/* Section Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              {isVolunteer ? 'My Volunteer Workspace' : 'Volunteer Network'}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              Field Responders
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isVolunteer
              ? 'Manage your operational availability, rescue skills, and live relief mission assignments'
              : 'Mobilize, filter, and assign verified field volunteers to active relief requests'}
          </p>
        </div>

        {isCoordinator && (
          <button
            onClick={fetchVolunteerDirectory}
            disabled={loadingDirectory}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingDirectory ? 'animate-spin' : ''}`} />
            <span>Refresh Roster</span>
          </button>
        )}
      </div>

      {/* Case 1: Logged-in Volunteer View */}
      {isVolunteer && (
        <div className="space-y-6">
          <VolunteerProfileCard
            profile={ownProfile}
            onEditClick={() => setProfileModalOpen(true)}
            onProfileUpdated={(updated) => setOwnProfile(updated)}
          />

          {/* Assigned Missions List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-amber-500" />
                <span>My Assigned Relief Missions ({assignedMissions.length})</span>
              </h3>
              <button
                onClick={fetchOwnVolunteerData}
                className="text-xs text-amber-600 font-semibold hover:underline"
              >
                Refresh
              </button>
            </div>

            {loadingMissions ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-amber-500" />
                <p className="text-xs">Loading your assigned missions...</p>
              </div>
            ) : assignedMissions.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-2">
                <Clock className="w-8 h-8 text-slate-300 mx-auto" />
                <h4 className="text-sm font-bold text-slate-700">No Active Missions Assigned</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  When a coordinator assigns you to a verified disaster relief request, it will appear here for you to accept and execute.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {assignedMissions.map((m) => (
                  <ReliefRequestCard
                    key={m._id}
                    reliefRequest={m}
                    currentUserId={user?._id}
                    userRole={user?.role}
                    onViewDetails={handleViewMission}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Case 2: Coordinator View (Admin, NGO, Hospital) */}
      {isCoordinator && (
        <div className="space-y-5">
          <VolunteerFilters
            filters={filters}
            setFilters={setFilters}
            onReset={handleResetFilters}
          />

          {directoryError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{directoryError}</span>
            </div>
          )}

          {loadingDirectory ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-amber-500" />
              <p className="text-xs">Loading volunteer directory...</p>
            </div>
          ) : volunteers.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center space-y-2">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">No Volunteers Found</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No volunteers match the current filters. Clear filters or register volunteer accounts to view the roster.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {volunteers.map((vol) => (
                <VolunteerCard
                  key={vol._id}
                  volunteer={vol}
                  onViewDetails={handleViewVolunteerDetails}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Case 3: Public / Victim View */}
      {!isVolunteer && !isCoordinator && (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-bold border border-amber-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Volunteer Mobilization Network</span>
            </div>
            <h3 className="text-xl font-black text-slate-900">
              Join as a First Responder or Field Volunteer
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              LifeLink organizes volunteers by skill categories—medical trauma, flood rescue, shelter logistics, and emergency transport. Once verified, you will receive real-time relief dispatches in your vicinity.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!isAuthenticated ? (
              <button
                onClick={() => onOpenAuth && onOpenAuth('register')}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition shadow-xs"
              >
                Register as Volunteer
              </button>
            ) : (
              <div className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-xl border border-slate-200">
                Logged in as <strong>{user?.role?.toUpperCase()}</strong>. Volunteer roster is accessible to coordinators and volunteers.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Volunteer Profile Edit Modal */}
      {isVolunteer && (
        <VolunteerProfileModal
          isOpen={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          existingProfile={ownProfile}
          onProfileSaved={(updated) => setOwnProfile(updated)}
        />
      )}

      {/* Volunteer Detailed Inspection Modal */}
      <VolunteerDetailsModal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        volunteer={selectedVolunteer}
      />

      {/* Mission Inspection Modal */}
      {selectedMission && (
        <ReliefRequestDetailsModal
          isOpen={missionModalOpen}
          onClose={() => setMissionModalOpen(false)}
          reliefRequest={selectedMission}
          currentUserId={user?._id}
          userRole={user?.role}
          onStatusUpdated={handleMissionStatusUpdated}
        />
      )}
    </section>
  );
}
