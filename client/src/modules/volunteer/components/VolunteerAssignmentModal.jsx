import React, { useState, useEffect } from 'react';
import VolunteerAvailabilityBadge from './VolunteerAvailabilityBadge';
import VolunteerSkillBadge from './VolunteerSkillBadge';
import api from '../../../services/api';
import { 
  X, 
  UserCheck, 
  MapPin, 
  Clock, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw,
  Award,
  Package,
  ShieldCheck
} from 'lucide-react';

export default function VolunteerAssignmentModal({ 
  reliefRequest, 
  isOpen, 
  onClose, 
  onAssigned 
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recommendedVolunteers, setRecommendedVolunteers] = useState([]);
  const [assigningId, setAssigningId] = useState(null);
  const [assignSuccess, setAssignSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && reliefRequest) {
      fetchMatches();
    }
  }, [isOpen, reliefRequest]);

  if (!isOpen || !reliefRequest) return null;

  const fetchMatches = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/volunteers/match/${reliefRequest._id}`);
      if (res.success && res.data?.recommendedVolunteers) {
        setRecommendedVolunteers(res.data.recommendedVolunteers);
      } else {
        setRecommendedVolunteers([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to calculate volunteer matches');
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (candidate) => {
    setAssigningId(candidate.userId._id);
    setError(null);

    try {
      const res = await api.patch(`/relief-requests/${reliefRequest._id}/assign`, {
        volunteerUserId: candidate.userId._id,
        notes: `Dispatched matching volunteer ${candidate.userId.name}`
      });

      if (res.success) {
        setAssignSuccess(true);
        setTimeout(() => {
          setAssignSuccess(false);
          if (onAssigned) onAssigned(res.data.reliefRequest);
          onClose();
        }, 1000);
      } else {
        throw new Error(res.message || 'Volunteer assignment failed');
      }
    } catch (err) {
      setError(err.message || 'Error executing volunteer assignment');
    } finally {
      setAssigningId(null);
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

        {/* Modal Header */}
        <div className="flex items-start gap-4 pb-5 border-b border-slate-100">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900">
              Match & Assign Volunteer
            </h2>
            <p className="text-xs text-slate-500">
              Matching candidates by skill compatibility, proximity, and operational availability
            </p>
          </div>
        </div>

        {/* Relief Request Context Summary */}
        <div className="my-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 text-sm truncate max-w-md">
              {reliefRequest.title}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold uppercase tracking-wider text-[10px]">
              {reliefRequest.assistanceType}
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-500">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-500" />
              <span>{reliefRequest.location?.address || 'Incident Location'}</span>
            </span>
            <span>•</span>
            <span className="font-semibold text-rose-600">{reliefRequest.priority}</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {assignSuccess && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Volunteer successfully assigned to relief mission!</span>
          </div>
        )}

        {/* Match candidates list */}
        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {loading ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-amber-500" />
              <p className="text-xs">Calculating compatible volunteer matches...</p>
            </div>
          ) : recommendedVolunteers.length === 0 ? (
            <div className="py-10 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">No available volunteers matched</p>
              <p className="text-[11px] text-slate-400 mt-1">
                All registered volunteers with matching skills are either off-duty or currently engaged in missions.
              </p>
            </div>
          ) : (
            recommendedVolunteers.map((c) => {
              const isAssigning = assigningId === c.userId._id;

              return (
                <div
                  key={c._id}
                  className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 transition shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-900">
                        {c.userId?.name}
                      </h4>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        Score: {c.matchScore} pts
                      </span>
                    </div>

                    {/* Proximity & location */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-500" />
                        <span>{c.address || 'Location registered'}</span>
                      </span>
                      {typeof c.distanceKm === 'number' && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold">
                          {c.distanceKm} km away
                        </span>
                      )}
                    </div>

                    {/* Match explanation badges */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {c.matchReasons?.map((reason, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-medium"
                        >
                          ✓ {reason}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* 1-Click Assignment CTA */}
                  <button
                    onClick={() => handleAssign(c)}
                    disabled={isAssigning || assignSuccess}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                  >
                    {isAssigning ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Assigning...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Assign to Mission</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Ranking considers skills, availability, distance, and current workload.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
