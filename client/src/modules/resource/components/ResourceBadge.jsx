import React from 'react';
import { 
  Utensils, 
  Droplet, 
  Pill, 
  Stethoscope, 
  Shirt, 
  Home, 
  Sparkles, 
  ShieldAlert, 
  Truck, 
  Flame, 
  Radio, 
  Package, 
  AlertTriangle 
} from 'lucide-react';

const CATEGORY_MAP = {
  food: { label: 'Food Rations', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Utensils },
  water: { label: 'Clean Water', color: 'bg-cyan-50 text-cyan-700 border-cyan-200', icon: Droplet },
  medicine: { label: 'Medicine & Pharma', color: 'bg-rose-50 text-rose-700 border-rose-200', icon: Pill },
  medical_equipment: { label: 'Medical Equipment', color: 'bg-purple-50 text-purple-700 border-purple-200', icon: Stethoscope },
  clothing: { label: 'Clothing & Blankets', color: 'bg-sky-50 text-sky-700 border-sky-200', icon: Shirt },
  shelter: { label: 'Shelter Materials', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Home },
  hygiene: { label: 'Hygiene & Sanitation', color: 'bg-teal-50 text-teal-700 border-teal-200', icon: Sparkles },
  rescue_equipment: { label: 'Rescue Gear', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: ShieldAlert },
  transportation: { label: 'Transport / Vehicles', color: 'bg-slate-100 text-slate-700 border-slate-200', icon: Truck },
  fuel: { label: 'Fuel / Energy', color: 'bg-orange-50 text-orange-700 border-orange-200', icon: Flame },
  communication: { label: 'Comms / Radio', color: 'bg-violet-50 text-violet-700 border-violet-200', icon: Radio },
  other: { label: 'General Supplies', color: 'bg-gray-50 text-gray-700 border-gray-200', icon: Package }
};

const CONDITION_MAP = {
  new: { label: 'New', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  good: { label: 'Good', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  fair: { label: 'Fair', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  expiring_soon: { label: 'Expiring Soon', color: 'bg-rose-50 text-rose-700 border-rose-200' }
};

export function ResourceCategoryBadge({ category }) {
  const item = CATEGORY_MAP[category] || CATEGORY_MAP.other;
  const Icon = item.icon;

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${item.color}`}>
      <Icon className="w-3 h-3" />
      <span>{item.label}</span>
    </span>
  );
}

export function ResourceConditionBadge({ condition }) {
  const item = CONDITION_MAP[condition] || CONDITION_MAP.good;

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${item.color}`}>
      {item.label}
    </span>
  );
}
