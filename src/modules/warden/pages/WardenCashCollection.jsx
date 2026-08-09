import React from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2, User, Building2, MapPin, CreditCard, AlertCircle, CheckCircle2, IndianRupee, ShieldCheck } from 'lucide-react';

import Toast from '../../admin/components/Toast';
import PaymentReceipt from '../../../components/PaymentReceipt';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { useWardenCashCollection } from '../hooks/useWardenCashCollection';
import { formatINR } from '../utils/wardenCashCollectionUtils';

export default function WardenCashCollection() {
  const {
    hasCashAccess,
    searchTerm,
    setSearchTerm,
    isSearching,
    studentData,
    toast,
    setToast,
    showReceiptId,
    setShowReceiptId,
    isConfirmModalOpen,
    setIsConfirmModalOpen,
    isProcessing,
    handleSearch,
    handleProcessPayment,
    dueMonths,
    prebookingDeduction,
    collectableTotal,
    hasDues
  } = useWardenCashCollection();

  if (!hasCashAccess) {
    return (
      <div className="w-full h-[80vh] flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white dark:bg-[#121215] p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-[#27272a] max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-rose-50 dark:bg-rose-950/40 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border border-rose-100 dark:border-rose-900/50">
            <AlertCircle size={36} className="text-rose-500 dark:text-rose-400" />
          </div>
          <h2 className="text-2xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight mb-3">Access Denied</h2>
          <p className="text-slate-500 dark:text-zinc-400 font-medium text-sm leading-relaxed">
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
        <div className="relative bg-white dark:bg-[#121215] border-b border-slate-200 dark:border-[#27272a] w-full mb-8 overflow-hidden shadow-sm">
          <div className="absolute top-0 right-0 w-[400px] h-64 bg-gradient-to-br from-emerald-400/10 dark:from-emerald-500/5 to-transparent rounded-bl-[150px] pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 pt-8 pb-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10 w-full">
              <div>
                <h1 className="text-3xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight leading-none mb-2">
                  Cash Collection <span className="text-emerald-500 dark:text-emerald-400 font-bold ml-1">Portal</span>
                </h1>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 pb-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full space-y-6 sm:space-y-8"
          >

            {/* Search Section */}
            <div className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27272a] p-4 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-zinc-100 mb-3 sm:mb-4 flex items-center gap-2">
                <Search size={20} className="text-orange-500 dark:text-orange-400" />
                Student Lookup
              </h2>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <div className="flex-1">
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-300 mb-1.5 sm:mb-2">Tenant ID</label>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="e.g., T-123456"
                    className="w-full px-4 sm:px-5 py-3 sm:py-3.5 bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] text-slate-900 dark:text-zinc-100 rounded-xl focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all font-mono font-bold text-base sm:text-lg placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleSearch}
                    disabled={isSearching || !searchTerm.trim()}
                    className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white px-6 sm:px-10 h-[48px] sm:h-[56px] rounded-xl font-bold text-base sm:text-lg flex items-center justify-center gap-2 sm:gap-3 shadow-lg shadow-orange-500/20 transition-colors cursor-pointer"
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
                className="grid md:grid-cols-2 gap-4 sm:gap-6"
              >
                {/* Left Col - Details */}
                <div className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27272a] p-4 sm:p-6 shadow-sm">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-zinc-100 uppercase tracking-wide border-b border-slate-100 dark:border-[#27272a] pb-2.5 sm:pb-3 mb-3 sm:mb-4 flex items-center gap-2">
                    <User size={16} className="text-orange-500 dark:text-orange-400" />
                    Tenant Details
                  </h3>

                  <div className="space-y-3 sm:space-y-4">
                    <div>
                      <div className="text-[10px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider mb-0.5 sm:mb-1">Full Name</div>
                      <div className="font-[1000] text-slate-900 dark:text-zinc-100 text-xl sm:text-2xl truncate">{studentData.full_name}</div>
                      <div className="text-sm sm:text-base text-slate-500 dark:text-zinc-400 font-mono font-semibold mt-0.5">{studentData.aava_id || studentData.local_tenant_id}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 mt-4 sm:mt-6">
                      <div className="bg-slate-50 dark:bg-[#18181b] p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 border-slate-100 dark:border-[#27272a] min-w-0">
                        <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1 sm:mb-2 flex items-center gap-1"><Building2 size={12} className="sm:w-[14px] sm:h-[14px]" /> Hostel</div>
                        <div className="font-[1000] text-slate-900 dark:text-zinc-100 text-sm sm:text-base truncate">{studentData.hostel_name}</div>
                      </div>
                      <div className="bg-slate-50 dark:bg-[#18181b] p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 border-slate-100 dark:border-[#27272a] min-w-0">
                        <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1 sm:mb-2 flex items-center gap-1"><MapPin size={12} className="sm:w-[14px] sm:h-[14px]" /> Room</div>
                        <div className="font-[1000] text-slate-900 dark:text-zinc-100 text-sm sm:text-base truncate">{studentData.room_number || 'N/A'} <span className="text-slate-400 dark:text-zinc-500 font-normal text-xs sm:text-sm">({studentData.capacity} STR)</span></div>
                      </div>
                      <div className="bg-slate-50 dark:bg-[#18181b] p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 border-slate-100 dark:border-[#27272a] min-w-0">
                        <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1 sm:mb-2">Floor</div>
                        <div className="font-[1000] text-slate-900 dark:text-zinc-100 text-sm sm:text-base truncate">{studentData.floor_name || 'N/A'}</div>
                      </div>
                      <div className="bg-slate-50 dark:bg-[#18181b] p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 border-slate-100 dark:border-[#27272a] min-w-0">
                        <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1 sm:mb-2">Room Type</div>
                        <div className="font-[1000] text-slate-900 dark:text-zinc-100 text-sm sm:text-base truncate">{studentData.room_type === 'NON_AC' ? 'Non-AC' : (studentData.room_type || 'N/A')}</div>
                      </div>

                      {studentData.due_data && (
                        <div className="bg-slate-50 dark:bg-[#18181b] p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border-2 border-slate-100 dark:border-[#27272a] col-span-2 flex flex-wrap sm:flex-nowrap justify-between items-center gap-2">
                          <div>
                            <div className="text-[10px] sm:text-xs font-bold text-slate-400 dark:text-zinc-500 mb-0.5 sm:mb-1 flex items-center gap-1 uppercase tracking-wider">Monthly Rent</div>
                            <div className="font-[1000] text-slate-900 dark:text-zinc-100 text-lg sm:text-xl">₹{formatINR(studentData.monthly_rent)}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] sm:text-[11px] font-bold text-slate-400 dark:text-zinc-500 mb-1 uppercase tracking-wider">Current Status</div>
                            {!studentData.due_data.payment_required ? (
                              <span className="bg-emerald-100/50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-xs sm:text-sm inline-flex items-center gap-1.5 border border-emerald-200 dark:border-emerald-900/50">
                                <CheckCircle2 size={14} className="sm:w-[16px] sm:h-[16px]" /> Paid
                              </span>
                            ) : (
                              <span className="bg-red-100/50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-xs sm:text-sm inline-flex items-center gap-1.5 border border-red-200 dark:border-red-900/50">
                                <AlertCircle size={14} className="sm:w-[16px] sm:h-[16px]" /> Due Now
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Col - Payment Form & History */}
                <div className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#27272a] p-4 sm:p-6 shadow-sm flex flex-col relative h-full">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-zinc-100 uppercase tracking-wide border-b border-slate-100 dark:border-[#27272a] pb-2.5 sm:pb-3 mb-3 sm:mb-4 flex items-center gap-2 shrink-0">
                    <CreditCard size={16} className="text-emerald-500 dark:text-emerald-400" />
                    Payment Actions
                  </h3>

                  <div className="mb-6 sm:mb-8">
                    {hasDues ? (
                      <>
                        <div className="bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-100 dark:border-emerald-900/50 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl mb-4">
                          <div className="text-[10px] sm:text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2 flex justify-between">
                            <span>Live Due Amount</span>
                            <span>{dueMonths.length > 1 ? `${dueMonths.length} Months Due` : (studentData.due_data?.is_first_payment ? 'First Payment' : 'Rent Cycle')}</span>
                          </div>
                          <div className="text-3xl sm:text-4xl font-[1000] text-emerald-950 dark:text-emerald-200 mb-3">
                            ₹{formatINR(collectableTotal)}
                          </div>

                          {dueMonths.length > 0 ? (
                            <div className="space-y-2 border-t border-emerald-200/50 dark:border-emerald-900/50 pt-3">
                              {dueMonths.map((m, i) => {
                                const monthLabel = new Date(m.billing_year, m.billing_month - 1, 1).toLocaleDateString('default', { month: 'short', year: 'numeric' });
                                return (
                                  <div key={i}>
                                    <div className="flex justify-between items-center text-xs sm:text-[13px]">
                                      <span className="text-emerald-800 dark:text-emerald-300 font-medium">{monthLabel}{Number(m.security_deposit_amount) > 0 ? ' — Deposit + Rent' : ' Rent'}</span>
                                      <span className="text-emerald-950 dark:text-emerald-100 font-bold">₹{formatINR(m.amount)}</span>
                                    </div>
                                    {Number(m.security_deposit_amount) > 0 && (
                                      <div className="flex justify-between items-center text-[11px] text-emerald-600 dark:text-emerald-400 ml-3">
                                        <span>Security Deposit</span>
                                        <span>₹{formatINR(m.security_deposit_amount)}</span>
                                      </div>
                                    )}
                                    {Number(m.late_fee_applied) > 0 && (
                                      <div className="flex justify-between items-center text-[11px] text-emerald-600 dark:text-emerald-400 ml-3">
                                        <span>Late Fee (Overdue Penalty)</span>
                                        <span>₹{formatINR(m.late_fee_applied)}</span>
                                      </div>
                                    )}
                                    {Number(m.penalty_amount) > 0 && (
                                      <div className="flex justify-between items-center text-[11px] text-emerald-600 dark:text-emerald-400 ml-3">
                                        <span>Penalty</span>
                                        <span>₹{formatINR(m.penalty_amount)}</span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {prebookingDeduction > 0 && (
                                <div className="flex justify-between items-center text-xs sm:text-[13px] text-emerald-700 dark:text-emerald-300 mt-2">
                                  <span className="font-bold flex items-center gap-1"><ShieldCheck size={14} /> Prebooking Advance</span>
                                  <span className="font-black">- ₹{formatINR(prebookingDeduction)}</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                              {studentData.due_data?.line_items?.length > 0 && (
                                <div className="space-y-2 border-t border-emerald-200/50 dark:border-emerald-900/50 pt-3">
                                  {studentData.due_data.line_items.map((item, i) => (
                                    <div key={i} className="flex justify-between items-center text-xs sm:text-[13px]">
                                      <span className="text-emerald-800 dark:text-emerald-300 font-medium">{item.label}</span>
                                      <span className="text-emerald-950 dark:text-emerald-100 font-bold">₹{formatINR(item.amount)}</span>
                                    </div>
                                  ))}
                                  {(studentData.due_data.prebooking_deduction && studentData.due_data.prebooking_deduction > 0) ? (
                                    <div className="flex justify-between items-center text-xs sm:text-[13px] text-emerald-700 dark:text-emerald-300 mt-2">
                                      <span className="font-bold flex items-center gap-1"><ShieldCheck size={14} /> Prebooking Advance</span>
                                      <span className="font-black">- ₹{formatINR(studentData.due_data.prebooking_deduction)}</span>
                                    </div>
                                  ) : null}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                        <button
                          onClick={() => setIsConfirmModalOpen(true)}
                          disabled={isProcessing}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white py-3.5 sm:py-4 rounded-xl sm:rounded-2xl font-bold text-base sm:text-lg flex items-center justify-center gap-2 sm:gap-3 transition-colors shadow-xl shadow-emerald-600/20 cursor-pointer"
                        >
                          {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <IndianRupee size={20} />}
                          {isProcessing ? 'Processing' : (collectableTotal === 0 ? 'Clear Dues with Prebooking' : `Pay ₹${formatINR(collectableTotal)} Cash`)}
                        </button>
                        <p className="text-center text-[11px] sm:text-xs text-slate-400 dark:text-zinc-400 font-medium mt-2.5 sm:mt-3">
                          Record this exact due amount directly into the tenant's ledger.
                        </p>
                      </>
                    ) : (
                      <div className="bg-slate-50 dark:bg-[#18181b] border-2 border-slate-100 dark:border-[#27272a] p-5 sm:p-6 rounded-xl sm:rounded-2xl text-center">
                        <CheckCircle2 size={28} className="mx-auto text-emerald-500 dark:text-emerald-400 mb-2 sm:w-8 sm:h-8" />
                        <h4 className="text-base sm:text-lg font-[1000] text-slate-900 dark:text-zinc-100 mb-1">No Dues</h4>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium">{studentData.due_data?.message || 'Rent for the current month is already paid.'}</p>
                      </div>
                    )}
                  </div>

                  {/* Payment History */}
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-zinc-100 uppercase tracking-wide border-b border-slate-100 dark:border-[#27272a] pb-2.5 sm:pb-3 mb-3 sm:mb-4 flex items-center gap-2 shrink-0">
                    Receipts & History
                  </h3>

                  <div className="flex-1 overflow-y-auto space-y-2.5 sm:space-y-3 pb-2">
                    {studentData.payment_history?.length > 0 ? (
                      studentData.payment_history.map((payment) => (
                        <div key={payment.payment_id} className="bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] p-3 sm:p-4 rounded-xl sm:rounded-2xl flex items-center justify-between gap-2 min-w-0">
                          <div className="min-w-0 flex-1">
                            <div className="text-base sm:text-lg font-[1000] text-slate-900 dark:text-zinc-100 mb-0.5 truncate">₹{formatINR(payment.amount)}</div>
                            <div className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex flex-wrap items-center gap-1 sm:gap-2">
                              <span>{new Date(payment.created_at).toLocaleDateString('default', { month: 'short', year: 'numeric' })}</span>
                              <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-zinc-600 hidden sm:inline-block"></span>
                              <span className={`truncate max-w-[100px] sm:max-w-none ${payment.payment_method === 'cash' ? 'text-orange-600 dark:text-orange-400' : 'text-blue-600 dark:text-blue-400'}`}>{payment.payment_method?.toUpperCase()}</span>
                            </div>
                          </div>
                          <button
                            onClick={() => setShowReceiptId(payment.payment_id)}
                            className="h-8 sm:h-10 px-3 sm:px-4 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm bg-white dark:bg-[#121215] border-2 border-slate-200 dark:border-[#27272a] text-slate-700 dark:text-zinc-200 shrink-0 whitespace-nowrap hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            View Bill
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="text-center p-4 sm:p-6 text-xs sm:text-sm font-medium text-slate-400 dark:text-zinc-500">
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
        title={collectableTotal === 0 ? "Clear Dues with Prebooking" : "Record Cash Payment"}
        message={collectableTotal === 0 
          ? `Are you sure you want to clear the dues for ${studentData?.full_name} using their prebooking balance?`
          : `Are you sure you want to record a cash payment of ₹${formatINR(collectableTotal)} for ${studentData?.full_name}?`}
        confirmText={collectableTotal === 0 ? "Clear Dues" : "Record Payment"}
        isLoading={isProcessing}
        isDestructive={false}
      />
    </div >
  );
}
