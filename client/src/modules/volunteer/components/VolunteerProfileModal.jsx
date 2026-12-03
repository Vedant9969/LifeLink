import React, { useState, useEffect } from 'react';
import api from '../../../services/api';
import { 
  X, 
  User, 
  MapPin, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  Compass, 
  Sparkles,
  Phone,
  FileText,
  ShieldCheck
} from 'lucide-react';

const SKILL_CATEGORIES = [
  { id: 'medical', label: 'Medical Assistance' },
  { id: 'rescue', label: 'Search & Rescue' },
  { id: 'evacuation', label: 'Evacuation Logistics' },
  { id: 'food_distribution', label: 'Food & Nutrition Distribution' },
  { id: 'transportation', label: 'Emergency Transport & Driving' },
  { id: 'shelter_support', label: 'Shelter Management' },
  { id: 'first_aid', label: 'First Aid & CPR' },
  { id: 'search_and_rescue', label: 'Specialized SAR' },
  { id: 'logistics', label: 'Supply Chain & Logistics' },
  { id: 'communication', label: 'Radio & Field Communications' },
  { id: 'other', label: 'General Disaster Relief Support' }
];

const ASSISTANCE_OPTIONS = [
  { id: 'rescue', label: 'Rescue' },
  { id: 'medical', label: 'Medical' },
  { id: 'evacuation', label: 'Evacuation' },
  { id: 'food', label: 'Food Supply' },
  { id: 'water', label: 'Water' },
  { id: 'shelter', label: 'Shelter' },
  { id: 'transportation', label: 'Transportation' },
  { id: 'clothing', label: 'Clothing' },
  { id: 'other', label: 'Other' }
];

