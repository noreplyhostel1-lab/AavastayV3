import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Loader2, User, Building2, MapPin, Receipt, CreditCard, ChevronRight, AlertCircle, CheckCircle2, IndianRupee, ShieldCheck } from 'lucide-react';
import { supabase } from '@/services/supabase';

import Toast from '../../admin/components/Toast';
import PaymentReceipt from '../../../components/PaymentReceipt';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { useWardenAuth } from '../../../context/WardenAuthContext';

export default function WardenCashCollection() {
  const { wardenData, hasCashAccess, logout } = useWardenAuth();



  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [studentData, setStudentData] = useState(null);

  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [showReceiptId, setShowReceiptId] = useState(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  // Payment form states
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    let paymentsSub = null;

    if (studentData?.stay_id && searchTerm) {
      paymentsSub = supabase.channel(`warden_cash_payment_${studentData.stay_id}_${Date.now()}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'tenant_payments',
          filter: `stay_id=eq.${studentData.stay_id}`
        }, () => {
          // Silently refresh the student data in the background
          refreshData(searchTerm);
        }).subscribe();
    }

    return () => {
      if (paymentsSub) supabase.removeChannel(paymentsSub);
    }
  }, [studentData?.stay_id, searchTerm]);

  const refreshData = async (term) => {
    try {
      const { data, error } = await supabase.rpc('rpc_warden_search_tenant_for_payment', {
        p_local_tenant_id: term.trim().toUpperCase()
      });
      if (!error && data) {
        setStudentData(data);
      }
    } catch (e) {
      console.error("Realtime refresh error:", e);
    }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    setIsSearching(true);
    setStudentData(null);

    try {
      // Using the newly created RPC
      const { data, error: rpcError } = await supabase.rpc('rpc_warden_search_tenant_for_payment', {
        p_local_tenant_id: searchTerm.trim().toUpperCase()
      });

      if (rpcError) throw rpcError;

      if (!data) {
        setToast({ message: 'No active tenant found with this ID.', type: 'error' });
      } else {
        setStudentData(data);
      }
    } catch (err) {
      console.error('Search error:', err);
      setToast({ message: err.message || 'An error occurred while searching.', type: 'error' });
    } finally {
      setIsSearching(false);
    }
  };

  const handleProcessPayment = async () => {
    if (!studentData?.stay_id) return;
    setIsProcessing(true);

    try {
      const { data, error } = await supabase.rpc('process_warden_cash_payment', {
        p_tenant_id: studentData.tenant_id,
        p_amount: studentData.due_data?.total_amount || 0,
        p_payment_type: studentData.due_data?.payment_type || 'monthly_rent',
        p_billing_month: studentData.due_data?.billing_month,
        p_billing_year: studentData.due_data?.billing_year,
        p_late_fee_applied: studentData.due_data?.late_fee_amount || 0,
        p_penalty_amount: studentData.due_data?.penalty_amount || 0,
        p_prebooking_deduction_amount: studentData.due_data?.prebooking_deduction || 0,
        p_rent_amount: studentData.due_data?.rent_amount || 0,
        p_security_deposit_amount: studentData.due_data?.security_deposit_amount || 0
      });

      if (error) throw error;

      setToast({ message: `Payment of \u20B9${studentData?.due_data?.total_amount?.toLocaleString()} recorded successfully!`, type: 'success' });
      setIsConfirmModalOpen(false);
      // Immediately refresh data so UI shows "Paid" without waiting for realtime
      await refreshData(searchTerm);
    } catch (err) {
      console.error('Payment error:', err);
      setToast({ message: err.message || 'An error occurred while processing payment.', type: 'error' });
      setIsConfirmModalOpen(false);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!hasCashAccess) {
    return (
      <div className="w-full h-[80vh] flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border border-rose-100">
            <AlertCircle size={36} className="text-rose-500" />
          </div>
          <h2 className="text-2xl font-[1000] text-slate-900 tracking-tight mb-3">Access Denied</h2>
          <p className="text-slate-500 font-medium text-sm leading-relaxed">
            You do not have the required administrative clearance to perform cash collections. If you believe this is a mistake, please contact your property administrator.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] pb-24 md:pb-12 text-slate-800 dark:text-zinc-100 font-body transition-colors duration-200">
      {toast.message && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ message: '', type: 'success' })}
        />
      )}

      <main className="w-full">
        {/* Header Area */}
        <div className="relative bg-white border-b border-slate-200 w-full mb-8 overflow-hidden shadow-sm">
          <div className="absolute top-0 right-0 w-[400px] h-64 bg-gradient-to-br from-emerald-400/10 to-transparent rounded-bl-[150px] pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 pt-8 pb-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10 w-full">
              <div>
                <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight leading-none mb-2">
                  Cash Collection <span className="text-emerald-500 font-bold ml-1">Portal</span>
                </h1>
                <p className="text-slate-500 font-medium text-sm mt-2">
                  Accept and record manual cash payments directly into the student ledger. All transactions are irreversibly stamped.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 pb-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full space-y-8"
          >

            {/* Search Section */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Search size={20} className="text-orange-500" />
                Student Lookup
              </h2>

              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-slate-700 mb-2">Tenant ID</label>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value.toUpperCase())}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="e.g., T-123456"
                    className="w-full px-5 py-3.5 bg-slate-50 border-2 border-slate-200 text-slate-900 rounded-xl focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all font-mono font-bold text-lg placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleSearch}
                    disabled={isSearching || !searchTerm.trim()}
                    className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white px-10 h-[56px] rounded-xl font-bold text-lg flex items-center justify-center gap-3 shadow-lg shadow-orange-500/20 transition-colors"
                  >
                    {isSearching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
                    {isSearching ? 'Searching...' : 'Search'}
                  </button>
                </div>
              </div>
            </div>

            {/* Results & Actions */}
            {studentData && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid md:grid-cols-2 gap-6"
              >
                {/* Left Col - Details */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                    <User size={16} className="text-orange-500" />
                    Tenant Details
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</div>
                      <div className="font-[1000] text-slate-900 text-2xl">{studentData.full_name}</div>
                      <div className="text-base text-slate-500 font-mono font-semibold mt-1">{studentData.aava_id || studentData.local_tenant_id}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-6">
                      <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5"><Building2 size={14} /> Hostel</div>
                        <div className="font-[1000] text-slate-900 text-base truncate">{studentData.hostel_name}</div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5"><MapPin size={14} /> Room</div>
                        <div className="font-[1000] text-slate-900 text-base">{studentData.room_number || 'N/A'} <span className="text-slate-400 font-normal ml-1">({studentData.capacity} STR)</span></div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Floor</div>
                        <div className="font-[1000] text-slate-900 text-base">{studentData.floor_name || 'N/A'}</div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Room Type</div>
                        <div className="font-[1000] text-slate-900 text-base">{studentData.room_type === 'NON_AC' ? 'Non-AC' : (studentData.room_type || 'N/A')}</div>
                      </div>

                      {studentData.due_data && (
                        <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 col-span-2 flex justify-between items-center">
                          <div>
                            <div className="text-xs font-bold text-slate-400 mb-1 flex items-center gap-1.5 uppercase tracking-wider">Monthly Rent</div>
                            <div className="font-[1000] text-slate-900 text-xl">₹{studentData.monthly_rent?.toLocaleString()}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[11px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider justify-end">Current Status</div>
                            {!studentData.due_data.payment_required ? (
                              <span className="bg-emerald-100/50 text-emerald-700 font-bold px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 border border-emerald-200">
                                <CheckCircle2 size={16} /> Paid
                              </span>
                            ) : (
                              <span className="bg-red-100/50 text-red-700 font-bold px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 border border-red-200">
                                <AlertCircle size={16} /> Due Now
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Col - Payment Form & History */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm overflow-hidden flex flex-col relative h-full">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-3 mb-4 flex items-center gap-2 shrink-0">
                    <CreditCard size={16} className="text-emerald-500" />
                    Payment Actions
                  </h3>

                  <div className="mb-8">
                    {studentData.due_data?.payment_required ? (
                      <>
                        <div className="bg-emerald-50 border-2 border-emerald-100 p-4 rounded-2xl mb-4">
                          <div className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider mb-2 flex justify-between">
                            <span>Live Due Amount</span>
                            <span>{studentData.due_data?.is_first_payment ? 'First Payment' : 'Rent Cycle'}</span>
                          </div>
                          <div className="text-4xl font-[1000] text-emerald-950 mb-3">
                            ₹{studentData.due_data?.total_amount?.toLocaleString() || 0}
                          </div>

                          {studentData.due_data?.line_items?.length > 0 && (
                            <div className="space-y-2 border-t border-emerald-200/50 pt-3">
                              {studentData.due_data.line_items.map((item, i) => (
                                <div key={i} className="flex justify-between items-center text-[13px]">
                                  <span className="text-emerald-800 font-medium">{item.label}</span>
                                  <span className="text-emerald-950 font-bold">₹{item.amount?.toLocaleString()}</span>
                                </div>
                              ))}
                              {(studentData.due_data.prebooking_deduction && studentData.due_data.prebooking_deduction > 0) ? (
                                <div className="flex justify-between items-center text-[13px] text-emerald-700 mt-2">
                                  <span className="font-bold flex items-center gap-1"><ShieldCheck size={14} /> Prebooking Advance</span>
                                  <span className="font-black">- ₹{studentData.due_data.prebooking_deduction.toLocaleString()}</span>
                                </div>
                              ) : null}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => setIsConfirmModalOpen(true)}
                          disabled={isProcessing}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-colors shadow-xl shadow-emerald-600/20"
                        >
                          {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <IndianRupee size={20} />}
                          {isProcessing ? 'Processing' : (studentData.due_data?.total_amount === 0 ? 'Clear Dues with Prebooking' : `Pay ₹${studentData.due_data?.total_amount?.toLocaleString()} Cash`)}
                        </button>
                        <p className="text-center text-xs text-slate-400 font-medium mt-3">
                          Record this exact due amount directly into the tenant's ledger.
                        </p>
                      </>
                    ) : (
                      <div className="bg-slate-50 border-2 border-slate-100 p-6 rounded-2xl text-center">
                        <CheckCircle2 size={32} className="mx-auto text-emerald-500 mb-2" />
                        <h4 className="text-lg font-[1000] text-slate-900 mb-1">No Dues</h4>
                        <p className="text-sm text-slate-500 font-medium">{studentData.due_data?.message || 'Rent for the current month is already paid.'}</p>
                      </div>
                    )}
                  </div>

                  {/* Payment History */}
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-3 mb-4 flex items-center gap-2 shrink-0">
                    Receipts & History
                  </h3>

                  <div className="flex-1 overflow-y-auto pr-2 space-y-3 pb-4">
                    {studentData.payment_history?.length > 0 ? (
                      studentData.payment_history.map((payment) => (
                        <div key={payment.payment_id} className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex items-center justify-between group">
                          <div>
                            <div className="text-lg font-[1000] text-slate-900 mb-0.5">₹{payment.amount}</div>
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                              {new Date(payment.created_at).toLocaleDateString('default', { month: 'short', year: 'numeric' })}
                              <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                              <span className={`${payment.payment_method === 'cash' ? 'text-orange-600' : 'text-blue-600'}`}>{payment.payment_method?.toUpperCase()}</span>
                            </div>
                          </div>
                          <button
                            onClick={() => setShowReceiptId(payment.payment_id)}
                            className="h-10 px-4 rounded-xl font-bold text-sm bg-white border-2 border-slate-200 text-slate-700 flex items-center gap-2 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            View Bill
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="text-center p-6 text-sm font-medium text-slate-400">
                        No previous payment history found.
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </main>

      {/* Receipt Modal */}
      {
        showReceiptId && (
          <PaymentReceipt
            paymentId={showReceiptId}
            onClose={() => setShowReceiptId(null)}
          />
        )
      }

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={handleProcessPayment}
        title={studentData?.due_data?.total_amount === 0 ? "Clear Dues with Prebooking" : "Record Cash Payment"}
        message={studentData?.due_data?.total_amount === 0 
          ? `Are you sure you want to clear the dues for ${studentData?.full_name} using their prebooking balance?`
          : `Are you sure you want to record a cash payment of ₹${studentData?.due_data?.total_amount?.toLocaleString() || 0} for ${studentData?.full_name}?`}
        confirmText={studentData?.due_data?.total_amount === 0 ? "Clear Dues" : "Record Payment"}
        isLoading={isProcessing}
        isDestructive={false}
      />
    </div >
  );
}
