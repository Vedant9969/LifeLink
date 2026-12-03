import React, { useState } from 'react';
import EmergencyStatusBadge from './EmergencyStatusBadge';
import EmergencySeverityBadge from './EmergencySeverityBadge';
import api from '../../../services/api';
import { 
  X, 
  MapPin, 
  Users, 
  Clock, 
  User, 
  Phone, 
  Shield, 
  CheckCircle2, 
  AlertTriangle, 
  Send,
  History,
  Trash2,
  Package,
  Image as ImageIcon
} from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'under_review', label: 'Under Review' },
  { value: 'verified', label: 'Verified (Authorize Dispatch)' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress (Active Ops)' },
  { value: 'resolved', label: 'Resolved (Operation Complete)' },
  { value: 'cancelled', label: 'Cancelled' }
];

export default function EmergencyDetailsModal({ 
  emergency, 
  isOpen, 
  onClose, 
  currentUserId, 
  userRole,
  onStatusUpdated,
  onEmergencyCancelled,
  onCreateReliefRequest
}) {
  const [selectedStatus, setSelectedStatus] = useState(emergency?.status || 'under_review');
  const [priority, setPriority] = useState(emergency?.triageInfo?.priority || 'P2_HIGH');
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  if (!isOpen || !emergency) return null;

  const isOwner = emergency.reportedBy?._id === currentUserId || emergency.reportedBy === currentUserId;
  const isAdmin = userRole === 'admin';
  const isNgo = userRole === 'ngo';
  const isHospital = userRole === 'hospital';
  const isVolunteer = userRole === 'volunteer';

  // Can this role transition status?
  const canUpdateStatus = isAdmin || isNgo || isHospital || isVolunteer;
  const canCancel = (isOwner || isAdmin) && ['reported', 'under_review'].includes(emergency.status);

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setUpdateError(null);

    try {
      const payload = {
        status: selectedStatus,
        notes: notes.trim(),
        priority: selectedStatus === 'verified' ? priority : undefined
      };

      const res = await api.patch(`/emergencies/${emergency._id}/status`, payload);
      if (res.success) {
        setUpdateSuccess(true);
        setTimeout(() => {
          setUpdateSuccess(false);
          if (onStatusUpdated) onStatusUpdated(res.data.emergency);
        }, 1000);
      } else {
        throw new Error(res.message || 'Status transition failed');
      }
    } catch (err) {
      setUpdateError(err.message || 'Failed to update emergency status');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelClick = async () => {
    if (!window.confirm('Are you sure you want to cancel this emergency request?')) return;
    setUpdating(true);
    try {
      const res = await api.delete(`/emergencies/${emergency._id}`);
      if (res.success) {
        if (onEmergencyCancelled) onEmergencyCancelled(emergency._id);
        onClose();
      }
    } catch (err) {
      alert('Failed to cancel emergency: ' + err.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-slate-100 p-6 sm:p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="space-y-3 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <EmergencySeverityBadge severity={emergency.severity} />
            <EmergencyStatusBadge status={emergency.status} />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
              Type: {emergency.emergencyType?.replace('_', ' ')}
            </span>
          </div>

          <h2 className="text-2xl font-black text-slate-900 leading-tight">
            {emergency.title}
          </h2>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Reported {new Date(emergency.createdAt).toLocaleString()}</span>
            </span>
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-rose-500" />
              <span><strong>{emergency.peopleAffected}</strong> people impacted</span>
            </span>
          </div>
        </div>

        {/* Body content */}
        <div className="py-5 space-y-6">
          {/* Incident Description */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Incident Description</h4>
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
              {emergency.description}
            </p>
          </div>

          {/* Location & Contact Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-600" />
                Location Telemetry (GeoJSON)
              </span>
              <p className="text-slate-800 font-medium">{emergency.address || 'Address not provided'}</p>
              <div className="font-mono text-[11px] text-slate-500 pt-1">
                Lng: {emergency.location.coordinates[0]}, Lat: {emergency.location.coordinates[1]}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-4 h-4 text-indigo-600" />
                Reporter Profile
              </span>
              <p className="text-slate-800 font-medium">
                {emergency.reportedBy?.name || 'Anonymous Victim'} ({emergency.reportedBy?.role || 'victim'})
              </p>
              {emergency.contactPhone && (
                <p className="flex items-center gap-1 text-slate-600">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{emergency.contactPhone}</span>
                </p>
              )}
            </div>
          </div>

          {/* Optional Image */}
          {emergency.imageUrl && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5" /> Incident Media
              </h4>
              <img
                src={emergency.imageUrl}
                alt="Incident media"
                className="w-full max-h-64 object-cover rounded-2xl border border-slate-200 shadow-sm"
              />
            </div>
          )}

          {/* Triage & Verification Summary */}
          {emergency.triageInfo?.verifiedBy && (
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs space-y-1.5 text-blue-900">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Verified Triage Assessment
                </span>
                {emergency.triageInfo.priority && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-200 text-blue-800 uppercase">
                    Priority: {emergency.triageInfo.priority}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-blue-800">
                Verified by {emergency.triageInfo.verifiedBy.name || 'Official'} on {new Date(emergency.triageInfo.verifiedAt).toLocaleString()}
              </p>
              {emergency.triageInfo.notes && (
                <p className="italic text-slate-700 bg-white/80 p-2 rounded-xl mt-1">
                  "{emergency.triageInfo.notes}"
                </p>
              )}
            </div>
          )}

          {/* Direct Integration: Create Relief Request from Verified Emergency */}
          {['verified', 'assigned'].includes(emergency.status) && ['admin', 'ngo', 'hospital'].includes(userRole) && onCreateReliefRequest && (
            <div className="p-4 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-300/80 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-amber-600" />
                  Verified Incident: Ready for Formal Relief Dispatch
                </h4>
                <p className="text-[11px] text-amber-800">
                  Authorize formal resources, rescue teams, and supply packages for this emergency.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateReliefRequest(emergency);
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs shadow-md shadow-amber-200 transition whitespace-nowrap active:scale-95"
              >
                + Issue Relief Request
              </button>
            </div>
          )}

          {/* Status History Timeline */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <History className="w-4 h-4 text-slate-600" />
              Status Lifecycle History ({emergency.statusHistory?.length || 0} transitions)
            </h4>

            <div className="border-l-2 border-slate-200 ml-3 space-y-4 pl-4 text-xs">
              {emergency.statusHistory?.map((h, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-[23px] top-0.5 w-3 h-3 rounded-full bg-slate-900 border-2 border-white" />
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 capitalize">{h.status?.replace('_', ' ')}</span>
                    <span className="text-[11px] text-slate-400">{new Date(h.changedAt).toLocaleString()}</span>
                  </div>
                  {h.notes && <p className="text-slate-600 text-xs mt-0.5">{h.notes}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Status Transition Control (Admin / NGO / Responders) */}
          {canUpdateStatus && (
            <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-amber-400" />
                  Role Action: Update Emergency Status & Triage
                </h4>
                <span className="text-[10px] text-slate-400 font-mono">Role: {userRole}</span>
              </div>

              {updateSuccess && (
                <div className="p-2.5 bg-emerald-500/20 border border-emerald-400/40 rounded-xl text-xs text-emerald-300 flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Status updated successfully!</span>
                </div>
              )}

              {updateError && (
                <div className="p-2.5 bg-rose-500/20 border border-rose-400/40 rounded-xl text-xs text-rose-300">
                  {updateError}
                </div>
              )}

              <form onSubmit={handleStatusSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Target Status</label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedStatus === 'verified' && (
                    <div>
                      <label className="block text-[11px] text-slate-300 mb-1">Dispatch Priority Tag</label>
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                      >
                        <option value="P1_URGENT">P1 - Urgent (Immediate Rescue)</option>
                        <option value="P2_HIGH">P2 - High Priority</option>
                        <option value="P3_NORMAL">P3 - Normal Priority</option>
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Triage Assessment / Operation Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Verified by local team, dispatching rescue vehicle..."
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updating}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{updating ? 'Updating Status...' : 'Commit Status Transition'}</span>
                </button>
              </form>
            </div>
          )}

          {/* Victim Cancel Button */}
          {canCancel && (
            <div className="pt-2 flex justify-end">
              <button
                onClick={handleCancelClick}
                disabled={updating}
                className="px-4 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Cancel / Withdraw Emergency Report</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
