import React from 'react';
import { ShieldCheck, Server, Globe2, PhoneCall } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Col 1 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-base">
              <ShieldCheck className="w-5 h-5 text-rose-500" />
              <span>LifeLink Platform</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Cloud-Based Real-Time Disaster Relief Coordination Platform connecting victims, field volunteers, NGOs, hospitals, and command administrators.
            </p>
          </div>

          {/* Col 2 */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-400" />
              System Architecture
            </h4>
            <ul className="text-xs space-y-1.5 text-slate-400">
              <li>• MongoDB with GeoJSON 2dsphere indexing</li>
              <li>• Stateless Express REST API</li>
              <li>• Socket.IO Real-Time Engine</li>
              <li>• Role-Based Access Control (RBAC)</li>
            </ul>
          </div>

          {/* Col 3 */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-blue-400" />
              Operational Roles
            </h4>
            <ul className="text-xs space-y-1.5 text-slate-400">
              <li>• Victims (SOS & Tracking)</li>
              <li>• Volunteers (Field Operations)</li>
              <li>• NGOs & Relief Centers</li>
              <li>• Hospitals (Medical Relief)</li>
              <li>• Administrator Command Center</li>
            </ul>
          </div>

          {/* Col 4 */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-amber-400" />
              Disaster Helplines
            </h4>
            <p className="text-xs text-slate-400">National Disaster Helpline: <strong className="text-white">1078</strong></p>
            <p className="text-xs text-slate-400">Emergency Police & Ambulance: <strong className="text-white">112</strong></p>
            <p className="text-xs text-slate-400">Fire Service: <strong className="text-white">101</strong></p>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} LifeLink. Cloud-Based Real-Time Disaster Relief Coordination Platform.</p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Built with React + Vite + Node.js + MongoDB + Socket.IO</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
