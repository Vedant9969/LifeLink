import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import AuthModal from './modules/auth/components/AuthModal';
import UserProfileModal from './modules/auth/components/UserProfileModal';
import RoleGuardDemo from './modules/auth/components/RoleGuardDemo';
import EmergencySection from './modules/emergency/components/EmergencySection';
import EmergencyReportModal from './modules/emergency/components/EmergencyReportModal';
import ReliefRequestSection from './modules/relief/components/ReliefRequestSection';
import VolunteerSection from './modules/volunteer/components/VolunteerSection';
import ReliefCenterSection from './modules/reliefCenter/components/ReliefCenterSection';
import ResourceInventorySection from './modules/resource/components/ResourceInventorySection';
import AdminDashboard from './modules/analytics/components/AdminDashboard';
import api from './services/api';
import { 
  ShieldCheck, 
  Activity, 
  Layers, 
  Server, 
  Database, 
  Radio, 
  CheckCircle2, 
  Clock, 
  Users, 
  MapPin, 
  Truck, 
  Hospital, 
  ChevronRight,
  Terminal,
  RefreshCw,
  Lock,
  UserCheck,
  Sparkles,
  AlertTriangle
} from 'lucide-react';

const ROLES = [
  { role: 'Victim', icon: Users, color: 'text-rose-600 bg-rose-50 border-rose-200', desc: 'One-tap SOS dispatch, GPS coordinate detection, casualty count, and live incident status tracking.' },
  { role: 'Volunteer', icon: MapPin, color: 'text-amber-600 bg-amber-50 border-amber-200', desc: 'Skill profile management (Search & Rescue, Medical, Driving), availability toggles, and mission dispatch.' },
  { role: 'NGO', icon: Truck, color: 'text-emerald-600 bg-emerald-50 border-emerald-200', desc: 'Relief shelter management, resource inventory tracking, and supply distribution logistics.' },
  { role: 'Hospital', icon: Hospital, color: 'text-blue-600 bg-blue-50 border-blue-200', desc: 'Emergency medical aid requests, healthcare supply allocation, and field clinic shelter coordination.' },
  { role: 'Administrator', icon: ShieldCheck, color: 'text-purple-600 bg-purple-50 border-purple-200', desc: 'Incident triage and verification, responder matching, inventory control, and command center analytics.' },
];

