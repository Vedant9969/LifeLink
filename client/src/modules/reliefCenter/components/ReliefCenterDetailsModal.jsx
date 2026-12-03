import React, { useState, useEffect } from 'react';
import { 
  X, 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Clock, 
  Users, 
  ShieldCheck, 
  PackageCheck, 
  Boxes, 
  AlertCircle,
  Plus,
  Minus,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import api from '../../../services/api';

export default function ReliefCenterDetailsModal({ 
  isOpen, 
  onClose, 
  centerId, 
  canManage = false,
  onRefresh
}) {
  const [center, setCenter] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [updatingOccupancy, setUpdatingOccupancy] = useState(false);
  const [newOccupancy, setNewOccupancy] = useState('');

  const fetchCenterDetails = async () => {
    if (!centerId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/relief-centers/${centerId}`);
      if (res.success && res.data?.center) {
        setCenter(res.data.center);
        setNewOccupancy(res.data.center.currentOccupancy);
      }
    } catch (err) {
      setError(err.message || 'Failed to load relief center details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && centerId) {
      fetchCenterDetails();
    }
  }, [isOpen, centerId]);

  if (!isOpen) return null;

  const handleAdjustOccupancy = async (delta) => {
    if (!center) return;
    const target = Math.max(0, Math.min(center.capacity, center.currentOccupancy + delta));
    await saveOccupancy(target);
  };

  const handleManualOccupancySubmit = async (e) => {
    e.preventDefault();
    const parsed = parseInt(newOccupancy, 10);
    if (isNaN(parsed) || parsed < 0) return;
    if (parsed > center.capacity) {
      setError(`Occupancy cannot exceed capacity (${center.capacity})`);
      return;
    }
    await saveOccupancy(parsed);
  };

  const saveOccupancy = async (occupancyValue) => {
    setUpdatingOccupancy(true);
    setError(null);
    try {
      const res = await api.patch(`/relief-centers/${center._id}/capacity`, {
        currentOccupancy: occupancyValue
      });
      if (res.success && res.data?.center) {
        setCenter((prev) => ({ ...prev, ...res.data.center }));
        setNewOccupancy(res.data.center.currentOccupancy);
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      setError(err.message || 'Failed to update capacity');
    } finally {
      setUpdatingOccupancy(false);
    }
  };

  const occupancyPercent = center && center.capacity > 0 
    ? Math.min(100, Math.round((center.currentOccupancy / center.capacity) * 100))
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Building2 className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">{center?.name || 'Relief Facility'}</h2>
                <span className="text-[11px] px-2 py-0.5 bg-white/20 rounded-full font-mono uppercase">
                  {center?.centerType}
                </span>
              </div>
              <p className="text-xs text-slate-300">{center?.address}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              Loading facility telemetry and housed resources...
            </div>
          ) : center ? (
            <>
              {/* Capacity Status Card */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Live Occupancy Telemetry</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    occupancyPercent >= 90 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {occupancyPercent}% Utilized
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-300 ${
                      occupancyPercent >= 90 ? 'bg-rose-500' : occupancyPercent >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${occupancyPercent}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="p-2 bg-white rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-medium">TOTAL CAPACITY</span>
                    <span className="text-sm font-black text-slate-800">{center.capacity}</span>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-medium">OCCUPIED</span>
                    <span className="text-sm font-black text-slate-800">{center.currentOccupancy}</span>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-medium">AVAILABLE SPOTS</span>
                    <span className={`text-sm font-black ${center.availableCapacity > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {center.availableCapacity}
                    </span>
                  </div>
                </div>

                {/* Quick Occupancy Adjustment for Coordinators */}
                {canManage && (
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-slate-600">Quick Adjust:</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleAdjustOccupancy(-5)}
                        disabled={updatingOccupancy || center.currentOccupancy <= 0}
                        className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition text-xs font-bold"
                        title="-5 spots"
                      >
                        -5
                      </button>
                      <button
                        onClick={() => handleAdjustOccupancy(-1)}
                        disabled={updatingOccupancy || center.currentOccupancy <= 0}
                        className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <form onSubmit={handleManualOccupancySubmit} className="flex items-center gap-1">
                        <input
                          type="number"
                          value={newOccupancy}
                          onChange={(e) => setNewOccupancy(e.target.value)}
                          className="w-16 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-center"
                        />
                        <button
                          type="submit"
                          disabled={updatingOccupancy}
                          className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
                        >
                          Set
                        </button>
                      </form>

                      <button
                        onClick={() => handleAdjustOccupancy(+1)}
                        disabled={updatingOccupancy || center.currentOccupancy >= center.capacity}
                        className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleAdjustOccupancy(+5)}
                        disabled={updatingOccupancy || center.currentOccupancy >= center.capacity}
                        className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition text-xs font-bold"
                        title="+5 spots"
                      >
                        +5
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Description & Contact info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Operational Details</span>
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Hours: <strong className="text-slate-800">{center.operatingHours || '24/7'}</strong></span>
                    </div>
                    {center.contactPhone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Phone: <strong className="text-slate-800">{center.contactPhone}</strong></span>
                      </div>
                    )}
                    {center.contactEmail && (
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Email: <strong className="text-slate-800">{center.contactEmail}</strong></span>
                      </div>
                    )}
                    {center.location?.coordinates && (
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>GPS: [{center.location.coordinates[0]}, {center.location.coordinates[1]}]</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Management Authority</span>
                  <div className="space-y-1 text-xs text-slate-600">
                    <p>Manager: <strong className="text-slate-800">{center.managedBy?.name || 'Operations Command'}</strong></p>
                    <p>Role: <strong className="text-slate-800 capitalize">{center.managedBy?.role || 'Admin'}</strong></p>
                    {center.managedBy?.organization && (
                      <p>Organization: <strong className="text-slate-800">{center.managedBy.organization}</strong></p>
                    )}
                  </div>
                  {center.description && (
                    <p className="text-xs text-slate-500 italic pt-1 border-t border-slate-200">
                      "{center.description}"
                    </p>
                  )}
                </div>
              </div>

              {/* Facilities Checklist */}
              {center.facilities && center.facilities.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Available Amenities</span>
                  <div className="flex flex-wrap gap-1.5">
                    {center.facilities.map((fac, idx) => (
                      <span key={idx} className="px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-full text-xs font-semibold flex items-center gap-1.5 capitalize">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                        {fac.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Housed Resources Inventory */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Boxes className="w-4 h-4 text-amber-600" />
                    <span>Supplies Housed at this Facility ({center.housedResources?.length || 0})</span>
                  </span>
                </div>

                {center.housedResources && center.housedResources.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {center.housedResources.map((resItem) => (
                      <div key={resItem._id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <h4 className="font-bold text-slate-800">{resItem.name}</h4>
                          <span className="text-[10px] text-slate-500 capitalize">{resItem.category} • {resItem.condition}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-emerald-700 block">{resItem.availableQuantity} {resItem.unit}</span>
                          <span className="text-[10px] text-slate-400">of {resItem.quantity} total</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center bg-slate-50 rounded-xl text-xs text-slate-400">
                    No resource inventory items currently assigned to this facility.
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end bg-slate-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
