import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Clock, CheckCircle2, XCircle, X, QrCode,
    MapPin, FileText, Phone, Building, User, Loader2
} from 'lucide-react';

const StatusBadge = ({ status }) => {
    switch (status) {
        case 'Pending':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-amber-100/50 dark:border-amber-900/50 shadow-sm shrink-0">
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse border border-amber-200 dark:border-amber-800"></span> Pending
                </span>
            );
        case 'Approved':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-emerald-100/50 dark:border-emerald-900/50 shadow-sm shrink-0">
                    <CheckCircle2 size={14} className="text-emerald-500 dark:text-emerald-400" /> Approved
                </span>
            );
        case 'Verified':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-orange-100/50 dark:border-orange-900/50 shadow-sm shrink-0">
                    <QrCode size={14} className="text-orange-500 dark:text-orange-400" /> Scanned
                </span>
            );
        case 'Rejected':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-rose-100/50 dark:border-rose-900/50 shadow-sm shrink-0">
                    <XCircle size={14} className="text-rose-500 dark:text-rose-400" /> Rejected
                </span>
            );
        case 'Expired':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-700/50 shadow-sm shrink-0">
                    <Clock size={14} className="text-slate-400 dark:text-slate-500" /> Expired
                </span>
            );
        default:
            return (
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl shadow-sm shrink-0">
                    {status}
                </span>
            );
    }
};

const formatLeaveDate = (dateString, options = { day: '2-digit', month: 'short' }) => {
    if (!dateString) return '-';
    try {
        return new Date(dateString).toLocaleDateString('en-GB', options);
    } catch (e) {
        return dateString;
    }
};

