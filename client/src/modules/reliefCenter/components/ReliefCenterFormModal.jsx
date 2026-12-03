import React, { useState, useEffect } from 'react';
import { X, Building2, MapPin, Navigation, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../../services/api';

const AVAILABLE_FACILITIES = [
  { id: 'medical_station', label: 'Field Medical Station' },
  { id: 'food_kitchen', label: 'Hot Food Kitchen' },
  { id: 'potable_water', label: 'Potable Drinking Water' },
  { id: 'generators', label: 'Backup Power Generators' },
  { id: 'dormitories', label: 'Dormitories / Beds' },
  { id: 'sanitization', label: 'Sanitation & Showers' },
  { id: 'childcare', label: 'Childcare / Safe Space' },
  { id: 'warehouse_storage', label: 'Dry Supply Storage' }
];

export default function ReliefCenterFormModal({ isOpen, onClose, onSuccess, initialData = null }) {
  const isEditing = !!initialData;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    centerType: 'shelter',
    address: '',
    longitude: '72.8777',
    latitude: '19.0760',
    capacity: 100,
    currentOccupancy: 0,
    operatingHours: '24/7',
    contactPhone: '',
    contactEmail: '',
    facilities: []
  });

  const [loadingGps, setLoadingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        description: initialData.description || '',
        centerType: initialData.centerType || 'shelter',
        address: initialData.address || '',
        longitude: initialData.location?.coordinates?.[0]?.toString() || '72.8777',
        latitude: initialData.location?.coordinates?.[1]?.toString() || '19.0760',
        capacity: initialData.capacity || 100,
        currentOccupancy: initialData.currentOccupancy || 0,
        operatingHours: initialData.operatingHours || '24/7',
        contactPhone: initialData.contactPhone || '',
        contactEmail: initialData.contactEmail || '',
        facilities: initialData.facilities || []
      });
    } else {
      setFormData({
        name: '',
        description: '',
        centerType: 'shelter',
        address: '',
        longitude: '72.8777',
        latitude: '19.0760',
        capacity: 100,
        currentOccupancy: 0,
        operatingHours: '24/7',
        contactPhone: '',
        contactEmail: '',
        facilities: ['potable_water', 'medical_station']
      });
    }
    setError(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleGetGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setLoadingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          longitude: pos.coords.longitude.toFixed(6),
          latitude: pos.coords.latitude.toFixed(6)
        }));
        setLoadingGps(false);
      },
      (err) => {
        setLoadingGps(false);
        setError(`Failed to acquire GPS: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const toggleFacility = (facilityId) => {
    setFormData((prev) => {
      const exists = prev.facilities.includes(facilityId);
      return {
        ...prev,
        facilities: exists
          ? prev.facilities.filter((f) => f !== facilityId)
          : [...prev.facilities, facilityId]
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const lng = parseFloat(formData.longitude);
    const lat = parseFloat(formData.latitude);
    const cap = parseInt(formData.capacity, 10);
    const occ = parseInt(formData.currentOccupancy, 10);

    if (!formData.name.trim()) {
      setError('Facility name is required');
      return;
    }
    if (!formData.address.trim()) {
      setError('Physical street address is required');
      return;
    }
    if (isNaN(cap) || cap <= 0) {
      setError('Capacity must be a positive integer');
      return;
    }
    if (isNaN(occ) || occ < 0) {
      setError('Current occupancy must be a non-negative integer');
      return;
    }
    if (occ > cap) {
      setError(`Current occupancy (${occ}) cannot exceed total capacity (${cap})`);
      return;
    }
    if (isNaN(lng) || lng < -180 || lng > 180 || isNaN(lat) || lat < -90 || lat > 90) {
      setError('Valid geographic coordinates [-180..180, -90..90] are required');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        centerType: formData.centerType,
        address: formData.address.trim(),
        location: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        capacity: cap,
        currentOccupancy: occ,
        operatingHours: formData.operatingHours.trim(),
        contactPhone: formData.contactPhone.trim(),
        contactEmail: formData.contactEmail.trim(),
        facilities: formData.facilities
      };

      if (isEditing) {
        await api.put(`/relief-centers/${initialData._id}`, payload);
      } else {
        await api.post('/relief-centers', payload);
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save relief center');
    } finally {
      setSubmitting(false);
    }
  };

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
              <h2 className="text-base font-bold">
                {isEditing ? 'Edit Relief Facility' : 'Register New Relief Center'}
              </h2>
              <p className="text-xs text-slate-300">Safe shelters, logistics warehouses & field clinics</p>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Name and Center Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Facility / Camp Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Metro Stadium Relief Camp"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Facility Type *</label>
              <select
                value={formData.centerType}
                onChange={(e) => setFormData({ ...formData, centerType: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
              >
                <option value="shelter">Safe Shelter / Evacuation Camp</option>
                <option value="warehouse">Logistics Warehouse</option>
                <option value="medical_clinic">Field Medical Clinic</option>
                <option value="distribution_hub">Distribution Hub</option>
                <option value="food_kitchen">Community Food Kitchen</option>
                <option value="staging_area">Emergency Staging Area</option>
                <option value="other">Other Facility</option>
              </select>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Physical Address *</label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Full address, landmarks, sector or district"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          {/* Coordinates with GPS capture */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                <span>Geographic GPS Coordinates *</span>
              </label>
              <button
                type="button"
                onClick={handleGetGps}
                disabled={loadingGps}
                className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Navigation className={`w-3 h-3 ${loadingGps ? 'animate-spin' : ''}`} />
                <span>{loadingGps ? 'Locating...' : 'Use Current Device GPS'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-slate-500 uppercase tracking-wider">Longitude</label>
                <input
                  type="text"
                  required
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  placeholder="e.g. 72.8777"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 uppercase tracking-wider">Latitude</label>
                <input
                  type="text"
                  required
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  placeholder="e.g. 19.0760"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Capacity and Occupancy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Total Capacity (People / Beds) *</label>
              <input
                type="number"
                required
                min="1"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Current Occupancy</label>
              <input
                type="number"
                min="0"
                value={formData.currentOccupancy}
                onChange={(e) => setFormData({ ...formData, currentOccupancy: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>
          </div>

          {/* Contact Details and Operating Hours */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Operating Hours</label>
              <input
                type="text"
                value={formData.operatingHours}
                onChange={(e) => setFormData({ ...formData, operatingHours: e.target.value })}
                placeholder="24/7 or 06:00 - 22:00"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Phone</label>
              <input
                type="text"
                value={formData.contactPhone}
                onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                placeholder="+1 555 123 4567"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                value={formData.contactEmail}
                onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                placeholder="camp@lifelink.org"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>
          </div>

          {/* Facilities Tags */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-semibold text-slate-700">Available Amenities & Facilities</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AVAILABLE_FACILITIES.map((f) => {
                const checked = formData.facilities.includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleFacility(f.id)}
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium text-left transition flex items-center justify-between ${
                      checked
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span>{f.label}</span>
                    {checked && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Facility Description / Operational Notes</label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Notes on access routes, special medical capabilities, staging guidelines..."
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
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition disabled:opacity-50 shadow-sm shadow-indigo-200"
            >
              {submitting ? 'Saving Center...' : isEditing ? 'Update Center' : 'Register Center'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
