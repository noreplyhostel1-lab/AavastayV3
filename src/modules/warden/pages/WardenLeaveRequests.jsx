import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import {
    UserCheck, Clock, CheckCircle2,
    XCircle, X, Search, QrCode,
    Calendar, Loader2, ArrowRight,
    LayoutGrid, List, MapPin, FileText, Phone, Building, User
} from 'lucide-react';
import Toast from '../../admin/components/Toast';
import QRScannerModal from '../../admin/components/QRScannerModal';

const StatusBadge = ({ status }) => {
    switch (status) {
        case 'Pending':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-600 bg-amber-50 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-amber-100/50 shadow-sm">
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 animate-pulse border border-amber-200"></span> Pending
                </span>
            );
        case 'Approved':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-emerald-100/50 shadow-sm">
                    <CheckCircle2 size={14} className="text-emerald-500" /> Approved
                </span>
            );
        case 'Verified':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-orange-600 bg-orange-50 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-orange-100/50 shadow-sm">
                    <QrCode size={14} className="text-orange-500" /> Scanned
                </span>
            );
        case 'Rejected':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-rose-100/50 shadow-sm">
                    <XCircle size={14} className="text-rose-500" /> Rejected
                </span>
            );
        case 'Expired':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200/50 shadow-sm">
                    <Clock size={14} className="text-slate-400" /> Expired
                </span>
            );
        default:
            return (
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl shadow-sm">
                    {status}
                </span>
            );
    }
};

