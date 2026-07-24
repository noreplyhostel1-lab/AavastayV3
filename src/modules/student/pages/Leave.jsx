import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import {
    Calendar, MapPin, CheckCircle2, XCircle, Clock,
    ArrowRight, Loader2, Plane, QrCode
} from 'lucide-react';
import { supabase } from '@/services/supabase';
import QRCode from 'qrcode';
import Toast from '../../../components/Toast';
import Pagination from '../../../components/Pagination';

export default function Leave() {
    const { tenantData: tenant, activeStay, isAssigned } = useOutletContext();

    // Form States
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [leaveType, setLeaveType] = useState('Personal');
    const [destination, setDestination] = useState('');
    const [reason, setReason] = useState('');
    const [guardianName, setGuardianName] = useState('');
    const [guardianContact, setGuardianContact] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [toastMsg, setToastMsg] = useState({ type: '', text: '' });
    const [leaves, setLeaves] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(true);

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;
    const [totalCount, setTotalCount] = useState(0);
    const totalPages = Math.ceil(totalCount / itemsPerPage);

    const getTodayISO = () => new Date().toISOString().split('T')[0];
    const getFutureDateISO = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().split('T')[0];
    };

    useEffect(() => {
        setFromDate(getTodayISO());
        setToDate(getFutureDateISO(3));
    }, []);

    const fetchHistory = useCallback(async (silent = false) => {
        if (!tenant?.id) return;
        if (!silent) setHistoryLoading(true);
        try {
            // Silently run refresh RPC just to be safe
            await supabase.rpc('rpc_refresh_leave_statuses');

            const from = (currentPage - 1) * itemsPerPage;
            const to = from + itemsPerPage - 1;

            const { data, count, error } = await supabase
                .from('leave_requests')
                .select('*', { count: 'exact' })
                .eq('tenant_id', tenant.id)
                .order('submitted_at', { ascending: false })
                .range(from, to);

            if (error) throw error;
            setLeaves(data || []);
            setTotalCount(count || 0);
        } catch (err) {
            console.error(err);
        } finally {
            setHistoryLoading(false);
        }
    }, [tenant?.id, currentPage]);

    // Keep a ref to fetchHistory so realtime callbacks always use the latest version
    const fetchHistoryRef = useRef(fetchHistory);
    useEffect(() => { fetchHistoryRef.current = fetchHistory; }, [fetchHistory]);

    // Initial fetch
    useEffect(() => {
        if (!tenant?.id) return;
        fetchHistory();
    }, [fetchHistory]);

    // Realtime subscription - separate from data fetching
    useEffect(() => {
        if (!tenant?.id) return;

        const channel = supabase
            .channel(`student_leaves_${tenant.id}_${Date.now()}`)
            .on(
                'postgres_changes',
                { event: 'UPDATE', schema: 'public', table: 'leave_requests', filter: `tenant_id=eq.${tenant.id}` },
                (payload) => {
                    // Inline update: instantly reflect status changes (Approved, Verified, Rejected, Expired)
                    const updated = payload.new;
                    setLeaves(prev => prev.map(l => l.id === updated.id ? { ...l, ...updated } : l));
                }
            )
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'leave_requests', filter: `tenant_id=eq.${tenant.id}` },
                () => {
                    // New leave inserted — do a silent re-fetch to get proper pagination
                    fetchHistoryRef.current(true);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [tenant?.id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setToastMsg({ text: '', type: 'success' });

        try {
            // Using the secure RPC which checks for overlap & logic
            const { data, error } = await supabase.rpc('rpc_apply_for_leave', {
                p_from_date: fromDate,
                p_to_date: toDate,
                p_type: leaveType,
                p_destination: destination,
                p_reason: reason,
                p_guardian_name: guardianName || null,
                p_guardian_contact: guardianContact || null
            });

            if (error) throw error;
            if (data && data.success === false) throw new Error(data.error);

            setToastMsg({ text: 'Leave application submitted successfully!', type: 'success' });
            setFromDate('');
            setToDate('');
            setDestination('');
            setReason('');
            setGuardianName('');
            setGuardianContact('');
            setCurrentPage(1);
            fetchHistory();
        } catch (err) {
            setToastMsg({ text: err.message, type: 'error' });
        } finally {
            setSubmitting(false);
            setTimeout(() => setToastMsg({ text: '', type: 'success' }), 3000);
        }
    };

    // Reusable QR Code Component inside
    const LeaveQR = ({ payloadData }) => {
        const [qrUrl, setQrUrl] = useState('');

        useEffect(() => {
            QRCode.toDataURL(JSON.stringify(payloadData), {
                margin: 2,
                color: { dark: '#000000', light: '#ffffff' },
                width: 150
            }).then(url => setQrUrl(url)).catch(err => console.log(err));
        }, [payloadData]);

        return qrUrl ? <img src={qrUrl} alt="Verify QR" className="w-32 h-32 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm object-contain bg-white p-1" /> : <div className="w-32 h-32 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-lg flex items-center justify-center"><QrCode className="text-slate-300 dark:text-slate-600" /></div>;
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-12">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight">Leave Application</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Submit new gate passes and view your leave history.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Form Column */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="w-10 h-10 bg-orange-50 dark:bg-orange-500/10 rounded-xl flex items-center justify-center text-orange-600 dark:text-orange-500">
                            <Plane size={20} className="-rotate-45" />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">New Request</h2>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">From Date</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        required
                                        min={getTodayISO()}
                                        value={fromDate}
                                        onChange={(e) => setFromDate(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 pl-11 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-text"
                                    />
                                    <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">To Date</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        required
                                        min={fromDate || getTodayISO()}
                                        value={toDate}
                                        onChange={(e) => setToDate(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 pl-11 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-text"
                                    />
                                    <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Leave Type</label>
                                <select
                                    value={leaveType}
                                    onChange={(e) => setLeaveType(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all appearance-none cursor-pointer"
                                >
                                    <option value="Personal">Personal Visit</option>
                                    <option value="Medical">Medical Leave</option>
                                    <option value="Academic">Academic Work</option>
                                    <option value="Emergency">Emergency</option>
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Destination Address</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Home Town"
                                        value={destination}
                                        onChange={(e) => setDestination(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 pl-11 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                    />
                                    <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Reason for Leave</label>
                            <textarea
                                required
                                rows={2}
                                placeholder="Explain why you need the leave..."
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            />
                        </div>

                        {/* Guardians Info */}
                        <div className="space-y-4">
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Guardian Details <span className="opacity-50">(Optional)</span></p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50/50 dark:bg-slate-800/50 p-4 border border-slate-100 dark:border-slate-700 rounded-2xl">
                                <input
                                    type="text"
                                    placeholder="Guardian Name"
                                    value={guardianName}
                                    onChange={(e) => setGuardianName(e.target.value)}
                                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                />
                                <input
                                    type="tel"
                                    maxLength="10"
                                    pattern="[0-9]{10}"
                                    placeholder="Contact Number"
                                    value={guardianContact}
                                    onChange={(e) => {
                                        let val = e.target.value.replace(/\D/g, ''); // Remove all non-digits
                                        if (val.length > 10) val = val.substring(0, 10);
                                        setGuardianContact(val);
                                    }}
                                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl py-3 px-4 text-sm text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                />
                            </div>
                        </div>

                        <div className="pt-4 flex justify-end">
                            <button
                                type="submit"
                                disabled={submitting || !isAssigned}
                                className="bg-orange-600 hover:bg-orange-700 disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-4 px-8 rounded-2xl shadow-lg shadow-orange-600/30 transition-all active:scale-[0.98] w-full sm:w-auto flex items-center justify-center gap-2"
                            >
                                {submitting ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />}
                                {submitting ? "Submitting Request..." : "Submit Application"}
                            </button>
                        </div>
                    </form>
                </motion.div>

                {/* History Column */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden flex flex-col h-full lg:max-h-[850px]"
                >
                    <div className="flex items-center justify-between mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                                <Clock size={20} />
                            </div>
                            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Leave History</h2>
                        </div>
                        <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold px-3 py-1 rounded-lg text-sm">{leaves.length}</span>
                    </div>

                    <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-2 custom-scrollbar">
                        {historyLoading ? (
                            <div className="py-20 text-center flex flex-col items-center gap-4">
                                <Loader2 size={32} className="text-orange-600 animate-spin" />
                                <p className="text-sm font-bold text-slate-400">Loading history...</p>
                            </div>
                        ) : leaves.length === 0 ? (
                            <div className="py-24 text-center opacity-60 flex flex-col items-center">
                                <Plane size={48} className="mb-4 text-slate-300" strokeWidth={1.5} />
                                <p className="text-sm font-bold text-slate-400">No leave history found.</p>
                            </div>
                        ) : (
                            leaves.map((l) => {
                                const statusObj = l.status === 'Approved'
                                    ? { color: 'text-indigo-700 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-500/10', border: 'border-indigo-100 dark:border-indigo-500/20', icon: CheckCircle2 }
                                    : l.status === 'Rejected'
                                        ? { color: 'text-rose-700 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-500/10', border: 'border-rose-100 dark:border-rose-500/20', icon: XCircle }
                                        : l.status === 'Verified'
                                            ? { color: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10', border: 'border-emerald-100 dark:border-emerald-500/20', icon: CheckCircle2 }
                                            : l.status === 'Expired'
                                                ? { color: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-slate-800', border: 'border-slate-200 dark:border-slate-700', icon: Clock }
                                                : { color: 'text-amber-700 dark:text-amber-500', bg: 'bg-amber-50 dark:bg-amber-500/10', border: 'border-amber-100 dark:border-amber-500/20', icon: Clock };

                                const StatusIcon = statusObj.icon;

                                return (
                                    <div key={l.id} className="p-5 border border-slate-100 dark:border-slate-800/80 rounded-2xl bg-slate-50/50 dark:bg-slate-800/30 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors">
                                        <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                                            <div className="w-full flex-1">
                                                <div className="flex justify-between items-start sm:block w-full">
                                                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white">{l.type} Leave</h4>

                                                    {/* Mobile Status Badge */}
                                                    <div className={`sm:hidden shrink-0 px-2.5 py-1 flex items-center gap-1.5 rounded-md border ${statusObj.bg} ${statusObj.border} ${statusObj.color}`}>
                                                        <StatusIcon size={12} strokeWidth={2.5} />
                                                        <span className="text-[10px] font-bold uppercase tracking-wider">{l.status}</span>
                                                    </div>
                                                </div>

                                                <div className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2 sm:mt-1.5 flex flex-col 2xl:flex-row 2xl:items-center gap-1.5 2xl:gap-2">
                                                    <div className="flex items-center gap-1.5">
                                                        <span>{new Date(l.from_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                        <ArrowRight size={12} className="text-slate-300 dark:text-slate-600" strokeWidth={2.5} />
                                                        <span>{new Date(l.to_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                    </div>

                                                    {l.destination && (
                                                        <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 mt-0.5 2xl:mt-0">
                                                            <span className="hidden 2xl:inline-block w-1 h-1 bg-slate-200 dark:bg-slate-700 rounded-full mr-1"></span>
                                                            <MapPin size={12} className="shrink-0 text-slate-300 dark:text-slate-600" />
                                                            <span className="truncate max-w-[200px]">{l.destination}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Desktop Status Badge */}
                                            <div className={`hidden sm:flex shrink-0 px-3 py-1.5 items-center gap-1.5 rounded-lg border ${statusObj.bg} ${statusObj.border} ${statusObj.color}`}>
                                                <StatusIcon size={14} strokeWidth={2.5} />
                                                <span className="text-xs font-bold uppercase tracking-wider">{l.status}</span>
                                            </div>
                                        </div>

                                        <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400 line-clamp-2">
                                            {l.reason}
                                        </p>

                                        {/* Status Specific Info / QR */}
                                        {l.status === 'Approved' && (
                                            <div className="mt-4 bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900/50 rounded-xl p-4 flex flex-col sm:flex-row items-center sm:items-start gap-4 shadow-sm relative overflow-hidden">
                                                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/50 dark:bg-indigo-500/5 rounded-bl-full -z-10" />
                                                <div className="shrink-0">
                                                    <LeaveQR payloadData={{
                                                        leave_id: l.id,
                                                        tenant_id: tenant.id,
                                                        aava_id: tenant.aava_id,
                                                        token: l.verify_token
                                                    }} />
                                                </div>
                                                <div className="text-center sm:text-left flex-1 py-1">
                                                    <h5 className="font-bold text-indigo-900 dark:text-indigo-400 text-sm mb-1 flex items-center justify-center sm:justify-start gap-1.5"><QrCode size={14} /> Warden Verification</h5>
                                                    <p className="text-xs font-medium text-indigo-700/80 dark:text-indigo-300/80 mb-2">Show this secure QR code to your Warden or Admin to verify your departure/arrival.</p>
                                                    {l.reviewer_remark && (
                                                        <div className="bg-indigo-50/80 dark:bg-indigo-900/40 rounded-lg p-2.5 text-xs font-bold text-indigo-800 dark:text-indigo-300 border border-indigo-100/50 dark:border-indigo-500/20">
                                                            " {l.reviewer_remark} "
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {l.reviewer_remark && l.status !== 'Approved' && (
                                            <div className="mt-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700/50 rounded-xl p-3 flex items-start gap-2 shadow-sm">
                                                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest shrink-0 mt-0.5">Remark:</span>
                                                <span className={`text-sm font-semibold ${l.status === 'Rejected' ? 'text-rose-700 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>"{l.reviewer_remark}"</span>
                                            </div>
                                        )}

                                        {l.status === 'Verified' && (
                                            <div className="mt-4 bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-100/50 dark:border-emerald-500/20 rounded-xl p-3 text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                                                <CheckCircle2 size={14} className="shrink-0" />
                                                Leave verified successfully. Attendance has been marked.
                                            </div>
                                        )}
                                    </div>
                                )
                            })
                        )}

                        {/* Insert Pagination Component here directly below the mapped leaves */}
                        {totalPages > 1 && (
                            <div className="mt-8 border-t border-slate-100/60 dark:border-slate-800 pt-6">
                                <Pagination
                                    currentPage={currentPage}
                                    totalPages={totalPages}
                                    onPageChange={setCurrentPage}
                                    itemsPerPage={itemsPerPage}
                                    totalItems={totalCount}
                                />
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>

            <Toast
                isOpen={!!toastMsg.text}
                message={toastMsg.text}
                type={toastMsg.type || 'success'}
                onClose={() => setToastMsg({ text: '', type: '' })}
            />
        </div>
    );
}
