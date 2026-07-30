import React, { useState } from 'react';
import { AlertTriangle, AlertCircle, Calendar, Check, X, Info } from 'lucide-react';
import ConfirmationModal from '@/components/ConfirmationModal';

const EarlyCheckoutModal = ({ 
    isOpen, 
    onClose, 
    onConfirm, 
    checkoutData, 
    isLoading 
}) => {
    // Local state for editable penalty
    const [penaltyAmount, setPenaltyAmount] = useState(
        checkoutData?.penalty_amount?.toString() || '0'
    );
    const [penaltyNote, setPenaltyNote] = useState('');
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);

    if (!isOpen || !checkoutData) return null;

    const isLegacy = checkoutData.is_legacy_student;

    const handleConfirm = () => {
        onConfirm({
            penaltyAmount: parseFloat(penaltyAmount) || 0,
            penaltyNote: penaltyNote
        });
    };

    return (
        <>
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200 overflow-y-auto">
                <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200/80 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                    {/* Header */}
                    <div className="bg-orange-500 p-3.5 sm:p-5 text-white flex flex-col gap-2 shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                                <AlertTriangle className="text-white w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <h2 className="text-base sm:text-lg font-[1000] tracking-tight">Early Checkout Warning</h2>
                        </div>
                        <p className="text-orange-100 text-xs sm:text-sm font-medium leading-snug">
                            This tenant has an active rent agreement. Proceeding will prematurely expire their agreement and apply penalty rules.
                        </p>
                    </div>

                    {/* Content */}
                    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 overflow-y-auto flex-1">
                        
                        {/* Agreement & Stay Details */}
                        <div className="bg-slate-50 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 border border-slate-100 flex flex-col gap-3">
                            <div className="flex gap-3 sm:gap-4 items-start">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-100 flex items-center justify-center shrink-0 mt-0.5">
                                    <Calendar className="text-orange-600 w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h4 className="text-xs sm:text-sm font-[1000] text-slate-900">Active Agreement Found</h4>
                                    <p className="text-[11px] sm:text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                                        Valid Until: <strong className="text-slate-700">{new Date(checkoutData.valid_until).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</strong><br/>
                                        Time Remaining: <strong className="text-orange-600">{checkoutData.days_left} Days</strong> ({checkoutData.months_left} Months)
                                    </p>
                                </div>
                            </div>

                            {/* Additional Details Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1 pt-2.5 sm:pt-3 border-t border-slate-200 text-xs">
                                <div>
                                    <p className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400">Hostel & Room</p>
                                    <p className="text-xs font-semibold text-slate-700 break-words">{checkoutData.hostel_name || 'N/A'} - Room {checkoutData.room_number} (Floor {checkoutData.floor_number || 'N/A'})</p>
                                </div>
                                <div>
                                    <p className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400">Current Rent</p>
                                    <p className="text-xs font-semibold text-slate-700">₹{checkoutData.monthly_rent || 0} / month</p>
                                </div>
                            </div>
                        </div>

                        {/* Penalty & Security Deposit Section */}
                        {isLegacy ? (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 flex gap-2.5 sm:gap-3">
                                <Info className="text-emerald-500 shrink-0 mt-0.5 w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                                <div>
                                    <h4 className="text-xs sm:text-sm font-bold text-emerald-800">Legacy Student Exception</h4>
                                    <p className="text-[11px] sm:text-xs text-emerald-600 mt-0.5">
                                        This student was onboarded manually via legacy portal. No early checkout penalty applies by default.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3 sm:space-y-4">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="text-xs sm:text-sm font-[1000] text-slate-900 flex items-center gap-1.5 sm:gap-2">
                                        <AlertCircle className="text-orange-500 w-4 h-4 sm:w-[16px] sm:h-[16px]" />
                                        Penalty Application
                                    </h4>
                                    <div className="text-right">
                                        <p className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400">Security Deposit</p>
                                        <p className="text-xs sm:text-sm font-bold text-emerald-600">₹{checkoutData.security_deposit || 0}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[10px] sm:text-xs font-bold text-slate-600 uppercase tracking-wider">
                                            Penalty Amount (₹)
                                        </label>
                                        <input 
                                            type="number"
                                            min="0"
                                            value={penaltyAmount}
                                            onChange={(e) => setPenaltyAmount(e.target.value)}
                                            className="w-full px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-slate-200 font-bold text-slate-900 text-xs sm:text-sm bg-white focus:border-orange-500 focus:outline-none transition-colors"
                                        />
                                        <p className="text-[9px] sm:text-[10px] text-slate-400 font-medium">Default from property config</p>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] sm:text-xs font-bold text-slate-600 uppercase tracking-wider">
                                            Override Note
                                        </label>
                                        <input 
                                            type="text"
                                            placeholder="Optional reason for change..."
                                            value={penaltyNote}
                                            onChange={(e) => setPenaltyNote(e.target.value)}
                                            className="w-full px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900 text-xs sm:text-sm bg-white focus:border-orange-500 focus:outline-none transition-colors"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-3.5 sm:p-4 border-t border-slate-100 bg-slate-50 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 rounded-b-2xl sm:rounded-b-3xl shrink-0">
                        <button 
                            onClick={onClose}
                            disabled={isLoading}
                            className="w-full sm:w-auto px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={() => setShowConfirmDialog(true)}
                            disabled={isLoading}
                            className="w-full sm:w-auto flex items-center justify-center gap-1.5 sm:gap-2 px-5 py-2.5 sm:px-6 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-orange-500 hover:bg-orange-600 transition-colors shadow-sm shadow-orange-500/20 disabled:opacity-50 cursor-pointer"
                        >
                            {isLoading ? (
                                <span className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                            ) : (
                                <Check className="w-4 h-4 sm:w-4 sm:h-4" />
                            )}
                            Confirm Early Checkout
                        </button>
                    </div>
                </div>
            </div>

            {/* Confirmation Dialog before executing Early Checkout */}
            <ConfirmationModal
                isOpen={showConfirmDialog}
                onClose={() => setShowConfirmDialog(false)}
                onConfirm={() => {
                    setShowConfirmDialog(false);
                    handleConfirm();
                }}
                title="Confirm Early Checkout?"
                message={`Are you sure you want to proceed with early checkout for ${checkoutData.tenant_name || 'this tenant'}? Penalty amount to apply: ₹${penaltyAmount || 0}.`}
                confirmText="Yes, Confirm Checkout"
                cancelText="Cancel"
                isLoading={isLoading}
                isDestructive={true}
            />
        </>
    );
};

export default EarlyCheckoutModal;
