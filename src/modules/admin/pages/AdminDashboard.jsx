import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { hostelService } from '@/services/hostelService';
import { qrService } from '@/services/qrService';
import { leaveService } from '@/services/leaveService';
import { getDashboardMetrics, getLiveFeed, getActionItems, subscribeToLiveUpdates } from '@/services/dashboardService';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import AddTransactionModal from '../components/AddTransactionModal';
import { addLedgerTransaction } from '@/services/financeService';
import { 
    Activity, Loader2, Users, IndianRupee, Home, 
    AlertCircle, Briefcase, TrendingUp, TrendingDown,
    Calendar, CheckCircle, Clock, FileText, ChevronRight,
    PieChart, BarChart3, Settings, ShieldAlert, Phone,
    Building2, Wrench, Wallet, Zap, Target, RefreshCw, Plus, Timer
} from 'lucide-react';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart as RechartsPieChart, Pie, Cell, AreaChart, Area, LineChart, Line
} from 'recharts';
import HostelManagementTab from '../components/HostelManagementTab';
import FloorManagementTab from '../components/FloorManagementTab';
import RoomManagementTab from '../components/RoomManagementTab';
import RentManagementTab from '../components/RentManagementTab';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import AdminActionFab from '../components/AdminActionFab';
import QRScannerModal from '../components/QRScannerModal';
import GiveAdvanceModal from '../components/GiveAdvanceModal';
import AddEnquiryModal from '../../../components/AddEnquiryModal';
import Toast from '../components/Toast';

// ===================== HELPER FUNCTIONS =====================

/** Format a number as ₹ with Lakhs notation (e.g., 185000 -> "₹1.85L") */
const formatCurrency = (num) => {
    if (num == null || isNaN(num)) return '₹0';
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
    if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
    return `₹${num.toLocaleString('en-IN')}`;
};

/** Format a number with commas (e.g., 55000 -> "₹55,000") */
const formatFullCurrency = (num) => {
    if (num == null || isNaN(num)) return '₹0';
    return `₹${Number(num).toLocaleString('en-IN')}`;
};

