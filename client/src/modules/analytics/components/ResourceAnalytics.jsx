import React from 'react';
import DistributionBarChart from './DistributionBarChart';
import { Package, AlertCircle, AlertTriangle, Layers } from 'lucide-react';

const CATEGORY_COLORS = {
  food: 'amber',
  water: 'cyan',
  medicine: 'red',
  shelter: 'indigo',
  equipment: 'blue',
  clothing: 'purple',
  hygiene: 'emerald'
};

export default function ResourceAnalytics({ data, loading }) {
  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="h-24 bg-slate-100 rounded-xl" />
          <div className="h-24 bg-slate-100 rounded-xl" />
          <div className="h-24 bg-slate-100 rounded-xl" />
          <div className="h-24 bg-slate-100 rounded-xl" />
        </div>
      </div>
    );
  }

  const { summary = {}, categoryDistribution = {}, lowStockItems = [] } = data;

  const categoryData = Object.entries(categoryDistribution)
    .filter(([_, cat]) => cat.count > 0 || cat.totalQuantity > 0)
    .map(([catKey, cat]) => ({
      key: catKey,
      label: catKey,
      value: cat.availableQuantity,
      color: CATEGORY_COLORS[catKey] || 'indigo'
    }));

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Resource Catalog Items</span>
          <div className="text-xl font-black text-slate-900 mt-1">{summary.totalResources || 0}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase">Available In Stock</span>
          <div className="text-xl font-black text-emerald-700 mt-1">{(summary.totalAvailable || 0).toLocaleString()}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-indigo-700 uppercase">Reserved For Missions</span>
          <div className="text-xl font-black text-indigo-700 mt-1">{(summary.totalReserved || 0).toLocaleString()}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/40 shadow-sm">
          <span className="text-[11px] font-semibold text-rose-700 uppercase">Low-Stock Warnings</span>
          <div className="text-xl font-black text-rose-700 mt-1">{summary.lowStockCount || 0}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category distribution */}
        <DistributionBarChart
          title="Available Inventory by Category"
          subtitle="Available unit counts ready for dispatch"
          data={categoryData}
          totalValue={summary.totalAvailable}
          emptyMessage="No resources registered in inventory"
        />

        {/* Low Stock Alert Table */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">Critical Low-Stock Alerts</h3>
              </div>
              <p className="text-xs text-slate-500">Items below minimum stock safety threshold</p>
            </div>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
              {lowStockItems.length} items
            </span>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-emerald-600 font-semibold flex flex-col items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">✓</span>
              All resource stocks are above safe operating minimums
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-medium">
                    <th className="pb-2">Resource</th>
                    <th className="pb-2">Category</th>
                    <th className="pb-2 text-right">Available</th>
                    <th className="pb-2 text-right">Min Level</th>
                    <th className="pb-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lowStockItems.map((item) => (
                    <tr key={item._id} className="hover:bg-rose-50/30 transition">
                      <td className="py-2.5 font-bold text-slate-900 pr-2">
                        {item.name}
                        {item.reliefCenter && (
                          <div className="text-[10px] text-slate-400 font-normal">
                            @ {item.reliefCenter.name}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 capitalize text-slate-600">{item.category}</td>
                      <td className="py-2.5 text-right font-mono font-bold text-rose-600">
                        {item.availableQuantity} {item.unit}
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-500">
                        {item.minimumStockLevel} {item.unit}
                      </td>
                      <td className="py-2.5 text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.availableQuantity === 0 
                            ? 'bg-rose-600 text-white' 
                            : 'bg-rose-100 text-rose-800'
                        }`}>
                          {item.availableQuantity === 0 ? 'DEPLETED' : 'LOW'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
