import React, { useState, useEffect } from 'react';
import { 
  X, 
  Package, 
  Building2, 
  History, 
  Clock, 
  User, 
  AlertCircle, 
  ShieldCheck,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownLeft,
  Trash2
} from 'lucide-react';
import { ResourceCategoryBadge, ResourceConditionBadge } from './ResourceBadge';
import api from '../../../services/api';

const OP_BADGES = {
  stock_added: { label: 'Intake / Added', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  stock_reserved: { label: 'Stock Reserved', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  reservation_released: { label: 'Reservation Released', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  stock_distributed: { label: 'Distributed / Delivered', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  stock_adjusted: { label: 'Stock Written Off', color: 'bg-rose-100 text-rose-800 border-rose-200' }
};

export default function ResourceDetailsModal({ 
  isOpen, 
  onClose, 
  resourceId, 
  onRefresh,
  canManage = false 
}) {
  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  const fetchDetails = async () => {
    if (!resourceId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/resources/${resourceId}`);
      if (res.success && res.data?.resource) {
        setResource(res.data.resource);
      }
    } catch (err) {
      setError(err.message || 'Failed to load resource details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && resourceId) {
      fetchDetails();
    }
  }, [isOpen, resourceId]);

  if (!isOpen) return null;

  const handleDeactivate = async () => {
    if (!window.confirm('Are you sure you want to deactivate this resource item?')) return;
    setDeactivating(true);
    try {
      await api.delete(`/resources/${resource._id}`);
      if (onRefresh) onRefresh();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to deactivate resource');
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Package className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">{resource?.name || 'Supply Details'}</h2>
                {resource && <ResourceConditionBadge condition={resource.condition} />}
              </div>
              <p className="text-xs text-slate-300">
                {resource ? `${resource.quantity} ${resource.unit} logged` : 'Loading details...'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              Loading inventory record and transaction ledger...
            </div>
          ) : resource ? (
            <>
              {/* Stock Overview Card */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Inventory Breakdown</span>
                  <ResourceCategoryBadge category={resource.category} />
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">TOTAL STOCK</span>
                    <span className="text-base font-black text-slate-900">{resource.quantity}</span>
                    <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
                  </div>

                  <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">AVAILABLE</span>
                    <span className="text-base font-black text-emerald-600">{resource.availableQuantity}</span>
                    <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
                  </div>

                  <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">RESERVED</span>
                    <span className="text-base font-black text-amber-600">{resource.reservedQuantity || 0}</span>
                    <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
                  </div>

                  <div className="p-2.5 bg-white rounded-xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">MIN ALERT</span>
                    <span className="text-base font-black text-slate-600">{resource.minimumStockLevel || 10}</span>
                    <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
                  </div>
                </div>
              </div>

              {/* Location & Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600">
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Storage Depot</span>
                  {resource.reliefCenter ? (
                    <div>
                      <p className="font-bold text-slate-900">{resource.reliefCenter.name}</p>
                      <p className="text-slate-500">{resource.reliefCenter.address}</p>
                    </div>
                  ) : (
                    <p className="text-slate-500 italic">Independent Mobile Stockpile / Depot</p>
                  )}
                  {resource.source && (
                    <p className="pt-1 text-slate-500 border-t border-slate-200">
                      Donor / Intake Source: <strong className="text-slate-700">{resource.source}</strong>
                    </p>
                  )}
                </div>

                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Logged By</span>
                  <p className="font-bold text-slate-900">{resource.createdBy?.name || 'Authorized Coordinator'}</p>
                  <p className="text-slate-500">{resource.createdBy?.organization || resource.createdBy?.role?.toUpperCase()}</p>
                  <p className="text-slate-400 text-[11px]">
                    Created on {new Date(resource.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {resource.description && (
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-600 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Handling & Storage Notes</span>
                  <p>{resource.description}</p>
                </div>
              )}

              {/* Audit Transaction Ledger */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <History className="w-4 h-4 text-indigo-600" />
                    <span>Audit Transaction Ledger ({resource.transactionHistory?.length || 0} entries)</span>
                  </span>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {resource.transactionHistory && resource.transactionHistory.length > 0 ? (
                    resource.transactionHistory.slice().reverse().map((tx, idx) => {
                      const badge = OP_BADGES[tx.operation] || { label: tx.operation, color: 'bg-slate-100 text-slate-700' };
                      return (
                        <div key={tx._id || idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${badge.color}`}>
                              {badge.label}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {tx.timestamp ? new Date(tx.timestamp).toLocaleString() : 'Recent'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-slate-700 pt-0.5">
                            <span>
                              Quantity Delta: <strong>{tx.quantity} {resource.unit}</strong>
                            </span>
                            <span className="text-slate-500 font-mono text-[11px]">
                              Stock: {tx.previousQuantity} &rarr; {tx.newQuantity}
                            </span>
                          </div>

                          {tx.notes && (
                            <p className="text-[11px] text-slate-500 italic pt-0.5">
                              "{tx.notes}"
                            </p>
                          )}

                          {tx.performedBy && (
                            <div className="text-[10px] text-slate-400 pt-0.5 flex items-center gap-1">
                              <User className="w-3 h-3 text-slate-400" />
                              <span>Performed by: {tx.performedBy.name || tx.performedBy}</span>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-4 text-center bg-slate-50 rounded-xl text-xs text-slate-400">
                      No stock transactions recorded yet.
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50">
          {canManage && resource?.reservedQuantity === 0 && (
            <button
              onClick={handleDeactivate}
              disabled={deactivating}
              className="px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 rounded-xl transition inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Deactivate Supply</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