/** Get a relative time string from a timestamp */
const getRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    const now = new Date();
    const date = new Date(timestamp);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs} hr ago`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
};

/** Map event types to icons, colors, and backgrounds */
const EVENT_STYLE_MAP = {
    payment: { icon: IndianRupee, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    complaint: { icon: ShieldAlert, color: 'text-rose-600', bg: 'bg-rose-50' },
    leave: { icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
    salary: { icon: Briefcase, color: 'text-purple-600', bg: 'bg-purple-50' },
    expense: { icon: Zap, color: 'text-orange-600', bg: 'bg-orange-50' },
};

/** Map action item urgency to icon and color */
const ACTION_STYLE_MAP = {
    leave: { icon: Clock, color: 'text-orange-600' },
    maint: { icon: Wrench, color: 'text-blue-600' },
    inq: { icon: Users, color: 'text-indigo-600' },
};

/** Skeleton loader for cards */
const SkeletonCard = () => (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm animate-pulse">
        <div className="flex items-start justify-between mb-4">
            <div>
                <div className="h-3 w-24 bg-slate-200 rounded mb-3"></div>
                <div className="h-7 w-20 bg-slate-200 rounded"></div>
            </div>
            <div className="h-10 w-10 bg-slate-100 rounded-xl"></div>
        </div>
        <div className="h-3 w-32 bg-slate-100 rounded mt-4"></div>
    </div>
);

/** Skeleton loader for charts */
const SkeletonChart = ({ className = '' }) => (
    <div className={`bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-pulse ${className}`}>
        <div className="h-4 w-40 bg-slate-200 rounded mb-2"></div>
        <div className="h-3 w-56 bg-slate-100 rounded mb-6"></div>
        <div className="h-[250px] bg-slate-50 rounded-xl"></div>
    </div>
);


// ===================== COMPONENT =====================

export default function AdminDashboard() {
    const navigate = useNavigate();
    const { userName, isAdminBlocked, expiredHostels, logout } = useAdminAuth();

    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState(false);
    const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
    const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
    const [isSubmittingTx, setIsSubmittingTx] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const [activeTab, setActiveTab] = useState('hostels');
    const [hostels, setHostels] = useState([]);

    // --- Dashboard Data State ---
    const [dashboardData, setDashboardData] = useState(null);
    const [liveFeed, setLiveFeed] = useState([]);
    const [actionItemsList, setActionItemsList] = useState([]);
    const [metricsLoading, setMetricsLoading] = useState(true);
    const [metricsError, setMetricsError] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [refreshCountdown, setRefreshCountdown] = useState(120); // 2 minutes in seconds

    // Ref for cleanup
    const realtimeCleanupRef = useRef(null);
    const refreshIntervalRef = useRef(null);
    const countdownIntervalRef = useRef(null);

    const handleQRScan = async (scannedString) => {
        setIsScannerOpen(false);
        try {
            const payload = JSON.parse(scannedString);
            if (payload.leave_id) {
                const data = await leaveService.verifyLeaveQr(payload.leave_id);
                if (data?.success) {
                    setToast({ show: true, message: data.message || 'Leave verified successfully!', type: 'success' });
                } else {
                    setToast({ show: true, message: data.error || 'Leave verification failed.', type: 'error' });
                }
                setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
                return;
            }
            if (payload.pass_id && payload.verify_token) {
                const data = await qrService.verifyVisitorPassQr(payload.pass_id, payload.verify_token);
                if (data?.success) {
                    setToast({ show: true, message: data.message || 'Visitor pass verified!', type: 'success' });
                } else {
                    setToast({ show: true, message: data.error || 'Visitor pass verification failed.', type: 'error' });
                }
                setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
                return;
            }
            throw new Error('Unrecognized QR code format.');
        } catch (err) {
            console.error('QR Scan error:', err);
            setToast({ show: true, message: err.message || 'Invalid or unreadable QR code.', type: 'error' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
        }
    };

    // --- Fetch Dashboard Data ---
    const fetchDashboardData = useCallback(async (isManualRefresh = false) => {
        try {
            if (isManualRefresh) setIsRefreshing(true);
            
            const [metrics, feed, actions] = await Promise.all([
                getDashboardMetrics(isManualRefresh),
                getLiveFeed(),
                getActionItems(),
            ]);
            
            setDashboardData(metrics);
            setLiveFeed(feed || []);
            setActionItemsList(actions || []);
            setMetricsError(null);
        } catch (err) {
            console.error('Dashboard data fetch error:', err);
            setMetricsError(err.message || 'Failed to load dashboard data.');
        } finally {
            setMetricsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    const handleSaveTransaction = async (formData) => {
        const { amount, date, category, type, method, hostelId, description } = formData;
        const cleanAmount = Number(amount);
        if (!cleanAmount || isNaN(cleanAmount) || cleanAmount <= 0) {
            setToast({ show: true, message: 'Enter a valid positive amount.', type: 'error' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
            return;
        }
        if (!date || !category) {
            setToast({ show: true, message: 'Date and Category are required.', type: 'error' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
            return;
        }
        setIsSubmittingTx(true);
        try {
            await addLedgerTransaction({
                p_hostel_id: hostelId === 'all' || !hostelId ? null : hostelId,
                p_type: type,
                p_category: category,
                p_amount: cleanAmount,
                p_description: description ? description.trim() : null,
                p_payment_method: method,
                p_date: new Date(date).toISOString()
            });
            setIsAddExpenseModalOpen(false);
            setToast({ show: true, message: 'Transaction saved successfully!', type: 'success' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
            fetchDashboardData(true); // Refresh dashboard immediately
        } catch (err) {
            console.error('Save transaction error:', err);
            setToast({ show: true, message: err.message || 'Failed to save transaction', type: 'error' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
        } finally {
            setIsSubmittingTx(false);
        }
    };

    useEffect(() => {
        // Session + role are already verified globally by AdminAuthProvider,
        // so re-checking them here is redundant (2 extra round trips per load).

        const fetchHostels = async () => {
            try {
                const structuredData = await hostelService.getAllHostelsData();
                setHostels(structuredData);
                return structuredData;
            } catch (err) {
                console.error("Failed to fetch hostels:", err);
                return [];
            }
        };

        // Load dashboard metrics and the heavy structured hostels payload in
        // parallel instead of chaining them serially.
        fetchDashboardData();
        fetchHostels().then((hostelData) => {
            // Setup realtime subscriptions
            const hostelIds = (hostelData || []).map(h => h.id);
            if (hostelIds.length > 0) {
                realtimeCleanupRef.current = subscribeToLiveUpdates(hostelIds, (type, payload) => {
                    // When a new event arrives via WebSocket, prepend it to the live feed
                    const style = EVENT_STYLE_MAP[type] || EVENT_STYLE_MAP.payment;
                    const newEvent = {
                        id: payload.id,
                        type,
                        title: type === 'payment' ? 'New Payment Received' : type === 'complaint' ? 'New Complaint Filed' : 'New Activity',
                        desc: type === 'payment' ? `Payment of ₹${Number(payload.amount || 0).toLocaleString('en-IN')}` : (payload.title || 'New event'),
                        time: payload.created_at || new Date().toISOString(),
                    };
                    setLiveFeed(prev => [newEvent, ...prev].slice(0, 10));
                    
                    // Optimistically bump KPI counters
                    if (type === 'payment' && payload.amount) {
                        setDashboardData(prev => {
                            if (!prev?.kpi) return prev;
                            return {
                                ...prev,
                                kpi: {
                                    ...prev.kpi,
                                    total_revenue_mtd: (prev.kpi.total_revenue_mtd || 0) + Number(payload.amount),
                                }
                            };
                        });
                    }
                    if (type === 'complaint') {
                        setDashboardData(prev => {
                            if (!prev?.kpi) return prev;
                            return {
                                ...prev,
                                kpi: {
                                    ...prev.kpi,
                                    open_tickets: (prev.kpi.open_tickets || 0) + 1,
                                }
                            };
                        });
                    }
                });
            }
        });

        // Cleanup on unmount
        return () => {
            if (realtimeCleanupRef.current) {
                realtimeCleanupRef.current();
            }
        };
    }, [navigate, fetchDashboardData]);

    // --- Auto-refresh every 2 minutes with persisted countdown ---
    useEffect(() => {
        if (metricsLoading) return;

        const updateTimer = () => {
            const now = Date.now();
            let target = sessionStorage.getItem('dashboard_refresh_target');
            
            if (!target || Number(target) <= now) {
                // If no target or target passed, set a new one 2 mins from now
                target = now + 120000;
                sessionStorage.setItem('dashboard_refresh_target', target);
                // Only auto-fetch if we actually passed the time (not on first load)
                if (Number(target) <= now) {
                    fetchDashboardData(false);
                }
            }

            const remaining = Math.max(0, Math.floor((Number(target) - Date.now()) / 1000));
            setRefreshCountdown(remaining);
            
            if (remaining === 0) {
                // Time's up! Set new target immediately so timer resets
                sessionStorage.setItem('dashboard_refresh_target', Date.now() + 120000);
                // Wait 2.5 seconds before fetching to absolutely guarantee the backend's 2-minute SQL cache has expired
                setTimeout(() => {
                    fetchDashboardData(false);
                }, 2500);
            }
        };

        // Run immediately
        updateTimer();

        // Check every second
        countdownIntervalRef.current = setInterval(updateTimer, 1000);

        return () => {
            clearInterval(countdownIntervalRef.current);
        };
    }, [metricsLoading, fetchDashboardData]);

    const handleAddHostel = async (name, address, lat, lng) => {
        try {
            await hostelService.addHostel(name, address, lat, lng);
            const data = await hostelService.getAllHostelsData();
            setHostels(data);
            return true;
        } catch (error) { throw error; }
    };

    const handleDeleteHostel = async (id) => {
        try {
            await hostelService.deleteHostel(id);
            setHostels((prev) => prev.filter(h => h.id !== id));
        } catch (error) { throw error; }
    };

    const handleAddFloor = async (hostelId, floorName) => { await hostelService.addFloor(hostelId, floorName); };
    const handleDeleteFloor = async (hostelId, floorId) => { await hostelService.deleteFloor(floorId); };
    
    const handleRefresh = async () => {
        try {
            const data = await hostelService.getAllHostelsData();
            setHostels(data);
        } catch (error) { console.error(error); }
    };

    const handleAddRoom = async (hostelId, floorId, number, acType, capacity) => { await hostelService.addRoom(floorId, number, acType, capacity); };
    const handleDeleteRoom = async (hostelId, floorId, roomId) => { await hostelService.deleteRoom(roomId); };
    const handleSetRent = async (hostelId, acType, capacity, amount) => { await hostelService.setRent(hostelId, acType, capacity, amount); await handleRefresh(); };
    const handleDeleteRent = async (hostelId, acType, capacity) => { await hostelService.deleteRent(hostelId, acType, capacity); await handleRefresh(); };
    const handleLogout = () => { logout(); };

    const currentDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // --- Extract data from dashboardData (with safe defaults) ---
    const kpi = dashboardData?.kpi || {};
    const charts = dashboardData?.charts || {};
    
    // Normalize revenue flow data to ensure "name" key exists (fallback to "month" if RPC returns "month" instead of "name")
    const revenueFlowData = (charts.revenue_flow || []).map(d => ({
        ...d,
        name: d.name || d.month || 'Unknown'
    }));
    
    const EXPENSE_COLORS = {
        'Staff Salary': '#f97316',
        'Staff Advance': '#a855f7',
        'Maintenance': '#3b82f6',
        'Utility Bill': '#06b6d4',
        'Petty Cash': '#10b981',
        'Penalty Fee': '#ef4444',
        'Marketing': '#ec4899',
        'Refund': '#f59e0b',
        'default': '#6b7280'
    };
    
    const expenseDistData = (charts.expense_distribution || []).map(d => ({
        ...d,
        color: d.color || EXPENSE_COLORS[d.name] || EXPENSE_COLORS['default']
    }));
    const propOccData = charts.property_occupancy || [];

    // Build sparkline data from revenue_flow (last 6 months income)
    const sparklineRevenue = revenueFlowData.map(d => ({ v: d.income || 0 }));
    const sparklineOccupancy = propOccData.map(d => ({ v: d.total > 0 ? Math.round((d.occupied / d.total) * 100) : 0 }));

    // Build secondary KPI cards from real data
    const SECONDARY_KPI_CARDS = [
        { title: 'Active Tenants', value: String(kpi.active_tenants || 0), icon: Users, iconBg: 'bg-blue-50', iconColor: 'text-blue-600', route: '/admin/tenants' },
        { title: 'Vacant Beds', value: String(kpi.vacant_beds || 0), icon: Home, iconBg: 'bg-slate-100', iconColor: 'text-slate-600', route: '/admin/tenants' },
        { title: 'Total Expenses', value: formatFullCurrency(kpi.total_expenses_mtd), icon: TrendingDown, iconBg: 'bg-rose-50', iconColor: 'text-rose-600', route: '/admin/ledger' },
        { title: 'Outstanding Dues', value: formatFullCurrency(kpi.outstanding_dues), icon: FileText, iconBg: 'bg-orange-50', iconColor: 'text-orange-600', route: '/admin/overdue-payments' },
        { title: 'New Inquiries', value: String(kpi.new_inquiries || 0), icon: Users, iconBg: 'bg-indigo-50', iconColor: 'text-indigo-600', route: '/admin/enquiries' },
        { title: 'Active Staff', value: String(kpi.active_staff || 0), icon: Briefcase, iconBg: 'bg-purple-50', iconColor: 'text-purple-600', route: '/admin/staff' },
        { title: 'Maintenance Cost', value: formatFullCurrency(kpi.maintenance_cost), icon: Wrench, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', route: '/admin/complaints' },
        { title: 'Expiring Agreements', value: String(kpi.expiring_agreements || 0), icon: Timer, iconBg: 'bg-amber-50', iconColor: 'text-amber-600', route: '/admin/rent-agreement' },
    ];

    // Helper for Custom Tooltip
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs font-bold">
                    <p className="mb-2 text-slate-300 border-b border-slate-700 pb-1">{label}</p>
                    {payload.map((p, i) => (
                        <div key={i} className="flex items-center justify-between gap-4 py-0.5">
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color || p.fill }} />
                                <span>{p.name}</span>
                            </div>
                            <span>{p.name.includes('Rate') || p.name.includes('Efficiency') ? `${p.value}%` : `₹${Number(p.value).toLocaleString('en-IN')}`}</span>
                        </div>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="flex min-h-screen bg-[#F8FAFC] font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            <AdminSidebar onLogout={handleLogout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                <AdminNavbar userName={userName} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

                <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-[1400px] mx-auto overflow-x-hidden space-y-6 animate-in fade-in duration-500">
                    
                     {/* ================= SUBSCRIPTION EXPIRY WARNING (PARTIAL) ================= */}
                     {/* Shown when SOME hostels are covered but others have lapsed.
                         The admin still has access, but their tenants/staff on the
                         expired hostels are locked out. Lets the admin see WHICH
                         properties expired + a one-click Renew action. */}
                     {!isAdminBlocked && expiredHostels && expiredHostels.length > 0 && (
                         <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-5 shadow-sm">
                             <div className="flex items-start gap-3.5">
                                 <div className="p-2.5 bg-amber-100 text-amber-600 rounded-full shrink-0">
                                     <AlertCircle size={22} strokeWidth={2.5} />
                                 </div>
                                 <div className="flex-1 min-w-0">
                                     <h2 className="text-lg font-black text-slate-900">
                                         {expiredHostels.length} Property{expiredHostels.length > 1 ? 'ies' : ''} Need Renewal
                                     </h2>
                                     <p className="text-xs font-semibold text-slate-600 mt-0.5 mb-3">
                                         Tenants &amp; staff on these properties cannot log in until renewed.
                                         You can still manage your active properties below.
                                     </p>
                                     <div className="space-y-1.5">
                                         {expiredHostels.map((h) => (
                                             <div key={h.hostel_id} className="flex items-center justify-between bg-white rounded-lg border border-amber-100 px-3 py-2">
                                                 <div className="flex flex-col min-w-0">
                                                     <span className="text-sm font-bold text-slate-900 truncate">{h.name || 'Unnamed Property'}</span>
                                                     {h.end_date ? (
                                                         <span className="text-[10px] font-semibold text-slate-500">
                                                             Expired on {new Date(h.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                         </span>
                                                     ) : (
                                                         <span className="text-[10px] font-semibold text-slate-500">No active subscription</span>
                                                     )}
                                                 </div>
                                                 <button
                                                     onClick={() => navigate('/admin/profile')}
                                                     className="ml-3 shrink-0 px-3.5 py-1.5 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-[11px] font-bold transition-colors"
                                                 >
                                                     Renew Now
                                                 </button>
                                             </div>
                                         ))}
                                     </div>
                                 </div>
                             </div>
                         </div>
                     )}

                    {/* ================= SUSPENSION BANNER ================= */}
                    {isAdminBlocked && (
                        <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row items-center gap-4">
                            <div className="p-3 bg-red-100 text-red-600 rounded-full shrink-0">
                                <ShieldAlert size={32} strokeWidth={2.5} />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-slate-900">Account Blocked Due to Subscription Expired</h2>
                                <p className="text-slate-600 font-medium mt-1">
                                    Your subscription has expired or your account has been temporarily blocked by the System. You can still view this dashboard, but access to all other pages and features has been disabled.To make Everthing Running Smoother Please Renew Your Subscription.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* ================= ATTENTION NEEDED ================= */}
                    {!metricsLoading && dashboardData?.follow_ups?.length > 0 && (
                        <div className="bg-orange-50 border-2 border-orange-200 rounded-2xl p-4 sm:p-5 shadow-sm">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-orange-100 text-orange-600 rounded-xl">
                                    <AlertCircle size={20} strokeWidth={2.5} />
                                </div>
                                <div>
                                    <h2 className="text-base font-black text-slate-900">Attention Needed</h2>
                                    <p className="text-xs font-bold text-slate-600">You have inquiries that require follow-up today or are overdue.</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {dashboardData.follow_ups.map((enq) => (
                                    <div key={enq.id} className="bg-white rounded-xl border border-orange-200 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/admin/enquiries')}>
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="font-bold text-slate-900 truncate pr-2">{enq.name}</h3>
                                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-orange-100 text-orange-700 whitespace-nowrap">
                                                {new Date(enq.follow_up_date) < new Date(new Date().setHours(0,0,0,0)) ? 'Overdue' : 'Today'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-1">
                                            <Phone size={12} /> {enq.mobile}
                                        </div>
                                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">{enq.source}</span>
                                            <span className="text-[11px] font-black text-orange-600 hover:text-orange-700">View Details &rarr;</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ================= HERO & ACTIONS ================= */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
                        <div>
                            <div className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase mb-1">{currentDate}</div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">
                                Executive Overview
                            </h1>
                            <p className="text-sm font-semibold text-slate-500 mt-1 flex items-center gap-2">
                                Real-time performance metrics across all properties.
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-500 rounded-lg text-[11px] font-bold tabular-nums">
                                    <Timer size={11} />
                                    {Math.floor(refreshCountdown / 60)}:{String(refreshCountdown % 60).padStart(2, '0')}
                                </span>
                            </p>
                        </div>
                        {!isAdminBlocked && (
                            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                                <button onClick={() => navigate('/admin/add-tenant')} className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors shadow-sm w-full sm:w-auto">
                                    <Users size={16} />
                                    <span>New Tenant</span>
                                </button>
                                <button onClick={() => setIsAddExpenseModalOpen(true)} className="flex items-center justify-center gap-2 px-4 py-2.5 bg-orange-600 text-white rounded-xl text-sm font-bold hover:bg-orange-500 transition-colors shadow-sm shadow-orange-500/20 w-full sm:w-auto">
                                    <Plus size={16} strokeWidth={3} />
                                    <span>Add Expense</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* ================= ERROR STATE ================= */}
                    {metricsError && (
                        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-2xl text-sm font-semibold flex items-center gap-3">
                            <AlertCircle size={18} />
                            <span>Dashboard data could not be loaded: {metricsError}</span>
                            <button onClick={() => fetchDashboardData(true)} className="ml-auto text-rose-800 font-bold underline">Retry</button>
                        </div>
                    )}


                    {/* ================= BENTO BOX: PRIMARY KPIs ================= */}
                    {metricsLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {[1,2,3,4].map(i => <SkeletonCard key={i} />)}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* KPI 1: Net Revenue (with sparkline) */}
                            <div onClick={() => navigate('/admin/ledger')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:-translate-y-1 transition-transform duration-300 flex flex-col justify-between cursor-pointer">
                                <div className="flex items-start justify-between mb-2">
                                    <div>
                                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1">Net Revenue (MTD)</p>
                                        <h3 className="text-2xl font-[1000] text-slate-900">{formatCurrency(kpi.total_revenue_mtd)}</h3>
                                    </div>
                                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><TrendingUp size={20} strokeWidth={2.5} /></div>
                                </div>
                                <div className="flex items-center justify-between mt-4">
                                    <div className={`text-xs font-bold px-2 py-0.5 rounded-md ${(kpi.revenue_change_pct || 0) >= 0 ? 'text-emerald-600 bg-emerald-50' : 'text-rose-600 bg-rose-50'}`}>
                                        {(kpi.revenue_change_pct || 0) >= 0 ? '+' : ''}{kpi.revenue_change_pct || 0}% vs last month
                                    </div>
                                </div>
                                {sparklineRevenue.length > 1 && (
                                    <div className="h-10 w-full mt-2">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={sparklineRevenue}>
                                                <defs>
                                                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                                    </linearGradient>
                                                </defs>
                                                <Area type="monotone" dataKey="v" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </div>

                            {/* KPI 2: Overall Occupancy (with sparkline) */}
                            <div onClick={() => navigate('/admin/tenants')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:-translate-y-1 transition-transform duration-300 flex flex-col justify-between cursor-pointer">
                                <div className="flex items-start justify-between mb-2">
                                    <div>
                                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Occupancy</p>
                                        <h3 className="text-2xl font-[1000] text-slate-900">{kpi.occupancy_pct || 0}%</h3>
                                    </div>
                                    <div className="p-2 bg-orange-50 text-orange-600 rounded-xl"><Building2 size={20} strokeWidth={2.5} /></div>
                                </div>
                                <div className="flex items-center justify-between mt-4">
                                    <div className="text-xs font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md">{kpi.occupied_beds || 0} / {kpi.total_beds || 0} Beds Filled</div>
                                </div>
                                {sparklineOccupancy.length > 1 && (
                                    <div className="h-10 w-full mt-2">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={sparklineOccupancy}>
                                                <defs>
                                                    <linearGradient id="colorOcc" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.2}/>
                                                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                                                    </linearGradient>
                                                </defs>
                                                <Area type="monotone" dataKey="v" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorOcc)" />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </div>

                            {/* KPI 3: Collection Rate */}
                            <div onClick={() => navigate('/admin/overdue-payments')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:-translate-y-1 transition-transform duration-300 flex flex-col justify-between cursor-pointer">
                                <div className="flex items-start justify-between mb-2">
                                    <div>
                                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1">Collection Rate</p>
                                        <h3 className="text-2xl font-[1000] text-slate-900">{kpi.collection_rate || 0}%</h3>
                                    </div>
                                    <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Target size={20} strokeWidth={2.5} /></div>
                                </div>
                                <div className="flex items-center justify-between mt-4">
                                    <div className={`text-xs font-bold px-2 py-0.5 rounded-md ${(kpi.outstanding_dues || 0) > 0 ? 'text-rose-600 bg-rose-50' : 'text-emerald-600 bg-emerald-50'}`}>
                                        {(kpi.outstanding_dues || 0) > 0 ? `${formatCurrency(kpi.outstanding_dues)} Pending` : 'All Collected!'}
                                    </div>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-2.5 mt-5">
                                    <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-700" style={{ width: `${Math.min(kpi.collection_rate || 0, 100)}%` }}></div>
                                </div>
                            </div>

                            {/* KPI 4: Pending Tickets */}
                            <div onClick={() => navigate('/admin/complaints')} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:-translate-y-1 transition-transform duration-300 flex flex-col justify-between cursor-pointer">
                                <div className="flex items-start justify-between mb-2">
                                    <div>
                                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1">Open Tickets</p>
                                        <h3 className="text-2xl font-[1000] text-slate-900">{kpi.open_tickets || 0}</h3>
                                    </div>
                                    <div className="p-2 bg-rose-50 text-rose-600 rounded-xl"><Wrench size={20} strokeWidth={2.5} /></div>
                                </div>
                                <div className="flex flex-col gap-2 mt-4">
                                    <div className="flex items-center justify-between text-xs font-bold">
                                        <span className="text-slate-500">Critical Priority</span>
                                        <span className="text-rose-600">{kpi.critical_tickets || 0}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ================= SECONDARY KPIs ================= */}
                    {metricsLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {[1,2,3,4].map(i => <SkeletonCard key={i} />)}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {SECONDARY_KPI_CARDS.map((kpiCard, index) => (
                                <div key={index} onClick={() => navigate(kpiCard.route)} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:-translate-y-1 transition-transform duration-300 flex items-center gap-4 cursor-pointer">
                                    <div className={`p-3 rounded-xl ${kpiCard.iconBg} ${kpiCard.iconColor}`}>
                                        <kpiCard.icon size={24} strokeWidth={2} />
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{kpiCard.title}</p>
                                        <h3 className="text-xl font-[1000] text-slate-900 leading-none">{kpiCard.value}</h3>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* ================= BENTO BOX: CHARTS LEVEL 1 ================= */}
                    {metricsLoading ? (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <SkeletonChart className="lg:col-span-2" />
                            <SkeletonChart />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            
                            {/* Cash Flow vs Expenses */}
                            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                                    <div>
                                        <h3 className="text-base font-black text-slate-900">Financial Performance</h3>
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Income vs Expenses (Last 6 Months)</p>
                                    </div>
                                    <div className="flex items-center gap-4 text-xs font-bold">
                                        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-md bg-orange-600"></div>Income</div>
                                        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-md bg-slate-300"></div>Expense</div>
                                    </div>
                                </div>
                                <div className="h-[280px] w-full">
                                    {revenueFlowData.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={revenueFlowData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barGap={6}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} dy={10} />
                                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} tickFormatter={(val) => `₹${val/1000}k`} />
                                                <Tooltip content={<CustomTooltip />} cursor={{fill: '#f8fafc'}} />
                                                <Bar dataKey="income" name="Income" fill="#ea580c" radius={[6, 6, 0, 0]} maxBarSize={32} />
                                                <Bar dataKey="expense" name="Expense" fill="#cbd5e1" radius={[6, 6, 0, 0]} maxBarSize={32} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-slate-400 text-sm font-semibold">No financial data available yet</div>
                                    )}
                                </div>
                            </div>

                            {/* Expense Distribution Donut */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
                                <div className="mb-2">
                                    <h3 className="text-base font-black text-slate-900">Expense Distribution</h3>
                                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Current Month Outflow</p>
                                </div>
                                {expenseDistData.length > 0 ? (
                                    <>
                                        <div className="flex-1 min-h-[220px] w-full relative">
                                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
                                                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total</div>
                                                <div className="text-xl font-black text-slate-900">{formatFullCurrency(kpi.total_expenses_mtd)}</div>
                                            </div>
                                            <div className="relative z-10 w-full h-full">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <RechartsPieChart>
                                                        <Pie data={expenseDistData} cx="50%" cy="50%" innerRadius={70} outerRadius={90} paddingAngle={4} dataKey="value" stroke="none">
                                                            {expenseDistData.map((entry, index) => (
                                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                                            ))}
                                                        </Pie>
                                                        <Tooltip content={<CustomTooltip />} />
                                                    </RechartsPieChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-x-2 gap-y-3 mt-4">
                                            {expenseDistData.map(stat => (
                                                <div key={stat.name} className="flex items-center justify-between">
                                                    <div className="flex items-center gap-1.5">
                                                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: stat.color }} />
                                                        <span className="text-[10px] font-bold text-slate-500 truncate">{stat.name}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex-1 flex items-center justify-center text-slate-400 text-sm font-semibold">No expenses recorded yet</div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ================= BENTO BOX: CHARTS LEVEL 2 & WIDGETS ================= */}
                    {!metricsLoading && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            
                            {/* Property Wise Occupancy */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
                                <div className="mb-6">
                                    <h3 className="text-base font-black text-slate-900">Property Occupancy</h3>
                                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Bed Utilization by Hostel</p>
                                </div>
                                {propOccData.length > 0 ? (
                                    <div className="space-y-5 flex-1 flex flex-col justify-center">
                                        {propOccData.map(prop => (
                                            <div key={prop.name}>
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className="text-xs font-bold text-slate-700 truncate pr-2">{prop.name}</span>
                                                    <span className="text-xs font-black text-slate-900 shrink-0">{prop.occupied}/{prop.total}</span>
                                                </div>
                                                <div className="w-full bg-slate-100 rounded-full h-2">
                                                    <div className="bg-orange-500 h-2 rounded-full transition-all duration-700" style={{ width: `${prop.total > 0 ? (prop.occupied/prop.total)*100 : 0}%` }}></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex-1 flex items-center justify-center text-slate-400 text-sm font-semibold">No hostel data available</div>
                                )}
                            </div>

                            {/* Needs Attention / Action Items (empty placeholder if no data) */}
                            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h3 className="text-base font-black text-slate-900">Needs Attention</h3>
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Prioritized Action Items</p>
                                    </div>
                                </div>
                                {actionItemsList.length > 0 ? (
                                    <div className="space-y-3 flex-1 overflow-y-auto hide-scrollbar">
                                        {actionItemsList.map(item => {
                                            const style = ACTION_STYLE_MAP[item.id] || { icon: AlertCircle, color: 'text-slate-600' };
                                            const IconComp = style.icon;
                                            return (
                                                <div 
                                                    key={item.id} 
                                                    onClick={() => {
                                                        if (item.id === 'leave') navigate('/admin/leaves');
                                                        else if (item.id === 'maint') navigate('/admin/complaints');
                                                        else if (item.id === 'inq') navigate('/admin/enquiries');
                                                    }}
                                                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-slate-300 transition-colors cursor-pointer group bg-slate-50">
                                                    <div className="flex items-start gap-3">
                                                        <div className={`mt-0.5 p-1.5 bg-white rounded-lg shadow-sm ${style.color}`}>
                                                            <IconComp size={16} strokeWidth={2.5} />
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-xs text-slate-900">{item.title}</div>
                                                            <div className="font-semibold text-[10px] text-slate-500">{item.desc}</div>
                                                        </div>
                                                    </div>
                                                    <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-500" />
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
                                        <CheckCircle size={36} className="text-emerald-400 mb-3" />
                                        <p className="text-sm font-bold text-slate-600">All Clear!</p>
                                        <p className="text-xs font-semibold text-slate-400 mt-1">No pending action items right now.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ================= RECENT ACTIVITY LOG ================= */}
                    {!metricsLoading && (
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h3 className="text-base font-black text-slate-900">Live Operations Feed</h3>
                                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">System-wide activity log</p>
                                </div>
                            </div>
                            {liveFeed.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
                                    {liveFeed.map((activity, idx) => {
                                        const style = EVENT_STYLE_MAP[activity.type] || EVENT_STYLE_MAP.payment;
                                        const IconComp = style.icon;
                                        return (
                                            <div key={activity.id || idx} className={`flex items-start gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors ${idx !== liveFeed.length - 1 ? 'border-b border-slate-100 md:border-b-0' : ''}`}>
                                                <div className={`mt-1 p-2 rounded-xl shrink-0 ${style.bg} ${style.color}`}>
                                                    <IconComp size={16} strokeWidth={3} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-2 mb-0.5">
                                                        <h4 className="text-sm font-bold text-slate-900 truncate">{activity.title}</h4>
                                                        <span className="text-[10px] font-bold text-slate-400 shrink-0">{getRelativeTime(activity.time)}</span>
                                                    </div>
                                                    <p className="text-xs font-semibold text-slate-500 truncate">{activity.desc}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center text-center py-10">
                                    <Activity size={36} className="text-slate-300 mb-3" />
                                    <p className="text-sm font-bold text-slate-500">No recent activity</p>
                                    <p className="text-xs font-semibold text-slate-400 mt-1">Activity will appear here as events happen across your properties.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ================= PROPERTY SETUP ================= */}
                    <div className="pt-8 mt-12 border-t-2 border-dashed border-slate-200">
                        <div className="mb-6">
                            <h2 className="text-xl font-black text-slate-900">Property Setup & Configurations</h2>
                            <p className="text-xs font-semibold text-slate-500 mt-1">Manage your physical assets, buildings, rooms, and rent logic here.</p>
                        </div>
                        
                        {!isAdminBlocked && (
                            <div className="flex overflow-x-auto hide-scrollbar gap-2 mb-6 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-full">
                                {['hostels', 'floors', 'rooms', 'rent'].map((tab) => (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveTab(tab)}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all duration-300 capitalize flex-1 ${activeTab === tab
                                            ? 'bg-slate-900 text-white shadow-md'
                                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                            }`}
                                    >
                                        {tab} Setup
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Active Setup Tab Content */}
                        {!isAdminBlocked && (
                            <div className="fade-in">
                                {activeTab === 'hostels' && (
                                    <HostelManagementTab
                                        hostels={hostels}
                                        onAddHostel={handleAddHostel}
                                        onDeleteHostel={handleDeleteHostel}
                                    />
                                )}
                                {activeTab === 'floors' && (
                                    <FloorManagementTab
                                        hostels={hostels}
                                        onAddFloor={handleAddFloor}
                                        onDeleteFloor={handleDeleteFloor}
                                        onRefresh={handleRefresh}
                                    />
                                )}
                                {activeTab === 'rooms' && (
                                    <RoomManagementTab
                                        hostels={hostels}
                                        onAddRoom={handleAddRoom}
                                        onDeleteRoom={handleDeleteRoom}
                                        onRefresh={handleRefresh}
                                    />
                                )}
                                {activeTab === 'rent' && (
                                    <RentManagementTab
                                        hostels={hostels}
                                        onSetRent={handleSetRent}
                                        onDeleteRent={handleDeleteRent}
                                        onEditRent={async () => { }}
                                        onRefresh={handleRefresh}
                                    />
                                )}
                            </div>
                        )}
                    </div>

                </main>
            </div>

            {!isAdminBlocked && (
                <AdminActionFab 
                    onScanClick={() => setIsScannerOpen(true)}
                    onAdvanceClick={() => setIsAdvanceModalOpen(true)}
                    onAddEnquiryClick={() => setIsEnquiryModalOpen(true)}
                />
            )}

            <QRScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScan={handleQRScan}
            />

            <GiveAdvanceModal
                isOpen={isAdvanceModalOpen}
                onClose={() => setIsAdvanceModalOpen(false)}
                onAdvanceGiven={() => {
                    setToast({ show: true, message: 'Advance successfully recorded.', type: 'success' });
                    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
                }}
            />

            <AddTransactionModal 
                isOpen={isAddExpenseModalOpen}
                onClose={() => setIsAddExpenseModalOpen(false)}
                onSave={handleSaveTransaction}
                isSubmitting={isSubmittingTx}
                availableHostels={[{ id: 'all', name: 'All Hostels' }, ...hostels]}
            />

            <AddEnquiryModal
                isOpen={isEnquiryModalOpen}
                onClose={() => setIsEnquiryModalOpen(false)}
                hostels={hostels}
                onSave={() => {
                    setToast({ show: true, message: 'Enquiry successfully recorded!', type: 'success' });
                    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
                }}
            />

            {toast.show && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(prev => ({ ...prev, show: false }))}
                />
            )}
        </div>
    );
}
