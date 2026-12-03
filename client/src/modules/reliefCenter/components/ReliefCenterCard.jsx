import React from 'react';
import { 
  Building2, 
  MapPin, 
  Phone, 
  Clock, 
  Users, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  ChevronRight,
  ExternalLink,
  Layers
} from 'lucide-react';

const TYPE_CONFIG = {
  shelter: { label: 'Safe Shelter', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  warehouse: { label: 'Supply Warehouse', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  medical_clinic: { label: 'Field Clinic', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  distribution_hub: { label: 'Distribution Hub', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  food_kitchen: { label: 'Community Kitchen', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  staging_area: { label: 'Staging Area', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  other: { label: 'Relief Facility', color: 'bg-slate-50 text-slate-700 border-slate-200' }
};

export default function ReliefCenterCard({ 
  center, 
  onViewDetails, 
  onUpdateOccupancy, 
  onLocateOnMap,
  canManage = false 
}) {
  const typeInfo = TYPE_CONFIG[center.centerType] || TYPE_CONFIG.other;
  const occupancyPercent = center.capacity > 0 
    ? Math.min(100, Math.round((center.currentOccupancy / center.capacity) * 100))
    : 0;

  const isFull = center.status === 'full' || center.currentOccupancy >= center.capacity;

  const getProgressColor = () => {
    if (occupancyPercent >= 90) return 'bg-rose-500';
    if (occupancyPercent >= 70) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between space-y-4">
      {/* Top Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${typeInfo.color}`}>
                {typeInfo.label}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${
                isFull
                  ? 'bg-rose-100 text-rose-700' 
                  : center.status === 'active' 
                    ? 'bg-emerald-100 text-emerald-700' 
                    : 'bg-slate-100 text-slate-600'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  isFull ? 'bg-rose-500' : center.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'
                }`} />
                {center.status ? center.status.toUpperCase() : 'ACTIVE'}
              </span>
            </div>
            <h3 className="font-bold text-slate-900 text-base line-clamp-1">{center.name}</h3>
          </div>

          <div className="p-2 bg-slate-100 text-slate-700 rounded-xl shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        {/* Address and Contact */}
        <div className="space-y-1 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{center.address}</span>
          </div>
          {center.contactPhone && (
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{center.contactPhone}</span>
            </div>
          )}
          {center.operatingHours && (
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Hours: {center.operatingHours}</span>
            </div>
          )}
        </div>

        {/* Occupancy Indicator */}
        <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              Occupancy: {center.currentOccupancy} / {center.capacity}
            </span>
            <span className={`font-bold ${
              occupancyPercent >= 90 ? 'text-rose-600' : occupancyPercent >= 70 ? 'text-amber-600' : 'text-emerald-600'
            }`}>
              {occupancyPercent}%
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-300 ${getProgressColor()}`}
              style={{ width: `${occupancyPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
            <span>Remaining Capacity:</span>
            <span className={`font-semibold ${center.availableCapacity > 0 ? 'text-slate-800' : 'text-rose-600'}`}>
              {center.availableCapacity > 0 ? `${center.availableCapacity} spots available` : 'At maximum capacity'}
            </span>
          </div>
        </div>

        {/* Facilities badges */}
        {center.facilities && center.facilities.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {center.facilities.slice(0, 3).map((f, i) => (
              <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[11px] capitalize">
                {f.replace(/_/g, ' ')}
              </span>
            ))}
            {center.facilities.length > 3 && (
              <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px]">
                +{center.facilities.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {onLocateOnMap && center.location?.coordinates && (
            <button
              onClick={() => onLocateOnMap(center)}
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition inline-flex items-center gap-1"
              title="Focus on Leaflet Map"
            >
              <MapPin className="w-3.5 h-3.5 text-rose-600" />
              <span>Map</span>
            </button>
          )}

          {canManage && onUpdateOccupancy && (
            <button
              onClick={() => onUpdateOccupancy(center)}
              className="px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
            >
              Adjust
            </button>
          )}
        </div>

        <button
          onClick={() => onViewDetails(center)}
          className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition inline-flex items-center gap-1 ml-auto"
        >
          <span>Details</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
