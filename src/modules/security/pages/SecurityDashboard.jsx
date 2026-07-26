import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Shield, QrCode, UserCheck, Clock, ShieldCheck, AlertCircle, 
    ArrowUpRight, CheckCircle2, Search, Building2, Package, Truck, 
    Smartphone, Check, Loader2, Phone, X, ArrowRight, RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SecuritySidebar from '../components/SecuritySidebar';
import SecurityNavbar from '../components/SecurityNavbar';
import SecurityBottomNav from '../components/SecurityBottomNav';
import { useSecurityAuth } from '../../../context/SecurityAuthContext';
import { useSecurityDashboard } from '../hooks/useSecurityDashboard';

export default function SecurityDashboard() {
    const { securityData } = useSecurityAuth();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Custom Hook for Dashboard Data & Handover Actions
    const {
        hostelsList,
        selectedHostel,
        setSelectedHostel,
        loading,
        pendingParcels,
        todayCollectedCount,
        totalTodayCount,
        visitorPasses,
        handoverModalOpen,
        setHandoverModalOpen,
        selectedParcelForHandover,
        setSelectedParcelForHandover,
        fetchDashboardData,
        handleDeliverParcel
    } = useSecurityDashboard(securityData);

    // Handover Form Input State
    const [handoverMobile, setHandoverMobile] = useState('');
    const [handoverName, setHandoverName] = useState('');
    const [submittingHandover, setSubmittingHandover] = useState(false);

    // Toast Feedback
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
    };

    // Open Handover Modal
    const openHandoverModal = (parcel) => {
        setSelectedParcelForHandover(parcel);
        setHandoverMobile('');
        setHandoverName(parcel.student_name || '');
        setHandoverModalOpen(true);
    };

    // Confirm Handover Action
    const handleConfirmHandover = async (e) => {
        e.preventDefault();
        if (!handoverMobile || handoverMobile.trim().length !== 10) {
            showToast("Kripya 10-digit student mobile number enter karein", "error");
            return;
        }

        setSubmittingHandover(true);
        const collector = handoverName.trim() || selectedParcelForHandover?.student_name;
        const res = await handleDeliverParcel(selectedParcelForHandover.id, collector, handoverMobile.trim());
        setSubmittingHandover(false);

        if (res.ok) {
            showToast(`Parcel successfully handed over to ${collector}!`);
        } else {
            showToast(res.error || "Failed to complete handover", "error");
        }
    };

    // Format helper for timestamps
    const formatTime = (ts) => {
        if (!ts) return '';
        const d = new Date(ts);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const currentHostelName = hostelsList.find(h => (h.hostel_id || h.id) === selectedHostel)?.hostel_name || hostelsList.find(h => (h.hostel_id || h.id) === selectedHostel)?.name || 'Gate Control Station';

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] font-body selection:bg-orange-100 selection:text-orange-600 flex transition-colors duration-200">
            
            {/* Toast Notification */}
            <AnimatePresence>
                {toast.show && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className={`fixed top-5 right-5 z-[100000] px-4 py-3 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 ${
                            toast.type === 'error' ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900/50' : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50'
                        }`}
                    >
                        {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                        {toast.message}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Sidebar */}
            <SecuritySidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 lg:pl-56">
                <SecurityNavbar setSidebarOpen={setSidebarOpen} />

                <main className="flex-1 overflow-y-auto pt-20 pb-32 lg:pb-12 px-4 sm:px-8">
                    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">

                        {/* Welcome Hero Banner */}
                        <div className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border-2 border-slate-200 dark:border-[#27272a] shadow-sm relative flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="relative z-10 space-y-1">
                                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider border border-orange-100 dark:border-orange-900/50">
                                    <Shield size={13} className="text-orange-600 dark:text-orange-400" /> Live Gate Security Station
                                </div>
                                <h1 className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight">
                                    Welcome, {securityData?.full_name || 'Security Officer'}
                                </h1>
                                <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
                                    <Building2 size={14} className="text-slate-400 dark:text-zinc-500" /> Stationed at: <strong className="text-slate-800 dark:text-zinc-200">{currentHostelName}</strong>
                                </p>
                            </div>

                            {/* Hostel Selector Dropdown */}
                            {hostelsList.length > 0 && (
                                <div className="relative z-10">
                                    <select
                                        value={selectedHostel}
                                        onChange={(e) => setSelectedHostel(e.target.value)}
                                        className="w-full sm:w-auto px-3 py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600 cursor-pointer shadow-sm min-w-0"
                                    >
                                        {hostelsList.map(h => (
                                            <option key={h.hostel_id || h.id} value={h.hostel_id || h.id}>
                                                {h.hostel_name || h.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </div>

                        {/* LIVE KPI METRICS GRID (2x2 Mobile Grid, 4 Columns Desktop) */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                            
                            {/* Card 1: Gate Par Parcels (Pending) */}
                            <div 
                                onClick={() => navigate('/security/parcels')}
                                className="bg-white dark:bg-[#121215] rounded-2xl p-3 sm:p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm hover:border-amber-400 transition-all cursor-pointer text-center flex flex-col justify-center"
                            >
                                <span className="text-[10px] sm:text-xs font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider block leading-none">Gate Par</span>
                                <p className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-zinc-100 mt-1.5 leading-none">{pendingParcels.length}</p>
                            </div>

                            {/* Card 2: Handover Today */}
                            <div 
                                onClick={() => navigate('/security/parcels')}
                                className="bg-white dark:bg-[#121215] rounded-2xl p-3 sm:p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm hover:border-emerald-400 transition-all cursor-pointer text-center flex flex-col justify-center"
                            >
                                <span className="text-[10px] sm:text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider block leading-none">Handover</span>
                                <p className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-zinc-100 mt-1.5 leading-none">{todayCollectedCount}</p>
                            </div>

                            {/* Card 3: Total Parcels Received Today */}
                            <div className="bg-white dark:bg-[#121215] rounded-2xl p-3 sm:p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm text-center flex flex-col justify-center">
                                <span className="text-[10px] sm:text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider block leading-none">Total Today</span>
                                <p className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-zinc-100 mt-1.5 leading-none">{totalTodayCount}</p>
                            </div>

                            {/* Card 4: Visitor Passes */}
                            <div className="bg-white dark:bg-[#121215] rounded-2xl p-3 sm:p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm text-center flex flex-col justify-center">
                                <span className="text-[10px] sm:text-xs font-black uppercase text-purple-600 dark:text-purple-400 tracking-wider block leading-none">Visitors Today</span>
                                <p className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-zinc-100 mt-1.5 leading-none">{visitorPasses.length}</p>
                            </div>

                        </div>

                        {/* TWO MAIN LIVE ACTIVITY PANELS */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                            
                            {/* Panel 1: Live Gate Parcels Waiting for Handover */}
                            <div className="lg:col-span-2 bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border-2 border-slate-200 dark:border-[#27272a] shadow-sm space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 dark:border-zinc-800 pb-3">
                                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2 w-full">
                                        <Package size={18} className="text-orange-600 dark:text-orange-400 shrink-0" /> Gate Par Parcels ({pendingParcels.length})
                                    </h2>

                                    <button
                                        onClick={() => navigate('/security/parcels')}
                                        className="w-full sm:w-auto px-3.5 py-2 bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-900/60 text-orange-700 dark:text-orange-300 rounded-xl text-xs font-extrabold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0 border border-orange-100 dark:border-orange-900/40"
                                    >
                                        Manage All <ArrowRight size={13} />
                                    </button>
                                </div>

                                {loading ? (
                                    <div className="py-8 text-center text-slate-400 dark:text-zinc-500 font-semibold text-xs flex items-center justify-center gap-2">
                                        <Loader2 size={16} className="animate-spin text-orange-600 dark:text-orange-400" /> Loading gate parcels...
                                    </div>
                                ) : pendingParcels.length === 0 ? (
                                    <div className="py-8 text-center space-y-2">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-[#18181b] text-slate-400 dark:text-zinc-500 flex items-center justify-center mx-auto border border-slate-200 dark:border-[#27272a]">
                                            <Package size={22} />
                                        </div>
                                        <p className="text-xs font-extrabold text-slate-700 dark:text-zinc-300">Gate par filhaal koi parcel pending nahi hai!</p>
                                        <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium">Naya parcel aane par "+ Add Parcel" se record karein.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {pendingParcels.slice(0, 5).map((p, idx) => (
                                            <div 
                                                key={p.id || idx} 
                                                className="bg-slate-50/70 dark:bg-[#18181b]/70 hover:bg-slate-50 dark:hover:bg-[#18181b] rounded-2xl p-3 border border-slate-200/80 dark:border-[#27272a] flex items-center justify-between gap-3 transition-colors"
                                            >
                                                <div className="min-w-0 space-y-0.5">
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-zinc-100 truncate">{p.student_name}</h4>
                                                        <span className="px-2 py-0.5 bg-white dark:bg-[#09090b] text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-900/50 rounded font-mono font-extrabold text-[10px] shrink-0">
                                                            Room {p.room_number}
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-semibold flex items-center gap-1 truncate">
                                                        <Truck size={12} className="text-orange-600 dark:text-orange-400 shrink-0" /> {p.courier_company} ({p.parcel_type}) • {formatTime(p.received_at)}
                                                    </p>
                                                </div>

                                                <button
                                                    onClick={() => openHandoverModal(p)}
                                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                                                >
                                                    <CheckCircle2 size={14} /> Deliver
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Panel 2: Live Visitor & Gate Entries */}
                            <div className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border-2 border-slate-200 dark:border-[#27272a] shadow-sm space-y-4">
                                <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
                                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
                                        <ShieldCheck size={20} className="text-purple-600 dark:text-purple-400" /> Recent Gate Visitors
                                    </h2>
                                    <span className="text-[10px] font-black uppercase text-slate-400 dark:text-zinc-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">Live</span>
                                </div>

                                {loading ? (
                                    <div className="py-8 text-center text-slate-400 dark:text-zinc-500 font-semibold text-xs flex items-center justify-center gap-2">
                                        <Loader2 size={16} className="animate-spin text-purple-600 dark:text-purple-400" /> Loading visitors...
                                    </div>
                                ) : visitorPasses.length === 0 ? (
                                    <div className="py-8 text-center space-y-1">
                                        <UserCheck size={24} className="text-slate-300 dark:text-zinc-600 mx-auto" />
                                        <p className="text-xs font-bold text-slate-600 dark:text-zinc-300">No recent visitor entries</p>
                                        <p className="text-[10px] text-slate-400 dark:text-zinc-500">Visitor passes logged at gate will appear here.</p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                                        {visitorPasses.map(v => (
                                            <div key={v.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                                                <div className="min-w-0 space-y-0.5">
                                                    <p className="font-bold text-slate-900 dark:text-zinc-100 truncate">{v.visitor_name || 'Visitor'}</p>
                                                    <p className="text-[10px] text-slate-400 dark:text-zinc-400 font-medium truncate">Purpose: {v.purpose || 'Personal Visit'}</p>
                                                </div>
                                                <span className="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-100 dark:border-purple-900/50 text-[10px] font-mono font-extrabold shrink-0">
                                                    {v.status || 'Verified'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                        </div>

                    </div>
                </main>
            </div>

            {/* Handover Delivery Modal */}
            <AnimatePresence>
                {handoverModalOpen && selectedParcelForHandover && (
                    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-5 shadow-2xl border-2 border-slate-200 dark:border-[#27272a] space-y-3 sm:space-y-4 my-auto"
                        >
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-2.5">
                                <div className="space-y-0.5">
                                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                                        <Smartphone size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" /> Handover Verification
                                    </h3>
                                    <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                                        Student mobile enter karke delivery confirm karein
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        setHandoverModalOpen(false);
                                        setSelectedParcelForHandover(null);
                                    }}
                                    className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full text-slate-400 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-2.5 space-y-1 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-extrabold text-emerald-900 dark:text-emerald-300 text-xs sm:text-sm truncate">{selectedParcelForHandover.student_name}</span>
                                    <span className="px-2 py-0.5 bg-white dark:bg-[#09090b] text-emerald-800 dark:text-emerald-400 rounded border border-emerald-300 dark:border-emerald-800 font-mono font-extrabold text-[10px] shrink-0">
                                        Room {selectedParcelForHandover.room_number}
                                    </span>
                                </div>
                                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                    <Truck size={12} className="shrink-0" /> {selectedParcelForHandover.courier_company} ({selectedParcelForHandover.parcel_type})
                                </p>
                            </div>

                            <form onSubmit={handleConfirmHandover} className="space-y-2.5 sm:space-y-3">
                                <div>
                                    <label className="text-[10px] font-extrabold uppercase text-slate-600 dark:text-zinc-400 tracking-wider block mb-1">
                                        Student Mobile Number *
                                    </label>
                                    <div className="relative">
                                        <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                                        <input
                                            type="tel"
                                            required
                                            maxLength={10}
                                            placeholder="10-digit mobile number..."
                                            value={handoverMobile}
                                            onChange={(e) => setHandoverMobile(e.target.value)}
                                            className="w-full pl-9 pr-3 py-1.5 sm:py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 font-mono"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[10px] font-extrabold uppercase text-slate-600 dark:text-zinc-400 tracking-wider block mb-1">
                                        Collected By Name (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder={`Default: ${selectedParcelForHandover.student_name}`}
                                        value={handoverName}
                                        onChange={(e) => setHandoverName(e.target.value)}
                                        className="w-full px-2.5 py-1.5 sm:py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div className="flex items-center gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setHandoverModalOpen(false);
                                            setSelectedParcelForHandover(null);
                                        }}
                                        className="flex-1 py-2 sm:py-2.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-extrabold text-xs transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submittingHandover}
                                        className="flex-1 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center justify-center gap-1.5"
                                    >
                                        {submittingHandover ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                        Deliver
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Mobile Bottom Navigation */}
            <SecurityBottomNav />
        </div>
    );
}
