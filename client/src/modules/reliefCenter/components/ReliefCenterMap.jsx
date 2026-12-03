import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Building2, Users, MapPin, ChevronRight, Phone } from 'lucide-react';

// Custom Map Panner component
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2 && !isNaN(center[0]) && !isNaN(center[1])) {
      map.setView(center, zoom || 13, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

// Generate colored HTML marker icon based on centerType and status
const createCustomIcon = (centerType, isFull) => {
  const colorClass = isFull 
    ? 'bg-rose-600 border-rose-200' 
    : centerType === 'medical_clinic'
      ? 'bg-red-600 border-red-200'
      : centerType === 'warehouse'
        ? 'bg-amber-600 border-amber-200'
        : 'bg-indigo-600 border-indigo-200';

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <div class="w-8 h-8 rounded-full ${colorClass} text-white flex items-center justify-center shadow-lg border-2 ring-2 ring-white">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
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

export default function ReliefCenterMap({ 
  centers = [], 
  focusedCenter = null, 
  onSelectCenter 
}) {
  // Default map center (e.g. Mumbai [19.0760, 72.8777] or first center coordinates)
  const defaultPosition = [19.0760, 72.8777];

  const mapCenter = focusedCenter?.location?.coordinates
    ? [focusedCenter.location.coordinates[1], focusedCenter.location.coordinates[0]]
    : centers.length > 0 && centers[0].location?.coordinates
      ? [centers[0].location.coordinates[1], centers[0].location.coordinates[0]]
      : defaultPosition;

  return (
    <div className="w-full h-[520px] rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative z-0">
      <MapContainer
        center={mapCenter}
        zoom={12}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <ChangeView center={mapCenter} zoom={13} />

        {/* Free, open-source OpenStreetMap tiles */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {centers.map((c) => {
          const coords = c.location?.coordinates;
          if (!coords || coords.length !== 2) return null;
          const lat = coords[1];
          const lng = coords[0];
          const isFull = c.status === 'full' || c.currentOccupancy >= c.capacity;
          const icon = createCustomIcon(c.centerType, isFull);

          const percent = c.capacity > 0 
            ? Math.min(100, Math.round((c.currentOccupancy / c.capacity) * 100)) 
            : 0;

          return (
            <Marker key={c._id} position={[lat, lng]} icon={icon}>
              <Popup className="custom-popup">
                <div className="p-1 space-y-2 max-w-xs">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold uppercase">
                        {c.centerType}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        isFull ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {isFull ? 'FULL' : 'ACTIVE'}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm">{c.name}</h4>
                    <p className="text-xs text-slate-500 line-clamp-1">{c.address}</p>
                  </div>

                  <div className="p-2 bg-slate-50 rounded-lg space-y-1 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>Occupancy:</span>
                      <strong>{c.currentOccupancy} / {c.capacity} ({percent}%)</strong>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${percent >= 90 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Available Spots: <strong className="text-slate-800">{c.availableCapacity}</strong>
                    </div>
                  </div>

                  {c.contactPhone && (
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{c.contactPhone}</span>
                    </div>
                  )}

                  {onSelectCenter && (
                    <button
                      onClick={() => onSelectCenter(c)}
                      className="w-full py-1 text-center bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition"
                    >
                      Facility Details
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Map Overlay Legend */}
      <div className="absolute bottom-4 left-4 z-20 bg-white/95 backdrop-blur-sm p-2.5 rounded-xl border border-slate-200 shadow-md text-xs space-y-1.5 pointer-events-auto">
        <span className="font-bold text-[11px] text-slate-700 uppercase tracking-wider block">Relief Facility Map</span>
        <div className="flex items-center gap-3 text-[11px] text-slate-600">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
            <span>Shelter / Hub</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
            <span>Warehouse</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
            <span>Field Clinic</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
            <span>Full Capacity</span>
          </div>
        </div>
      </div>
    </div>
  );
}
