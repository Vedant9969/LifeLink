import React, { useState } from 'react';
import ReliefRequestStatusBadge from './ReliefRequestStatusBadge';
import ReliefRequestPriorityBadge from './ReliefRequestPriorityBadge';
import VolunteerAssignmentModal from '../../volunteer/components/VolunteerAssignmentModal';
import api from '../../../services/api';
import { 
  X, 
  Package, 
  MapPin, 
  Clock, 
  User, 
  Building2, 
  Shield, 
  CheckCircle2, 
  History, 
  Trash2, 
  Send,
  AlertTriangle,
  FileCheck,
  UserCheck,
  Sparkles,
  UserMinus
} from 'lucide-react';

const STATUS_TRANSITIONS = [
  { value: 'approved', label: 'Approve for Resource Dispatch' },
  { value: 'assigned', label: 'Assign Field Teams / Hubs' },
  { value: 'in_progress', label: 'In Transit / Under Delivery' },
  { value: 'fulfilled', label: 'Fulfilled (Resources Delivered)' },
  { value: 'closed', label: 'Close Request (Mission Complete)' },
  { value: 'cancelled', label: 'Cancel Request' }
];

export default function ReliefRequestDetailsModal({ 
  reliefRequest, 
  isOpen, 
  onClose, 
  currentUserId, 
  userRole, 
  onStatusUpdated, 
  onReliefRequestCancelled 
}) {
  const [selectedStatus, setSelectedStatus] = useState(reliefRequest?.status || 'approved');
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  if (!isOpen || !reliefRequest) return null;

  const isCreator = reliefRequest.requestedBy?._id === currentUserId || reliefRequest.requestedBy === currentUserId;
  const isAdmin = userRole === 'admin';
  const isNgo = userRole === 'ngo';
  const isHospital = userRole === 'hospital';
  const isVolunteer = userRole === 'volunteer';

  const canManageStatus = isAdmin || isNgo || isHospital || isVolunteer;
  const canCancel = (isCreator || isAdmin) && ['pending', 'approved'].includes(reliefRequest.status);

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setUpdateError(null);

    try {
      const res = await api.patch(`/relief-requests/${reliefRequest._id}/status`, {
        status: selectedStatus,
        notes: notes.trim()
      });

      if (res.success) {
        setUpdateSuccess(true);
        setTimeout(() => {
          setUpdateSuccess(false);
          if (onStatusUpdated) onStatusUpdated(res.data.reliefRequest);
        }, 1000);
      } else {
        throw new Error(res.message || 'Status transition failed');
      }
    } catch (err) {
      setUpdateError(err.message || 'Failed to update relief request status');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this relief request?')) return;
    setUpdating(true);
    try {
      const res = await api.delete(`/relief-requests/${reliefRequest._id}`);
      if (res.success) {
        if (onReliefRequestCancelled) onReliefRequestCancelled(reliefRequest._id);
        onClose();
      }
    } catch (err) {
      alert('Failed to cancel relief request: ' + err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleQuickStatus = async (status, quickNotes) => {
    setUpdating(true);
    try {
      const res = await api.patch(`/relief-requests/${reliefRequest._id}/status`, {
        status,
        notes: quickNotes
      });
      if (res.success && onStatusUpdated) {
        onStatusUpdated(res.data.reliefRequest);
      }
    } catch (err) {
      alert('Failed to update mission status: ' + err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleUnassign = async () => {
    if (!window.confirm('Release this volunteer assignment?')) return;
    setUpdating(true);
    try {
      const res = await api.patch(`/relief-requests/${reliefRequest._id}/unassign`, {
        reason: 'Volunteer assignment released'
      });
      if (res.success && onStatusUpdated) {
        onStatusUpdated(res.data.reliefRequest);
      }
    } catch (err) {
      alert('Failed to release volunteer: ' + err.message);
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
            <ReliefRequestPriorityBadge priority={reliefRequest.priority} />
            <ReliefRequestStatusBadge status={reliefRequest.status} />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
              Category: {reliefRequest.assistanceType}
            </span>
          </div>

          <h2 className="text-2xl font-black text-slate-900 leading-tight">
            {reliefRequest.title}
          </h2>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Created {new Date(reliefRequest.createdAt).toLocaleString()}</span>
            </span>
            {reliefRequest.fulfilledAt && (
              <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Fulfilled {new Date(reliefRequest.fulfilledAt).toLocaleString()}</span>
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="py-5 space-y-6">
          {/* Anchored Emergency Summary */}
          {reliefRequest.emergencyId && (
            <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-1.5 text-xs text-amber-950">
              <span className="font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Anchored Emergency Incident
              </span>
              <p className="font-bold text-slate-900 text-sm">
                {reliefRequest.emergencyId.title}
              </p>
              <p className="text-slate-600">
                {reliefRequest.emergencyId.description || 'Emergency verified and under relief dispatch'}
              </p>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Mission Description</h4>
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
              {reliefRequest.description}
            </p>
          </div>

          {/* Location & Organization */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-600" />
                Target Delivery Coordinates
              </span>
              <p className="text-slate-800 font-medium">{reliefRequest.location?.address || 'Incident coordinates'}</p>
              <div className="font-mono text-[11px] text-slate-500">
                Lng: {reliefRequest.location?.coordinates?.[0]}, Lat: {reliefRequest.location?.coordinates?.[1]}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
              <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-indigo-600" />
                Coordinating Agency
              </span>
              <p className="text-slate-800 font-medium">
                {reliefRequest.requestedBy?.organization || reliefRequest.requestedBy?.name} ({reliefRequest.requestedBy?.role})
              </p>
              <p className="text-slate-500">{reliefRequest.requestedBy?.email}</p>
            </div>
          </div>

          {/* Assigned Volunteer / Field Responder Section */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/60 to-orange-50/60 border border-amber-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-amber-600" />
                Assigned First Responder / Field Volunteer
              </span>
              {reliefRequest.assignedTo && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  Assigned
                </span>
              )}
            </div>

            {reliefRequest.assignedTo ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-amber-100">
                <div className="space-y-0.5">
                  <h5 className="font-bold text-sm text-slate-900">
                    {reliefRequest.assignedTo.name || 'Assigned Volunteer'}
                  </h5>
                  <p className="text-xs text-slate-500">
                    {reliefRequest.assignedTo.email} {reliefRequest.assignedTo.phone ? `• ${reliefRequest.assignedTo.phone}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {/* Quick volunteer mission execution actions */}
                  {isVolunteer && (reliefRequest.assignedTo._id === currentUserId || reliefRequest.assignedTo === currentUserId) && (
                    <>
                      {reliefRequest.status === 'assigned' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus('in_progress', 'Volunteer accepted mission and is en-route')}
                          disabled={updating}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Accept Mission</span>
                        </button>
                      )}
                      {reliefRequest.status === 'in_progress' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus('fulfilled', 'Volunteer successfully fulfilled relief mission on-site')}
                          disabled={updating}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Fulfilled</span>
                        </button>
                      )}
                    </>
                  )}

                  {/* Reassign / Unassign */}
                  {(isAdmin || isNgo || isHospital || (isVolunteer && (reliefRequest.assignedTo._id === currentUserId || reliefRequest.assignedTo === currentUserId))) && (
                    <button
                      type="button"
                      onClick={handleUnassign}
                      disabled={updating}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                    >
                      <UserMinus className="w-3.5 h-3.5 text-slate-500" />
                      <span>Release</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 bg-white/80 p-3.5 rounded-xl border border-amber-100/60">
                <span className="italic">No volunteer has been dispatched to this relief request yet.</span>
                {(isAdmin || isNgo || isHospital) && (
                  <button
                    type="button"
                    onClick={() => setAssignModalOpen(true)}
                    className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Find & Assign Volunteers</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Requested Items Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-amber-600" />
              Requested Resources & Allocations ({reliefRequest.requestedItems?.length || 0})
            </h4>

            <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-4">Resource Item</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4 text-center">Required Quantity</th>
                    <th className="py-2.5 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reliefRequest.requestedItems?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-bold text-slate-900">{item.name}</td>
                      <td className="py-2.5 px-4 uppercase text-[10px] text-slate-500 font-semibold">{item.category}</td>
                      <td className="py-2.5 px-4 text-center font-mono font-bold text-amber-800">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 italic">{item.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Status History Timeline */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <History className="w-4 h-4 text-slate-600" />
              Relief Lifecycle Audit Trail ({reliefRequest.statusHistory?.length || 0} transitions)
            </h4>

            <div className="border-l-2 border-slate-200 ml-3 space-y-4 pl-4 text-xs">
              {reliefRequest.statusHistory?.map((h, idx) => (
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

          {/* Status Transition Control (Authorized Roles) */}
          {canManageStatus && (
            <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-amber-400" />
                  Relief Dispatch Lifecycle Control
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
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Target Lifecycle Status</label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                  >
                    {STATUS_TRANSITIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">Status Transition Notes / Dispatch Memo</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Relief truck deployed from Central Warehouse..."
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updating}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{updating ? 'Updating Dispatch Status...' : 'Commit Status Transition'}</span>
                </button>
              </form>
            </div>
          )}

          {/* Cancel Request Button */}
          {canCancel && (
            <div className="pt-2 flex justify-end">
              <button
                onClick={handleCancel}
                disabled={updating}
                className="px-4 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Cancel / Withdraw Relief Request</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Volunteer Matching & Assignment Modal */}
      <VolunteerAssignmentModal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        reliefRequest={reliefRequest}
        onAssigned={(updated) => {
          if (onStatusUpdated) onStatusUpdated(updated);
        }}
      />
    </div>
  );
}
