import React from 'react';
import VolunteerAvailabilityBadge from './VolunteerAvailabilityBadge';
import VolunteerSkillBadge from './VolunteerSkillBadge';
import { 
  User, 
  MapPin, 
  Phone, 
  Mail, 
  Award, 
  CheckCircle2, 
  Clock, 
  ChevronRight,
  Sparkles,
  Compass
} from 'lucide-react';

export default function VolunteerCard({ volunteer, onViewDetails, onAssign, showAssign = false }) {
  if (!volunteer) return null;

  const user = volunteer.userId || {};
  const isAvail = volunteer.isAvailable && volunteer.availabilityStatus === 'available';

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-amber-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        {/* Card Header: Avatar, Name & Availability */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-base shadow-xs shrink-0">
              {user.name ? user.name[0].toUpperCase() : 'V'}
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 leading-tight">
                {user.name || 'Volunteer Operative'}
              </h3>
              <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                <Mail className="w-3 h-3 text-slate-400" />
                <span className="truncate max-w-[140px]">{user.email}</span>
              </p>
            </div>
          </div>

          <VolunteerAvailabilityBadge
            status={volunteer.availabilityStatus}
            isAvailable={volunteer.isAvailable}
            size="sm"
          />
        </div>

        {/* Location & Proximity Distance */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <div className="flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate max-w-[180px]">{volunteer.address || 'Coordinates Configured'}</span>
          </div>
          {typeof volunteer.distanceKm === 'number' && (
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-[11px] font-bold shrink-0">
              {volunteer.distanceKm} km away
            </span>
          )}
        </div>

        {/* Skills Snippet */}
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Top Skills ({volunteer.skills?.length || 0})
          </span>
          <div className="flex flex-wrap gap-1.5 max-h-16 overflow-hidden">
            {volunteer.skills?.slice(0, 3).map((s, idx) => (
              <VolunteerSkillBadge key={idx} skill={s} showProficiency={false} />
            ))}
            {volunteer.skills?.length > 3 && (
              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold">
                +{volunteer.skills.length - 3} more
              </span>
            )}
          </div>
        </div>

        {/* Experience or stats */}
        <div className="flex items-center gap-3 pt-2 text-[11px] text-slate-500 border-t border-slate-100">
          <div className="flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-slate-400" />
            <span><strong>{volunteer.completedAssignments || 0}</strong> missions done</span>
          </div>
          {volunteer.preferredAssistanceTypes?.length > 0 && (
            <div className="truncate text-slate-400">
              • Prefers: {volunteer.preferredAssistanceTypes.slice(0, 2).join(', ')}
            </div>
          )}
        </div>
      </div>

      {/* Card Action Buttons */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <button
          onClick={() => onViewDetails(volunteer)}
          className="flex-1 py-1.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl transition text-center"
        >
          View Profile
        </button>

        {showAssign && onAssign && (
          <button
            onClick={() => onAssign(volunteer)}
            disabled={!isAvail}
            className={`py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              isAvail
                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Assign</span>
          </button>
        )}
      </div>
    </div>
  );
}