export default function WardenLeaveRequests() {
    const { wardenData } = useWardenAuth();
    const { markModuleAsRead, refreshBadgeCounts } = useNotifications();
    const [viewMode, setViewMode] = useState('active');
    const [layoutView, setLayoutView] = useState('card');
    const [searchQuery, setSearchQuery] = useState('');
    const [leaves, setLeaves] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const [selectedLeave, setSelectedLeave] = useState(null);
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [isScanningStatus, setIsScanningStatus] = useState(false);

    const fetchLeaves = async (silent = false) => {
        if (!silent) setIsLoading(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_get_leave_requests', {
                p_view_mode: viewMode
            });
            if (error) throw error;
            setLeaves(data || []);
        } catch (error) {
            console.error('Fetch leaves error:', error);
            setToast({ show: true, message: error.message || 'Failed to fetch leave requests.', type: 'error' });
        } finally {
            if (!silent) setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchLeaves(leaves.length > 0);

        // Realtime Listener
        const channelId = `warden_leaves_rt_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' }, () => {
                fetchLeaves(true);
            }).subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchLeaves(true);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleVisibility);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleVisibility);
        };
    }, [viewMode, wardenData]);

    const handleUpdateStatus = async (status) => {
        if (!selectedLeave) return;
        setIsUpdating(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_update_leave_request', {
                p_leave_id: selectedLeave.id,
                p_status: status,
                p_reviewer_remark: adminRemarks.trim() || null
            });

            if (error) throw error;
            if (data && !data.success) throw new Error(data.error);

            setToast({ show: true, message: `Application ${status.toLowerCase()} successfully!`, type: 'success' });
            setSelectedLeave(null);
            setAdminRemarks('');
            fetchLeaves(true);
            if (refreshBadgeCounts) refreshBadgeCounts();
        } catch (err) {
            console.error('Update error:', err);
            setToast({ show: true, message: err.message || 'Failed to update status', type: 'error' });
        } finally {
            setIsUpdating(false);
        }
    };

    const handleQRScan = async (scannedData) => {
        setIsScannerOpen(false);
        if (!scannedData) return;

        setIsScanningStatus(true);
        try {
            let tokenToVerify = null;
            let payload;

            try {
                // Determine if it's a JSON object or just a plain string/quoted string
                payload = JSON.parse(scannedData);
                if (payload && typeof payload === 'object') {
                    // It's a JSON object (e.g. { verify_token: 'LVTRK-...' })
                    tokenToVerify = payload.verify_token || payload.token || payload.id;
                } else if (typeof payload === 'string') {
                    // It parsed successfully but result is a string (e.g. JSON.stringify("LVTRK-.."))
                    tokenToVerify = payload;
                }
            } catch (e) {
                // It failed to JSON format entirely -> it's just raw text (e.g. "LVTRK-...")
                tokenToVerify = scannedData;
            }

            if (!tokenToVerify) {
                throw new Error("Invalid QR Code: No verification token found.");
            }

            const { data, error } = await supabase.rpc('rpc_warden_scan_leave_qr', {
                p_token: tokenToVerify
            });

            if (error) throw error;
            if (data && !data.success) throw new Error(data.error || 'Verification failed');

            setToast({ show: true, message: data.message || `Leave Pass Verified for ${data.tenant_name}!`, type: 'success' });
            fetchLeaves(true); // Refetch latest statuses
            if (refreshBadgeCounts) refreshBadgeCounts();
        } catch (err) {
            console.error('QR Scan error:', err);
            setToast({ show: true, message: err.message || 'QR Scan Failed', type: 'error' });
        } finally {
            setIsScanningStatus(false);
        }
    };

    const filteredLeaves = leaves.filter(l => {
        if (!searchQuery.trim()) return true;
        const term = searchQuery.toLowerCase();
        return (
            (l.tenant_name && l.tenant_name.toLowerCase().includes(term)) ||
            (l.hostel_name && l.hostel_name.toLowerCase().includes(term)) ||
            (l.room_number && l.room_number.toLowerCase().includes(term))
        );
    });

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] text-slate-800 dark:text-zinc-100 pb-24 md:pb-12 transition-colors duration-200">
            {/* Header - Glassmorphism, Responsive */}
            <div className="bg-white/70 backdrop-blur-2xl border-b border-slate-200 sticky top-0 z-40 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="py-4 md:py-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="bg-orange-100 p-2 rounded-xl shadow-inner border border-orange-200/50">
                                    <FileText className="text-orange-600" size={24} strokeWidth={2.5} />
                                </span>
                                <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 tracking-tight leading-none">Leave Requests</h1>
                            </div>
                            <p className="text-sm font-bold text-slate-500 ml-1">Manage and verify tenant applications</p>
                        </div>

                        {/* Actions Top Right (Hidden on mobile, FAB is used instead) */}
                        <div className="hidden sm:flex sm:w-auto mt-2 sm:mt-0 items-center justify-end">
                            <button
                                onClick={() => setIsScannerOpen(true)}
                                disabled={isScanningStatus}
                                className={`w-full sm:w-auto flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-3 rounded-2xl font-black text-sm tracking-wide transition-all shadow-[0_8px_20px_rgb(249,115,22,0.25)] hover:shadow-[0_12px_25px_rgb(249,115,22,0.35)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70`}
                            >
                                {isScanningStatus ? (
                                    <><Loader2 size={18} className="animate-spin" /> Verifying...</>
                                ) : (
                                    <><QrCode size={18} /> Scan Pass</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
                {/* Filters Row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 mb-8 w-full">
                    {/* View Mode Toggle */}
                    <div className="flex bg-white/60 backdrop-blur-md p-1.5 rounded-2xl w-full md:w-auto shadow-sm border border-slate-200/60 font-extrabold relative z-0">
                        <div className={`absolute inset-y-1.5 w-[calc(50%-0.375rem)] rounded-xl bg-white shadow-sm border border-slate-100 transition-all duration-300 ease-out z-10 ${viewMode === 'active' ? 'left-1.5' : 'left-[calc(50%+0.1875rem)]'}`} />
                        <button
                            onClick={() => setViewMode('active')}
                            className={`relative z-20 flex-1 md:w-40 px-4 py-2.5 rounded-xl text-sm transition-colors text-center ${viewMode === 'active' ? 'text-orange-600' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Action Center
                        </button>
                        <button
                            onClick={() => setViewMode('history')}
                            className={`relative z-20 flex-1 md:w-40 px-4 py-2.5 rounded-xl text-sm transition-colors text-center ${viewMode === 'history' ? 'text-orange-600' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Past Logs
                        </button>
                    </div>

                    {/* Search & Layout Toggles */}
                    <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
                        <div className="relative flex-1 md:w-64 lg:w-80 group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" size={18} strokeWidth={2.5} />
                            <input
                                type="text"
                                placeholder="Search tenant or room..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all shadow-sm placeholder:font-semibold placeholder:text-slate-400"
                            />
                        </div>
                        <div className="hidden sm:flex bg-white border border-slate-200 rounded-2xl p-1.5 shadow-sm shrink-0">
                            <button
                                onClick={() => setLayoutView('card')}
                                className={`p-2.5 rounded-xl transition-all ${layoutView === 'card' ? 'bg-orange-50 text-orange-600 shadow-sm border border-orange-100' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                <LayoutGrid size={18} strokeWidth={2.5} />
                            </button>
                            <button
                                onClick={() => setLayoutView('list')}
                                className={`p-2.5 rounded-xl transition-all ${layoutView === 'list' ? 'bg-orange-50 text-orange-600 shadow-sm border border-orange-100' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                <List size={18} strokeWidth={2.5} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Data Display */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                        <Loader2 className="animate-spin mb-4 text-orange-500" size={36} />
                        <p className="text-sm font-bold text-slate-500">Syncing database records...</p>
                    </div>
                ) : filteredLeaves.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 bg-white/50 border-2 border-slate-200 border-dashed rounded-[2rem] min-h-[300px]">
                        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 mb-4">
                            <FileText size={48} className="text-slate-300" strokeWidth={1} />
                        </div>
                        <p className="text-lg font-black text-slate-700">No {viewMode === 'active' ? 'pending or active' : 'past'} requests</p>
                        <p className="text-sm text-slate-500 font-semibold mt-1 text-center max-w-sm">Tenant leaves and exit passes will appear here once submitted.</p>
                    </div>
                ) : (
                    <div className={`grid gap-4 sm:gap-6 ${layoutView === 'card' ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1 lg:grid-cols-2'}`}>
                        <AnimatePresence mode="popLayout">
                            {filteredLeaves.map((l) => (
                                <motion.div
                                    key={l.id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    whileHover={{ y: -4 }}
                                    transition={{ duration: 0.2 }}
                                    className={`bg-white border flex border-slate-200 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-500/10 transition-all group overflow-hidden relative cursor-pointer
                                        ${layoutView === 'card' ? 'flex-col rounded-[2rem] p-5 sm:p-6' : 'flex-col sm:flex-row items-start sm:items-center justify-between rounded-3xl p-4 sm:p-5'}`}
                                    onClick={() => { setSelectedLeave(l); setAdminRemarks(''); }}
                                >
                                    {/* Left Accent Bar */}
                                    <div className={`absolute top-0 bottom-0 left-0 w-1.5 sm:w-2 transition-colors ${l.status === 'Pending' ? 'bg-amber-400' :
                                        l.status === 'Approved' ? 'bg-emerald-400' :
                                            l.status === 'Verified' ? 'bg-orange-500' :
                                                l.status === 'Rejected' ? 'bg-rose-500' : 'bg-slate-300'
                                        }`}></div>

                                    {layoutView === 'card' ? (
                                        <>
                                            <div className="flex items-start justify-between mb-4 pl-3 sm:pl-4">
                                                <div className="flex-1 min-w-0 pr-3">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <h3 className="font-black text-slate-900 text-lg sm:text-xl group-hover:text-orange-600 transition-colors truncate">{l.tenant_name}</h3>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest truncate">
                                                        <Building size={12} className="text-slate-400" />
                                                        <span className="truncate">{l.hostel_name}</span>
                                                        <span className="opacity-50">•</span>
                                                        {l.room_number !== 'N/A' && <span>Rm {l.room_number}</span>}
                                                    </div>
                                                </div>
                                                <StatusBadge status={l.status} />
                                            </div>

                                            <div className="bg-slate-50/70 rounded-2xl p-4 mb-4 ml-3 sm:ml-4 border border-slate-100 flex-1">
                                                <div className="flex items-center justify-between gap-2 mb-3">
                                                    <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black text-slate-400 uppercase tracking-widest">
                                                        <Calendar size={14} className="text-orange-400" /> Duration
                                                    </span>
                                                    <span className="text-[10px] sm:text-xs font-black text-orange-600 bg-orange-100/50 px-2 py-0.5 rounded-lg border border-orange-200/50">
                                                        {l.leave_type}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <div className="flex-1">
                                                        <p className="text-[10px] text-slate-400 font-bold mb-0.5 uppercase tracking-wider">Leave Out</p>
                                                        <p className="font-extrabold text-slate-800 text-sm sm:text-base">
                                                            {new Date(l.from_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                        </p>
                                                    </div>
                                                    <div className="w-8 h-px bg-slate-300"></div>
                                                    <div className="flex-1 text-right">
                                                        <p className="text-[10px] text-slate-400 font-bold mb-0.5 uppercase tracking-wider">Return By</p>
                                                        <p className="font-extrabold text-slate-800 text-sm sm:text-base">
                                                            {new Date(l.to_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-auto ml-3 sm:ml-4 flex items-center justify-between text-xs">
                                                <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100/80 rounded-xl font-bold text-slate-600 max-w-[60%] border border-slate-200/50">
                                                    <MapPin size={14} className="text-orange-500 shrink-0" />
                                                    <span className="truncate">{l.destination_address || 'Not specified'}</span>
                                                </div>
                                                <button className="text-orange-600 font-extrabold group-hover:text-amber-500 flex items-center gap-1.5 bg-orange-50 group-hover:bg-amber-50 px-3.5 py-2 rounded-xl transition-all border border-orange-100 group-hover:border-amber-200">
                                                    Review <ArrowRight size={14} />
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full pl-3 gap-4">
                                            <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-y-3 gap-x-4 items-center w-full">
                                                <div className="sm:col-span-4">
                                                    <h3 className="font-black text-slate-900 text-lg group-hover:text-orange-600 transition-colors truncate">{l.tenant_name}</h3>
                                                    <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">
                                                        <Building size={12} className="text-slate-400" />
                                                        <span className="truncate">{l.hostel_name}</span>
                                                        <span className="opacity-50 px-0.5">•</span>
                                                        Rm {l.room_number}
                                                    </div>
                                                </div>
                                                <div className="sm:col-span-4 bg-slate-50/50 sm:bg-transparent rounded-xl p-2.5 sm:p-0">
                                                    <p className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
                                                        <Clock size={14} className="text-orange-400" />
                                                        {new Date(l.from_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                        <span className="text-slate-300 mx-1">→</span>
                                                        {new Date(l.to_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                    </p>
                                                    <p className="text-[10px] font-black text-orange-600 mt-1 uppercase tracking-widest">{l.leave_type}</p>
                                                </div>
                                                <div className="sm:col-span-4 bg-slate-50/50 sm:bg-transparent rounded-xl p-2.5 sm:p-0">
                                                    <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5 truncate">
                                                        <MapPin size={14} className="text-slate-400 shrink-0" />
                                                        {l.destination_address || 'Not specified'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex flex-row-reverse sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-0 border-slate-100">
                                                <StatusBadge status={l.status} />
                                                <button className="text-orange-600 font-extrabold flex items-center gap-1 text-xs sm:opacity-0 sm:-translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all bg-orange-50 sm:bg-transparent px-3.5 py-2 sm:p-0 rounded-xl">
                                                    Review <ArrowRight size={14} className="sm:hidden" />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </main>

            {/* Bottom Actions for Mobile Scanning (Floating FAB) */}
            <div className="fixed bottom-20 right-4 sm:hidden z-40">
                <button
                    onClick={() => setIsScannerOpen(true)}
                    className="bg-orange-500 hover:bg-orange-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-[0_8px_20px_rgb(249,115,22,0.4)] transition-transform active:scale-95"
                >
                    <QrCode size={24} />
                </button>
            </div>

            {/* Review Modal - Aavastay Style */}
            <AnimatePresence>
                {selectedLeave && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 perspective-[1000px]">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                            onClick={() => !isUpdating && setSelectedLeave(null)}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20, rotateX: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20, rotateX: -10 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            className="bg-white w-full max-w-xl md:max-w-2xl rounded-3xl shadow-2xl overflow-hidden relative z-10 flex flex-col max-h-[90vh] sm:max-h-[85vh]"
                        >
                            <div className="p-5 sm:p-6 pb-4 border-b border-slate-100 flex items-center justify-between relative z-10">
                                <div className="flex items-center gap-3 w-full pr-8">
                                    <div className={`p-3 rounded-2xl shadow-inner ${selectedLeave.status === 'Pending' ? 'bg-amber-100/50' : 'bg-slate-100'}`}>
                                        <FileText className={selectedLeave.status === 'Pending' ? 'text-amber-500' : 'text-slate-500'} size={24} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h2 className="text-xl font-black text-slate-900 truncate">Application Review</h2>
                                        <p className="text-xs font-black text-slate-500 uppercase tracking-widest mt-0.5">{selectedLeave.leave_type}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => !isUpdating && setSelectedLeave(null)}
                                    className="absolute right-5 top-5 sm:top-6 p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-colors"
                                >
                                    <X size={20} strokeWidth={2.5} />
                                </button>
                            </div>

                            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 custom-scrollbar bg-slate-50/30">
                                {/* Status & Duration Banner */}
                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white p-4 sm:p-5 border border-slate-200/60 shadow-sm rounded-3xl relative overflow-hidden">
                                    <div className={`absolute top-0 left-0 bottom-0 w-2 ${selectedLeave.status === 'Pending' ? 'bg-amber-400' :
                                        selectedLeave.status === 'Approved' ? 'bg-emerald-400' :
                                            selectedLeave.status === 'Verified' ? 'bg-orange-500' :
                                                selectedLeave.status === 'Rejected' ? 'bg-rose-500' : 'bg-slate-300'
                                        }`}></div>

                                    <div className="pl-2">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                                            <Clock size={12} /> Current Status
                                        </p>
                                        <StatusBadge status={selectedLeave.status} />
                                        {selectedLeave.verify_token && (
                                            <p className="mt-3 text-[10px] font-black tracking-widest text-slate-400 uppercase">
                                                Token ID: <span className="text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded ml-1">{selectedLeave.verify_token.split('-')[1]}</span>
                                            </p>
                                        )}
                                    </div>
                                    <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-4 sm:pt-0 sm:pl-5 pr-1">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Sanctioned Duration</p>
                                        <p className="text-base sm:text-lg font-black text-orange-600 tracking-tight leading-none mb-1">
                                            {new Date(selectedLeave.from_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                            <span className="text-orange-300 mx-1.5">→</span>
                                            {new Date(selectedLeave.to_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                        </p>
                                        <p className="text-[10px] font-bold text-slate-500">
                                            (Inclusive of travel days)
                                        </p>
                                    </div>
                                </div>

                                {/* Identity & Sub Details */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2 bg-white border border-slate-200/60 shadow-sm p-5 rounded-3xl">
                                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                                            <User size={16} className="text-slate-500" />
                                        </div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tenant Identity</p>
                                        <p className="font-black text-slate-900 text-lg leading-snug">{selectedLeave.tenant_name}</p>
                                        <div className="bg-slate-50 rounded-xl p-2.5 mt-2 border border-slate-100">
                                            <p className="text-xs font-bold text-slate-600 flex items-center gap-2 mb-1.5">
                                                <Phone size={14} className="text-slate-400" /> {selectedLeave.tenant_mobile}
                                            </p>
                                            <p className="text-xs font-bold text-slate-500 flex items-center gap-2 truncate">
                                                <Building size={14} className="text-slate-400 shrink-0" /> Rm {selectedLeave.room_number} · {selectedLeave.hostel_name}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-2 bg-orange-50 p-5 rounded-3xl border border-orange-100">
                                        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm mb-3">
                                            <MapPin size={16} className="text-orange-500" />
                                        </div>
                                        <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest">Destination Address</p>
                                        <p className="font-extrabold text-slate-800 text-sm leading-snug break-words">
                                            {selectedLeave.destination_address || 'Not specified by tenant'}
                                        </p>

                                        <div className="pt-3 mt-3 border-t border-orange-200/50">
                                            <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-1">Guardian Contact</p>
                                            <p className="text-sm font-black text-slate-800 tracking-wide flex items-center gap-1.5">
                                                {selectedLeave.guardian_contact || 'N/A'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Reason Block */}
                                <div className="bg-white p-5 rounded-3xl border border-slate-200/60 shadow-sm">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                        <FileText size={14} /> Official Reason Provide
                                    </p>
                                    <p className="text-sm font-semibold text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        {selectedLeave.reason || 'No reason specified.'}
                                    </p>
                                </div>

                                {/* Input / Remarks logic */}
                                {selectedLeave.status === 'Pending' && (
                                    <div className="space-y-2.5 pt-2">
                                        <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-1">
                                            Official Remarks (Optional)
                                        </label>
                                        <textarea
                                            className="w-full bg-white border border-slate-200 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all resize-none shadow-sm placeholder:text-slate-400 placeholder:font-normal"
                                            rows="2"
                                            placeholder="Add remarks before taking action..."
                                            value={adminRemarks}
                                            onChange={(e) => setAdminRemarks(e.target.value)}
                                        ></textarea>
                                    </div>
                                )}

                                {/* Existing Remarks */}
                                {selectedLeave.status !== 'Pending' && selectedLeave.reviewer_remark && (
                                    <div className={`p-4 rounded-2xl border ${selectedLeave.status === 'Approved' || selectedLeave.status === 'Verified' ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}>
                                        <p className={`text-[10px] font-black uppercase tracking-widest mb-1.5 ${selectedLeave.status === 'Approved' || selectedLeave.status === 'Verified' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                            Reviewer Remarks
                                        </p>
                                        <p className={`text-sm font-bold ${selectedLeave.status === 'Approved' || selectedLeave.status === 'Verified' ? 'text-emerald-900' : 'text-rose-900'}`}>
                                            {selectedLeave.reviewer_remark}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Action Buttons - Always at bottom */}
                            {selectedLeave.status === 'Pending' && (
                                <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex gap-3 pb-8 sm:pb-5">
                                    <button
                                        className="flex-1 bg-white hover:bg-rose-50 text-rose-600 border-2 border-rose-100 hover:border-rose-200 py-3.5 rounded-2xl font-black text-sm tracking-wide transition-all disabled:opacity-50"
                                        onClick={() => handleUpdateStatus('Rejected')}
                                        disabled={isUpdating}
                                    >
                                        REJECT
                                    </button>
                                    <button
                                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-3.5 rounded-2xl font-black text-sm tracking-wide transition-all shadow-[0_8px_20px_rgb(16,185,129,0.3)] disabled:opacity-50 flex items-center justify-center"
                                        onClick={() => handleUpdateStatus('Approved')}
                                        disabled={isUpdating}
                                    >
                                        {isUpdating ? <Loader2 size={20} className="animate-spin" /> : 'APPROVE'}
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* QR Scanner Tool */}
            <QRScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScan={handleQRScan}
            />

            <Toast
                isOpen={!!toast.message}
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: '', type: 'success' })}
            />
        </div>
    );
}