export default function LeaveReviewModal({
    isOpen = true,
    leave,
    onClose,
    onUpdateStatus,
    isUpdating = false
}) {
    const [adminRemarks, setAdminRemarks] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        setAdminRemarks('');
        setErrorMessage('');
    }, [leave]);

    if (!isOpen || !leave) return null;

    // Harmonize data properties across Warden and Admin leave schemas
    const tenantName = leave.tenant_name || leave.tenant?.full_name || 'Unknown Student';
    const tenantMobile = leave.tenant_mobile || leave.tenant?.mobile || 'N/A';
    const roomNumber = leave.room_number || leave.stay?.room_number || leave.stay?.room?.room_number || 'N/A';
    const hostelName = leave.hostel_name || leave.hostels?.name || leave.hostel?.name || '';
    const destinationAddress = leave.destination_address || leave.destination || 'Not specified by tenant';
    const guardianContact = leave.guardian_contact || leave.guardian_name || 'N/A';
    const leaveType = leave.leave_type || leave.type || 'General';
    const reason = leave.reason || 'No reason specified.';
    const status = leave.status || 'Pending';
    const verifyToken = leave.verify_token;
    const fromDate = leave.from_date;
    const toDate = leave.to_date;
    const reviewerRemark = leave.reviewer_remark;

    const handleAction = async (newStatus) => {
        if (newStatus === 'Rejected' && !adminRemarks.trim()) {
            setErrorMessage('A remark is mandatory when rejecting a leave application.');
            return;
        }
        setErrorMessage('');
        if (onUpdateStatus) {
            await onUpdateStatus(newStatus, adminRemarks.trim());
        }
    };

    const modalContent = (
        <AnimatePresence>
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                    onClick={() => !isUpdating && onClose()}
                />
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 15 }}
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                    className="bg-white dark:bg-slate-900 w-full max-w-xl md:max-w-2xl rounded-3xl shadow-2xl overflow-hidden relative z-10 flex flex-col max-h-[90vh] sm:max-h-[85vh] border border-slate-100 dark:border-slate-800 transition-colors"
                >
                    {/* Header */}
                    <div className="p-4 sm:p-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50 shrink-0">
                        <div className="flex items-center gap-3 w-full pr-8">
                            <div className={`p-2.5 sm:p-3 rounded-2xl shadow-inner ${status === 'Pending' ? 'bg-amber-100/50 dark:bg-amber-950/50' : 'bg-slate-100 dark:bg-slate-800'}`}>
                                <FileText className={status === 'Pending' ? 'text-amber-500 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'} size={22} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">Application Review</h2>
                                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5">{leaveType}</p>
                            </div>
                        </div>
                        <button
                            onClick={() => !isUpdating && onClose()}
                            className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-full transition-colors shrink-0"
                        >
                            <X size={18} strokeWidth={2.5} />
                        </button>
                    </div>

                    {/* Scrollable Content Body */}
                    <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-5 hide-scrollbar bg-slate-50/30 dark:bg-slate-950/30">
                        {/* Status & Duration Banner */}
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm rounded-3xl relative overflow-hidden">
                            <div className={`absolute top-0 left-0 bottom-0 w-2 ${
                                status === 'Pending' ? 'bg-amber-400' :
                                status === 'Approved' ? 'bg-emerald-400' :
                                status === 'Verified' ? 'bg-orange-500' :
                                status === 'Rejected' ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-700'
                            }`}></div>

                            <div className="pl-2">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 flex items-center gap-1.5">
                                    <Clock size={12} /> Current Status
                                </p>
                                <StatusBadge status={status} />
                                {verifyToken && (
                                    <p className="mt-3 text-[10px] font-black tracking-widest text-slate-400 dark:text-slate-500 uppercase">
                                        Token ID: <span className="text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded ml-1">{verifyToken.split('-')[1] || verifyToken}</span>
                                    </p>
                                )}
                            </div>
                            <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 pt-3 sm:pt-0 sm:pl-5 pr-1">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1.5">Sanctioned Duration</p>
                                <p className="text-base sm:text-lg font-black text-orange-600 dark:text-orange-400 tracking-tight leading-none mb-1">
                                    {formatLeaveDate(fromDate)}
                                    <span className="text-orange-300 dark:text-orange-700 mx-1.5">→</span>
                                    {formatLeaveDate(toDate)}
                                </p>
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                    (Inclusive of travel days)
                                </p>
                            </div>
                        </div>

                        {/* Identity & Details Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Tenant Identity */}
                            <div className="space-y-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm p-4 sm:p-5 rounded-3xl">
                                <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                                    <User size={16} className="text-slate-500 dark:text-slate-400" />
                                </div>
                                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Tenant Identity</p>
                                <p className="font-black text-slate-900 dark:text-white text-lg leading-snug">{tenantName}</p>
                                <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-2.5 mt-2 border border-slate-100 dark:border-slate-800">
                                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-1.5 font-mono">
                                        <Phone size={14} className="text-slate-400 dark:text-slate-500 shrink-0" /> {tenantMobile}
                                    </p>
                                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2 truncate">
                                        <Building size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                        {roomNumber !== 'N/A' ? `Rm ${roomNumber}` : 'Room N/A'} {hostelName ? `· ${hostelName}` : ''}
                                    </p>
                                </div>
                            </div>

                            {/* Destination & Guardian */}
                            <div className="space-y-2 bg-orange-50/70 dark:bg-orange-950/30 p-4 sm:p-5 rounded-3xl border border-orange-100 dark:border-orange-900/40">
                                <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm mb-3">
                                    <MapPin size={16} className="text-orange-500 dark:text-orange-400" />
                                </div>
                                <p className="text-[10px] font-black text-orange-500 dark:text-orange-400 uppercase tracking-widest">Destination Address</p>
                                <p className="font-extrabold text-slate-800 dark:text-slate-200 text-sm leading-snug break-words">
                                    {destinationAddress}
                                </p>

                                <div className="pt-3 mt-3 border-t border-orange-200/50 dark:border-orange-900/40">
                                    <p className="text-[10px] font-black text-orange-500 dark:text-orange-400 uppercase tracking-widest mb-1">Guardian Contact</p>
                                    <p className="text-sm font-black text-slate-800 dark:text-slate-200 tracking-wide font-mono flex items-center gap-1.5">
                                        {guardianContact}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Official Reason Provided */}
                        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                <FileText size={14} /> Official Reason Provided
                            </p>
                            <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                                {reason}
                            </p>
                        </div>

                        {/* Remarks Input section for Pending */}
                        {status === 'Pending' && (
                            <div className="space-y-2 pt-1">
                                <label className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest flex items-center gap-1">
                                    Official Remarks (Optional)
                                </label>
                                <textarea
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 transition-all resize-none shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                    rows="2"
                                    placeholder="Add remarks before taking action..."
                                    value={adminRemarks}
                                    onChange={(e) => {
                                        setAdminRemarks(e.target.value);
                                        if (e.target.value.trim()) setErrorMessage('');
                                    }}
                                ></textarea>
                                {errorMessage && (
                                    <p className="text-xs font-bold text-rose-500 mt-1">{errorMessage}</p>
                                )}
                            </div>
                        )}

                        {/* Existing Reviewer Remarks for non-Pending */}
                        {status !== 'Pending' && reviewerRemark && (
                            <div className={`p-4 rounded-2xl border ${
                                status === 'Approved' || status === 'Verified'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/60'
                                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-100 dark:border-rose-900/60'
                            }`}>
                                <p className={`text-[10px] font-black uppercase tracking-widest mb-1.5 ${
                                    status === 'Approved' || status === 'Verified'
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-rose-600 dark:text-rose-400'
                                }`}>
                                    Reviewer Remarks
                                </p>
                                <p className={`text-xs sm:text-sm font-bold ${
                                    status === 'Approved' || status === 'Verified'
                                        ? 'text-emerald-900 dark:text-emerald-200'
                                        : 'text-rose-900 dark:text-rose-200'
                                }`}>
                                    {reviewerRemark}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Action Buttons - Always at bottom for Pending */}
                    {status === 'Pending' && (
                        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-3 shrink-0">
                            <button
                                type="button"
                                className="flex-1 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-2 border-rose-100 dark:border-rose-900/60 hover:border-rose-200 dark:hover:border-rose-800 py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide transition-all disabled:opacity-50"
                                onClick={() => handleAction('Rejected')}
                                disabled={isUpdating}
                            >
                                REJECT
                            </button>
                            <button
                                type="button"
                                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide transition-all shadow-[0_8px_20px_rgb(16,185,129,0.3)] disabled:opacity-50 flex items-center justify-center"
                                onClick={() => handleAction('Approved')}
                                disabled={isUpdating}
                            >
                                {isUpdating ? <Loader2 size={20} className="animate-spin" /> : 'APPROVE'}
                            </button>
                        </div>
                    )}
                </motion.div>
            </div>
        </AnimatePresence>
    );

    if (typeof document !== 'undefined') {
        return createPortal(modalContent, document.body);
    }
    return modalContent;
}
