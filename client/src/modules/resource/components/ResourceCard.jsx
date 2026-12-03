import React from 'react';
import { 
  Package, 
  Building2, 
  AlertTriangle, 
  ChevronRight, 
  Layers, 
  ArrowRightLeft, 
  SendHorizontal,
  Clock,
  History
} from 'lucide-react';
import { ResourceCategoryBadge, ResourceConditionBadge } from './ResourceBadge';

export default function ResourceCard({ 
  resource, 
  onViewDetails, 
  onManageStock, 
  onAllocate,
  canManage = false 
}) {
  const isLowStock = resource.availableQuantity <= (resource.minimumStockLevel || 10);
  const isOutOfStock = resource.availableQuantity === 0;

  // Percentage of available vs total
  const availablePercent = resource.quantity > 0 
    ? Math.round((resource.availableQuantity / resource.quantity) * 100) 
    : 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between space-y-4">
      {/* Header & Badges */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <ResourceCategoryBadge category={resource.category} />
              <ResourceConditionBadge condition={resource.condition} />
            </div>
            <h3 className="font-bold text-slate-900 text-base line-clamp-1">{resource.name}</h3>
          </div>

          <div className="p-2 bg-slate-100 text-slate-600 rounded-xl shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        {/* Source & Relief Center Assignment */}
        <div className="space-y-1 text-xs text-slate-500">
          {resource.reliefCenter ? (
            <div className="flex items-center gap-1.5 line-clamp-1 text-indigo-600 font-medium">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>Housed at: {resource.reliefCenter.name}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-slate-400 italic">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>Independent Depot / Mobile Unit</span>
            </div>
          )}

          {resource.source && (
            <p className="text-[11px] text-slate-400 truncate">
              Source: {resource.source}
            </p>
          )}
        </div>

        {/* Stock Breakdown Grid */}
        <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 bg-white rounded-lg border border-slate-100">
              <span className="text-[10px] text-slate-400 block font-semibold uppercase">TOTAL</span>
              <span className="text-sm font-black text-slate-900">{resource.quantity}</span>
              <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
            </div>

            <div className="p-2 bg-white rounded-lg border border-slate-100">
              <span className="text-[10px] text-slate-400 block font-semibold uppercase">AVAILABLE</span>
              <span className={`text-sm font-black ${isOutOfStock ? 'text-rose-600' : 'text-emerald-600'}`}>
                {resource.availableQuantity}
              </span>
              <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
            </div>

            <div className="p-2 bg-white rounded-lg border border-slate-100">
              <span className="text-[10px] text-slate-400 block font-semibold uppercase">RESERVED</span>
              <span className="text-sm font-black text-amber-600">{resource.reservedQuantity || 0}</span>
              <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
            </div>
          </div>

          {/* Stock Availability Bar */}
          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-300 ${
                availablePercent <= 20 ? 'bg-rose-500' : availablePercent <= 50 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${availablePercent}%` }}
            />
          </div>
        </div>

        {/* Low Stock Banner Alert */}
        {isLowStock && (
          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold">
              {isOutOfStock ? 'Depleted stock: 0 available' : `Low inventory warning (≤ ${resource.minimumStockLevel} min threshold)`}
            </span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {canManage && onManageStock && (
            <button
              onClick={() => onManageStock(resource)}
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition inline-flex items-center gap-1"
              title="Add, reserve, release or distribute stock"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
              <span>Stock</span>
            </button>
          )}

          {canManage && onAllocate && (
            <button
              onClick={() => onAllocate(resource)}
              disabled={isOutOfStock}
              className="px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition inline-flex items-center gap-1 disabled:opacity-40"
              title="Allocate units to a Relief Request"
            >
              <SendHorizontal className="w-3.5 h-3.5" />
              <span>Allocate</span>
            </button>
          )}
        </div>

        <button
          onClick={() => onViewDetails(resource)}
          className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition inline-flex items-center gap-1 ml-auto"
        >
          <History className="w-3.5 h-3.5 text-slate-400" />
          <span>Audit</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
