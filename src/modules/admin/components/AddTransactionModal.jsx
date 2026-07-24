// src/modules/admin/components/AddTransactionModal.jsx
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowDownRight, ArrowUpRight, Calendar, Building2, 
  Plus, X, Check 
} from 'lucide-react';
import { CATEGORIES, PAYMENT_METHODS } from '../constants/ledgerConstants';

export default function AddTransactionModal({ 
  isOpen, 
  onClose, 
  onSave, 
  isSubmitting, 
  availableHostels 
}) {
  const [txFormType, setTxFormType] = useState('income');
  const [txFormAmount, setTxFormAmount] = useState('');
  const [txFormDate, setTxFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [txFormCategory, setTxFormCategory] = useState(CATEGORIES[0]);
  const [txFormMethod, setTxFormMethod] = useState(PAYMENT_METHODS[0]);
  const [txFormHostelId, setTxFormHostelId] = useState('');
  const [txFormDescription, setTxFormDescription] = useState('');

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setTxFormType('income');
      setTxFormAmount('');
      setTxFormDate(new Date().toISOString().split('T')[0]);
      setTxFormCategory(CATEGORIES[0]);
      setTxFormMethod(PAYMENT_METHODS[0]);
      setTxFormHostelId('');
      setTxFormDescription('');
    }
  }, [isOpen]);

  const handleSave = () => {
    onSave({
      type: txFormType,
      amount: txFormAmount,
      date: txFormDate,
      category: txFormCategory,
      method: txFormMethod,
      hostelId: txFormHostelId,
      description: txFormDescription
    });
  };

  return (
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
            className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
          >
            {/* Drag Handle (Mobile Only) */}
            <div className="w-full flex justify-center pt-3 pb-1 sm:hidden bg-slate-50/50 cursor-grab active:cursor-grabbing">
              <div className="w-12 h-1.5 rounded-full bg-slate-300"></div>
            </div>

            {/* Modal Header */}
            <div className="px-6 pb-5 pt-2 sm:pt-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                  <Plus size={20} strokeWidth={3} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900">Add Transaction</h2>
                  <p className="text-xs font-semibold text-slate-500">Record a new income or expense manually.</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors shrink-0"
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-4 sm:p-6 overflow-y-auto font-body space-y-5 sm:space-y-6">
              
              {/* Type Selection */}
              <div className="flex gap-2 sm:gap-4 p-1.5 bg-slate-100 rounded-2xl relative">
                <button 
                  onClick={() => setTxFormType('income')}
                  className={`flex-1 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all z-10 ${
                    txFormType === 'income' ? 'bg-white text-emerald-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-emerald-600 border border-transparent'
                  }`}
                >
                  <ArrowDownRight size={16} strokeWidth={3} className="sm:w-[18px] sm:h-[18px]" /> 
                  <span>Income <span className="hidden xs:inline">(Aamdani)</span></span>
                </button>
                <button 
                  onClick={() => setTxFormType('expense')}
                  className={`flex-1 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all z-10 ${
                    txFormType === 'expense' ? 'bg-white text-rose-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-rose-600 border border-transparent'
                  }`}
                >
                  <ArrowUpRight size={16} strokeWidth={3} className="sm:w-[18px] sm:h-[18px]" /> 
                  <span>Expense <span className="hidden xs:inline">(Kharcha)</span></span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Amount */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Amount <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-black">₹</div>
                    <input 
                      value={txFormAmount} 
                      onChange={(e) => setTxFormAmount(e.target.value)} 
                      type="number" 
                      placeholder="0.00" 
                      className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-black text-slate-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-shadow" 
                    />
                  </div>
                </div>

                {/* Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Date <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      value={txFormDate} 
                      onChange={(e) => setTxFormDate(e.target.value)} 
                      type="date" 
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-shadow cursor-pointer" 
                    />
                  </div>
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Category <span className="text-rose-500">*</span></label>
                  <select 
                    value={txFormCategory} 
                    onChange={(e) => setTxFormCategory(e.target.value)} 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                {/* Payment Method */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Payment Method <span className="text-rose-500">*</span></label>
                  <select 
                    value={txFormMethod} 
                    onChange={(e) => setTxFormMethod(e.target.value)} 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer"
                  >
                    {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                
                {/* Hostel Selection (Full Width) */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Associated Hostel</label>
                  <div className="relative">
                    <Building2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <select 
                      value={txFormHostelId} 
                      onChange={(e) => setTxFormHostelId(e.target.value)} 
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer"
                    >
                      {availableHostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                    </select>
                  </div>
                </div>

                {/* Description (Full Width) */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Description / Notes</label>
                  <textarea 
                    value={txFormDescription} 
                    onChange={(e) => setTxFormDescription(e.target.value)} 
                    rows="3" 
                    placeholder="Add transaction details here..." 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-orange-500 outline-none transition-shadow resize-none"
                  ></textarea>
                </div>
              </div>

            </div>

            {/* Modal Footer - Extra padding on mobile for safe area */}
            <div className="px-6 py-4 pb-10 sm:pb-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-end gap-3 bg-slate-50/50">
              <button 
                onClick={handleSave}
                disabled={isSubmitting}
                className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-bold text-white bg-orange-600 hover:bg-orange-500 shadow-lg shadow-orange-500/30 transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isSubmitting ? <span className="animate-pulse">Saving...</span> : <><Check size={18} strokeWidth={3} /> Save Transaction</>}
              </button>
            </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
