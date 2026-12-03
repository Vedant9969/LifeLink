import React, { useState } from 'react';
import { X, ArrowRightLeft, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import api from '../../../services/api';

const OPERATIONS = [
  { 
    id: 'stock_added', 
    label: 'Intake Additional Stock (+)', 
    desc: 'New shipment or donation arrived. Increases available and total inventory.',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200' 
  },
  { 
    id: 'stock_reserved', 
    label: 'Reserve Stock for Mission', 
    desc: 'Earmarks stock for a relief convoy. Shifts available units into reserved.',
    color: 'text-amber-700 bg-amber-50 border-amber-200' 
  },
  { 
    id: 'reservation_released', 
    label: 'Release Reserved Stock', 
    desc: 'Mission cancelled or scaled down. Moves reserved units back to available.',
    color: 'text-blue-700 bg-blue-50 border-blue-200' 
  },
  { 
    id: 'stock_distributed', 
    label: 'Mark as Distributed / Handed Out', 
    desc: 'Permanently removes delivered units from platform books.',
    color: 'text-purple-700 bg-purple-50 border-purple-200' 
  },
  { 
    id: 'stock_adjusted', 
    label: 'Deduct Damaged / Expired / Audited', 
    desc: 'Write off unsalvageable or expired goods from available stock.',
    color: 'text-rose-700 bg-rose-50 border-rose-200' 
  }
];

export default function ResourceStockModal({ isOpen, onClose, resource, onSuccess }) {
  const [operation, setOperation] = useState('stock_added');
  const [quantity, setQuantity] = useState(10);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen || !resource) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      setError('Quantity delta must be a positive integer greater than 0');
      return;
    }

    // Client-side guard checks
    if (operation === 'stock_reserved' && qty > resource.availableQuantity) {
      setError(`Cannot reserve ${qty} ${resource.unit}. Only ${resource.availableQuantity} available.`);
      return;
    }

    if (operation === 'reservation_released' && qty > (resource.reservedQuantity || 0)) {
      setError(`Cannot release ${qty} ${resource.unit}. Only ${resource.reservedQuantity || 0} currently reserved.`);
      return;
    }

    if (operation === 'stock_distributed' && qty > resource.quantity) {
      setError(`Cannot distribute ${qty} ${resource.unit}. Exceeds total stock (${resource.quantity}).`);
      return;
    }

    if (operation === 'stock_adjusted' && qty > resource.availableQuantity) {
      setError(`Cannot write off ${qty} ${resource.unit}. Exceeds available stock (${resource.availableQuantity}).`);
      return;
    }

    setSubmitting(true);
    try {
      await api.patch(`/resources/${resource._id}/stock`, {
        operation,
        quantity: qty,
        notes: notes.trim()
      });

      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update stock');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <ArrowRightLeft className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">Inventory Stock Action</h2>
              <p className="text-xs text-slate-300">
                {resource.name} ({resource.availableQuantity} {resource.unit} available)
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Current Stock Snapshot */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-3 gap-2 text-center">
            <div className="p-2 bg-white rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold block">TOTAL</span>
              <span className="text-base font-black text-slate-800">{resource.quantity}</span>
              <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
            </div>
            <div className="p-2 bg-white rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold block">AVAILABLE</span>
              <span className="text-base font-black text-emerald-600">{resource.availableQuantity}</span>
              <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
            </div>
            <div className="p-2 bg-white rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold block">RESERVED</span>
              <span className="text-base font-black text-amber-600">{resource.reservedQuantity || 0}</span>
              <span className="text-[10px] text-slate-400 block">{resource.unit}</span>
            </div>
          </div>

          {/* Operation Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700">Select Inventory Operation *</label>
            <div className="space-y-1.5">
              {OPERATIONS.map((op) => {
                const selected = operation === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => setOperation(op.id)}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs transition flex items-start gap-2.5 ${
                      selected 
                        ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600' 
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-3.5 h-3.5 mt-0.5 rounded-full border flex items-center justify-center ${
                      selected ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'
                    }`}>
                      {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <div className="flex-1">
                      <span className="font-bold text-slate-800 block">{op.label}</span>
                      <span className="text-[11px] text-slate-500">{op.desc}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity Input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Quantity Delta ({resource.unit}) *</label>
            <input
              type="number"
              required
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          {/* Reason / Notes */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Reason / Operational Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Shipment delivered from port, Earmarked for Flood Convoy A..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition disabled:opacity-50 shadow-sm shadow-indigo-200"
            >
              {submitting ? 'Applying...' : 'Apply Stock Change'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
