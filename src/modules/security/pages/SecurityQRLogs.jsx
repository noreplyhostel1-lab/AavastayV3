import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, Search, Filter, Download, UserCheck, AlertCircle, ScanFace, X, FileText, CheckCircle2, Clock, Building2, Phone, LogOut, Loader2, ArrowRightLeft, RefreshCw, User, XCircle } from 'lucide-react';
import SecuritySidebar from '../components/SecuritySidebar';
import SecurityNavbar from '../components/SecurityNavbar';
import SecurityBottomNav from '../components/SecurityBottomNav';
import Pagination from '../../../components/Pagination';
import { useSecurityAuth } from '../../../context/SecurityAuthContext';
import { useSecurityQRLogs } from '../hooks/useSecurityQRLogs';
import { supabase } from '@/services/supabase';
import Seo from '../../../seo/Seo';

export default function SecurityQRLogs() {
    const { securityData } = useSecurityAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Filters
    const [selectedDate, setSelectedDate] = useState('');
    const [activeTab, setActiveTab] = useState('live_logs'); // 'live_logs' | 'current_missing'

    // Debounced Search State
    const [searchInput, setSearchInput] = useState('');

    // Custom Hook for QR Logs
    const {
        hostelsList,
        selectedHostel,
        setSelectedHostel, 
        qrLogs: logs,
        loading: hookLoading,
        searchQuery: searchTerm,
        setSearchQuery: setSearchTerm,
        fetchQRLogs
    } = useSecurityQRLogs(securityData, selectedDate);

    // Debounce searchInput -> setSearchTerm
    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchTerm(searchInput);
        }, 300);
        return () => clearTimeout(handler);
    }, [searchInput, setSearchTerm]);

    // Data States
    const [missingStudents, setMissingStudents] = useState([]);
    const [historicalMissing, setHistoricalMissing] = useState([]);
    const [loading, setLoading] = useState(false);
    const [updatingTenantId, setUpdatingTenantId] = useState(null);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 15;

    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
    };

    // Fetch missing students report
    const fetchData = async (silent = false) => {
        if (!selectedHostel) return;
        if (!silent) setLoading(true);
        try {
            if (fetchQRLogs) fetchQRLogs();

            const { data } = await supabase.rpc('rpc_security_get_current_missing', { p_hostel_id: selectedHostel })
                .then(res => res.error ? supabase.rpc('rpc_warden_get_current_missing', { p_hostel_id: selectedHostel }) : res);
            setMissingStudents(data || []);
        } catch (err) {
            console.error('Error fetching missing report:', err);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        fetchData(missingStudents.length > 0);
    }, [selectedHostel, selectedDate]);

    // Realtime & Visibility Subscription
    useEffect(() => {
        if (!selectedHostel) return;

        const channelId = `security_qr_logs_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'student_checkin_logs', filter: `hostel_id=eq.${selectedHostel}` },
                () => {
                    fetchData(true);
                }
            )
            .subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchData(true);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleVisibility);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleVisibility);
        };
    }, [selectedHostel]);

    // Manual Check-In Override Action
    const handleManualCheckIn = async (tenantId, studentName) => {
        if (!window.confirm(`Are you sure you want to manually check in ${studentName || 'this student'}?`)) return;

        setUpdatingTenantId(tenantId);
        try {
            let res = await supabase.rpc('rpc_security_manual_checkin', {
                p_hostel_id: selectedHostel,
                p_tenant_id: tenantId,
                p_reason: 'Security Gate Override'
            });

            if (res.error || !res.data?.success) {
                res = await supabase.rpc('rpc_warden_manual_checkin', {
                    p_hostel_id: selectedHostel,
                    p_tenant_id: tenantId,
                    p_reason: 'Security Gate Override'
                });
            }

            if (res.data && res.data.success) {
                showToast(`${studentName || 'Student'} checked in successfully!`, 'success');
                fetchData(true);
            } else {
                showToast(res.data?.error || "Failed to check in student", 'error');
            }
        } catch (err) {
            console.error("Manual checkin error:", err);
            showToast(err.message || "Failed to check in student", 'error');
        } finally {
            setUpdatingTenantId(null);
        }
    };

    // Transform raw single-event logs or pre-paired RPC logs into structured movement sessions
    const pairedMovementSessions = useMemo(() => {
        if (activeTab !== 'live_logs') return [];
        if (!logs || logs.length === 0) return [];

        // Check if logs returned from RPC are ALREADY pre-paired (contain out_time, in_time, or status)
        const isPrePaired = logs.some(l => 'out_time' in l || 'in_time' in l || 'status' in l);

        if (isPrePaired) {
            return logs.map((l, idx) => ({
                id: l.id || `log_${idx}`,
                tenant_id: l.tenant_id,
                local_tenant_id: l.local_tenant_id || l.tenant_code || '-',
                student_name: l.student_name || l.full_name || l.name || 'N/A',
                room_number: l.room_number || '-',
                out_time: l.out_time || null,
                in_time: l.in_time || l.scan_time || l.created_at || null,
                status: l.status || (l.in_time ? 'Completed' : 'Outside'),
                is_auto_logged: l.is_auto_logged || false
            })).sort((a, b) => {
                const timeA = new Date(a.in_time || a.out_time || 0);
                const timeB = new Date(b.in_time || b.out_time || 0);
                return timeB - timeA;
            });
        }

        // Perform manual pairing for raw un-paired check-in event logs
        const pairedResult = [];
        const openSessions = {};

        const sortedChronological = [...logs].sort((a, b) => new Date(a.scan_time || a.created_at) - new Date(b.scan_time || b.created_at));

        sortedChronological.forEach(log => {
            const tenantKey = log.tenant_id || log.student_name;
            const type = (log.action_type || log.scan_type || '').toUpperCase();

            if (type === 'OUT' || type === 'CHECK_OUT') {
                openSessions[tenantKey] = log;
            } else if (type === 'IN' || type === 'CHECK_IN') {
                const prevOut = openSessions[tenantKey];
                if (prevOut) {
                    pairedResult.push({
                        id: `${prevOut.id}_${log.id}`,
                        tenant_id: tenantKey,
                        local_tenant_id: log.local_tenant_id || prevOut.local_tenant_id,
                        student_name: log.student_name || prevOut.student_name,
                        room_number: log.room_number || prevOut.room_number,
                        out_time: prevOut.scan_time || prevOut.created_at,
                        in_time: log.scan_time || log.created_at,
                        status: 'Completed',
                        is_auto_logged: log.is_auto_logged
                    });
                    delete openSessions[tenantKey];
                } else {
                    pairedResult.push({
                        id: log.id,
                        tenant_id: tenantKey,
                        local_tenant_id: log.local_tenant_id,
                        student_name: log.student_name,
                        room_number: log.room_number,
                        out_time: null,
                        in_time: log.scan_time || log.created_at,
                        status: 'Checked-In',
                        is_auto_logged: log.is_auto_logged
                    });
                }
            } else {
                // Fallback for generic event rows
                pairedResult.push({
                    id: log.id || Math.random().toString(),
                    tenant_id: tenantKey,
                    local_tenant_id: log.local_tenant_id || '-',
                    student_name: log.student_name || log.full_name || 'N/A',
                    room_number: log.room_number || '-',
                    out_time: log.out_time || null,
                    in_time: log.in_time || log.scan_time || log.created_at,
                    status: log.status || 'Completed',
                    is_auto_logged: log.is_auto_logged
                });
            }
        });

        // Remaining open sessions currently outside
        Object.values(openSessions).forEach(log => {
            pairedResult.push({
                id: log.id,
                tenant_id: log.tenant_id,
                local_tenant_id: log.local_tenant_id,
                student_name: log.student_name,
                room_number: log.room_number,
                out_time: log.scan_time || log.created_at,
                in_time: null,
                status: 'Outside',
                is_auto_logged: log.is_auto_logged
            });
        });

        // Sort newest first
        return pairedResult.sort((a, b) => {
            const timeA = new Date(a.in_time || a.out_time || 0);
            const timeB = new Date(b.in_time || b.out_time || 0);
            return timeB - timeA;
        });
    }, [logs, activeTab]);

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedDate, selectedHostel, activeTab]);

    // Filtered Datasets
    const filteredPairedSessions = useMemo(() => {
        return pairedMovementSessions.filter(s => {
            const q = searchTerm.toLowerCase().trim();
            if (!q) return true;
            return (
                (s.student_name && s.student_name.toLowerCase().includes(q)) ||
                (s.local_tenant_id && s.local_tenant_id.toLowerCase().includes(q)) ||
                (s.room_number && s.room_number.toLowerCase().includes(q))
            );
        });
    }, [pairedMovementSessions, searchTerm]);

    const filteredMissing = useMemo(() => {
        return missingStudents.filter(m => {
            const q = searchTerm.toLowerCase().trim();
            if (!q) return true;
            return (
                (m.full_name && m.full_name.toLowerCase().includes(q)) ||
                (m.student_name && m.student_name.toLowerCase().includes(q)) ||
                (m.local_tenant_id && m.local_tenant_id.toLowerCase().includes(q)) ||
                (m.room_number && m.room_number.toLowerCase().includes(q)) ||
                (m.mobile && m.mobile.includes(q))
            );
        });
    }, [missingStudents, searchTerm]);

    const filteredHistorical = useMemo(() => {
        return historicalMissing.filter(h => {
            const q = searchTerm.toLowerCase().trim();
            if (!q) return true;
            return (
                (h.student_name && h.student_name.toLowerCase().includes(q)) ||
                (h.local_tenant_id && h.local_tenant_id.toLowerCase().includes(q)) ||
                (h.room_number && h.room_number.toLowerCase().includes(q))
            );
        });
    }, [historicalMissing, searchTerm]);

    const currentDataset = activeTab === 'live_logs' 
        ? filteredPairedSessions 
        : activeTab === 'current_missing' 
        ? filteredMissing 
        : filteredHistorical;

    const totalPages = Math.ceil(currentDataset.length / itemsPerPage) || 1;
    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return currentDataset.slice(start, start + itemsPerPage);
    }, [currentDataset, currentPage]);

    const formatTime = (isoString) => {
        if (!isoString) return null;
        const d = new Date(isoString);
        if (isNaN(d.getTime())) return null;
        return d.toLocaleString('en-IN', {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true
        });
    };

    const isDataLoading = hookLoading || loading;

    return (
        <>
          <Seo
            title="Security QR Logs"
            description="Monitor and manage student QR code check-in/out logs for hostel security. Track student movements, current missing students, and historical access records."
            canonicalPath="/security/qr-logs"
          />
          <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 font-body selection:bg-orange-100 selection:text-orange-600 flex transition-colors duration-200">
            {/* Toast Notification */}
            <AnimatePresence>
                {toast.show && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className={`fixed top-5 right-5 z-[100000] px-5 py-3 rounded-2xl shadow-xl font-extrabold text-sm flex items-center gap-2 border ${
                            toast.type === 'error' 
                                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300' 
                                : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                        }`}
                    >
                        {toast.type === 'error' ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
                        {toast.message}
                    </motion.div>
                )}
            </AnimatePresence>

            <SecuritySidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            <div className="flex-1 flex flex-col min-w-0 lg:pl-56">
                <SecurityNavbar setSidebarOpen={setSidebarOpen} />

                <main className="flex-1 overflow-y-auto pt-20 pb-32 lg:pb-12 px-4 sm:px-8">
                    <div className="max-w-7xl mx-auto space-y-6">

                        {/* Page Title Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
                                    <QrCode size={28} className="text-orange-600 dark:text-orange-400" /> Student QR Logs
                                </h1>
                            </div>
                        </div>

                        {/* Control Bar: Hostel Selector, Tabs, Date & Full-Width Search */}
                        <div className="bg-white dark:bg-[#121215] rounded-3xl p-4 sm:p-5 border-2 border-slate-200 dark:border-[#27272a] shadow-sm space-y-3">
                            
                            {/* Row 1: Hostel Selector & Tabs & Date Picker */}
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                {/* Hostel Selector */}
                                {hostelsList.length > 1 && (
                                    <div className="w-full md:w-56">
                                        <select
                                            value={selectedHostel}
                                            onChange={(e) => setSelectedHostel(e.target.value)}
                                            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600 cursor-pointer"
                                        >
                                            {hostelsList.map(h => (
                                                <option key={h.hostel_id || h.id} value={h.hostel_id || h.id}>
                                                    {h.hostel_name || h.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {/* Subtabs (2 Buttons) */}
                                <div className="flex items-center gap-2 w-full md:w-auto">
                                    <button
                                        onClick={() => { setActiveTab('live_logs'); setCurrentPage(1); }}
                                        className={`flex-1 md:flex-none px-4 py-2.5 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer ${
                                            activeTab === 'live_logs' ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20' : 'bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                                        }`}
                                    >
                                        Check-In & Out ({pairedMovementSessions.length})
                                    </button>

                                    <button
                                        onClick={() => { setActiveTab('current_missing'); setCurrentPage(1); }}
                                        className={`flex-1 md:flex-none px-4 py-2.5 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer ${
                                            activeTab === 'current_missing' ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20' : 'bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                                        }`}
                                    >
                                        Currently out ({missingStudents.length})
                                    </button>
                                </div>

                                {/* Date Picker */}
                                <div className="w-full md:w-auto flex items-center justify-between md:justify-end gap-2">
                                    <input
                                        type="date"
                                        value={selectedDate}
                                        onChange={(e) => setSelectedDate(e.target.value)}
                                        className="w-full md:w-auto px-3 py-2.5 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-orange-500 cursor-pointer"
                                    />
                                </div>
                            </div>

                            {/* Row 2: Full-Width Search Input with Debounce */}
                            <div className="relative w-full">
                                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder="Search student name, room number, or tenant ID..."
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-orange-500"
                                />
                                {searchInput && (
                                    <button
                                        onClick={() => { setSearchInput(''); setSearchTerm(''); }}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 p-1"
                                    >
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Content Container */}
                        {isDataLoading ? (
                            <div className="py-16 text-center">
                                <Loader2 size={32} className="animate-spin text-orange-600 dark:text-orange-400 mx-auto mb-2" />
                                <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">Logs load ho rahe hain...</p>
                            </div>
                        ) : currentDataset.length === 0 ? (
                            <div className="bg-white dark:bg-[#121215] rounded-3xl p-12 border-2 border-slate-200 dark:border-[#27272a] text-center space-y-3">
                                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-[#18181b] text-slate-400 dark:text-zinc-500 flex items-center justify-center mx-auto">
                                    <QrCode size={28} />
                                </div>
                                <h3 className="text-lg font-black text-slate-800 dark:text-zinc-200">Koi Record Nahi Mila</h3>
                                <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
                                    {activeTab === 'live_logs' 
                                        ? "Is property ke liye filhaal koi QR check-in/out entry nahi mili." 
                                        : "Sabhi active students abhi hostel premises ke andar hain."}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                
                                {/* 📱 MOBILE VIEW: RESPONSIVE CARDS */}
                                <div className="grid grid-cols-1 gap-3 md:hidden">
                                    {paginatedData.map((row, idx) => {
                                        if (activeTab === 'live_logs') {
                                            const isOutside = row.status === 'Outside';
                                            return (
                                                <div key={row.id || idx} className="bg-white dark:bg-[#121215] rounded-2xl p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm space-y-3 relative">
                                                    {/* Card Top Row */}
                                                    <div className="flex items-start justify-between">
                                                        <div>
                                                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-zinc-100">{row.student_name || 'N/A'}</h3>
                                                            <p className="text-[11px] font-mono font-bold text-slate-400 dark:text-zinc-500">ID: {row.local_tenant_id || '-'}</p>
                                                        </div>

                                                        {/* Stacked Vertically */}
                                                        <div className="flex flex-col items-end gap-1 shrink-0">
                                                            {row.room_number && (
                                                                <span className="px-2 py-0.5 bg-slate-100 dark:bg-[#18181b] text-slate-700 dark:text-zinc-300 rounded-md text-[10px] font-mono font-extrabold border border-slate-200 dark:border-[#27272a]">
                                                                    Room {row.room_number}
                                                                </span>
                                                            )}
                                                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                                                                isOutside ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50' : 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                                                            }`}>
                                                                {isOutside ? 'Outside' : 'Completed'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Check-In & Check-Out in SAME Card Row */}
                                                    <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-[#18181b] p-3 rounded-xl text-xs border border-slate-100 dark:border-[#27272a]">
                                                        <div className="space-y-0.5">
                                                            <span className="text-[10px] font-extrabold uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                                                <UserCheck size={12} /> Check-In
                                                            </span>
                                                            <p className="font-mono font-bold text-slate-800 dark:text-zinc-100 text-[11px]">
                                                                {row.in_time ? formatTime(row.in_time) : (
                                                                    <span className="text-rose-600 dark:text-rose-400 italic">Still Outside</span>
                                                                )}
                                                            </p>
                                                        </div>

                                                        <div className="space-y-0.5 border-l border-slate-200 dark:border-[#27272a] pl-2">
                                                            <span className="text-[10px] font-extrabold uppercase text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                                                <LogOut size={12} /> Check-Out
                                                            </span>
                                                            <p className="font-mono font-bold text-slate-800 dark:text-zinc-100 text-[11px]">
                                                                {row.out_time ? formatTime(row.out_time) : 'Direct Entry'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        }

                                        if (activeTab === 'current_missing') {
                                            return (
                                                <div key={row.tenant_id || idx} className="bg-white dark:bg-[#121215] rounded-2xl p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-zinc-100">{row.full_name || row.student_name}</h3>
                                                            <p className="text-[11px] font-mono font-bold text-slate-400 dark:text-zinc-500">ID: {row.local_tenant_id || '-'}</p>
                                                        </div>
                                                        <span className="px-2.5 py-1 bg-slate-100 dark:bg-[#18181b] text-slate-700 dark:text-zinc-300 rounded-lg text-[10px] font-mono font-extrabold border border-slate-200 dark:border-[#27272a]">
                                                            Room {row.room_number || '-'}
                                                        </span>
                                                    </div>

                                                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl text-xs border border-rose-100 dark:border-rose-900/50 flex items-center justify-between">
                                                        <div className="space-y-0.5">
                                                            <span className="text-[10px] font-extrabold text-rose-600 dark:text-rose-400 uppercase flex items-center gap-1">
                                                                <LogOut size={12} /> Last Scanned Out
                                                            </span>
                                                            <p className="font-mono font-bold text-slate-900 dark:text-zinc-100 text-[11px]">
                                                                {formatTime(row.last_scan_time)}
                                                            </p>
                                                        </div>
                                                        {row.mobile && (
                                                            <a href={`tel:${row.mobile}`} className="p-2 bg-white dark:bg-[#09090b] rounded-lg text-slate-700 dark:text-zinc-300 shadow-sm border border-slate-200 dark:border-[#27272a]">
                                                                <Phone size={14} />
                                                            </a>
                                                        )}
                                                    </div>

                                                    <button
                                                        onClick={() => handleManualCheckIn(row.tenant_id, row.full_name || row.student_name)}
                                                        disabled={updatingTenantId === row.tenant_id}
                                                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                                                    >
                                                        {updatingTenantId === row.tenant_id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={15} />}
                                                        Manual Check-In Override
                                                    </button>
                                                </div>
                                            );
                                        }

                                        return null;
                                    })}
                                </div>


                                {/* 💻 DESKTOP VIEW: DATA TABLE */}
                                <div className="hidden md:block bg-white dark:bg-[#121215] rounded-3xl border-2 border-slate-200 dark:border-[#27272a] shadow-sm overflow-hidden">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-slate-50 dark:bg-[#18181b] border-b border-slate-200 dark:border-[#27272a] text-[10px] font-black uppercase text-slate-400 dark:text-zinc-400 tracking-wider">
                                                    <th className="py-3.5 px-4 sm:px-6">Tenant ID</th>
                                                    <th className="py-3.5 px-4 sm:px-6">Student Name</th>
                                                    <th className="py-3.5 px-4 sm:px-6">Room</th>

                                                    {activeTab === 'live_logs' && (
                                                        <>
                                                            <th className="py-3.5 px-4 sm:px-6 text-emerald-600 dark:text-emerald-400 font-bold">Check-In Time</th>
                                                            <th className="py-3.5 px-4 sm:px-6 text-rose-600 dark:text-rose-400 font-bold">Check-Out Time</th>
                                                            <th className="py-3.5 px-4 sm:px-6">Status</th>
                                                        </>
                                                    )}

                                                    {activeTab === 'current_missing' && (
                                                        <>
                                                            <th className="py-3.5 px-4 sm:px-6 text-rose-600 dark:text-rose-400 font-bold">Last Scanned Out</th>
                                                            <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
                                                        </>
                                                    )}
                                                </tr>
                                            </thead>

                                            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-300">
                                                {paginatedData.map((row, idx) => {
                                                    if (activeTab === 'live_logs') {
                                                        const isOutside = row.status === 'Outside';
                                                        return (
                                                            <tr key={row.id || idx} className="hover:bg-slate-50/80 dark:hover:bg-[#18181b]/80 transition-colors">
                                                                <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-slate-900 dark:text-zinc-100">
                                                                    {row.local_tenant_id || '-'}
                                                                </td>
                                                                <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900 dark:text-zinc-100">
                                                                    {row.student_name || 'N/A'}
                                                                </td>
                                                                <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-slate-600 dark:text-zinc-300">
                                                                    {row.room_number || '-'}
                                                                </td>

                                                                {/* Check-In in SAME ROW */}
                                                                <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                                                    {row.in_time ? formatTime(row.in_time) : <span className="text-rose-600 dark:text-rose-400 italic font-semibold">Still Outside</span>}
                                                                </td>

                                                                {/* Check-Out in SAME ROW */}
                                                                <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-rose-700 dark:text-rose-400">
                                                                    {row.out_time ? formatTime(row.out_time) : <span className="text-slate-400 dark:text-zinc-500 font-medium italic">Direct Gate Entry</span>}
                                                                </td>

                                                                <td className="py-3.5 px-4 sm:px-6">
                                                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                                                        isOutside 
                                                                            ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50' 
                                                                            : row.is_auto_logged
                                                                            ? 'bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900/50'
                                                                            : 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                                                                    }`}>
                                                                        {isOutside ? 'OUTSIDE' : row.is_auto_logged ? 'AUTO CHECKED-IN' : 'COMPLETED'}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        );
                                                    }

                                                    if (activeTab === 'current_missing') {
                                                        return (
                                                            <tr key={row.tenant_id || idx} className="hover:bg-slate-50/80 dark:hover:bg-[#18181b]/80 transition-colors">
                                                                <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-slate-900 dark:text-zinc-100">
                                                                    {row.local_tenant_id || '-'}
                                                                </td>
                                                                <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900 dark:text-zinc-100">
                                                                    {row.full_name || row.student_name}
                                                                </td>
                                                                <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-slate-600 dark:text-zinc-300">
                                                                    {row.room_number || '-'}
                                                                </td>
                                                                <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-rose-700 dark:text-rose-400">
                                                                    {formatTime(row.last_scan_time)}
                                                                </td>
                                                                <td className="py-3.5 px-4 sm:px-6 text-right">
                                                                    <button
                                                                        onClick={() => handleManualCheckIn(row.tenant_id, row.full_name || row.student_name)}
                                                                        disabled={updatingTenantId === row.tenant_id}
                                                                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                                                                    >
                                                                        {updatingTenantId === row.tenant_id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={13} />}
                                                                        Manual Check-In
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    }

                                                    return (
                                                        <tr key={row.tenant_id || idx} className="hover:bg-slate-50/80 dark:hover:bg-[#18181b]/80 transition-colors">
                                                            <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-slate-900 dark:text-zinc-100">{row.local_tenant_id || '-'}</td>
                                                            <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900 dark:text-zinc-100">{row.student_name}</td>
                                                            <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-slate-600 dark:text-zinc-300">{row.room_number || '-'}</td>
                                                            <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-slate-700 dark:text-zinc-300">{formatTime(row.scan_time)}</td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Reusable Pagination Component */}
                                <div className="bg-white dark:bg-[#121215] rounded-2xl border-2 border-slate-200 dark:border-[#27272a] shadow-sm mt-4">
                                    <Pagination
                                        currentPage={currentPage}
                                        totalPages={totalPages}
                                        onPageChange={setCurrentPage}
                                        itemsPerPage={itemsPerPage}
                                        totalItems={currentDataset.length}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
            {/* Mobile Bottom Navigation */}
            <SecurityBottomNav />
        </div>
        </>
    );
}
