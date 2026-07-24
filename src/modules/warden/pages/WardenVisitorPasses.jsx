import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import {
    UserCheck, Clock, CheckCircle2,
    XCircle, X, Search, QrCode, Phone,
    Calendar, Loader2, ArrowRight,
    LayoutGrid, List, MapPin, Building
} from 'lucide-react';
import Toast from '../../admin/components/Toast'; // Assuming toast is globally available or in admin/components
import QRScannerModal from '../../admin/components/QRScannerModal'; // We can share the Admin's QR modal for now

const StatusBadge = ({ status }) => {
    switch (status) {
        case 'Pending':
            return (
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-600 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span> Pending
                </span>
            );
        case 'Approved':
            return (
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">
                    <CheckCircle2 size={12} strokeWidth={3} /> Approved
                </span>
            );
        case 'Rejected':
            return (
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100">
                    <XCircle size={12} strokeWidth={3} /> Rejected
                </span>
            );
        case 'Used':
            return (
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100">
                    <UserCheck size={12} strokeWidth={3} /> Used
                </span>
            );
        case 'Expired':
            return (
                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                    <Clock size={12} strokeWidth={3} /> Expired
                </span>
            );
        default:
            return null;
    }
};

export default function WardenVisitorPasses() {
    const { user, wardenData } = useWardenAuth();

    const [passes, setPasses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // UI State
    const [viewMode, setViewMode] = useState('active'); // active | history
    const [statusFilter, setStatusFilter] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [layoutView, setLayoutView] = useState('card'); // 'card' | 'list'
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Reset status filter when switching modes
    useEffect(() => {
        setStatusFilter('All');
    }, [viewMode]);

    // Modal State
    const [selectedPass, setSelectedPass] = useState(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const fetchPasses = async (silent = false) => {
        // Prevent layout shift if silently refreshing in background
        if (silent !== true) setIsLoading(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_get_visitor_passes', {
                p_view_mode: viewMode
            });
            if (error) throw error;
            const mappedData = (data || []).map(p => {
                let currentStatus = p.status;
                if (currentStatus === 'Pending' || currentStatus === 'Approved') {
                    const endDateTime = new Date(`${p.visit_date}T${p.check_out_time}`);
                    if (endDateTime < new Date()) {
                        currentStatus = 'Expired';
                    }
                }
                return { ...p, status: currentStatus };
            });
            setPasses(mappedData);
        } catch (error) {
            console.error("Fetch passes error:", error);
            setToast({ show: true, message: error.message || "Failed to fetch visitor passes.", type: "error" });
        } finally {
            if (silent !== true) setIsLoading(false);
        }
    };

    useEffect(() => {
        // Only show spinner on initial mount or viewMode switch via the effect
        fetchPasses(passes.length > 0);

        // 🌟 Independent Real-Time Listener designed for Warden
        // Added unique suffix per tab to prevent mobile browser conflicts
        const channelId = `warden_passes_realtime_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'visitor_passes'
            }, () => {
                fetchPasses(true); // Silent background refresh
            }).subscribe();

        // 📱 MOBILE BROWSER POCKET-PULL FIX
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchPasses(true);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        const handleFocus = () => fetchPasses(true);
        window.addEventListener('focus', handleFocus);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
        };
    }, [viewMode, wardenData]); // Note: dependency on wardenData to auto-drop properties when Admin removes access!

    const handleUpdateStatus = async (status) => {
        if (!selectedPass) return;
        setIsUpdating(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_update_visitor_pass', {
                p_pass_id: selectedPass.id,
                p_status: status,
                p_admin_remarks: adminRemarks.trim() || null
            });

            if (error) throw error;
            if (data && !data.success) throw new Error(data.error);

            setToast({ show: true, message: "Status updated successfully!", type: 'success' });
            setSelectedPass(null);
            setAdminRemarks('');
            fetchPasses(true); // Silent reload after updating
        } catch (err) {
            console.error("Update error:", err);
            setToast({ show: true, message: "Failed to update status", type: 'error' });
        } finally {
            setIsUpdating(false);
        }
    };

    const handleScan = async (scannedToken) => {
        setIsScannerOpen(false);
        if (!scannedToken) return;

        setToast({ show: true, message: "Verifying scanner pass...", type: 'success' });
        try {
            // Unpack JSON encoded QR Payload
            let finalToken = scannedToken;
            try {
                const parsed = JSON.parse(scannedToken);
                // Student generating format passes `verify_token: "..."`
                if (parsed.verify_token) {
                    finalToken = parsed.verify_token;
                }
            } catch (e) {
                // If it's just a raw token natively, ignore
                console.log("Raw QR format detected.");
            }

            const { data, error } = await supabase.rpc('rpc_warden_scan_qr_pass', {
                p_token: finalToken
            });
            if (error) throw error;

            if (!data.success) {
                setToast({ show: true, message: data.error || "Failed to verify scan.", type: 'error' });
                return;
            }

            setToast({ show: true, message: data.message || `Entry granted for ${data.visitor_name}`, type: 'success' });
            fetchPasses(true); // Silent reload after scan
        } catch (error) {
            console.error("Scan error:", error);
            setToast({ show: true, message: error.message || "Something went wrong while verifying QR.", type: 'error' });
        }
    };

    const filteredPasses = passes.filter(p => {
        let matchesSearch = true;
        let matchesStatus = true;

        if (searchQuery.trim() !== '') {
            const term = searchQuery.toLowerCase();
            matchesSearch = (
                (p.pass_uid || '').toLowerCase().includes(term) ||
                (p.visitor_name || '').toLowerCase().includes(term) ||
                (p.tenant_name || '').toLowerCase().includes(term) ||
                (p.room_number || '').toLowerCase().includes(term)
            );
        }

        if (statusFilter !== 'All') {
            matchesStatus = p.status === statusFilter;
        }

        return matchesSearch && matchesStatus;
    });

    const pendingCount = passes.filter(p => p.status === 'Pending').length;

    return (
        <div className="w-full animate-in fade-in duration-500 pb-12 mx-auto px-4 md:px-8 mt-6">

            {/* Header Section Matches Screenshot exactly */}
            <div className="bg-white rounded-[1.5rem] sm:rounded-3xl p-5 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 relative overflow-hidden mb-6 mt-6">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="bg-orange-50 p-1.5 rounded-lg text-orange-600">
                            <UserCheck size={16} />
                        </div>
                        <span className="text-xs font-black uppercase tracking-widest text-orange-600">Gate Security</span>
                    </div>
                    <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Visitor Passes</h1>
                    <p className="text-sm font-medium text-slate-500 mt-1">Manage and authorize tenant entry requests securely.</p>
                </div>

                {/* Toggle Buttons */}
                <div className="flex w-full md:w-auto bg-slate-50 p-1.5 rounded-[1.25rem] border border-slate-100 shrink-0 mt-4 md:mt-0">
                    <button
                        onClick={() => setViewMode('active')}
                        className={`flex-1 md:flex-none whitespace-nowrap text-center px-4 py-3 md:px-5 md:py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all ${viewMode === 'active'
                            ? 'bg-white text-orange-600 shadow-sm border border-slate-200/60'
                            : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                            }`}
                    >
                        Pending Activity
                    </button>
                    <button
                        onClick={() => setViewMode('history')}
                        className={`flex-1 md:flex-none whitespace-nowrap text-center px-4 py-3 md:px-5 md:py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all ${viewMode === 'history'
                            ? 'bg-white text-slate-800 shadow-sm border border-slate-200/60'
                            : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                            }`}
                    >
                        History Records
                    </button>
                </div>
            </div>

            {/* Search and Layout Toolbar Matches Screenshot exactly */}
            <div className="flex flex-col md:flex-row gap-4 mb-8">
                <div className="relative flex-1">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search by pass id, visitor name, tenant, or room..."
                        className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-4 text-sm font-semibold text-slate-700 placeholder-slate-400 focus:ring-2 focus:ring-orange-500/20 transition-all shadow-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                <div className="flex items-center gap-1 bg-white border border-slate-100 p-1.5 rounded-[1.25rem] shrink-0 self-end md:self-auto shadow-sm">
                    <button
                        onClick={() => setLayoutView('card')}
                        className={`p-2.5 md:p-3 rounded-xl transition-all ${layoutView === 'card' ? 'bg-slate-100 text-slate-800 shadow-sm border border-slate-200/60' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                    >
                        <LayoutGrid size={18} />
                    </button>
                    <button
                        onClick={() => setLayoutView('list')}
                        className={`p-2.5 md:p-3 rounded-xl transition-all ${layoutView === 'list' ? 'bg-slate-100 text-slate-800 shadow-sm border border-slate-200/60' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                    >
                        <List size={18} />
                    </button>
                </div>
            </div>

            {/* List / Grid Display */}
            {isLoading ? (
                <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                    <Loader2 className="animate-spin mb-4 text-orange-500" size={32} />
                    <p className="text-sm font-medium text-slate-500">Syncing with active assigned properties...</p>
                </div>
            ) : filteredPasses.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-slate-400 bg-white border border-slate-200 border-dashed rounded-[2rem] h-64">
                    <UserCheck size={48} className="mb-4 text-slate-300" strokeWidth={1.5} />
                    <p className="text-base font-bold text-slate-600">No Visitor Passes Found</p>
                    <p className="text-sm text-slate-400 font-medium">Any incoming passes for your assigned hostels will appear here.</p>
                </div>
            ) : (
                <div className={layoutView === 'card' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "flex flex-col gap-4"}>
                    {/* Mapping logic identical to Admin side but tailored for Warden's strict context */}
                    {filteredPasses.map((pass) => (
                        <motion.div
                            key={pass.id}
                            layout
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className={`bg-white border flex border-slate-200 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-500/10 transition-all group overflow-hidden relative cursor-pointer ${layoutView === 'card' ? 'flex-col rounded-[1.5rem] p-5' : 'flex-col sm:flex-row items-start sm:items-center justify-between rounded-2xl p-4 sm:p-5'
                                }`}
                            onClick={() => setSelectedPass(pass)}
                        >
                            {/* Status Strip Indicator */}
                            <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${pass.status === 'Pending' ? 'bg-amber-400' : pass.status === 'Approved' ? 'bg-emerald-400' : pass.status === 'Rejected' ? 'bg-rose-400' : 'bg-slate-400'}`}></div>

                            {layoutView === 'card' ? (
                                <>
                                    <div className="flex justify-between items-start mb-4 ml-2">
                                        <div>
                                            <h3 className="font-extrabold text-slate-900 text-xl group-hover:text-orange-600 transition-colors">{pass.visitor_name}</h3>
                                            <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-bold uppercase mt-1 tracking-wider">
                                                <span className="bg-orange-50 text-orange-600 px-2 py-0.5 rounded-md border border-orange-100">{pass.pass_uid}</span>
                                                <span className="mx-0.5">•</span>
                                                {pass.relation}
                                            </div>
                                        </div>
                                        <StatusBadge status={pass.status} />
                                    </div>

                                    <div className="bg-slate-50/80 rounded-xl p-3.5 grid grid-cols-2 gap-4 mb-4 ml-2 border border-slate-100 group-hover:bg-orange-50/50 group-hover:border-orange-100 transition-colors">
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1"><MapPin size={10} /> Destination</p>
                                            <p className="font-bold text-slate-700 text-sm mt-1 whitespace-nowrap overflow-hidden text-ellipsis leading-tight">
                                                {pass.hostel_name}
                                            </p>
                                            <p className="font-semibold text-slate-500 text-xs leading-tight mt-0.5 max-w-full truncate">{pass.tenant_name}</p>
                                            <p className="font-bold text-orange-600 text-[11px] leading-tight mt-0.5">Room {pass.room_number}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1"><Calendar size={10} /> Visit Schedule</p>
                                            <p className="font-bold text-slate-900 text-sm mt-1 leading-tight whitespace-nowrap">
                                                {pass.visit_date ? new Date(pass.visit_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : "-"}
                                            </p>
                                            <p className="font-bold text-orange-600 text-xs mt-0.5 leading-tight flex items-center gap-1">
                                                <Clock size={12} />
                                                {pass.check_in_time ? pass.check_in_time.substring(0, 5) : "-"} - {pass.check_out_time ? pass.check_out_time.substring(0, 5) : "-"}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-auto ml-2 flex items-center justify-between text-xs">
                                        <div className="font-bold text-slate-500 flex items-center gap-1.5 p-1.5 px-3 bg-slate-100 rounded-lg">
                                            <Phone size={14} className="text-slate-400" /> {pass.visitor_phone}
                                        </div>
                                        <span className="text-orange-500 font-bold group-hover:text-orange-600 flex items-center gap-1 bg-orange-50 px-3 py-1.5 rounded-lg border border-transparent group-hover:border-orange-200 transition-all">
                                            Review <ArrowRight size={14} />
                                        </span>
                                    </div>
                                </>
                            ) : (
                                /* List Layout */
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full ml-3 gap-4">
                                    <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                                        {/* Primary Info */}
                                        <div className="sm:col-span-4">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="font-extrabold text-slate-900 text-lg sm:text-base group-hover:text-orange-600 transition-colors truncate">{pass.visitor_name}</h3>
                                                <span className="bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded-md border border-orange-100 text-[10px] font-bold uppercase tracking-wider">{pass.pass_uid}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-bold uppercase">
                                                <span>{pass.relation}</span>
                                                <span className="mx-0.5">•</span>
                                                <Phone size={12} /> {pass.visitor_phone}
                                            </div>
                                        </div>

                                        {/* Destination Info */}
                                        <div className="sm:col-span-4 bg-slate-50 sm:bg-transparent p-2 sm:p-0 rounded-lg -ml-1 sm:ml-0">
                                            <p className="font-bold text-slate-900 text-sm truncate">{pass.hostel_name}</p>
                                            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1 mt-0.5">
                                                <span className="truncate">{pass.tenant_name}</span>
                                                <span className="text-slate-300">|</span>
                                                <span className="text-orange-600 font-bold whitespace-nowrap">Room {pass.room_number}</span>
                                            </p>
                                        </div>

                                        {/* Timing Info */}
                                        <div className="sm:col-span-4 bg-slate-50 sm:bg-transparent p-2 sm:p-0 rounded-lg -ml-1 sm:ml-0">
                                            <p className="font-bold text-slate-900 text-sm">
                                                {pass.visit_date ? new Date(pass.visit_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : "-"}
                                            </p>
                                            <p className="text-xs font-bold text-slate-500 mt-0.5">
                                                {pass.check_in_time ? pass.check_in_time.substring(0, 5) : "-"} - {pass.check_out_time ? pass.check_out_time.substring(0, 5) : "-"}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Action & Status */}
                                    <div className="flex flex-row-reverse sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 w-full sm:w-auto mt-2 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-0 border-slate-100">
                                        <StatusBadge status={pass.status} />
                                        <button className="text-orange-600 sm:text-orange-500 font-bold flex items-center gap-1 text-xs sm:opacity-0 sm:-translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all bg-orange-50 sm:bg-transparent px-3 py-1.5 sm:p-0 rounded-lg">
                                            Review <ArrowRight size={14} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    ))}
                </div>
            )}

            {/* Status Update Modal */}
            <AnimatePresence>
                {selectedPass && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !isUpdating && setSelectedPass(null)} />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="bg-white mx-2 rounded-3xl w-full max-w-[95vw] sm:max-w-xl md:max-w-2xl shadow-2xl overflow-hidden relative z-10 flex flex-col max-h-[85vh]"
                        >
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h2 className="text-lg font-black text-slate-900">Review Request</h2>
                                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest">{selectedPass.pass_uid}</p>
                                </div>
                                <button
                                    onClick={() => !isUpdating && setSelectedPass(null)}
                                    className="p-2 hover:bg-slate-200 rounded-xl transition-colors shrink-0 disabled:opacity-50"
                                    disabled={isUpdating}
                                >
                                    <X size={20} className="text-slate-500" />
                                </button>
                            </div>

                            <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4 sm:space-y-5">
                                {/* Top: Status and ID details */}
                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-slate-50 p-3 sm:p-4 border border-slate-100 rounded-2xl">
                                    <div>
                                        <p className="text-[10px] sm:text-xs font-bold uppercase text-slate-400 mb-1.5 flex items-center gap-1"><Clock size={12} /> Pass Status</p>
                                        <StatusBadge status={selectedPass.status} />
                                    </div>
                                    <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-4">
                                        <p className="text-[10px] sm:text-xs font-bold uppercase text-slate-400 mb-1">{selectedPass.doc_type}</p>
                                        <p className="text-sm sm:text-base font-black text-slate-800 tracking-wide">{selectedPass.doc_number}</p>
                                    </div>
                                </div>

                                {/* Middle: Visitor & Host Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Visitor Box */}
                                    <div className="space-y-1.5 bg-white border border-slate-100 shadow-sm p-4 rounded-2xl">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1"><UserCheck size={12} /> Visitor Info</p>
                                        <p className="font-extrabold text-slate-900 text-lg">{selectedPass.visitor_name}</p>
                                        <p className="text-sm font-semibold text-slate-600 flex items-center gap-1.5"><Phone size={14} className="text-slate-400" /> {selectedPass.visitor_phone}</p>
                                        <div className="pt-1">
                                            <span className="inline-flex mt-1 bg-orange-100 text-orange-700 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">{selectedPass.relation}</span>
                                        </div>
                                    </div>

                                    {/* Host Box */}
                                    <div className="space-y-1.5 bg-orange-50/70 p-4 rounded-2xl border border-orange-100 shadow-[inset_0_2px_4px_rgba(255,165,0,0.03)]">
                                        <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest flex items-center gap-1"><Building size={12} /> Target Host</p>
                                        <p className="font-black text-slate-900 text-lg leading-tight">{selectedPass.hostel_name || 'N/A'}</p>
                                        <p className="text-sm font-bold text-slate-700 truncate">{selectedPass.tenant_name}</p>
                                        <div className="flex flex-wrap gap-2 pt-1 border-t border-orange-200/50 mt-2">
                                            <span className="px-2 py-0.5 bg-white border border-orange-200 text-orange-700 font-extrabold text-[10px] rounded-md shadow-sm uppercase tracking-wider">Room {selectedPass.room_number}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Third Section: Timing & Purpose Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex items-start gap-3 bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50">
                                        <div className="w-10 h-10 shrink-0 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                                            <Calendar size={18} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">Visit Schedule</p>
                                            <p className="text-sm font-bold text-slate-900 mt-0.5">
                                                {new Date(selectedPass.visit_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                                            </p>
                                            <p className="text-xs font-bold text-blue-600 mt-0.5">
                                                {selectedPass.check_in_time?.substring(0, 5)} - {selectedPass.check_out_time?.substring(0, 5)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col justify-center">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">Purpose of Visit</p>
                                        <p className="text-sm font-medium text-slate-700 leading-snug">{selectedPass.purpose}</p>
                                    </div>
                                </div>

                                {selectedPass.status === 'Approved' && selectedPass.verify_token && (
                                    <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center justify-between">
                                        <div>
                                            <p className="text-xs font-bold text-emerald-600 uppercase">Verification Token</p>
                                            <p className="font-mono text-emerald-900 font-bold select-all mt-1">{selectedPass.verify_token}</p>
                                        </div>
                                        <QrCode className="text-emerald-500" size={32} />
                                    </div>
                                )}

                                {selectedPass.status === 'Pending' && (
                                    <div className="space-y-2 pt-2 border-t border-slate-100">
                                        <label className="text-[11px] font-black text-slate-700 uppercase tracking-wider">Admin Remarks (Optional)</label>
                                        <textarea
                                            className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-shadow resize-none shadow-sm"
                                            rows="2"
                                            placeholder="Enter reason for rejection or approval note..."
                                            value={adminRemarks}
                                            onChange={(e) => setAdminRemarks(e.target.value)}
                                        ></textarea>
                                    </div>
                                )}
                            </div>

                            {selectedPass.status === 'Pending' && (
                                <div className="p-4 border-t border-slate-100 bg-slate-50 flex gap-3">
                                    <button
                                        className="flex-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 py-3 rounded-xl font-bold transition-colors disabled:opacity-50"
                                        onClick={() => handleUpdateStatus('Rejected')}
                                        disabled={isUpdating}
                                    >
                                        Reject
                                    </button>
                                    <button
                                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold transition-colors shadow-lg shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center"
                                        onClick={() => handleUpdateStatus('Approved')}
                                        disabled={isUpdating}
                                    >
                                        {isUpdating ? <Loader2 size={18} className="animate-spin" /> : 'Approve Pass'}
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Floating QR Scanner Button */}
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsScannerOpen(true)}
                className="fixed bottom-24 md:bottom-8 right-6 lg:right-12 bg-slate-900 text-white p-4 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)] md:px-6 md:py-4 transition-all z-50 flex items-center gap-3 group border border-slate-700"
            >
                <QrCode size={24} className="group-hover:text-amber-400 transition-colors" />
                <span className="hidden md:block font-bold">Scan Pass QR</span>
            </motion.button>

            {/* QR Scanner */}
            <QRScannerModal
                isOpen={isScannerOpen}
                onScan={handleScan}
                onClose={() => setIsScannerOpen(false)}
            />

            {toast.show && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast({ show: false, message: '', type: 'success' })}
                />
            )}
        </div>
    );
}