function MainDashboard() {
  const { user, isAuthenticated } = useAuth();
  const [healthData, setHealthData] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(true);
  const [healthError, setHealthError] = useState(null);

  // Modals state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState('login');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [emergencyReportModalOpen, setEmergencyReportModalOpen] = useState(false);
  const [prefilledEmergencyForRelief, setPrefilledEmergencyForRelief] = useState(null);
  const [currentView, setCurrentView] = useState('operations'); // 'operations' | 'command-center'

  const fetchHealth = async () => {
    setLoadingHealth(true);
    setHealthError(null);
    try {
      const res = await api.get('/health');
      setHealthData(res.data);
    } catch (err) {
      setHealthError(err.message || 'Unable to connect to Cloud API');
    } finally {
      setLoadingHealth(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const handleOpenAuth = (view = 'login') => {
    setAuthModalView(view);
    setAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <Navbar 
        onOpenAuth={handleOpenAuth} 
        onOpenProfile={() => setProfileModalOpen(true)} 
        onOpenEmergencyReport={() => setEmergencyReportModalOpen(true)}
        activeView={currentView}
        onSelectView={setCurrentView}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur rounded-full text-xs font-semibold text-rose-300 border border-white/10">
              <Activity className="w-3.5 h-3.5 animate-pulse" />
              <span>Real-Time Disaster Relief Coordination</span>
            </div>
            
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              LifeLink <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-amber-300">Platform</span>
            </h1>
            
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              A cloud-ready, real-time disaster relief coordination platform connecting victims, emergency services, field volunteers, NGOs, and hospitals through synchronized situational awareness.
            </p>

            {/* Session status in hero */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-slate-300">
                Three-Tier Cloud-Ready Architecture
              </span>
              <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-emerald-400">
                Platform Operational
              </span>
              {isAuthenticated && user && (
                <span className="px-3 py-1 bg-emerald-500/20 border border-emerald-400/30 rounded-lg text-xs font-mono text-emerald-300 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  Logged in as: {user.name} ({user.role.toUpperCase()})
                </span>
              )}
            </div>
          </div>
        </section>

        {/* View Switcher Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${currentView === 'command-center' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-700'}`}>
              {currentView === 'command-center' ? <Activity className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {currentView === 'command-center' ? 'Disaster Operations Command Center' : 'LifeLink Field Operations Hub'}
              </h3>
              <p className="text-xs text-slate-500">
                {currentView === 'command-center' 
                  ? 'Viewing aggregate KPI metrics, multi-layer GIS map, and cross-domain audit log' 
                  : 'Manage active emergency incidents, relief requests, volunteers, shelters, and resources'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCurrentView('operations')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                currentView === 'operations' 
                  ? 'bg-slate-900 text-white shadow-sm' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Field Operations</span>
            </button>
            <button
              onClick={() => setCurrentView('command-center')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                currentView === 'command-center' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Command Center</span>
            </button>
          </div>
        </div>

        {/* View Switcher Content */}
        {currentView === 'command-center' ? (
          <AdminDashboard onOpenAuth={handleOpenAuth} />
        ) : (
          <>
            {/* Emergency Management & Incident Reporting Section */}
            <EmergencySection 
              onOpenAuth={handleOpenAuth} 
              onCreateReliefRequest={(emerg) => setPrefilledEmergencyForRelief(emerg)}
            />

            {/* Relief Operations & Field Mission Dispatch Section */}
            <ReliefRequestSection 
              onOpenAuth={handleOpenAuth} 
              externalEmergency={prefilledEmergencyForRelief}
              onClearExternalEmergency={() => setPrefilledEmergencyForRelief(null)}
            />

            {/* Volunteer Network & Responder Management */}
            <VolunteerSection onOpenAuth={handleOpenAuth} />

            {/* Relief Centers & Evacuation Shelters */}
            <ReliefCenterSection onOpenAuth={handleOpenAuth} />

            {/* Resources & Supply Inventory */}
            <ResourceInventorySection onOpenAuth={handleOpenAuth} />
          </>
        )}

        {/* 5 User Roles Section */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-black tracking-tight text-slate-900">Supported User Roles</h2>
            <p className="text-xs text-slate-500">Tailored permissions, operational views, and responsibilities per role</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {ROLES.map((r) => {
              const Icon = r.icon;
              return (
                <div key={r.role} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${r.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">{r.role}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{r.desc}</p>
                  </div>
                  <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">Role-Based Access</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Administrator System Diagnostics & Security Controls (Restricted to Admin Role) */}
        {isAuthenticated && user?.role === 'admin' && (
          <section className="space-y-6 pt-6 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-200">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    System Diagnostics & Security Controls
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700">
                    Administrator Only
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Internal service health probes, runtime telemetry, and live Role-Based Access Control (RBAC) security verification
                </p>
              </div>
            </div>

            {/* Service Health & Telemetry Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Server className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Service Health & Telemetry</h3>
                    <p className="text-xs text-slate-500">Live health probes from <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px]">/api/v1/health</code></p>
                  </div>
                </div>

                <button
                  onClick={fetchHealth}
                  disabled={loadingHealth}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingHealth ? 'animate-spin' : ''}`} />
                  <span>Refresh Probe</span>
                </button>
              </div>

              {loadingHealth ? (
                <div className="py-8 flex items-center justify-center gap-3 text-slate-500 text-sm">
                  <RefreshCw className="w-5 h-5 animate-spin text-slate-400" />
                  <span>Checking service telemetry...</span>
                </div>
              ) : healthError ? (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 space-y-1">
                  <p className="font-bold">Backend Connection Warning:</p>
                  <p>{healthError}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Service Status</span>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-sm font-bold text-slate-900 capitalize">{healthData?.status}</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Database Status</span>
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-slate-600" />
                      <span className="text-sm font-bold text-slate-900 capitalize">{healthData?.cloud?.database}</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Uptime</span>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-600" />
                      <span className="text-sm font-bold text-slate-900">{healthData?.uptimeSeconds}s</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Memory / Runtime</span>
                    <div className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-slate-600" />
                      <span className="text-xs font-bold text-slate-900">{healthData?.system?.nodeVersion} ({healthData?.system?.memoryUsageMB} MB)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RoleGuardDemo (Live RBAC Verifier) */}
            <RoleGuardDemo />
          </section>
        )}
      </main>

      <Footer />

      {/* Auth Modal */}
      <AuthModal 
        isOpen={authModalOpen} 
        onClose={() => setAuthModalOpen(false)} 
        initialView={authModalView}
      />

      {/* Profile Modal */}
      <UserProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />

      {/* Emergency Report Modal Triggered from Header / SOS */}
      <EmergencyReportModal
        isOpen={emergencyReportModalOpen}
        onClose={() => setEmergencyReportModalOpen(false)}
        onEmergencyCreated={() => window.location.reload()}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <MainDashboard />
      </SocketProvider>
    </AuthProvider>
  );
}
