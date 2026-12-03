
import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  User,
  Mail,
  Lock,
  Phone,
  Building2,
  MapPin,
  AlertCircle,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';

const ROLE_OPTIONS = [
  { id: 'victim', label: 'Victim', badge: 'bg-rose-100 text-rose-700', desc: 'Require emergency assistance or SOS shelter' },
  { id: 'volunteer', label: 'Volunteer', badge: 'bg-amber-100 text-amber-700', desc: 'Deploy on ground for rescue & relief missions' },
  { id: 'ngo', label: 'NGO', badge: 'bg-emerald-100 text-emerald-700', desc: 'Manage supply hubs & field distribution' },
  { id: 'hospital', label: 'Hospital', badge: 'bg-blue-100 text-blue-700', desc: 'Coordinate ICU/bed capacity & casualties' },
  { id: 'admin', label: 'Admin', badge: 'bg-purple-100 text-purple-700', desc: 'Platform command & dispatch authority' }
];

export default function RegisterForm({ onSuccess, onSwitchToLogin }) {
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'victim',
    phone: '',
    organization: '',
    address: '',
    latitude: '',
    longitude: '',
    adminKey: ''
  });

  const [loading, setLoading] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRoleSelect = (roleId) => {
    setFormData((prev) => ({
      ...prev,
      role: roleId,
      adminKey: roleId === 'admin' ? prev.adminKey : ''
    }));
    setError(null);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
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
        alert('Could not retrieve GPS location: ' + err.message);
        setDetectingGps(false);
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.name || !formData.email || !formData.password) {
      setError('Name, email, and password are required.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (
      (formData.role === 'ngo' || formData.role === 'hospital') &&
      !formData.organization.trim()
    ) {
      setError(`Organization name is required for ${formData.role.toUpperCase()} registration.`);
      return;
    }

    if (formData.role === 'admin' && !formData.adminKey.trim()) {
      setError('Admin provisioning key is required.');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
      role: formData.role,
      phone: formData.phone.trim(),
      organization: formData.organization.trim(),
      location: {
        type: 'Point',
        coordinates: [
          formData.longitude ? parseFloat(formData.longitude) : 0,
          formData.latitude ? parseFloat(formData.latitude) : 0
        ],
        address: formData.address.trim()
      }
    };

    setLoading(true);

    const res = await register(
      payload,
      formData.role === 'admin' ? formData.adminKey.trim() : ''
    );

    setLoading(false);

    if (res.success) {
      if (onSuccess) onSuccess(res.user);
    } else {
      setError(res.error);
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1 text-center">
        <h3 className="text-xl font-black text-slate-900">
          Create LifeLink Account
        </h3>
        <p className="text-xs text-slate-500">
          Join the cloud disaster relief network
        </p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Role Selection */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Select Your System Role
        </label>

        <div className="grid grid-cols-5 gap-1.5">
          {ROLE_OPTIONS.map((r) => {
            const isSelected = formData.role === r.id;

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleRoleSelect(r.id)}
                className={`py-2 px-1 rounded-xl text-center border transition-all ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="text-xs font-bold capitalize">{r.label}</div>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-500 italic">
          {ROLE_OPTIONS.find((r) => r.id === formData.role)?.desc}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">

        {/* Name & Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Full Name *
            </label>

            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="John Doe"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Email Address *
            </label>

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="name@example.com"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>
          </div>
        </div>

        {/* Password & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Password (min 6 chars) *
            </label>

            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                name="password"
                required
                minLength={6}
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Phone Number
            </label>

            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>
          </div>
        </div>

        {/* Organization */}
        {(formData.role === 'ngo' ||
          formData.role === 'hospital' ||
          formData.role === 'admin') && (
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
              Organization / Facility Name
            </label>

            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                name="organization"
                value={formData.organization}
                onChange={handleChange}
                placeholder={
                  formData.role === 'hospital'
                    ? 'St. Jude Relief Hospital'
                    : 'Red Cross Response Unit'
                }
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>
          </div>
        )}

        {/* Admin Provisioning Key */}
        {formData.role === 'admin' && (
          <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-purple-800">
              <ShieldAlert className="w-4 h-4 inline mr-1" />
              Admin Provisioning Key *
            </label>

            <input
              type="password"
              name="adminKey"
              required
              value={formData.adminKey}
              onChange={handleChange}
              placeholder="Enter authorized provisioning key"
              autoComplete="off"
              className="w-full px-3 py-2 bg-white border border-purple-200 rounded-xl text-xs focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
            />

            <p className="text-[10px] text-purple-700">
              Required for authorized administrator registration.
              This key is not saved in your browser.
            </p>
          </div>
        )}

        {/* Location & GPS */}
        <div className="space-y-1.5 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              Location & Coordinates (GeoJSON)
            </span>

            <button
              type="button"
              onClick={handleGetLocation}
              disabled={detectingGps}
              className="text-[11px] font-bold text-rose-600 hover:text-rose-700 underline"
            >
              {detectingGps ? 'Detecting GPS...' : 'Auto-Detect GPS'}
            </button>
          </div>

          <input
            type="text"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Street address or city zone"
            className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
          />

          <div className="grid grid-cols-2 gap-2 pt-1">
            <input
              type="number"
              step="any"
              name="latitude"
              value={formData.latitude}
              onChange={handleChange}
              placeholder="Latitude"
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            />

            <input
              type="number"
              step="any"
              name="longitude"
              value={formData.longitude}
              onChange={handleChange}
              placeholder="Longitude"
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Registering Account...
            </span>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Create {formData.role.toUpperCase()} Account</span>
            </>
          )}
        </button>
      </form>

      <div className="text-center pt-2 border-t border-slate-100">
        <p className="text-xs text-slate-500">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-bold text-rose-600 hover:text-rose-700 underline"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
}
