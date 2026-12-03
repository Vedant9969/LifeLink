import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../services/api';
import { 
  X, 
  AlertTriangle, 
  MapPin, 
  Phone, 
  Users, 
  Image as ImageIcon, 
  Compass, 
  CheckCircle2, 
  AlertCircle,
  LifeBuoy
} from 'lucide-react';

const EMERGENCY_TYPES = [
  { id: 'medical', label: 'Medical Emergency', icon: '🚑' },
  { id: 'trapped', label: 'Trapped / Search & Rescue', icon: '🆘' },
  { id: 'food_water', label: 'Food & Clean Water Crisis', icon: '🍞' },
  { id: 'shelter', label: 'Shelter / Displacement', icon: '⛺' },
  { id: 'evacuation', label: 'Evacuation Required', icon: '🚶' },
  { id: 'other', label: 'Other Hazard', icon: '⚠️' }
];

const SEVERITY_LEVELS = [
  { id: 'critical', label: 'Critical', desc: 'Immediate threat to life', color: 'border-rose-500 bg-rose-50 text-rose-800' },
  { id: 'high', label: 'High', desc: 'Severe distress, rapid onset', color: 'border-orange-500 bg-orange-50 text-orange-800' },
  { id: 'medium', label: 'Medium', desc: 'Urgent, non-lethal', color: 'border-amber-500 bg-amber-50 text-amber-800' },
  { id: 'low', label: 'Low', desc: 'Stable, advisory', color: 'border-slate-400 bg-slate-50 text-slate-800' }
];

export default function EmergencyReportModal({ isOpen, onClose, onEmergencyCreated }) {
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    emergencyType: 'trapped',
    severity: 'high',
    peopleAffected: 1,
    address: '',
    contactPhone: '',
    latitude: '',
    longitude: '',
    imageUrl: ''
  });

  const [detectingGps, setDetectingGps] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Initialize contact phone and default coordinates from authenticated user profile
  useEffect(() => {
    if (user && isOpen) {
      setFormData((prev) => ({
        ...prev,
        contactPhone: prev.contactPhone || user.phone || '',
        address: prev.address || user.location?.address || '',
        longitude: prev.longitude || (user.location?.coordinates?.[0] !== 0 ? user.location?.coordinates?.[0] : ''),
        latitude: prev.latitude || (user.location?.coordinates?.[1] !== 0 ? user.location?.coordinates?.[1] : '')
      }));
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleGpsDetect = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your device browser.');
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6)
        }));
        setDetectingGps(false);
      },
      (err) => {
        alert('Could not obtain GPS lock: ' + err.message + '. Please enter coordinates or address manually.');
        setDetectingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.title || formData.title.trim().length < 3) {
      setError('Title must be at least 3 characters long');
      return;
    }

    if (!formData.description || formData.description.trim().length < 5) {
      setError('Please provide a detailed description of the incident (at least 5 characters)');
      return;
    }

    const lat = parseFloat(formData.latitude);
    const lng = parseFloat(formData.longitude);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError('Please provide valid latitude (-90 to 90) and longitude (-180 to 180) coordinates');
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      emergencyType: formData.emergencyType,
      severity: formData.severity,
      peopleAffected: parseInt(formData.peopleAffected, 10) || 1,
      address: formData.address.trim(),
      contactPhone: formData.contactPhone.trim(),
      imageUrl: formData.imageUrl.trim(),
      location: {
        type: 'Point',
        coordinates: [lng, lat]
      }
    };

    setLoading(true);
    try {
      const res = await api.post('/emergencies', payload);
      if (res.success) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          if (onEmergencyCreated) onEmergencyCreated(res.data.emergency);
          onClose();
        }, 1200);
      } else {
        throw new Error(res.message || 'Failed to submit emergency report');
      }
    } catch (err) {
      setError(err.message || 'Failed to submit emergency report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-slate-100 p-6 sm:p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 text-white flex items-center justify-center shadow-md shadow-rose-200">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Report Emergency Incident</h2>
            <p className="text-xs text-slate-500">Dispatch alerts to disaster response teams and relief centers</p>
          </div>
        </div>

        {success && (
          <div className="p-4 mb-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-emerald-800 text-sm font-bold animate-pulse">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>Emergency reported successfully! Relaying alert to command center...</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 mb-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Emergency Title */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Incident Title *
            </label>
            <input
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Flash Flood Flashpoint - Families Trapped in Sector 4"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
            />
          </div>

          {/* Emergency Type & Severity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Emergency Type / Hazard *
              </label>
              <select
                name="emergencyType"
                value={formData.emergencyType}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
              >
                {EMERGENCY_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.icon} {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                People Affected / Casualties *
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="number"
                  name="peopleAffected"
                  min="1"
                  required
                  value={formData.peopleAffected}
                  onChange={handleChange}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>
            </div>
          </div>

          {/* Severity Picker */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Severity Level *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SEVERITY_LEVELS.map((s) => {
                const isSelected = formData.severity === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, severity: s.id })}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? `${s.color} ring-2 ring-rose-500/40 font-bold shadow-sm`
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">{s.label}</div>
                    <div className="text-[10px] opacity-75">{s.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Detailed Description *
            </label>
            <textarea
              name="description"
              rows={3}
              required
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe injuries, structural damages, special medical needs, or urgent requirements..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>

          {/* Geospatial Location */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-600" />
                Geospatial Location (GeoJSON Point) *
              </span>

              <button
                type="button"
                onClick={handleGpsDetect}
                disabled={detectingGps}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 underline"
              >
                <Compass className={`w-3.5 h-3.5 ${detectingGps ? 'animate-spin' : ''}`} />
                <span>{detectingGps ? 'Locking GPS...' : 'Auto-Detect GPS'}</span>
              </button>
            </div>

            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Physical street address, landmark, or intersection"
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Latitude (-90 to 90) *</label>
                <input
                  type="number"
                  step="any"
                  name="latitude"
                  required
                  value={formData.latitude}
                  onChange={handleChange}
                  placeholder="e.g. 37.7749"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Longitude (-180 to 180) *</label>
                <input
                  type="number"
                  step="any"
                  name="longitude"
                  required
                  value={formData.longitude}
                  onChange={handleChange}
                  placeholder="e.g. -122.4194"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Contact Phone & Image URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Emergency Contact Phone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  name="contactPhone"
                  value={formData.contactPhone}
                  onChange={handleChange}
                  placeholder="+1 555-0199"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-rose-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Incident Photo / Media URL
              </label>
              <div className="relative">
                <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="url"
                  name="imageUrl"
                  value={formData.imageUrl}
                  onChange={handleChange}
                  placeholder="https://cloud-storage.com/photo.jpg"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-rose-500/20"
                />
              </div>
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || success}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-200 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Broadcasting Emergency...
                </span>
              ) : (
                <>
                  <LifeBuoy className="w-5 h-5 animate-spin-slow" />
                  <span>Submit Emergency SOS Report</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
