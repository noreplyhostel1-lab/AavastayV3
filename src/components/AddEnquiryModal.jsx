import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, User, Phone, MapPin, Calendar, FileText, CheckCircle, Home, Loader2 } from 'lucide-react';
import { supabase } from '@/services/supabase';
import { useSubscription } from '@/context/SubscriptionContext';

export default function AddEnquiryModal({ isOpen, onClose, onSave, hostels = [], isWarden = false }) {
  const { paidHostelIds, requestUpgrade } = useSubscription();

  // For admins: only paid hostels may receive enquiries (Uday hidden).
  // For wardens: show all assigned hostels (let backend enforce Vistaar check) so the
  // modal never submits with null hostelId and throws "Wardens must provide a hostel_id".
  const eligibleHostels = isWarden
    ? (hostels || [])
    : (hostels || []).filter((h) => paidHostelIds.includes(h.id));

  const [formData, setFormData] = useState({
    hostelId: eligibleHostels.length === 1 ? eligibleHostels[0].id : '',
    name: '',
    mobile: '',
    source: 'Walk-in',
    expectedMoveIn: '',
    followUpDate: '',
    budget: '',
    notes: ''
  });

  // Keep hostel selection in sync when eligibleHostels loads async (warden case)
  useEffect(() => {
    if (eligibleHostels.length === 1 && !formData.hostelId) {
      setFormData((prev) => ({ ...prev, hostelId: eligibleHostels[0].id }));
    }
  }, [eligibleHostels]);

  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Wardens must select a hostel; admins may leave it empty (admin-wide enquiry)
    if (isWarden && !formData.hostelId) {
      alert('Please select a property for this enquiry.');
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('rpc_create_enquiry', {
        p_name: formData.name,
        p_mobile: formData.mobile,
        p_source: formData.source,
        p_expected_move_in: formData.expectedMoveIn || null,
        p_budget: formData.budget ? Number(formData.budget) : null,
        p_notes: formData.notes || null,
        p_follow_up_date: formData.followUpDate || null,
        p_hostel_id: formData.hostelId || null
      });

      if (error || !data?.success) {
        const msg = data?.error || 'Failed to add enquiry';
        // If hostel needs Vistaar, show upgrade modal instead of raw alert
        if (msg.toLowerCase().includes('vistaar') || msg.toLowerCase().includes('subscription')) {
          if (requestUpgrade) requestUpgrade('enquiries');
          throw new Error(msg);
        }
        throw new Error(msg);
      }

      if (onSave) {
        onSave();
      }
      onClose();
      // Reset form
      setFormData({
        hostelId: eligibleHostels.length === 1 ? eligibleHostels[0].id : '',
        name: '',
        mobile: '',
        source: 'Walk-in',
        expectedMoveIn: '',
        followUpDate: '',
        budget: '',
        notes: ''
      });
    } catch (error) {
      alert(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.2}
            onDragEnd={(e, { offset, velocity }) => {
              if (offset.y > 150 || velocity.y > 500) {
                onClose();
              }
            }}
            className="w-full max-w-lg bg-white dark:bg-[#121215] text-slate-800 dark:text-zinc-100 rounded-t-3xl sm:rounded-3xl shadow-2xl border-2 border-transparent dark:border-[#27272a] overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Drag Handle (Mobile Only) */}
            <div className="w-full flex justify-center pt-3 pb-1 sm:hidden bg-slate-50/50 dark:bg-[#18181b]/50 cursor-grab active:cursor-grabbing">
              <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-zinc-700"></div>
            </div>
            {/* Header */}
            <div className="px-5 py-3 border-b border-slate-100 dark:border-[#27272a] flex items-center justify-between bg-slate-50/50 dark:bg-[#18181b]/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                  <Plus size={18} strokeWidth={3} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-zinc-100 leading-tight">Add Enquiry</h2>
                  <p className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400">Record a new lead or visitor.</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 dark:text-zinc-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
              <div className="space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 w-5 h-5" />
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 rounded-xl focus:bg-white dark:focus:bg-[#18181b] focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold outline-none placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                    />
                  </div>
                </div>

                {/* Mobile */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 w-5 h-5" />
                    <input
                      type="tel"
                      name="mobile"
                      required
                      value={formData.mobile}
                      onChange={handleChange}
                      placeholder="e.g. 9876543210"
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 rounded-xl focus:bg-white dark:focus:bg-[#18181b] focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold outline-none placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                    />
                  </div>
                </div>

                {/* Hostel Selection — warden always sees assigned hostels, admin only Vistaar */}
                {eligibleHostels.length > 0 ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                      Select Property {eligibleHostels.length > 1 && <span className="text-rose-500">*</span>}
                    </label>
                    <div className="relative">
                      <Home className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 w-5 h-5 pointer-events-none" />
                      <select
                        name="hostelId"
                        required={eligibleHostels.length > 1}
                        value={formData.hostelId}
                        onChange={handleChange}
                        className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 rounded-xl focus:bg-white dark:focus:bg-[#18181b] focus:border-orange-500 outline-none font-semibold text-sm appearance-none cursor-pointer"
                      >
                        <option value="" disabled className="bg-white dark:bg-[#18181b] text-slate-400 dark:text-zinc-500">-- Select Property --</option>
                        {eligibleHostels.map(h => (
                          <option key={h.id} value={h.id} className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">{h.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : hostels.length > 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs font-semibold text-amber-800">
                    No properties on Vistaar plan — upgrade a property to Vistaar to assign enquiries to a hostel, or save as an admin-wide enquiry.
                  </div>
                ) : null}

                {/* Source & Expected Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                      Source
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 w-4 h-4 pointer-events-none" />
                      <select
                        name="source"
                        value={formData.source}
                        onChange={handleChange}
                        className="w-full pl-9 pr-4 py-3 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 rounded-xl focus:bg-white dark:focus:bg-[#18181b] focus:border-orange-500 outline-none font-semibold text-sm appearance-none cursor-pointer"
                      >
                        <option value="Walk-in" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Walk-in</option>
                        <option value="Call" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Call</option>
                        <option value="Website" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Website</option>
                        <option value="Reference" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Reference</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                      Move-in Date
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 w-4 h-4" />
                      <input
                        type="date"
                        name="expectedMoveIn"
                        value={formData.expectedMoveIn}
                        onChange={handleChange}
                        className="w-full pl-9 pr-4 py-3 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 dark:[color-scheme:dark] rounded-xl focus:bg-white dark:focus:bg-[#18181b] focus:border-orange-500 outline-none font-semibold text-sm cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Budget & Follow-up */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                      Expected Budget (₹)
                    </label>
                    <input
                      type="number"
                      name="budget"
                      value={formData.budget}
                      onChange={handleChange}
                      placeholder="e.g. 5000"
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 rounded-xl focus:bg-white dark:focus:bg-[#18181b] focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold outline-none placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                      Follow-up Date
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 w-4 h-4" />
                      <input
                        type="date"
                        name="followUpDate"
                        value={formData.followUpDate}
                        onChange={handleChange}
                        className="w-full pl-9 pr-4 py-3 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 dark:[color-scheme:dark] rounded-xl focus:bg-white dark:focus:bg-[#18181b] focus:border-orange-500 outline-none font-semibold text-sm cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                    Notes / Requirements
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-4 top-4 text-slate-400 dark:text-zinc-500 w-5 h-5" />
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      placeholder="e.g. Looking for a 2-seater room..."
                      rows={3}
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 rounded-xl focus:bg-white dark:focus:bg-[#18181b] focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold outline-none resize-none placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-slate-100 dark:border-[#27272a] flex justify-end gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 sm:px-6 sm:py-3 rounded-xl font-bold text-sm sm:text-base text-slate-600 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 sm:px-6 sm:py-3 rounded-xl font-bold text-sm sm:text-base text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-70 transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 size={16} className="sm:w-[18px] sm:h-[18px] animate-spin" />
                  ) : (
                    <CheckCircle size={16} className="sm:w-[18px] sm:h-[18px]" />
                  )}
                  {submitting ? 'Saving...' : 'Save Enquiry'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
