import React, { useState, useEffect } from 'react';
import { X, Package, Building2, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../../services/api';

const CATEGORIES = [
  { value: 'food', label: 'Food Rations' },
  { value: 'water', label: 'Clean Drinking Water' },
  { value: 'medicine', label: 'Medicine & Pharmaceuticals' },
  { value: 'medical_equipment', label: 'Medical Equipment & Trauma' },
  { value: 'clothing', label: 'Clothing & Warm Blankets' },
  { value: 'shelter', label: 'Shelter Kits & Tarps' },
  { value: 'hygiene', label: 'Hygiene & Sanitation' },
  { value: 'rescue_equipment', label: 'Rescue Equipment & Boats' },
  { value: 'transportation', label: 'Transportation & Fuel' },
  { value: 'communication', label: 'Communication Gear' },
  { value: 'other', label: 'Other Relief Items' }
];

export default function ResourceFormModal({ isOpen, onClose, onSuccess, initialData = null }) {
  const isEditing = !!initialData;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'water',
    quantity: 100,
    unit: 'units',
    minimumStockLevel: 20,
    condition: 'new',
    source: 'Relief Operations Donation',
    reliefCenter: ''
  });

  const [centers, setCenters] = useState([]);
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Fetch relief centers for dropdown
  useEffect(() => {
    const fetchCenters = async () => {
      setLoadingCenters(true);
      try {
        const res = await api.get('/relief-centers?limit=50');
        if (res.success && res.data?.centers) {
          setCenters(res.data.centers);
        }
      } catch (err) {
        console.error('Failed to load relief centers for dropdown:', err);
      } finally {
        setLoadingCenters(false);
      }
    };

    if (isOpen) {
      fetchCenters();
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        description: initialData.description || '',
        category: initialData.category || 'water',
        quantity: initialData.quantity || 100,
        unit: initialData.unit || 'units',
        minimumStockLevel: initialData.minimumStockLevel !== undefined ? initialData.minimumStockLevel : 20,
        condition: initialData.condition || 'new',
        source: initialData.source || 'Relief Operations Donation',
        reliefCenter: initialData.reliefCenter?._id || initialData.reliefCenter || ''
      });
    } else {
      setFormData({
        name: '',
        description: '',
        category: 'water',
        quantity: 100,
        unit: 'bottles',
        minimumStockLevel: 20,
        condition: 'new',
        source: 'Relief Operations Donation',
        reliefCenter: ''
      });
    }
    setError(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const qty = parseInt(formData.quantity, 10);
    const minLvl = parseInt(formData.minimumStockLevel, 10);

    if (!formData.name.trim()) {
      setError('Resource name is required');
      return;
    }
    if (isNaN(qty) || qty < 0) {
      setError('Quantity must be a non-negative number');
      return;
    }
    if (!formData.unit.trim()) {
      setError('Unit of measurement is required (e.g. boxes, litres, packets)');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        category: formData.category,
        quantity: qty,
        unit: formData.unit.trim(),
        minimumStockLevel: isNaN(minLvl) ? 10 : minLvl,
        condition: formData.condition,
        source: formData.source.trim(),
        reliefCenter: formData.reliefCenter || undefined
      };

      if (isEditing) {
        await api.put(`/resources/${initialData._id}`, payload);
      } else {
        await api.post('/resources', payload);
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save resource in inventory');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Package className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {isEditing ? 'Edit Resource Inventory' : 'Register New Inventory Supply'}
              </h2>
              <p className="text-xs text-slate-300">Intake rations, water, trauma equipment, and emergency stock</p>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Name */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Supply / Resource Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Bottled Drinking Water 1L, Trauma Dressing Kits"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          {/* Category & Condition */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Condition</label>
              <select
                value={formData.condition}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition font-medium"
              >
                <option value="new">New / Factory Sealed</option>
                <option value="good">Good / Serviceable</option>
                <option value="fair">Fair / Inspection Required</option>
                <option value="expiring_soon">Expiring Soon</option>
              </select>
            </div>
          </div>

          {/* Quantity, Unit & Minimum Threshold */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Initial Quantity *</label>
              <input
                type="number"
                required
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Unit of Measure *</label>
              <input
                type="text"
                required
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                placeholder="boxes, packets, kits, litres"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Low Stock Alert Level</label>
              <input
                type="number"
                min="0"
                value={formData.minimumStockLevel}
                onChange={(e) => setFormData({ ...formData, minimumStockLevel: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>
          </div>

          {/* Housed Relief Center */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Housed at Relief Facility (Optional)</span>
            </label>
            <select
              value={formData.reliefCenter}
              onChange={(e) => setFormData({ ...formData, reliefCenter: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            >
              <option value="">Independent Stockpile / Mobile Dispatch</option>
              {centers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.centerType} — {c.address})
                </option>
              ))}
            </select>
          </div>

          {/* Source / Donor */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Procurement / Donor Source</label>
            <input
              type="text"
              value={formData.source}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              placeholder="e.g. Red Cross Shipment #440, State Emergency Reserve"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
            />
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Description / Handling Notes</label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Storage temperature, expiration dates, pallet packaging instructions..."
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
              {submitting ? 'Saving Supply...' : isEditing ? 'Update Supply' : 'Log into Inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
