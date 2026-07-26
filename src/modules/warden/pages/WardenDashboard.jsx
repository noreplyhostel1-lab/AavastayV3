import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import { Building2, Wallet, Users, AlertCircle, ArrowUpRight, CheckCircle2, AlertTriangle, Plus, QrCode, X, ShieldCheck, ClipboardCheck, Clock, UserCheck, CalendarDays, Bell, DoorOpen, MessageSquare, IndianRupee, Phone, ChevronDown, ChevronUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import QRScannerModal from '../../admin/components/QRScannerModal';
import PenaltyModal from '../components/PenaltyModal';
import AddEnquiryModal from '../../../components/AddEnquiryModal';
import Toast from '../../admin/components/Toast';

export default function WardenDashboard() {
    const { wardenData, hasCashAccess, loading: authLoading } = useWardenAuth();
    const navigate = useNavigate();
    
    const assignedHostels = useMemo(() => wardenData?.hostels || [], [wardenData]);
    const assignedHostelIds = useMemo(() => assignedHostels.map(h => h.id).sort().join(','), [assignedHostels]);
    
    // ─── DASHBOARD DATA STATE ───────────────────────────────────────────────
    const [loadingStats, setLoadingStats] = useState(true);
    const [dashData, setDashData] = useState({
        // Counts (from badge counts + derived)
        pendingLeaves: 0,
        activeLeaves: 0,
        pendingVisitors: 0,
        todayVisitors: 0,
        activeComplaints: 0,
        overdueStudentCount: 0,
        totalOverdueDue: 0,
        activePrebookings: 0,
        arrivingToday: 0,
        arrivingThisWeek: 0,
        pendingEnquiries: 0,
        // Students
        totalStudents: 0,
        // Petty Cash
        totalAllocated: 0,
        totalSpent: 0,
        // Chart data
        attendanceData: [],
        complaintsTrend: [],
    });
    
    // Recent Penalties State
    const [recentPenalties, setRecentPenalties] = useState([]);
    const [loadingPenalties, setLoadingPenalties] = useState(false);

    // Today's Followups State
    const [todayFollowups, setTodayFollowups] = useState([]);
    const [isFollowupsCollapsed, setIsFollowupsCollapsed] = useState(() => {
        try {
            return localStorage.getItem('warden_followups_collapsed') === 'true';
        } catch (e) {
            return false;
        }
    });

    const toggleFollowupsCollapsed = () => {
        setIsFollowupsCollapsed(prev => {
            const next = !prev;
            try {
                localStorage.setItem('warden_followups_collapsed', String(next));
            } catch (e) {}
            return next;
        });
    };

    // Speed Dial / Scanner State
    const [isFabOpen, setIsFabOpen] = useState(false);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [isPenaltyModalOpen, setIsPenaltyModalOpen] = useState(false);
    const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Debounce ref for realtime
    const refetchTimerRef = useRef(null);

    // ─── HANDLE QR SCAN ─────────────────────────────────────────────────────
    const handleDashboardQRScan = async (scannedData) => {
        setIsScannerOpen(false);
        if (!scannedData) return;
        
        setToast({ show: true, message: 'Verifying scanned pass...', type: 'success' });
        try {
            let finalToken = scannedData;
            try {
                const parsed = JSON.parse(scannedData);
                if (parsed.verify_token || parsed.token || parsed.id) {
                    finalToken = parsed.verify_token || parsed.token || parsed.id;
                } else if (typeof parsed === 'string') {
                    finalToken = parsed;
                }
            } catch (e) {
                finalToken = scannedData;
            }

            if (finalToken.startsWith('LVTRK-')) {
                const { data, error } = await supabase.rpc('rpc_warden_scan_leave_qr', { p_token: finalToken });
                if (error) throw error;
                if (!data.success) throw new Error(data.error || 'Verification failed');
                setToast({ show: true, message: data.message || `Leave Pass Verified for ${data.tenant_name}!`, type: 'success' });
            } else {
                const { data, error } = await supabase.rpc('rpc_warden_scan_qr_pass', { p_token: finalToken });
                if (error) throw error;
                if (!data.success) throw new Error(data.error || 'Failed to verify visitor pass.');
                setToast({ show: true, message: data.message || `Entry granted for ${data.visitor_name}`, type: 'success' });
            }
        } catch (err) {
            setToast({ show: true, message: err.message || 'QR Scan Failed', type: 'error' });
        }
    };

    // ─── CORE DATA FETCH ────────────────────────────────────────────────────
    const fetchDashboardData = useCallback(async (showLoader = true) => {
        if (!assignedHostels || assignedHostels.length === 0) {
            setDashData(prev => ({ ...prev, totalStudents: 0, pendingLeaves: 0, activeComplaints: 0, overdueStudentCount: 0 }));
            setLoadingStats(false);
            return;
        }

        if (showLoader) setLoadingStats(true);

        const now = new Date();
        const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const todayStr = now.toISOString().split('T')[0]; // YYYY-MM-DD

        try {
            const [
                badgeResult,
                studentsResult,
                overdueResult,
                leavesResult,
                visitorResult,
                prebookingResult,
                complaintsResult,
                allocResult,
                expenseResult,
                todayFollowupResult,
            ] = await Promise.allSettled([
                supabase.rpc('rpc_get_staff_unread_badge_counts'),                              // 0
                supabase.rpc('rpc_warden_get_active_students'),                                  // 1
                supabase.rpc('rpc_warden_get_live_overdue_records'),                              // 2
                supabase.rpc('rpc_warden_get_leave_requests', { p_view_mode: 'active' }),          // 3
                supabase.rpc('rpc_warden_get_visitor_passes', { p_view_mode: 'active' }),          // 4
                supabase.rpc('rpc_warden_get_pre_bookings'),                                      // 5
                supabase.rpc('rpc_warden_get_complaints', { p_view_mode: 'active' }),              // 6
                supabase.rpc('warden_get_petty_cash_allocations', { p_month_year: currentMonthStr }), // 7
                supabase.rpc('warden_get_petty_cash_expenses', { p_month_year: currentMonthStr }),  // 8
                supabase.rpc('rpc_warden_get_today_followups', {}),                                // 9
            ]);

            // ── Extract data safely ──
            const badges = badgeResult.status === 'fulfilled' && !badgeResult.value.error
                ? (badgeResult.value.data || {}) : {};

            const studentsData = studentsResult.status === 'fulfilled' && !studentsResult.value.error
                ? studentsResult.value.data : null;
            const totalStudents = studentsData?.success
                ? (Array.isArray(studentsData.students) ? studentsData.students.length : 0)
                : 0;

            const overdueArr = overdueResult.status === 'fulfilled' && !overdueResult.value.error
                ? (overdueResult.value.data || []) : [];
            const overdueStudentCount = Array.isArray(overdueArr) ? overdueArr.length : 0;
            const totalOverdueDue = Array.isArray(overdueArr)
                ? overdueArr.reduce((acc, r) => acc + Number(r.totalDue || r.total_due || 0), 0)
                : 0;

            const leavesArr = leavesResult.status === 'fulfilled' && !leavesResult.value.error
                ? (leavesResult.value.data || []) : [];
            const pendingLeaves = leavesArr.filter(l => l.status === 'Pending').length;
            const activeLeaves = leavesArr.filter(l => l.status === 'Approved').length;

            const visitorsArr = visitorResult.status === 'fulfilled' && !visitorResult.value.error
                ? (visitorResult.value.data || []) : [];
            const pendingVisitors = visitorsArr.filter(v => v.status === 'Pending').length;
            const todayVisitors = visitorsArr.filter(v => {
                const vDate = v.visit_date;
                return vDate === todayStr || (vDate && vDate.startsWith && vDate.startsWith(todayStr));
            }).length;

            const prebookingData = prebookingResult.status === 'fulfilled' && !prebookingResult.value.error
                ? prebookingResult.value.data : null;
            const prebookingsArr = prebookingData?.success
                ? (Array.isArray(prebookingData.data) ? prebookingData.data : [])
                : [];
            const activePrebookings = prebookingsArr.filter(pb => pb.status === 'Prebooked');

            const sevenDaysFromNow = new Date(now);
            sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
            const sevenDayStr = sevenDaysFromNow.toISOString().split('T')[0];

            const arrivingToday = activePrebookings.filter(pb => pb.shift_date === todayStr).length;
            const arrivingThisWeek = activePrebookings.filter(pb => pb.shift_date >= todayStr && pb.shift_date <= sevenDayStr).length;

            const complaintsArr = complaintsResult.status === 'fulfilled' && !complaintsResult.value.error
                ? (complaintsResult.value.data || []) : [];
            const activeComplaints = complaintsArr.length; // All "active" tickets (Open + In Progress)

            const allocationsArr = allocResult.status === 'fulfilled' && !allocResult.value.error
                ? (allocResult.value.data || []) : [];
            const assignedIds = new Set(assignedHostels.map(h => h.id));
            const filteredAllocations = allocationsArr.filter(a => assignedIds.has(a.hostel_id));
            const totalAllocated = filteredAllocations.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

            const expensesArr = expenseResult.status === 'fulfilled' && !expenseResult.value.error
                ? (expenseResult.value.data || []) : [];
            const filteredExpenses = expensesArr.filter(e => assignedIds.has(e.hostel_id) && e.status !== 'rejected');
            const totalSpent = filteredExpenses.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

            const followupsData = todayFollowupResult.status === 'fulfilled' && !todayFollowupResult.value.error
                ? todayFollowupResult.value.data : null;
            const followupsArr = followupsData?.success
                ? (Array.isArray(followupsData.data) ? followupsData.data : [])
                : [];
            setTodayFollowups(followupsArr);

            // ── Derive Attendance Pie Chart Data ──
            const accounted = Math.max(0, totalStudents - activeLeaves - overdueStudentCount);
            const attendanceData = [
                { name: 'Accounted', value: accounted, color: '#f97316' },
                { name: 'On Leave', value: activeLeaves, color: '#e2e8f0' },
                { name: 'Overdue/Attention', value: overdueStudentCount, color: '#f43f5e' }
            ].filter(d => d.value > 0);

            // ── Derive Weekly Complaints Trend (last 7 days) ──
            const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const last7 = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(d.getDate() - i);
                last7.push({ dateStr: d.toISOString().split('T')[0], day: dayNames[d.getDay()] });
            }
            const complaintsTrend = last7.map(({ dateStr, day }) => {
                const newCount = complaintsArr.filter(c => c.created_at && c.created_at.startsWith(dateStr)).length;
                return { day, new: newCount, resolved: 0 };
            });

            // If we want resolved counts too, we'd need history mode, but this is a good start
            // The bar chart will show new complaints per day

            setDashData({
                pendingLeaves,
                activeLeaves,
                pendingVisitors,
                todayVisitors,
                activeComplaints,
                overdueStudentCount,
                totalOverdueDue,
                activePrebookings: activePrebookings.length,
                arrivingToday,
                arrivingThisWeek,
                pendingEnquiries: Number(badges.enquiries_pending || 0),
                totalStudents,
                totalAllocated,
                totalSpent,
                attendanceData,
                complaintsTrend,
            });

        } catch (err) {
            console.error('Dashboard fetch error:', err);
        } finally {
            setLoadingStats(false);
        }
    }, [assignedHostels]);

    // ─── FETCH RECENT PENALTIES ─────────────────────────────────────────────
    const fetchRecentPenalties = useCallback(async () => {
        if (!assignedHostels || assignedHostels.length === 0) return;
        setLoadingPenalties(true);
        try {
            const twentyFourHoursAgo = new Date();
            twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
            
            const { data, error } = await supabase
                .from('tenant_penalties')
                .select(`
                    id, amount, reason, status, created_at,
                    tenant_stays ( local_tenant_id )
                `)
                .gte('created_at', twentyFourHoursAgo.toISOString())
                .order('created_at', { ascending: false });
            
            if (!error && data) {
                setRecentPenalties(data);
            }
        } catch (err) {
            console.error('Error loading recent penalties:', err);
        } finally {
            setLoadingPenalties(false);
        }
    }, [assignedHostels]);

    // ─── DEBOUNCED REFETCH FOR REALTIME ─────────────────────────────────────
    const debouncedRefetch = useCallback(() => {
        if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
        refetchTimerRef.current = setTimeout(() => {
            fetchDashboardData(false);
            fetchRecentPenalties();
        }, 2000);
    }, [fetchDashboardData, fetchRecentPenalties]);

    // ─── PRIMARY FETCH ON MOUNT / HOSTEL CHANGE ─────────────────────────────
    useEffect(() => {
        if (!wardenData) return;
        fetchDashboardData(true);
        fetchRecentPenalties();
    }, [assignedHostelIds, fetchDashboardData, fetchRecentPenalties]);

    // ─── REALTIME SUBSCRIPTIONS ─────────────────────────────────────────────
    useEffect(() => {
        if (!wardenData) return;

        const tables = [
            'leave_requests',
            'visitor_passes',
            'student_complaints',
            'pre_bookings',
            'tenant_payments',
            'tenant_penalties',
            'staff_assignments',
            'enquiries',
        ];

        const channels = tables.map((table, i) =>
            supabase
                .channel(`dash_rt_${table}_${Math.random().toString(36).substring(7)}`)
                .on('postgres_changes', { event: '*', schema: 'public', table }, debouncedRefetch)
                .subscribe()
        );

        // Mobile visibility re-fetch
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                fetchDashboardData(false);
                fetchRecentPenalties();
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleVisibility);

        return () => {
            channels.forEach(ch => supabase.removeChannel(ch));
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleVisibility);
            if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
        };
    }, [wardenData, debouncedRefetch, fetchDashboardData, fetchRecentPenalties]);

    // ─── AUTH LOADING STATE ─────────────────────────────────────────────────
    if (authLoading) {
        return (
            <div className="p-8 max-w-7xl mx-auto flex items-center justify-center min-h-[50vh]">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-slate-500 font-semibold text-sm">Loading Warden Command Center...</p>
                </div>
            </div>
        );
    }

    // ─── DERIVED VALUES FOR HERO ────────────────────────────────────────────
    const occupancyPercent = dashData.totalStudents > 0 ? Math.round((dashData.totalStudents - dashData.activeLeaves) / dashData.totalStudents * 100) : 0;

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
            {/* Dynamic Today's Enquiry Follow-ups Attention Section (Collapsible & Mobile Optimized) */}
            {todayFollowups.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-3.5 sm:p-6 shadow-sm relative overflow-hidden transition-all"
                >
                    {/* Collapsible Title Bar */}
                    <div className="flex items-center justify-between gap-2">
                        <div 
                            onClick={toggleFollowupsCollapsed}
                            className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1 select-none"
                        >
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                    <h2 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                                        Today's Enquiry Follow-ups
                                    </h2>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-extrabold text-[9px] sm:text-[10px] uppercase tracking-wider border border-amber-200 dark:border-amber-800 shrink-0">
                                        {todayFollowups.length} Due
                                    </span>
                                </div>
                                <p className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate hidden sm:block">
                                    Prospective leads requiring follow-up call or WhatsApp today
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                onClick={() => navigate('/warden/enquiries')}
                                className="px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-950/70 font-bold text-[11px] sm:text-xs border border-orange-200/60 dark:border-orange-900/60 transition-all flex items-center gap-1 cursor-pointer"
                            >
                                <span className="hidden sm:inline">View All</span> Enquiries <ArrowUpRight size={13} />
                            </button>

                            <button
                                onClick={toggleFollowupsCollapsed}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                title={isFollowupsCollapsed ? "Expand Section" : "Collapse Section"}
                            >
                                {isFollowupsCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                            </button>
                        </div>
                    </div>

                    {/* Enquiry Cards Grid (Collapsible Content) */}
                    <AnimatePresence>
                        {!isFollowupsCollapsed && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2 }}
                                className="mt-3.5 sm:mt-5 pt-3.5 sm:pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 overflow-hidden"
                            >
                                {todayFollowups.slice(0, 6).map((lead) => (
                                    <div 
                                        key={lead.id}
                                        className="bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 sm:p-4 flex flex-col justify-between gap-2.5 hover:border-orange-500 dark:hover:border-orange-500 transition-colors shadow-2xs group"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-2">
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="text-xs sm:text-base font-extrabold sm:font-black text-slate-900 dark:text-white truncate group-hover:text-orange-500 transition-colors">
                                                        {lead.name}
                                                    </h3>
                                                    <p className="text-[10px] sm:text-xs font-bold font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                                                        <Phone size={11} className="text-slate-400 shrink-0" /> {lead.mobile}
                                                    </p>
                                                </div>
                                                <span className={`px-2 py-0.5 text-[8px] sm:text-[10px] font-black uppercase tracking-wider rounded-md sm:rounded-lg shrink-0 ${
                                                    lead.is_overdue 
                                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800' 
                                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                                                }`}>
                                                    {lead.is_overdue ? 'Overdue' : 'Due Today'}
                                                </span>
                                            </div>

                                            <div className="space-y-1 mb-2 text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                <div className="flex items-center gap-1.5 truncate">
                                                    <Building2 size={12} className="text-slate-400 shrink-0" /> {lead.hostel_name}
                                                </div>
                                                <div className="flex items-center gap-1.5 truncate">
                                                    <span className="text-slate-400 font-bold">Source:</span> {lead.source || 'Walk-in'}
                                                </div>
                                            </div>

                                            {lead.notes && (
                                                <div className="p-2 sm:p-2.5 bg-white dark:bg-slate-900/80 rounded-lg sm:rounded-xl border border-slate-200/60 dark:border-slate-800">
                                                    <p className="text-[10px] sm:text-xs font-medium text-slate-600 dark:text-slate-300 italic line-clamp-1">
                                                        "{lead.notes}"
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                        {/* Quick Action Footer */}
                                        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400">
                                                {lead.budget ? `₹${lead.budget}` : ''}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <a
                                                    href={`tel:${lead.mobile}`}
                                                    className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500 hover:text-white font-bold text-[10px] sm:text-xs border border-orange-200 dark:border-orange-900/60 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                                    title="Call Lead"
                                                >
                                                    <Phone size={11} /> Call
                                                </a>
                                                {(() => {
                                                    const wardenName = wardenData?.full_name || 'Warden';
                                                    const hostelName = lead.hostel_name && lead.hostel_name !== 'General Inquiry' ? lead.hostel_name : 'our hostel';
                                                    const studentName = lead.name && lead.name !== 'Unknown Lead' ? lead.name : 'there';
                                                    const cleanMobile = lead.mobile ? lead.mobile.replace(/\D/g, '') : '';
                                                    const formattedMobile = cleanMobile.length === 10 ? `91${cleanMobile}` : cleanMobile;
                                                    
                                                    const messageText = `Hi ${studentName}, I am ${wardenName}, Warden at ${hostelName}. Following up regarding your enquiry for our hostel! Please let me know if you have any questions or when you would like to visit.`;
                                                    const whatsappUrl = `https://wa.me/${formattedMobile}?text=${encodeURIComponent(messageText)}`;

                                                    return (
                                                        <a
                                                            href={whatsappUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white font-bold text-[10px] sm:text-xs border border-emerald-200 dark:border-emerald-900/60 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                                            title="Send Follow-up WhatsApp Message"
                                                        >
                                                            <MessageSquare size={11} /> WhatsApp
                                                        </a>
                                                    );
                                                })()}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            )}

            {/* Premium Aavastay Hero Section */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-10 border-2 border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
                {/* Subtle Background Glows (Aavastay Theme Safe) */}
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-orange-500/10 dark:bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-slate-500/5 dark:bg-slate-500/10 rounded-full blur-3xl pointer-events-none"></div>
                
                <div className="relative z-10 space-y-4 sm:space-y-5">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-bold text-[10px] sm:text-xs uppercase tracking-wider border border-orange-200 dark:border-orange-900/60">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-600"></span>
                            </span>
                            Active Duty
                        </div>
                        <div className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[10px] sm:text-xs uppercase tracking-wider border border-slate-200 dark:border-slate-700">
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                        </div>
                    </div>
                    
                    <h1 className="text-3xl sm:text-5xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-tight">
                        Warden <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-orange-400">Command Center</span>
                    </h1>
                    
                    <p className="text-slate-500 dark:text-slate-400 font-semibold max-w-xl text-xs sm:text-base leading-relaxed">
                        Welcome back, <span className="text-slate-700 dark:text-slate-200 font-bold">{wardenData?.full_name || 'Warden'}</span>. All operational systems are online for your assigned properties.
                    </p>

                    {/* Assigned Hostels Section */}
                    <div className="space-y-2 relative z-20">
                        <span className="text-[10px] sm:text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Assigned Locations ({assignedHostels.length})</span>
                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                            {assignedHostels.length > 0 ? (
                                assignedHostels.map((hostel) => (
                                    <div 
                                        key={hostel.id} 
                                        onClick={() => navigate(`/warden/hostel/${hostel.id}`)}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[11px] sm:text-xs border border-slate-200 dark:border-slate-700/80 hover:border-orange-500 dark:hover:border-orange-500 hover:bg-orange-50/30 dark:hover:bg-orange-950/10 cursor-pointer transition-all duration-200 active:scale-95"
                                    >
                                        <Building2 className="w-3.5 h-3.5 text-orange-500" />
                                        {hostel.name}
                                    </div>
                                ))
                            ) : (
                                <span className="text-xs sm:text-sm font-semibold text-slate-400">No properties assigned</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right side Analytics */}
                <div className="relative z-10 w-full lg:w-auto flex flex-col gap-3 sm:gap-4">
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 sm:p-5 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 flex flex-col gap-3 sm:gap-4">
                        <div className="flex items-center justify-between gap-4 sm:gap-12">
                            <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">Total Students</span>
                            <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                                {loadingStats ? '—' : dashData.totalStudents}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 sm:gap-12">
                            <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">Currently On Leave</span>
                            <span className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400">
                                {loadingStats ? '—' : dashData.activeLeaves}
                            </span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-1.5 rounded-full transition-all duration-700" style={{ width: `${occupancyPercent}%` }}></div>
                        </div>
                    </div>
                    
                    {/* CRITICAL ALERT: Overdue Students */}
                    <div 
                        onClick={() => navigate('/warden/overdue')}
                        className="bg-rose-50 dark:bg-rose-900/20 p-4 sm:p-5 rounded-2xl border border-rose-200 dark:border-rose-900/50 flex items-center justify-between gap-4 sm:gap-8 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-rose-200 dark:bg-rose-800 flex items-center justify-center shrink-0">
                                <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-rose-600 dark:text-rose-400" />
                            </div>
                            <div>
                                <h3 className="text-rose-700 dark:text-rose-400 font-bold text-xs sm:text-sm">Overdue Students</h3>
                                <p className="text-rose-600/80 dark:text-rose-500/80 text-[10px] sm:text-xs font-semibold">Pending dues follow-up</p>
                            </div>
                        </div>
                        <span className="text-2xl sm:text-3xl font-black text-rose-700 dark:text-rose-400">
                            {loadingStats ? '—' : dashData.overdueStudentCount}
                        </span>
                    </div>
                </div>
            </div>

            {/* 6 Aavastay KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                
                {/* KPI 1: Leaves */}
                <div 
                    onClick={() => navigate('/warden/leaves')}
                    className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Leave Management</span>
                        <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <CalendarDays className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-slate-900 dark:text-white">
                                {loadingStats ? '—' : dashData.pendingLeaves}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">Pending Approvals</p>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold text-slate-700 dark:text-slate-300">
                                {loadingStats ? '—' : dashData.activeLeaves}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Leaves</p>
                        </div>
                    </div>
                </div>

                {/* KPI 2: Visitor Passes */}
                <div 
                    onClick={() => navigate('/warden/visitor-passes')}
                    className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Visitor Passes</span>
                        <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <Users className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-slate-900 dark:text-white">
                                {loadingStats ? '—' : dashData.pendingVisitors}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">Pending Approval</p>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold text-slate-700 dark:text-slate-300">
                                {loadingStats ? '—' : dashData.todayVisitors}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Expected Today</p>
                        </div>
                    </div>
                </div>

                {/* KPI 3: Overdue Students */}
                <div 
                    onClick={() => navigate('/warden/overdue')}
                    className="bg-rose-50 dark:bg-rose-900/10 p-5 sm:p-6 rounded-2xl border-2 border-rose-200 dark:border-rose-900/50 shadow-sm flex flex-col justify-between hover:border-rose-500 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Overdue Students</span>
                        <div className={`w-10 h-10 rounded-xl bg-rose-200 dark:bg-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400 ${dashData.overdueStudentCount > 0 ? 'animate-pulse' : ''}`}>
                            <Clock className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-rose-700 dark:text-rose-400">
                                {loadingStats ? '—' : dashData.overdueStudentCount}
                            </p>
                            <p className="text-xs font-bold text-rose-600/80 dark:text-rose-500/80 mt-1 flex items-center gap-1">
                                {dashData.overdueStudentCount > 0 ? (
                                    <><AlertCircle className="w-3.5 h-3.5" /> Action required</>
                                ) : (
                                    <><CheckCircle2 className="w-3.5 h-3.5" /> All clear</>
                                )}
                            </p>
                        </div>
                        {dashData.totalOverdueDue > 0 && (
                            <div className="text-right">
                                <p className="text-lg font-bold text-rose-700 dark:text-rose-300">₹{dashData.totalOverdueDue.toLocaleString()}</p>
                                <p className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">Total Due</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* KPI 4: Prebooking & Arrivals */}
                <div 
                    onClick={() => navigate('/warden/pre-booking')}
                    className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Prebooking Arrivals</span>
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                            <DoorOpen className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-slate-900 dark:text-white">
                                {loadingStats ? '—' : dashData.activePrebookings}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">Active Bookings</p>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold text-slate-700 dark:text-slate-300">
                                {loadingStats ? '—' : dashData.arrivingThisWeek}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Arriving This Wk</p>
                        </div>
                    </div>
                </div>

                {/* KPI 5: Complaints (Active Tickets) */}
                <div 
                    onClick={() => navigate('/warden/complaints')}
                    className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active Tickets</span>
                        <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <MessageSquare className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <p className="text-3xl font-black text-slate-900 dark:text-white">
                            {loadingStats ? '—' : dashData.activeComplaints}
                        </p>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
                            Open & In Progress
                            <span className="text-orange-600 font-bold">View All →</span>
                        </p>
                    </div>
                </div>

                {/* KPI 6: Petty Cash */}
                <div 
                    onClick={() => navigate('/warden/petty-cash')}
                    className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Petty Cash Budget</span>
                        <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <Wallet className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-slate-900 dark:text-white">
                                {loadingStats ? '—' : `₹${dashData.totalAllocated.toLocaleString()}`}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">Allocated</p>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold text-orange-600 dark:text-orange-400">
                                {loadingStats ? '—' : `₹${dashData.totalSpent.toLocaleString()}`}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Spent</p>
                        </div>
                    </div>
                </div>

            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-w-0">
                
                {/* Attendance Chart */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm min-w-0 w-full overflow-hidden">
                    <h2 className="text-lg font-black text-slate-900 dark:text-white mb-6">Student Overview</h2>
                    {loadingStats || dashData.attendanceData.length === 0 ? (
                        <div className="h-64 flex items-center justify-center">
                            {loadingStats ? (
                                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <p className="text-sm text-slate-400 font-semibold">No student data available yet</p>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="h-64 w-full overflow-hidden">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={dashData.attendanceData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={90}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {dashData.attendanceData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip 
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex flex-wrap justify-center gap-4 mt-4">
                                {dashData.attendanceData.map(entry => (
                                    <div key={entry.name} className="flex items-center gap-2">
                                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></span>
                                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{entry.name} ({entry.value})</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                {/* Complaints Trend Chart */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm min-w-0 w-full overflow-hidden">
                    <h2 className="text-lg font-black text-slate-900 dark:text-white mb-6">Weekly Complaints Trend</h2>
                    {loadingStats ? (
                        <div className="h-64 flex items-center justify-center">
                            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dashData.complaintsTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
                                    <RechartsTooltip 
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="new" name="New Tickets" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            {/* Recently Proposed Penalties (15 min undo window) */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                            Recent Penalties
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-[10px] uppercase tracking-wider whitespace-nowrap shrink-0">Undo Window</span>
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Penalties you proposed in the last 24 hours. You can undo them within 15 minutes of creation.
                        </p>
                    </div>
                </div>

                {loadingPenalties ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : recentPenalties.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                        <AlertTriangle className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-50" />
                        <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">No Recent Penalties</h3>
                        <p className="text-sm text-slate-500 mt-1">You haven't proposed any penalties recently.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {recentPenalties.map((penalty) => {
                            const createdAt = new Date(penalty.created_at);
                            const now = new Date();
                            const diffMinutes = (now - createdAt) / (1000 * 60);
                            const canUndo = diffMinutes <= 15;

                            return (
                                <div key={penalty.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-start justify-between mb-2">
                                            <span className="font-bold text-slate-900 dark:text-white bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded text-xs">
                                                {penalty.tenant_stays?.local_tenant_id || 'Unknown'}
                                            </span>
                                            <span className="font-black text-rose-600 dark:text-rose-400">
                                                ₹{penalty.amount}
                                            </span>
                                        </div>
                                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">{penalty.reason}</p>
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                                penalty.status === 'proposed' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' :
                                                penalty.status === 'approved' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' :
                                                penalty.status === 'rejected' ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300' :
                                                'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400'
                                            }`}>
                                                {penalty.status}
                                            </span>
                                            <span className="text-[10px] text-slate-500 font-medium">
                                                {createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>
                                    {canUndo && penalty.status === 'proposed' && (
                                        <button
                                            onClick={async () => {
                                                if(window.confirm('Are you sure you want to undo this penalty?')) {
                                                    const { data, error } = await supabase.rpc('rpc_warden_delete_penalty', { p_penalty_id: penalty.id });
                                                    if(error) alert(error.message);
                                                    else if(!data.success) alert(data.error);
                                                    else {
                                                        setToast({ show: true, message: 'Penalty undone successfully', type: 'success' });
                                                        setRecentPenalties(prev => prev.filter(p => p.id !== penalty.id));
                                                    }
                                                }
                                            }}
                                            className="mt-4 w-full py-2 bg-slate-200 hover:bg-rose-100 dark:bg-slate-700 dark:hover:bg-rose-900/30 text-slate-700 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
                                        >
                                            <X size={14} />
                                            Undo Penalty
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Floating Action Button (Speed Dial) */}
            <div className="fixed bottom-6 right-6 lg:bottom-10 lg:right-10 z-50 flex flex-col items-end gap-3">
                <AnimatePresence>
                    {isFabOpen && (
                        <>
                            <motion.button
                                initial={{ opacity: 0, y: 15, scale: 0.8 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 15, scale: 0.8 }}
                                transition={{ delay: 0.2, duration: 0.2 }}
                                onClick={() => { setIsFabOpen(false); setIsEnquiryModalOpen(true); }}
                                className="flex items-center gap-3 pr-2 group"
                            >
                                <span className="bg-white px-3 py-1.5 rounded-lg shadow-sm text-xs sm:text-sm font-bold text-slate-700 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    Add Enquiry
                                </span>
                                <div className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-blue-500 hover:bg-blue-50 hover:scale-105 transition-all border border-slate-100">
                                    <Plus size={20} />
                                </div>
                            </motion.button>

                            <motion.button
                                initial={{ opacity: 0, y: 15, scale: 0.8 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 15, scale: 0.8 }}
                                transition={{ delay: 0.1, duration: 0.2 }}
                                onClick={() => { setIsFabOpen(false); setIsPenaltyModalOpen(true); }}
                                className="flex items-center gap-3 pr-2 group"
                            >
                                <span className="bg-white px-3 py-1.5 rounded-lg shadow-sm text-xs sm:text-sm font-bold text-slate-700 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    Add Penalty
                                </span>
                                <div className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-rose-500 hover:bg-rose-50 hover:scale-105 transition-all border border-slate-100">
                                    <AlertTriangle size={20} />
                                </div>
                            </motion.button>
                            
                            <motion.button
                                initial={{ opacity: 0, y: 15, scale: 0.8 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 15, scale: 0.8 }}
                                transition={{ delay: 0, duration: 0.2 }}
                                onClick={() => { setIsFabOpen(false); setIsScannerOpen(true); }}
                                className="flex items-center gap-3 pr-2 group"
                            >
                                <span className="bg-white px-3 py-1.5 rounded-lg shadow-sm text-xs sm:text-sm font-bold text-slate-700 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    Scan QR Code
                                </span>
                                <div className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-orange-500 hover:bg-orange-50 hover:scale-105 transition-all border border-slate-100">
                                    <QrCode size={20} />
                                </div>
                            </motion.button>
                        </>
                    )}
                </AnimatePresence>

                <button
                    onClick={() => setIsFabOpen(!isFabOpen)}
                    className="w-14 h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-full shadow-[0_8px_30px_rgb(234,88,12,0.3)] hover:shadow-[0_8px_30px_rgb(234,88,12,0.4)] flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                >
                    <motion.div animate={{ rotate: isFabOpen ? 45 : 0 }} transition={{ duration: 0.2 }}>
                        <Plus size={26} strokeWidth={2.5} />
                    </motion.div>
                </button>
            </div>

            {/* Modals and Toasts */}
            <QRScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScan={handleDashboardQRScan}
            />

            <AddEnquiryModal
                isOpen={isEnquiryModalOpen}
                onClose={() => setIsEnquiryModalOpen(false)}
                hostels={assignedHostels}
                onSave={() => {
                    setToast({ show: true, message: 'Enquiry added successfully!', type: 'success' });
                    debouncedRefetch();
                }}
            />

            <PenaltyModal 
                isOpen={isPenaltyModalOpen}
                onClose={() => {
                    setIsPenaltyModalOpen(false);
                    setTimeout(() => {
                        fetchRecentPenalties();
                    }, 500);
                }}
            />

            <Toast
                isOpen={!!toast.message}
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ show: false, message: '', type: 'success' })}
            />
        </div>
    );
}
