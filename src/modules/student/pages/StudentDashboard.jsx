import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Banknote, ShieldAlert, ArrowUpRight, Clock, CheckCircle2, Circle, Sparkles, ArrowRight, Megaphone, X, ChevronRight, ChevronLeft, UtensilsCrossed, Coffee, Sun, Sunset, Moon, Wifi, IndianRupee, AlertCircle, Wrench, PlaneTakeoff, Ticket, Headset, User, Camera } from 'lucide-react';
import { useOutletContext, Link } from 'react-router-dom';
import { useProfileCompletion } from '../utils/useProfileCompletion';
import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';
import QrScannerModal from '../components/QrScannerModal';
import Toast from '../../../components/Toast';

const AnnouncementBanner = () => {
    const [announcements, setAnnouncements] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);

    const fetchAnnouncements = async () => {
        try {
            const { data, error } = await supabase.rpc('rpc_get_tenant_announcements');
            if (error && error.code !== '42883') throw error;
            if (data) {
                setAnnouncements(data);
                setCurrentIndex(prev => (prev >= data.length ? Math.max(0, data.length - 1) : prev));
            }
        } catch (err) {
            console.error('Failed fetching announcements', err);
        }
    };

    useEffect(() => {
        fetchAnnouncements();

        const channel = supabase.channel('public:announcements')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
                fetchAnnouncements();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    if (announcements.length === 0) return null;

    const current = announcements[currentIndex] || announcements[0];
    if (!current) return null;

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={current.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-900/50 border-l-[6px] border-l-orange-500 rounded-2xl p-3 sm:p-5 shadow-sm relative overflow-hidden flex flex-col sm:flex-row gap-2 sm:gap-5 group"
            >
                <div className="absolute inset-0 bg-orange-500/5 pointer-events-none" />

                <div className="flex items-start gap-3 w-full sm:w-auto">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-orange-50 dark:bg-orange-500/10 shrink-0 flex items-center justify-center border border-orange-100 dark:border-orange-500/20 relative z-10 mt-1 sm:mt-0">
                        <Megaphone className="w-5 h-5 sm:w-6 sm:h-6 text-orange-500" strokeWidth={2.5} />
                    </div>

                    <div className="flex-1 min-w-0 relative z-10 sm:hidden">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400 bg-orange-100/50 dark:bg-orange-500/10 px-2 py-0.5 rounded-md">
                                <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-[bounce_1s_infinite]"></span>
                                Active
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                                {new Date(current.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                            </span>
                        </div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white leading-snug truncate">{current.title}</h3>
                    </div>
                </div>

                <div className="flex-1 min-w-0 w-full relative z-10 px-1 sm:px-0 mt-1 sm:mt-0">
                    <div className="hidden sm:flex items-center gap-2 mb-1.5">
                        <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-orange-600 bg-orange-50 dark:bg-orange-500/10 px-2 py-0.5 rounded-md border border-orange-100/50 dark:border-orange-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                            Latest Announcement
                        </span>
                        <span className="text-[11px] font-bold text-slate-400">
                            {new Date(current.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                        </span>
                    </div>
                    <h3 className="hidden sm:block text-lg font-black text-slate-900 dark:text-white leading-snug mb-1">{current.title}</h3>
                    <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 line-clamp-3 sm:line-clamp-2 leading-relaxed">{current.content}</p>
                </div>

                {announcements.length > 1 && (
                    <div className="flex items-center shrink-0 self-end sm:self-center bg-white dark:bg-slate-800 p-1 sm:p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm relative z-10 w-full sm:w-auto justify-between sm:justify-start mt-2 sm:mt-0 gap-1">
                        <button
                            onClick={() => setCurrentIndex(prev => (prev === 0 ? announcements.length - 1 : prev - 1))}
                            className="p-1.5 sm:p-2 rounded-lg hover:bg-orange-50 dark:hover:bg-slate-700 active:bg-orange-100 dark:active:bg-slate-600 text-slate-400 hover:text-orange-500 dark:hover:text-white transition-colors w-10 flex justify-center"
                        >
                            <ChevronLeft size={16} strokeWidth={2.5} />
                        </button>
                        <span className="text-[11px] font-black tracking-widest text-slate-400 w-12 text-center">{currentIndex + 1} / {announcements.length}</span>
                        <button
                            onClick={() => setCurrentIndex(prev => (prev === announcements.length - 1 ? 0 : prev + 1))}
                            className="p-1.5 sm:p-2 rounded-lg hover:bg-orange-50 dark:hover:bg-slate-700 active:bg-orange-100 dark:active:bg-slate-600 text-slate-400 hover:text-orange-500 dark:hover:text-white transition-colors w-10 flex justify-center"
                        >
                            <ChevronRight size={16} strokeWidth={2.5} />
                        </button>
                    </div>
                )}
            </motion.div>
        </AnimatePresence>
    );
};

// UI Configs for rendering
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MEALS_CONFIG = [
    { id: 'Breakfast', icon: Coffee, color: 'text-amber-500', bg: 'bg-amber-100', border: 'border-amber-200' },
    { id: 'Lunch', icon: Sun, color: 'text-orange-500', bg: 'bg-orange-100', border: 'border-orange-200' },
    { id: 'Snacks', icon: Sunset, color: 'text-rose-500', bg: 'bg-rose-100', border: 'border-rose-200' },
    { id: 'Dinner', icon: Moon, color: 'text-indigo-500', bg: 'bg-indigo-100', border: 'border-indigo-200' }
];

export default function StudentDashboard() {
    const { tenantData: tenant, isAssigned } = useOutletContext();
    const { completion, loading: compLoading, showTracker } = useProfileCompletion();

    // Data States
    const [menuData, setMenuData] = useState(null);
    const [mealTimings, setMealTimings] = useState(null);
    const [wifiNetworks, setWifiNetworks] = useState([]);
    const [dues, setDues] = useState(null);
    const [activeComplaint, setActiveComplaint] = useState(null);
    const [activeLeave, setActiveLeave] = useState(null);
    
    // Scanner States
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' });

    // Profile Calculation
    const pct = completion?.percentage ?? 0;
    const isComplete = pct === 100;
    const showConfettiTracker = !compLoading && completion && showTracker && !(isComplete && isAssigned);

    // Fetch Menu Logic, Utilities and Payments
    useEffect(() => {
        if (isAssigned) {
            const fetchDashboardData = async () => {
                try {
                    // Fetch Menu
                    const { data: menuResp, error: menuErr } = await supabase.from('hostel_mess_menus').select('*').single();
                    if (!menuErr && menuResp) {
                        setMenuData(menuResp.menu_data);
                        setMealTimings(menuResp.meal_timings);
                    }

                    // Fetch WiFi (cached 30s - heavy RPC in pg_stat_statements)
                    const { data: wifiResp, error: wifiErr } = await cachedRpc('rpc_student_get_wifi_settings', {}, { ttlMs: 30_000 });
                    if (!wifiErr && wifiResp && wifiResp.success && Array.isArray(wifiResp.data)) {
                        setWifiNetworks(wifiResp.data);
                    }

                    // Fetch Active Dues
                    const { data: dueData, error: dueErr } = await supabase.rpc('rpc_get_payment_due');
                    if (!dueErr && dueData) {
                        setDues(dueData);
                    }

                    // Fetch Live Status Trackers
                    // 1. Complaint
                    const { data: complaintsData, error: compErr } = await supabase.rpc('rpc_get_my_complaints');
                    if (!compErr && complaintsData?.length > 0) {
                        const ongoing = complaintsData.find(c => c.status === 'Open' || c.status === 'In Progress');
                        if (ongoing) setActiveComplaint(ongoing);
                    }

                    // 2. Leave
                    const { data: leavesData, error: leaveErr } = await supabase.rpc('rpc_get_my_leaves');
                    if (!leaveErr && leavesData?.length > 0) {
                        const ongoing = leavesData.find(l => l.status === 'Pending' || l.status === 'Approved');
                        if (ongoing) setActiveLeave(ongoing);
                    }

                } catch (err) {
                    console.error('Error fetching dashboard data', err);
                }
            };
            fetchDashboardData();
        }
    }, [isAssigned]);

    const todayStr = DAYS[new Date().getDay()];

    const activeMealInfo = useMemo(() => {
        if (!mealTimings || !menuData) return null;
        const now = new Date();
        const h = now.getHours().toString().padStart(2, '0');
        const m = now.getMinutes().toString().padStart(2, '0');
        const currentTime = `${h}:${m}`;

        for (const config of MEALS_CONFIG) {
            const meal = config.id;
            const t = mealTimings[meal];
            if (t && t.start && t.end && currentTime >= t.start && currentTime <= t.end) {
                return {
                    meal,
                    items: menuData[todayStr]?.[meal] || 'No specific menu set.',
                    start: t.start,
                    end: t.end,
                    config
                };
            }
        }
        return null;
    }, [mealTimings, menuData, todayStr]);

    const isScanningRef = useRef(false);

    const handleScan = async (qrData) => {
        if (isScanningRef.current) return; // Prevent double scanning
        isScanningRef.current = true;

        // INSTANTLY close modal for zero lag UI
        setIsScannerOpen(false);

        try {
            setToast({ isOpen: true, message: 'Processing check-in...', type: 'info', duration: 10000 });
            
            let payload = qrData;
            if (qrData.startsWith('upi://pay')) {
                try {
                    const url = new URL(qrData);
                    const tn = url.searchParams.get('tn');
                    if (tn) {
                        payload = tn;
                    }
                } catch(e) {
                    console.error('Failed to parse UPI QR format', e);
                }
            }

            const { data, error } = await supabase.rpc('qr_checkin_scan', { p_payload: payload });
            
            if (error) {
                setToast({ isOpen: true, message: error.message || 'Server error occurred', type: 'error' });
                return;
            }

            if (data && data.ok) {
                setToast({ isOpen: true, message: data.message, type: 'success' });
            } else {
                setToast({ isOpen: true, message: data?.error || 'Invalid QR Code', type: 'error' });
            }
        } catch (err) {
            console.error('Scan error:', err);
            setToast({ isOpen: true, message: 'An unexpected error occurred while scanning.', type: 'error' });
        } finally {
            // Re-enable scanning after 3 second cooldown
            setTimeout(() => {
                isScanningRef.current = false;
            }, 3000);
        }
    };

    return (
        <>
            <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-500 pb-10">
                {/* Realtime Announcement Banner */}
            <AnnouncementBanner />

            {/* Active Meal Banner (If any meal is currently going on) */}
            {activeMealInfo && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[1.5rem] sm:rounded-[2rem] p-4 sm:p-6 lg:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden"
                >
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-orange-50 to-orange-100/50 dark:from-orange-500/10 dark:to-orange-500/0 rounded-bl-full pointer-events-none" />
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 relative z-10">
                        <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/20 mt-1 sm:mt-0">
                                <UtensilsCrossed className="text-white w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                    <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10 px-2 sm:px-2.5 py-0.5 rounded-md border border-orange-100 dark:border-orange-500/20">
                                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-[bounce_1s_infinite]"></span>
                                        Live
                                    </span>
                                    <span className="text-[10px] sm:text-[11px] font-bold text-slate-400">
                                        {activeMealInfo.start} - {activeMealInfo.end}
                                    </span>
                                </div>
                                <h2 className="text-xl sm:text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-tight mb-0.5 sm:mb-1 truncate">
                                    {activeMealInfo.meal} is serving
                                </h2>
                                <p className="text-[11px] sm:text-sm font-medium text-slate-500 dark:text-slate-400 line-clamp-1">
                                    Head over to the mess to grab your meal.
                                </p>
                            </div>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700/50 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:max-w-md w-full lg:w-auto mt-1 sm:mt-0">
                            <div className="flex items-center gap-1.5 mb-1.5 sm:mb-2">
                                <Coffee size={12} className="text-slate-400" />
                                <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">On The Menu</p>
                            </div>
                            <p className="text-[11px] sm:text-sm font-bold text-slate-700 dark:text-slate-300 leading-relaxed">
                                {activeMealInfo.items}
                            </p>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* Payment Due Critical Banner */}
            {isAssigned && dues?.payment_required && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-[1.5rem] sm:rounded-[2rem] p-6 sm:p-8 shadow-[0_8px_30px_rgb(225,29,72,0.08)] overflow-hidden ring-1 ring-rose-500/10 group"
                >
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-rose-50 to-rose-100/60 dark:from-rose-500/10 dark:to-rose-500/0 rounded-bl-full pointer-events-none group-hover:scale-105 transition-transform duration-500" />

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
                        <div className="flex items-start sm:items-center gap-4">
                            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-800/50 shadow-inner">
                                <AlertCircle className="w-6 h-6" strokeWidth={2.5} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-white dark:bg-rose-900/20 px-2 py-0.5 rounded-md border border-rose-200/60 dark:border-rose-800/50 shadow-sm">
                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                                        Action Required
                                    </span>
                                </div>
                                <h2 className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-tight">
                                    Pending Rent Due
                                </h2>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5 max-w-md">
                                    Please clear your pending dues for this billing cycle to avoid late fees.
                                </p>
                            </div>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto mt-2 sm:mt-0">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Total Amount</p>
                                <div className="flex items-baseline gap-1">
                                    <IndianRupee className="text-slate-600 dark:text-slate-400" size={16} strokeWidth={3} />
                                    <span className="text-3xl font-[1000] text-slate-900 dark:text-white tracking-tighter">
                                        {dues.total_amount?.toLocaleString() || '0'}
                                    </span>
                                </div>
                            </div>
                            <div className="hidden sm:block w-px h-12 bg-slate-200 dark:bg-slate-700" />
                            <Link
                                to="/student/payment"
                                className="w-full sm:w-auto flex justify-center text-center bg-rose-600 hover:bg-rose-700 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-rose-600/20 active:scale-95 transition-all text-sm whitespace-nowrap items-center gap-2"
                            >
                                Pay Now <ArrowRight size={16} />
                            </Link>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* Quick Actions Grid */}
            {isAssigned && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    {[
                        { title: 'Raise Issue', icon: Wrench, to: '/student/complaints', color: 'from-amber-400 to-amber-500', shadow: 'shadow-amber-500/20' },
                        { title: 'Request Leave', icon: PlaneTakeoff, to: '/student/leave', color: 'from-blue-400 to-blue-500', shadow: 'shadow-blue-500/20' },
                        { title: 'Get Pass', icon: Ticket, to: '/student/visitor-pass', color: 'from-emerald-400 to-emerald-500', shadow: 'shadow-emerald-500/20' },
                        { title: 'Help Desk', icon: Headset, to: '#', color: 'from-purple-400 to-purple-500', shadow: 'shadow-purple-500/20' }
                    ].map((action, idx) => (
                        <Link key={idx} to={action.to} className={`relative overflow-hidden rounded-[1.2rem] p-3 sm:p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group flex items-center gap-3 sm:gap-4`}>
                            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br ${action.color} text-white flex items-center justify-center shrink-0 shadow-md ${action.shadow} relative z-10 group-hover:scale-110 transition-transform`}>
                                <action.icon size={18} strokeWidth={2.5} className="sm:w-5 sm:h-5" />
                            </div>
                            <h3 className="font-bold text-slate-800 dark:text-white text-sm sm:text-base tracking-tight relative z-10 leading-tight">{action.title}</h3>
                            <div className="absolute top-1/2 -translate-y-1/2 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                <ArrowRight className="text-slate-300 dark:text-slate-600" size={16} />
                            </div>
                            <div className={`absolute -right-4 top-1/2 -translate-y-1/2 w-16 h-16 bg-gradient-to-br ${action.color} opacity-[0.04] rounded-full group-hover:scale-[2.5] transition-transform duration-500`} />
                        </Link>
                    ))}
                </div>
            )}

            {/* Live Status Trackers */}
            {isAssigned && (activeComplaint || activeLeave) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeComplaint && (
                        <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] p-5 border border-amber-100 dark:border-amber-900/40 shadow-[0_4px_20px_rgb(251,191,36,0.05)] flex items-center gap-4 relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-amber-400"></div>
                            <div className="w-10 h-10 bg-amber-50 dark:bg-amber-900/20 rounded-full flex items-center justify-center text-amber-500 shrink-0">
                                <Wrench size={18} strokeWidth={2.5} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Complaint Status</p>
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{activeComplaint.title}</p>
                            </div>
                            <div className="bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap">
                                {activeComplaint.status}
                            </div>
                        </div>
                    )}

                    {activeLeave && (
                        <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] p-5 border border-blue-100 dark:border-blue-900/40 shadow-[0_4px_20px_rgb(59,130,246,0.05)] flex items-center gap-4 relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-blue-400"></div>
                            <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center text-blue-500 shrink-0">
                                <PlaneTakeoff size={18} strokeWidth={2.5} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Leave Application</p>
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">Until {new Date(activeLeave.end_date).toLocaleDateString('en-GB')}</p>
                            </div>
                            <div className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap">
                                {activeLeave.status}
                            </div>
                        </div>
                    )}
                </div>
            )}



            {/* Profile Completion Tracker */}
            {showConfettiTracker && (
                <>
                    {isComplete ? (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                            className="bg-emerald-500 rounded-[2rem] p-6 sm:p-8 text-white relative overflow-hidden shadow-lg shadow-emerald-500/20"
                        >
                            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
                                <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md shrink-0">
                                    <CheckCircle2 size={28} className="text-white" />
                                </div>
                                <div className="flex-1">
                                    <h2 className="text-2xl font-black mb-1 tracking-tight">You're all set, Master!</h2>
                                    <p className="text-emerald-50 text-sm font-medium">Profile 100% stacked and verified. Simply wait for a warden to assign you a stay.</p>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                            className="bg-slate-900 rounded-[2rem] p-6 sm:p-8 text-white relative overflow-hidden shadow-2xl shadow-slate-900/10"
                        >
                            <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

                            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                                <div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="bg-orange-500/20 border border-orange-500/30 text-orange-400 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest">
                                            Action Required
                                        </span>
                                    </div>
                                    <h2 className="text-2xl sm:text-3xl font-black mb-1 tracking-tight">Your profile is {pct}% loaded.</h2>
                                    <p className="text-slate-400 text-sm max-w-md font-medium">
                                        Looks like we're missing some essential chunks. Fill these in so the admins can properly onboard you.
                                    </p>
                                </div>

                                <div className="shrink-0">
                                    <div className="text-6xl font-[1000] tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-orange-400 to-orange-600">
                                        {pct}<span className="text-4xl opacity-80">%</span>
                                    </div>
                                </div>
                            </div>

                            <div className="relative z-10 mt-8 pt-6 border-t border-slate-700/50">
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Pending Checklist</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-3">
                                    {completion.sections?.map(s => (
                                        <div key={s.key} className={`flex items-start gap-3 transition-opacity ${s.done ? 'opacity-30' : 'opacity-100'}`}>
                                            {s.done ? (
                                                <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                                            ) : (
                                                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0 mt-2 shadow-[0_0_8px_rgba(249,115,22,0.6)]" />
                                            )}
                                            <p className={`text-sm font-bold ${s.done ? 'text-slate-400 line-through' : 'text-slate-200'}`}>
                                                {s.label}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="relative z-10 mt-8">
                                <Link
                                    to="/student/profile"
                                    className="inline-flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3.5 rounded-xl transition-all active:scale-95 shadow-[0_4px_20px_rgb(249,115,22,0.3)] hover:shadow-[0_4px_25px_rgb(249,115,22,0.4)]"
                                >
                                    Fix it now <ArrowRight size={18} />
                                </Link>
                            </div>
                        </motion.div>
                    )}
                </>
            )}

            {/* Unassigned Empty State Dashboard */}
            {!isAssigned && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                    className="mt-6 flex flex-col items-center justify-center text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-8 sm:p-12 lg:p-16 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
                >
                    <div className="w-24 h-24 sm:w-32 sm:h-32 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6 shadow-inner">
                        <Home className="w-10 h-10 sm:w-12 sm:h-12 text-slate-400" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight mb-3">No Hostel Assigned Yet</h2>
                    <p className="text-slate-500 dark:text-slate-400 font-medium max-w-lg mb-8 text-sm sm:text-base leading-relaxed">
                        You currently do not have an active stay assignment. Complete your profile and wait for the management to allocate a room for you. Once assigned, your dashboard will light up with your meal menus, utilities, passes, and more.
                    </p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-3xl">
                        {[
                            { icon: User, title: 'Profile 100%', desc: 'Complete your details' },
                            { icon: Clock, title: 'Wait for Admin', desc: 'Allocation in progress' },
                            { icon: CheckCircle2, title: 'Move In', desc: 'Sign agreement & shift' }
                        ].map((step, i) => (
                            <div key={i} className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 flex flex-col items-center text-center">
                                <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-600 mb-3">
                                    <step.icon size={18} />
                                </div>
                                <h4 className="font-[1000] text-slate-900 dark:text-white text-sm mb-1">{step.title}</h4>
                                <span className="text-xs font-bold text-slate-400">{step.desc}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Network / WiFi Utilities Widget */}
            {isAssigned && wifiNetworks.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[1.5rem] sm:rounded-[2rem] p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden">
                    <div className="flex items-start gap-4 mb-6">
                        <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center shrink-0 border border-blue-100/50 dark:border-blue-800/50">
                            <Wifi className="w-6 h-6" strokeWidth={2.5} />
                        </div>
                        <div>
                            <h2 className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-tight">
                                Campus WiFi
                            </h2>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">Secure network configurations for your device</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {wifiNetworks.map((net, i) => (
                            <div key={i} className="group bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl p-5 hover:border-blue-300 dark:hover:border-blue-500/50 transition-colors">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 font-black text-xs text-slate-600 dark:text-slate-400 px-2.5 py-1 rounded-lg">
                                        NETWORK {i + 1}
                                    </span>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 tracking-widest uppercase mb-1">SSID / Network Name</p>
                                        <div className="font-bold text-slate-900 dark:text-white text-lg truncate">
                                            {net.wifi_name}
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 tracking-widest uppercase mb-1">Password</p>
                                        <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl group-hover:border-blue-200 dark:group-hover:border-blue-500/30 transition-colors">
                                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tracking-wider truncate mr-2">
                                                {net.wifi_password}
                                            </span>
                                            <button
                                                onClick={() => {
                                                    navigator.clipboard.writeText(net.wifi_password);
                                                }}
                                                className="shrink-0 p-2 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors"
                                                title="Copy Password"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            </div>

            {/* Mobile/Tablet QR Scanner Floating Button (Hidden on Desktop) */}
            {isAssigned && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 lg:hidden w-11/12 max-w-sm pointer-events-none flex justify-center">
                    <button 
                        onClick={() => setIsScannerOpen(true)}
                        className="pointer-events-auto flex items-center justify-center gap-2 w-full bg-slate-900 text-white rounded-full py-4 shadow-xl shadow-slate-900/20 active:scale-95 transition-transform"
                    >
                        <div className="bg-orange-500 rounded-full p-1.5 flex items-center justify-center shadow-[0_0_10px_rgba(249,115,22,0.8)] relative">
                            <div className="absolute inset-0 rounded-full animate-ping bg-orange-500 opacity-20"></div>
                            <Camera size={18} className="relative z-10" />
                        </div>
                        <span className="font-bold tracking-wide">Scan Check-in</span>
                    </button>
                </div>
            )}

            {/* Modals and Toasts */}
            <QrScannerModal 
                isOpen={isScannerOpen} 
                onClose={() => setIsScannerOpen(false)} 
                onScan={handleScan} 
            />

            {toast.isOpen && (
                <Toast 
                    isOpen={toast.isOpen}
                    message={toast.message} 
                    type={toast.type} 
                    onClose={() => setToast({ ...toast, isOpen: false })} 
                    duration={toast.duration || 4000}
                />
            )}
        </>
    );
}
