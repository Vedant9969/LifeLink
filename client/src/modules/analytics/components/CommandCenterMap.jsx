import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { 
  AlertTriangle, 
  Building2, 
  Package, 
  Users, 
  Layers, 
  MapPin, 
  Filter, 
  Maximize2 
} from 'lucide-react';

// Custom Map Panner component
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2 && !isNaN(center[0]) && !isNaN(center[1])) {
      map.setView(center, zoom || 12, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

// Marker generators for the 4 entity domains
const createMarkerIcon = (type, severityOrStatus) => {
  let colorClass = 'bg-slate-600 border-slate-200';
  let svgPath = '';

  if (type === 'emergency') {
    colorClass = severityOrStatus === 'critical' 
      ? 'bg-rose-600 border-rose-200 ring-rose-400 animate-pulse' 
      : 'bg-amber-500 border-amber-200';
    svgPath = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />';
  } else if (type === 'relief_center') {
    colorClass = severityOrStatus ? 'bg-rose-700 border-rose-300' : 'bg-blue-600 border-blue-200';
    svgPath = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />';
  } else if (type === 'resource') {
    colorClass = severityOrStatus ? 'bg-rose-500 border-rose-200' : 'bg-emerald-600 border-emerald-200';
    svgPath = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />';
  } else if (type === 'volunteer') {
    colorClass = severityOrStatus === 'busy' ? 'bg-amber-600 border-amber-200' : 'bg-indigo-600 border-indigo-200';
    svgPath = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />';
  }

  return L.divIcon({
    className: 'custom-command-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <div class="w-8 h-8 rounded-full ${colorClass} text-white flex items-center justify-center shadow-lg border-2 ring-2 ring-white">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            ${svgPath}
          </svg>
        </div>
        <div class="absolute -bottom-1 w-2 h-2 bg-slate-800 rotate-45"></div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  });
};

export default function CommandCenterMap({
  mapData = { emergencies: [], reliefCenters: [], resources: [], volunteers: [] },
  loading = false
}) {
  const [layers, setLayers] = useState({
    emergencies: true,
    reliefCenters: true,
    resources: true,
    volunteers: true
  });

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const emergencies = mapData.emergencies || [];
  const reliefCenters = mapData.reliefCenters || [];
  const resources = mapData.resources || [];
  const volunteers = mapData.volunteers || [];

  // Default coordinate (Mumbai center or first available entity)
  let defaultCenter = [19.0760, 72.8777];
  if (emergencies[0]?.coordinates) {
    defaultCenter = [emergencies[0].coordinates[1], emergencies[0].coordinates[0]];
  } else if (reliefCenters[0]?.coordinates) {
    defaultCenter = [reliefCenters[0].coordinates[1], reliefCenters[0].coordinates[0]];
  }

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
      {/* Map Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">GIS Command Center Multi-Layer Map</h3>
          </div>
          <p className="text-xs text-slate-500">Live operational positioning of emergencies, safe havens, supplies, and responders</p>
        </div>

        {/* Layer filter toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => toggleLayer('emergencies')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border ${
              layers.emergencies
                ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-sm'
                : 'bg-slate-50 text-slate-400 border-slate-200 opacity-60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-600" />
            <span>Incidents ({emergencies.length})</span>
          </button>

          <button
            onClick={() => toggleLayer('reliefCenters')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border ${
              layers.reliefCenters
                ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-sm'
                : 'bg-slate-50 text-slate-400 border-slate-200 opacity-60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-600" />
            <span>Shelters ({reliefCenters.length})</span>
          </button>

          <button
            onClick={() => toggleLayer('resources')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border ${
              layers.resources
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm'
                : 'bg-slate-50 text-slate-400 border-slate-200 opacity-60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <span>Supplies ({resources.length})</span>
          </button>

          <button
            onClick={() => toggleLayer('volunteers')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border ${
              layers.volunteers
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-sm'
                : 'bg-slate-50 text-slate-400 border-slate-200 opacity-60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-indigo-600" />
            <span>Responders ({volunteers.length})</span>
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className="w-full h-[520px] rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative z-0">
        <MapContainer
          center={defaultCenter}
          zoom={12}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          <ChangeView center={defaultCenter} zoom={12} />

          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Emergencies */}
          {layers.emergencies && emergencies.map((em) => {
            if (!em.coordinates || em.coordinates.length !== 2) return null;
            const [lng, lat] = em.coordinates;
            return (
              <Marker
                key={`em_${em.id}`}
                position={[lat, lng]}
                icon={createMarkerIcon('emergency', em.severity)}
              >
                <Popup className="custom-popup">
                  <div className="p-1 space-y-1.5 max-w-xs font-sans">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded text-[10px] font-bold uppercase">
                        {em.severity} INCIDENT
                      </span>
                      <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold uppercase">
                        {em.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-xs">{em.title}</h4>
                    <p className="text-[11px] text-slate-600">{em.address}</p>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Type: {em.category} · Affected: {em.peopleAffected || 0}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Relief Centers */}
          {layers.reliefCenters && reliefCenters.map((rc) => {
            if (!rc.coordinates || rc.coordinates.length !== 2) return null;
            const [lng, lat] = rc.coordinates;
            return (
              <Marker
                key={`rc_${rc.id}`}
                position={[lat, lng]}
                icon={createMarkerIcon('relief_center', rc.isFull)}
              >
                <Popup className="custom-popup">
                  <div className="p-1 space-y-1.5 max-w-xs font-sans">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-[10px] font-bold uppercase">
                        {rc.centerType?.replace('_', ' ')}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        rc.isFull ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {rc.isFull ? 'FULL' : 'ACTIVE'}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-xs">{rc.name}</h4>
                    <p className="text-[11px] text-slate-600">{rc.address}</p>
                    <div className="text-[10px] text-slate-700 font-mono">
                      Capacity: {rc.currentOccupancy} / {rc.capacity} (Avail: {rc.availableCapacity})
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Resources */}
          {layers.resources && resources.map((r) => {
            if (!r.coordinates || r.coordinates.length !== 2) return null;
            const [lng, lat] = r.coordinates;
            return (
              <Marker
                key={`res_${r.id}`}
                position={[lat, lng]}
                icon={createMarkerIcon('resource', r.isLowStock)}
              >
                <Popup className="custom-popup">
                  <div className="p-1 space-y-1.5 max-w-xs font-sans">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold uppercase">
                        {r.category}
                      </span>
                      {r.isLowStock && (
                        <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 rounded text-[10px] font-bold">
                          LOW STOCK
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-slate-900 text-xs">{r.name}</h4>
                    <div className="text-[11px] font-mono text-slate-700">
                      Stock: {r.availableQuantity} {r.unit} available
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Volunteers */}
          {layers.volunteers && volunteers.map((v) => {
            if (!v.coordinates || v.coordinates.length !== 2) return null;
            const [lng, lat] = v.coordinates;
            return (
              <Marker
                key={`vol_${v.id}`}
                position={[lat, lng]}
                icon={createMarkerIcon('volunteer', v.availabilityStatus)}
              >
                <Popup className="custom-popup">
                  <div className="p-1 space-y-1.5 max-w-xs font-sans">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded text-[10px] font-bold uppercase">
                        Field Responder
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        v.availabilityStatus === 'available' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {v.availabilityStatus}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-xs">{v.name}</h4>
                    <div className="text-[10px] text-slate-500">
                      Skills: {v.skills?.join(', ') || 'General Volunteer'}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
