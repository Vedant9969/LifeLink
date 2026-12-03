import React, { useState, useEffect } from 'react';
import { X, SendHorizontal, AlertCircle, CheckCircle2, UserCheck, HelpCircle } from 'lucide-react';
import api from '../../../services/api';

export default function ResourceAllocationModal({ isOpen, onClose, resource, onSuccess }) {
  const [reliefRequests, setReliefRequests] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [selectedRequestId, setSelectedRequestId] = useState('');
  const [allocatedQty, setAllocatedQty] = useState(10);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true);
      try {
        const [reqRes, volRes] = await Promise.all([
          api.get('/relief-requests?limit=50'),
          api.get('/volunteers?limit=50')
        ]);

        if (reqRes.success && reqRes.data?.reliefRequests) {
          // Filter requests that are not yet fulfilled or cancelled
          const active = reqRes.data.reliefRequests.filter(
            (r) => !['fulfilled', 'cancelled'].includes(r.status)
          );
          setReliefRequests(active);
          if (active.length > 0) {
            setSelectedRequestId(active[0]._id);
          }
        }

        if (volRes.success && volRes.data?.volunteers) {
          setVolunteers(volRes.data.volunteers);
        }
      } catch (err) {
        console.error('Failed to load active relief requests or volunteers:', err);
      } finally {
        setLoadingData(false);
      }
    };

    if (isOpen) {
      fetchData();
      if (resource) {
        setAllocatedQty(Math.min(resource.availableQuantity, 10));
      }
    }
    setError(null);
  }, [isOpen, resource]);

  if (!isOpen || !resource) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const qty = parseInt(allocatedQty, 10);
    if (!selectedRequestId) {
      setError('Please select an active Relief Request to receive the supplies');
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      setError('Allocated quantity must be at least 1');
      return;
    }
    if (qty > resource.availableQuantity) {
      setError(`Cannot allocate ${qty} ${resource.unit}. Only ${resource.availableQuantity} available in stock.`);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/resources/allocate', {
        resourceId: resource._id,
        reliefRequestId: selectedRequestId,
        quantity: qty,
        volunteerUserId: selectedVolunteerId || undefined,
        reliefCenterId: resource.reliefCenter?._id || resource.reliefCenter || undefined,
        notes: notes.trim()
      });

      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to allocate resource');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <SendHorizontal className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">Allocate Supplies to Relief Request</h2>
              <p className="text-xs text-slate-300">
                Reserves and tags inventory units for field distribution
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Resource Summary */}
          <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">ALLOCATING RESOURCE</span>
              <h4 className="font-bold text-slate-900 text-sm">{resource.name}</h4>
              <span className="text-xs text-slate-500 capitalize">{resource.category} • {resource.condition}</span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Available to Allocate:</span>
              <span className="text-base font-black text-indigo-700">
                {resource.availableQuantity} {resource.unit}
              </span>
            </div>
          </div>

          {/* Relief Request Picker */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Target Relief Request *</label>
            {loadingData ? (
              <div className="py-2 text-xs text-slate-400">Loading active requests...</div>
            ) : reliefRequests.length === 0 ? (
              <div className="p-3 bg-amber-50 rounded-xl text-xs text-amber-700">
                No active relief requests available. Create a relief request in Relief Operations first.
              </div>
            ) : (
              <select
                value={selectedRequestId}
                onChange={(e) => setSelectedRequestId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
              >
                {reliefRequests.map((req) => (
                  <option key={req._id} value={req._id}>
                    [{req.priority?.toUpperCase() || 'P3'}] {req.title} ({req.status})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Quantity to Allocate */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Quantity to Allocate ({resource.unit}) *
            </label>
            <input
              type="number"
              required
              min="1"
              max={resource.availableQuantity}
              value={allocatedQty}
              onChange={(e) => setAllocatedQty(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
            <span className="text-[11px] text-slate-400">
              This quantity will be shifted into Reserved status until marked delivered.
            </span>
          </div>

          {/* Assigned Volunteer for Delivery */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Assign Logistics Volunteer (Optional)</span>
            </label>
            <select
              value={selectedVolunteerId}
              onChange={(e) => setSelectedVolunteerId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
            >
              <option value="">No volunteer assigned yet (Coordinator will dispatch later)</option>
              {volunteers.map((vol) => (
                <option key={vol.user?._id || vol._id} value={vol.user?._id || vol._id}>
                  {vol.user?.name} ({vol.category || 'Volunteer'} — {vol.availabilityStatus})
                </option>
              ))}
            </select>
          </div>

          {/* Mission Dispatch Notes */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Dispatch / Transport Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Pickup from Bay 2, Contact ground coordinator upon arrival"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || reliefRequests.length === 0}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition disabled:opacity-50 shadow-sm shadow-indigo-200"
            >
              {submitting ? 'Allocating...' : 'Confirm Allocation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
