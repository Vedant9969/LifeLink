import React from 'react';
import VolunteerAvailabilityBadge from './VolunteerAvailabilityBadge';
import VolunteerSkillBadge from './VolunteerSkillBadge';
import { 
  X, 
  User, 
  MapPin, 
  Phone, 
  Mail, 
  Award, 
  Calendar, 
  Building2, 
  Shield, 
  FileText,
  Clock,
  Sparkles
} from 'lucide-react';

export default function VolunteerDetailsModal({ volunteer, isOpen, onClose, onAssign, showAssign = false }) {
  if (!isOpen || !volunteer) return null;

  const user = volunteer.userId || {};
  const isAvail = volunteer.isAvailable && volunteer.availabilityStatus === 'available';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative my-8">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition p-1 rounded-full hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-4 pb-6 border-b border-slate-100">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center text-2xl font-black shadow-md shrink-0">
            {user.name ? user.name[0].toUpperCase() : 'V'}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black tracking-tight text-slate-900">
                {user.name || 'Volunteer Operative'}
              </h2>
              <VolunteerAvailabilityBadge
                status={volunteer.availabilityStatus}
                isAvailable={volunteer.isAvailable}
                size="sm"
              />
            </div>
            <p className="text-xs text-slate-500">
              Registered Disaster Relief Volunteer
            </p>
          </div>
        </div>

        {/* Content Details */}
        <div className="py-6 space-y-6 max-h-[65vh] overflow-y-auto pr-1">
          {/* Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{user.email}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{user.phone || 'Phone not provided'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 sm:col-span-2">
              <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{volunteer.address || 'Address not listed'}</span>
              {volunteer.location?.coordinates && (
                <span className="font-mono text-[11px] text-slate-400 ml-1">
                  [{volunteer.location.coordinates[0]?.toFixed(4)}, {volunteer.location.coordinates[1]?.toFixed(4)}]
                </span>
              )}
            </div>
          </div>

          {/* Mission Statistics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-100 text-center">
              <span className="block text-xl font-black text-amber-900">
                {volunteer.totalAssignments || 0}
              </span>
              <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                Total Missions
              </span>
            </div>

            <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 text-center">
              <span className="block text-xl font-black text-emerald-900">
                {volunteer.completedAssignments || 0}
              </span>
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                Completed
              </span>
            </div>

            <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-100 text-center">
              <span className="block text-xl font-black text-indigo-900">
                {typeof volunteer.distanceKm === 'number' ? `${volunteer.distanceKm} km` : 'Active'}
              </span>
              <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">
                {typeof volunteer.distanceKm === 'number' ? 'Distance' : 'Network'}
              </span>
            </div>
          </div>

          {/* Skills Breakdown */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Disaster Response Capabilities ({volunteer.skills?.length || 0})
            </h4>
            {volunteer.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {volunteer.skills.map((skill, idx) => (
                  <VolunteerSkillBadge key={idx} skill={skill} showProficiency={true} />
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No formal skills cataloged.</p>
            )}
          </div>

          {/* Preferred Operations */}
          {volunteer.preferredAssistanceTypes?.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Preferred Relief Operations
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {volunteer.preferredAssistanceTypes.map((type, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg uppercase tracking-wide"
                  >
                    {type}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Experience & Emergency Contact */}
          {(volunteer.experience || volunteer.emergencyContact) && (
            <div className="space-y-2 text-xs border-t border-slate-100 pt-4">
              {volunteer.experience && (
                <div>
                  <span className="font-bold text-slate-600 block mb-0.5">Experience Background:</span>
                  <p className="text-slate-500">{volunteer.experience}</p>
                </div>
              )}
              {volunteer.emergencyContact && (
                <div className="pt-2">
                  <span className="font-bold text-slate-600 block mb-0.5">Emergency Contact:</span>
                  <p className="text-slate-500 font-mono">{volunteer.emergencyContact}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            Close
          </button>

          {showAssign && onAssign && (
            <button
              onClick={() => {
                onAssign(volunteer);
                onClose();
              }}
              disabled={!isAvail}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition shadow-xs ${
                isAvail
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              Assign to Relief Request
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
