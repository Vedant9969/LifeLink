import React from 'react';
import { 
  HeartPulse, 
  LifeBuoy, 
  Truck, 
  Utensils, 
  Home, 
  Compass, 
  Package, 
  Radio, 
  Sparkles,
  Shield
} from 'lucide-react';

const CATEGORY_CONFIG = {
  medical: { label: 'Medical', icon: HeartPulse, color: 'bg-rose-50 text-rose-700 border-rose-200' },
  rescue: { label: 'Rescue', icon: LifeBuoy, color: 'bg-amber-50 text-amber-700 border-amber-200' },
  evacuation: { label: 'Evacuation', icon: Compass, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  food_distribution: { label: 'Food Dist.', icon: Utensils, color: 'bg-orange-50 text-orange-700 border-orange-200' },
  transportation: { label: 'Transport', icon: Truck, color: 'bg-blue-50 text-blue-700 border-blue-200' },
  shelter_support: { label: 'Shelter', icon: Home, color: 'bg-purple-50 text-purple-700 border-purple-200' },
  first_aid: { label: 'First Aid', icon: HeartPulse, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  search_and_rescue: { label: 'SAR', icon: LifeBuoy, color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  logistics: { label: 'Logistics', icon: Package, color: 'bg-teal-50 text-teal-700 border-teal-200' },
  communication: { label: 'Comms', icon: Radio, color: 'bg-sky-50 text-sky-700 border-sky-200' },
  other: { label: 'Support', icon: Shield, color: 'bg-slate-50 text-slate-700 border-slate-200' }
};

export default function VolunteerSkillBadge({ skill, showProficiency = true }) {
  if (!skill) return null;

  const categoryKey = skill.category?.toLowerCase() || 'other';
  const config = CATEGORY_CONFIG[categoryKey] || CATEGORY_CONFIG.other;
  const Icon = config.icon;

  const proficiencyLabels = {
    beginner: 'Entry',
    intermediate: 'Mid',
    expert: 'Lead'
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium shadow-xs ${config.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span className="font-semibold">{skill.name}</span>
      {showProficiency && skill.proficiency && (
        <span className="ml-1 px-1.5 py-0.2 rounded text-[10px] uppercase font-bold tracking-wider opacity-80 bg-white/60">
          {proficiencyLabels[skill.proficiency] || skill.proficiency}
        </span>
      )}
    </span>
  );
}