export default function VolunteerProfileModal({ isOpen, onClose, existingProfile, onProfileSaved }) {
  const [skills, setSkills] = useState([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [availabilityStatus, setAvailabilityStatus] = useState('available');
  const [address, setAddress] = useState('');
  const [experience, setExperience] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [preferredAssistanceTypes, setPreferredAssistanceTypes] = useState([]);
  const [coords, setCoords] = useState([0, 0]);

  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (existingProfile) {
      setSkills(existingProfile.skills || []);
      setIsAvailable(existingProfile.isAvailable ?? true);
      setAvailabilityStatus(existingProfile.availabilityStatus || 'available');
      setAddress(existingProfile.address || '');
      setExperience(existingProfile.experience || '');
      setEmergencyContact(existingProfile.emergencyContact || '');
      setPreferredAssistanceTypes(existingProfile.preferredAssistanceTypes || []);
      if (existingProfile.location?.coordinates?.length === 2) {
        setCoords(existingProfile.location.coordinates);
      }
    } else {
      setSkills([{ name: '', category: 'rescue', proficiency: 'intermediate' }]);
    }
  }, [existingProfile, isOpen]);

  if (!isOpen) return null;

  const handleAddSkill = () => {
    setSkills((prev) => [
      ...prev,
      { name: '', category: 'rescue', proficiency: 'intermediate' }
    ]);
  };

  const handleRemoveSkill = (index) => {
    setSkills((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSkillChange = (index, field, value) => {
    setSkills((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
  };

  const toggleAssistanceType = (typeId) => {
    setPreferredAssistanceTypes((prev) =>
      prev.includes(typeId)
        ? prev.filter((t) => t !== typeId)
        : [...prev, typeId]
    );
  };

  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser');
      return;
    }

    setDetectingGps(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newCoords = [
          parseFloat(pos.coords.longitude.toFixed(6)),
          parseFloat(pos.coords.latitude.toFixed(6))
        ];
        setCoords(newCoords);
        setDetectingGps(false);
      },
      (err) => {
        setDetectingGps(false);
        setGpsError(`GPS detection failed: ${err.message}. Enter coordinates manually if needed.`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Filter empty skills
    const validSkills = skills.filter((s) => s.name && s.name.trim().length > 0);

    const payload = {
      skills: validSkills,
      isAvailable,
      availabilityStatus,
      address: address.trim(),
      experience: experience.trim(),
      emergencyContact: emergencyContact.trim(),
      preferredAssistanceTypes,
      location: {
        type: 'Point',
        coordinates: coords
      }
    };

    try {
      const res = await api.put('/volunteers/me', payload);
      if (res.success) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          if (onProfileSaved) onProfileSaved(res.data.profile);
          onClose();
        }, 800);
      } else {
        throw new Error(res.message || 'Failed to save volunteer profile');
      }
    } catch (err) {
      setError(err.message || 'Error saving volunteer profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative my-8">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition p-1 rounded-full hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              Manage Volunteer Profile
            </h2>
            <p className="text-xs text-slate-500">
              Configure your capabilities, availability status, and staging location
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2.5 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Volunteer profile updated successfully!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Availability Status Section */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Operational Readiness Status
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  setAvailabilityStatus('available');
                  setIsAvailable(true);
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                  availabilityStatus === 'available'
                    ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Available</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAvailabilityStatus('busy');
                  setIsAvailable(true);
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                  availabilityStatus === 'busy'
                    ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>On Duty (Busy)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAvailabilityStatus('unavailable');
                  setIsAvailable(false);
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                  availabilityStatus === 'unavailable'
                    ? 'bg-slate-600 text-white border-slate-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <X className="w-4 h-4" />
                <span>Off-Duty</span>
              </button>
            </div>
          </div>

          {/* Skills Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Relief Skills & Competencies
                </label>
                <p className="text-[11px] text-slate-500">
                  Used by coordinators to match your skills with disaster relief requests
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddSkill}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-semibold border border-amber-200 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Skill</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {skills.map((skill, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <input
                    type="text"
                    placeholder="e.g. Flood Search & Rescue"
                    value={skill.name}
                    onChange={(e) => handleSkillChange(idx, 'name', e.target.value)}
                    className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                  />
                  <select
                    value={skill.category}
                    onChange={(e) => handleSkillChange(idx, 'category', e.target.value)}
                    className="w-36 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.label}</option>
                    ))}
                  </select>
                  <select
                    value={skill.proficiency}
                    onChange={(e) => handleSkillChange(idx, 'proficiency', e.target.value)}
                    className="w-24 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="expert">Expert</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Preferred Assistance Types */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Preferred Mission Operations
            </label>
            <div className="flex flex-wrap gap-2">
              {ASSISTANCE_OPTIONS.map((opt) => {
                const selected = preferredAssistanceTypes.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleAssistanceType(opt.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                      selected
                        ? 'bg-amber-100 text-amber-900 border-amber-300 ring-1 ring-amber-400'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location & GPS Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Staging / Home Base Location
              </label>
              <button
                type="button"
                onClick={handleDetectGPS}
                disabled={detectingGps}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold border border-indigo-200 transition disabled:opacity-50"
              >
                <Compass className={`w-3.5 h-3.5 ${detectingGps ? 'animate-spin' : ''}`} />
                <span>{detectingGps ? 'Acquiring GPS...' : 'Auto-Detect GPS'}</span>
              </button>
            </div>

            {gpsError && (
              <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-200">
                {gpsError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] text-slate-500">Longitude</span>
                <input
                  type="number"
                  step="any"
                  value={coords[0]}
                  onChange={(e) => setCoords([parseFloat(e.target.value) || 0, coords[1]])}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                />
              </div>
              <div>
                <span className="text-[11px] text-slate-500">Latitude</span>
                <input
                  type="number"
                  step="any"
                  value={coords[1]}
                  onChange={(e) => setCoords([coords[0], parseFloat(e.target.value) || 0])}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <span className="text-[11px] text-slate-500">Address / City (Optional)</span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Connaught Place, New Delhi"
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Experience & Emergency Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Emergency Contact Number
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="+1 (555) 999-0000"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Experience Background (Optional)
              </label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="e.g. 5 yrs red cross volunteer"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-sm transition disabled:opacity-50 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Saving Profile...' : 'Save Volunteer Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
