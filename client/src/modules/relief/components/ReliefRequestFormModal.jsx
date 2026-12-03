import React, { useState, useEffect } from 'react';
import api from '../../../services/api';
import { 
  X, 
  Package, 
  Plus, 
  Trash2, 
  AlertCircle, 
  CheckCircle2, 
  Send,
  MapPin,
  Layers,
  FileText
} from 'lucide-react';

const ASSISTANCE_TYPES = [
  { id: 'rescue', label: 'Search & Rescue Operation' },
  { id: 'medical', label: 'Emergency Medical Assistance' },
  { id: 'water', label: 'Clean Drinking Water Supply' },
  { id: 'food', label: 'Emergency Food Supplies & MREs' },
  { id: 'shelter', label: 'Emergency Shelter & Tents' },
  { id: 'evacuation', label: 'Evacuation Transport & Logistics' },
  { id: 'clothing', label: 'Blankets & Cold Weather Clothing' },
  { id: 'other', label: 'Other Relief Equipment' }
];

export default function ReliefRequestFormModal({ 
  isOpen, 
  onClose, 
  prefilledEmergency, 
  onReliefRequestCreated 
}) {
  const [verifiedEmergencies, setVerifiedEmergencies] = useState([]);
  const [selectedEmergencyId, setSelectedEmergencyId] = useState(prefilledEmergency?._id || '');
  const [loadingEmergencies, setLoadingEmergencies] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assistanceType: 'rescue',
    priority: 'P1_URGENT',
    notes: '',
    requestedItems: [
      { name: '', category: 'rescue', quantity: 1, unit: 'units', notes: '' }
    ]
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Fetch verified emergencies if none was prefilled
  useEffect(() => {
    if (isOpen) {
      if (prefilledEmergency) {
        setSelectedEmergencyId(prefilledEmergency._id);
        setFormData((prev) => ({
          ...prev,
          title: `Relief Mission: ${prefilledEmergency.title}`,
          description: `Resource and rescue dispatch package for: ${prefilledEmergency.description.slice(0, 100)}...`,
          priority: prefilledEmergency.triageInfo?.priority || 'P1_URGENT',
          assistanceType: prefilledEmergency.emergencyType === 'medical' ? 'medical' : 'rescue'
        }));
      } else {
        fetchVerifiedEmergencies();
      }
    }
  }, [isOpen, prefilledEmergency]);

  const fetchVerifiedEmergencies = async () => {
    setLoadingEmergencies(true);
    try {
      // Get verified and under_review emergencies ready for relief creation
      const res = await api.get('/emergencies?status=verified');
      if (res.success && res.data?.emergencies) {
        setVerifiedEmergencies(res.data.emergencies);
        if (res.data.emergencies.length > 0 && !selectedEmergencyId) {
          const first = res.data.emergencies[0];
          setSelectedEmergencyId(first._id);
          setFormData((prev) => ({
            ...prev,
            title: `Relief Mission: ${first.title}`,
            description: `Relief package for ${first.title}`,
            priority: first.triageInfo?.priority || 'P1_URGENT'
          }));
        }
      }
    } catch (err) {
      console.error('Failed to load verified emergencies:', err);
    } finally {
      setLoadingEmergencies(false);
    }
  };

  if (!isOpen) return null;

  const handleItemChange = (index, field, value) => {
    const updated = [...formData.requestedItems];
    updated[index][field] = field === 'quantity' ? Math.max(1, parseInt(value, 10) || 1) : value;
    setFormData({ ...formData, requestedItems: updated });
  };

  const handleAddItem = () => {
    setFormData({
      ...formData,
      requestedItems: [
        ...formData.requestedItems,
        { name: '', category: formData.assistanceType, quantity: 10, unit: 'units', notes: '' }
      ]
    });
  };

  const handleRemoveItem = (index) => {
    if (formData.requestedItems.length <= 1) return;
    const updated = formData.requestedItems.filter((_, i) => i !== index);
    setFormData({ ...formData, requestedItems: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedEmergencyId) {
      setError('Please select an active verified emergency incident to anchor this relief request');
      return;
    }

    if (!formData.title || formData.title.trim().length < 3) {
      setError('Title must be at least 3 characters long');
      return;
    }

    if (!formData.description || formData.description.trim().length < 5) {
      setError('Description must be at least 5 characters long');
      return;
    }

    // Validate items
    for (let i = 0; i < formData.requestedItems.length; i++) {
      const it = formData.requestedItems[i];
      if (!it.name || !it.name.trim()) {
        setError(`Please specify the name for resource item #${i + 1}`);
        return;
      }
      if (!it.unit || !it.unit.trim()) {
        setError(`Please specify a unit (e.g. packets, kits, litres) for item #${i + 1}`);
        return;
      }
    }

    const payload = {
      emergencyId: selectedEmergencyId,
      title: formData.title.trim(),
      description: formData.description.trim(),
      assistanceType: formData.assistanceType,
      priority: formData.priority,
      notes: formData.notes.trim(),
      requestedItems: formData.requestedItems.map((item) => ({
        name: item.name.trim(),
        category: item.category,
        quantity: parseInt(item.quantity, 10),
        unit: item.unit.trim(),
        notes: item.notes.trim()
      }))
    };

    setLoading(true);
    try {
      const res = await api.post('/relief-requests', payload);
      if (res.success) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          if (onReliefRequestCreated) onReliefRequestCreated(res.data.reliefRequest);
          onClose();
        }, 1200);
      } else {
        throw new Error(res.message || 'Failed to create relief request');
      }
    } catch (err) {
      setError(err.message || 'Failed to create relief request. Please verify fields.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-slate-100 p-6 sm:p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-600 text-white flex items-center justify-center shadow-md shadow-amber-200">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Create Formal Relief Request</h2>
            <p className="text-xs text-slate-500">Define resource allocations and dispatch operations for verified emergencies</p>
          </div>
        </div>

        {success && (
          <div className="p-4 mb-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-emerald-800 text-sm font-bold animate-pulse">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>Relief request created and emergency transitioned to assigned!</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 mb-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Emergency Selection */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Anchored Verified Emergency Incident *
            </label>

            {prefilledEmergency ? (
              <div className="text-xs space-y-1">
                <p className="font-bold text-slate-900">{prefilledEmergency.title}</p>
                <p className="text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>{prefilledEmergency.address || 'GPS Coordinates Anchored'}</span>
                </p>
              </div>
            ) : (
              <select
                value={selectedEmergencyId}
                onChange={(e) => setSelectedEmergencyId(e.target.value)}
                required
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              >
                {verifiedEmergencies.length === 0 ? (
                  <option value="">No verified emergencies currently waiting for relief</option>
                ) : (
                  verifiedEmergencies.map((em) => (
                    <option key={em._id} value={em._id}>
                      [{em.emergencyType?.toUpperCase()}] {em.title} - {em.address || 'Zone'}
                    </option>
                  ))
                )}
              </select>
            )}
          </div>

          {/* Request Title */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Relief Mission Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Evacuation Boat & Medical Dispatch - Sector 4"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>

          {/* Assistance Type & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Assistance Category *
              </label>
              <select
                value={formData.assistanceType}
                onChange={(e) => setFormData({ ...formData, assistanceType: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              >
                {ASSISTANCE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Dispatch Priority *
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              >
                <option value="P1_URGENT">P1 - Urgent (Immediate Rescue)</option>
                <option value="P2_HIGH">P2 - High Priority</option>
                <option value="P3_NORMAL">P3 - Normal Priority</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Operation Mission Description *
            </label>
            <textarea
              rows={2}
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Outline the operational objective, road accessibility, hazard conditions, and delivery targets..."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>

          {/* Requested Items List */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-amber-600" />
                Required Resources & Relief Items ({formData.requestedItems.length})
              </span>

              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {formData.requestedItems.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 bg-white p-2.5 rounded-xl border border-slate-200 items-center">
                  <div className="col-span-12 sm:col-span-4">
                    <input
                      type="text"
                      required
                      value={item.name}
                      onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                      placeholder="e.g. Drinking Water, Trauma Kits"
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>

                  <div className="col-span-6 sm:col-span-3">
                    <select
                      value={item.category}
                      onChange={(e) => handleItemChange(index, 'category', e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    >
                      {ASSISTANCE_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>{t.label.split(' ')[0]}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-3 sm:col-span-2">
                    <input
                      type="number"
                      min="1"
                      required
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                      className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-center"
                    />
                  </div>

                  <div className="col-span-3 sm:col-span-2">
                    <input
                      type="text"
                      required
                      value={item.unit}
                      onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                      placeholder="units/litres"
                      className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>

                  <div className="col-span-12 sm:col-span-1 flex justify-end">
                    {formData.requestedItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Operation Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Dispatch Instructions / Special Handling Notes
            </label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="e.g. Contact field unit at checkpoint alpha before proceeding..."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          {/* Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || success}
              className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-sm font-bold shadow-lg shadow-amber-200 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                  Creating Relief Request...
                </span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Authorize & Issue Relief Request</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
