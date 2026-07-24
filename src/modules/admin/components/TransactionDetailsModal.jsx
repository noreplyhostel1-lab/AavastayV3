import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowDownRight, ArrowUpRight, Calendar, Hash, CreditCard, User, CheckCircle2, XCircle, Clock, FileText, Receipt } from 'lucide-react';
import PaymentReceipt from '../../../components/PaymentReceipt';
import PrebookingBill from '../../../components/PrebookingBill';
import { supabase } from '@/services/supabase';
import { motion, AnimatePresence } from 'framer-motion';

const TransactionDetailsModal = ({ isOpen, onClose, transaction }) => {
  const [mounted, setMounted] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showPrebookingReceipt, setShowPrebookingReceipt] = useState(false);
  const [prebookingData, setPrebookingData] = useState(null);
  const [isLoadingReceipt, setIsLoadingReceipt] = useState(false);
  const [localTx, setLocalTx] = useState(transaction);

  // Keep a local copy of the transaction so the exit animation doesn't break
  // when 'transaction' prop becomes null immediately on close.
  useEffect(() => {
    if (transaction) {
      setLocalTx(transaction);
    }
  }, [transaction]);

  useEffect(() => {
    setMounted(true);
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!mounted) return null;

  const txToRender = transaction || localTx;
  if (!txToRender) return null;

  const isIncome = txToRender.type === 'income';
  const isRent = txToRender.category?.toLowerCase().includes('rent') && (!txToRender.transaction_id?.includes('PRBK') && !txToRender.description?.startsWith('Pre-booking -'));
  const isPrebooking = txToRender.transaction_id?.includes('PRBK') || txToRender.description?.startsWith('Pre-booking -');
  const isCompleted = txToRender.status?.toLowerCase() === 'completed';

  const handleViewPrebookingReceipt = async () => {
    if (prebookingData) {
      setShowPrebookingReceipt(true);
      return;
    }
    setIsLoadingReceipt(true);
    try {
      const { data, error } = await supabase.rpc('get_prebooking_bill_details', { p_booking_id: txToRender.id });
      if (error) throw error;
      setPrebookingData(data);
      setShowPrebookingReceipt(true);
    } catch (err) {
      console.error('Error fetching prebooking receipt:', err);
      alert('Failed to load prebooking receipt');
    } finally {
      setIsLoadingReceipt(false);
    }
  };

  const getStatusConfig = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' };
      case 'rejected': return { icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200' };
      case 'pending': return { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' };
      default: return { icon: Clock, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-200' };
    }
  };

  const statusConfig = getStatusConfig(txToRender.status);
  const StatusIcon = statusConfig.icon;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={`fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm ${showReceipt || showPrebookingReceipt ? 'hidden' : ''}`}
            onClick={onClose}
          >
            {/* Modal Container */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.2}
              onDragEnd={(e, info) => {
                if (info.offset.y > 100 || info.velocity.y > 500) {
                  onClose();
                }
              }}
              className="w-full sm:max-w-md bg-white rounded-t-[2rem] sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Handle (Mobile Only) */}
              <div className="w-full flex justify-center pt-3 pb-2 sm:hidden cursor-grab active:cursor-grabbing touch-none">
                <div className="w-12 h-1.5 bg-slate-200 rounded-full"></div>
              </div>

              {/* Header */}
              <div className={`relative px-4 pb-4 sm:p-5 border-b shrink-0 transition-colors flex items-center justify-between gap-4 ${isIncome ? 'bg-emerald-50/50 border-emerald-100' : 'bg-rose-50/50 border-rose-100'}`}>
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 shadow-sm shrink-0 ${isIncome ? 'bg-emerald-100 border-emerald-200 text-emerald-600' : 'bg-rose-100 border-rose-200 text-rose-600'}`}>
                    {isIncome ? <ArrowDownRight strokeWidth={3} size={24} /> : <ArrowUpRight strokeWidth={3} size={24} />}
                  </div>
                  
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{txToRender.original_category || txToRender.category}</div>
                    <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                      <div className={`text-2xl sm:text-3xl font-black tracking-tight leading-none ${isIncome ? 'text-emerald-600' : 'text-slate-900'}`}>
                        {isIncome ? '+' : '-'}₹{txToRender.amount?.toLocaleString('en-IN')}
                      </div>
                      <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border}`}>
                        <StatusIcon size={12} />
                        <span className="capitalize">{txToRender.status}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={onClose}
                  className={`p-2 -mr-2 rounded-full transition-colors shrink-0 hidden sm:block ${isIncome ? 'text-emerald-400 hover:text-emerald-700 hover:bg-emerald-100/50' : 'text-rose-400 hover:text-rose-700 hover:bg-rose-100/50'}`}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Details List */}
              <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-5">
                {/* View Receipt Button for Rent */}
                {isRent && isCompleted && (
                  <button 
                    onClick={() => setShowReceipt(true)}
                    className="w-full mb-2 group flex items-center justify-between p-4 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-2xl transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-orange-100 group-hover:bg-orange-200 text-orange-600 rounded-xl transition-colors">
                        <Receipt size={18} />
                      </div>
                      <div className="text-left">
                        <div className="text-sm font-black text-orange-900">View Rent Receipt</div>
                        <div className="text-[10px] font-bold text-orange-600/80 uppercase tracking-wider">Download or Print Invoice</div>
                      </div>
                    </div>
                    <ArrowUpRight size={18} className="text-orange-400 group-hover:text-orange-600 transition-colors" />
                  </button>
                )}

                {/* View Pre-booking Receipt */}
                {isPrebooking && isCompleted && (
                  <button 
                    onClick={handleViewPrebookingReceipt}
                    disabled={isLoadingReceipt}
                    className="w-full mb-2 group flex items-center justify-between p-4 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-2xl transition-all disabled:opacity-70"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 group-hover:bg-blue-200 text-blue-600 rounded-xl transition-colors">
                        <Receipt size={18} />
                      </div>
                      <div className="text-left">
                        <div className="text-sm font-black text-blue-900">
                          {isLoadingReceipt ? 'Loading Receipt...' : 'View Pre-booking Receipt'}
                        </div>
                        <div className="text-[10px] font-bold text-blue-600/80 uppercase tracking-wider">Download or Print Token</div>
                      </div>
                    </div>
                    {!isLoadingReceipt && <ArrowUpRight size={18} className="text-blue-400 group-hover:text-blue-600 transition-colors" />}
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DetailBox icon={Hash} label="Transaction ID" value={txToRender.transaction_id || txToRender.id} />
                  <DetailBox icon={Calendar} label="Date & Time" value={new Date(txToRender.date).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} />
                  <DetailBox icon={CreditCard} label="Payment Method" value={txToRender.method} className="uppercase" />
                  <DetailBox icon={User} label="Hostel" value={txToRender.hostel} />
                </div>
                
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText size={14} className="text-slate-400" />
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Description</h4>
                  </div>
                  <p className="text-sm font-bold text-slate-700 leading-relaxed">
                    {txToRender.description || 'No description provided.'}
                  </p>
                </div>
                
                {txToRender.memo_items && Array.isArray(txToRender.memo_items) && txToRender.memo_items.length > 0 && (
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Receipt size={14} className="text-slate-400" />
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Itemized Cash Memo</h4>
                      </div>
                      <span className="text-[9px] font-black text-orange-600 bg-orange-100 px-2 py-0.5 rounded-md">{txToRender.memo_items.length} ITEMS</span>
                    </div>
                    <div className="space-y-2">
                      {txToRender.memo_items.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center p-3 bg-white rounded-xl border border-slate-200">
                          <span className="text-xs font-bold text-slate-700 truncate pr-3">{idx + 1}. {item.desc}</span>
                          <span className="text-xs font-black text-slate-900 shrink-0">₹{Number(item.amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {txToRender.collected_by_role && (
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Collected By</h4>
                    <p className="text-sm font-black text-slate-700 capitalize">
                      {txToRender.collected_by_role}
                    </p>
                    {txToRender.staff_id && (
                      <p className="text-xs font-bold text-slate-400 mt-0.5">Staff ID: <span className="font-mono">{txToRender.staff_id.substring(0,8)}</span></p>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className={`p-4 sm:p-6 bg-white border-t shrink-0 ${isIncome ? 'border-emerald-100' : 'border-rose-100'}`}>
                <button 
                  onClick={onClose}
                  className={`w-full py-4 text-white font-bold rounded-2xl transition-all shadow-lg active:scale-[0.98] ${isIncome ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20' : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'}`}
                >
                  Close Details
                </button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
      
      {showReceipt && isRent && isOpen && (
        <PaymentReceipt 
          paymentId={txToRender.id} 
          onClose={() => setShowReceipt(false)} 
        />
      )}

      {showPrebookingReceipt && isPrebooking && isOpen && prebookingData && (
        <PrebookingBill 
          isOpen={showPrebookingReceipt}
          onClose={() => setShowPrebookingReceipt(false)}
          data={prebookingData}
        />
      )}
    </AnimatePresence>,
    document.body
  );
};

const DetailBox = ({ icon: Icon, label, value, className = "" }) => (
  <div className="flex items-start gap-3 p-3 bg-white border border-slate-100 rounded-xl shadow-sm hover:border-slate-200 transition-colors">
    <div className="p-2 bg-slate-50/80 text-slate-400 rounded-lg shrink-0">
      <Icon size={16} />
    </div>
    <div className="flex-1 min-w-0">
      <div className="text-[10px] font-black text-slate-400/80 uppercase tracking-wider mb-0.5">{label}</div>
      <div className={`text-xs font-bold text-slate-800 break-words ${className}`}>
        {value || 'N/A'}
      </div>
    </div>
  </div>
);

export default TransactionDetailsModal;
