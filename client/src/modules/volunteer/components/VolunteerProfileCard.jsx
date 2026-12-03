import React, { useState } from 'react';
import VolunteerAvailabilityBadge from './VolunteerAvailabilityBadge';
import VolunteerSkillBadge from './VolunteerSkillBadge';
import api from '../../../services/api';
import { 
  User, 
  MapPin, 
  Phone, 
  Mail, 
  Award, 
  Edit3, 
  CheckCircle2, 
  Clock, 
  Sparkles,
  ToggleLeft,
  ToggleRight,
  ShieldCheck
} from 'lucide-react';

export default function VolunteerProfileCard({ profile, onEditClick, onProfileUpdated }) {
  const [toggling, setToggling] = useState(false);

  if (!profile) return null;

  const isAvail = profile.isAvailable && profile.availabilityStatus === 'available';

  const handleToggleAvailability = async () => {
    setToggling(true);
    const newStatus = isAvail ? 'unavailable' : 'available';
    try {
      const res = await api.patch('/volunteers/availability', {
        availabilityStatus: newStatus,
        isAvailable: !isAvail
      });
      if (res.success && onProfileUpdated) {
        onProfileUpdated({
          ...profile,
          availabilityStatus: newStatus,
          isAvailable: !isAvail
        });
      }
    } catch (err) {
      console.error('Failed to toggle availability:', err);
    } finally {
      setToggling(false);
    }
  };

  const user = profile.userId || {};

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm relative overflow-hidden">
      {/* Background ambient accent */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-6">
        {/* User identification & status */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white font-black text-xl shadow-md">
              {user.name ? user.name[0].toUpperCase() : 'V'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black tracking-tight text-slate-900">
                  {user.name || 'Volunteer Operative'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                  Volunteer
                </span>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{user.email}</span>
                {user.phone && (
                  <>
                    <span>•</span>
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{user.phone}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Quick status & toggle button */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <VolunteerAvailabilityBadge
              status={profile.availabilityStatus}
              isAvailable={profile.isAvailable}
              size="md"
            />

            <button
              onClick={handleToggleAvailability}
              disabled={toggling}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                isAvail
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-300'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-300'
              }`}
            >
              {isAvail ? (
                <>
                  <ToggleRight className="w-4 h-4 text-emerald-600" />
                  <span>Set Off-Duty</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-slate-400" />
                  <span>Go On-Duty (Available)</span>
                </>
              )}
            </button>
          </div>

          {/* Location details */}
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{profile.address || 'Location Coordinates Configured'}</span>
            {profile.location?.coordinates && (
              <span className="font-mono text-[11px] text-slate-400">
                ({profile.location.coordinates[0]?.toFixed(4)}, {profile.location.coordinates[1]?.toFixed(4)})
              </span>
            )}
          </div>
        </div>

        {/* Stats & Edit Action */}
        <div className="flex flex-col sm:flex-row md:flex-col items-end justify-between gap-4">
          <button
            onClick={onEditClick}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>

          {/* Assignment telemetry stats */}
          <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-100">
            <div className="text-center px-2">
              <span className="block text-base font-black text-slate-900">
                {profile.totalAssignments || 0}
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                Missions
              </span>
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <div className="text-center px-2">
              <span className="block text-base font-black text-emerald-600">
                {profile.completedAssignments || 0}
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                Completed
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Skills list preview */}
      <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          Registered Capabilities & Operational Skills
        </h4>
        {profile.skills?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill, idx) => (
              <VolunteerSkillBadge key={idx} skill={skill} />
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">
            No specific skills listed yet. Click "Edit Profile" to add disaster relief competencies.
          </p>
        )}
      </div>
    </div>
  );
}
