import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Package, Search, Plus, CheckCircle2, Clock, Truck, User, Building2, AlertCircle, Loader2, Phone, X, Box, Tag, ArrowRight, ShieldCheck, CheckSquare, Smartphone, History } from 'lucide-react';
import SecuritySidebar from '../components/SecuritySidebar';
import SecurityNavbar from '../components/SecurityNavbar';
import SecurityBottomNav from '../components/SecurityBottomNav';
import Pagination from '../../../components/Pagination';
import { useSecurityAuth } from '../../../context/SecurityAuthContext';
import { useSecurityParcels } from '../hooks/useSecurityParcels';
import { COURIER_COMPANIES, PARCEL_TYPES } from '../constants/securityConstants';

export default function SecurityParcels() {
    const { securityData } = useSecurityAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Custom Hook for Parcels Data & Actions
    const {
        hostelsList,
        selectedHostel,
        setSelectedHostel,
        parcels,
        allParcelsCount,
        loading,
        searchQuery,
        setSearchQuery,
        activeTab,
        setActiveTab,
        addModalOpen,
        setAddModalOpen,
        handoverModalOpen,
        setHandoverModalOpen,
        selectedParcelForHandover,
        setSelectedParcelForHandover,
        fetchParcels,
        handleSaveParcel,
        handleDeliverParcel
    } = useSecurityParcels(securityData);

    const [submitting, setSubmitting] = useState(false);
    const [submittingHandover, setSubmittingHandover] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    // Log Parcel Form State
    const [formData, setFormData] = useState({
        student_name: '',
        room_number: '',
        courier_company: 'Amazon',
        tracking_number: '',
        parcel_type: 'Package/Box',
        notes: ''
    });

    // Handover Form Input State
    const [handoverMobile, setHandoverMobile] = useState('');
    const [handoverName, setHandoverName] = useState('');

    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
    };

    // Reset pagination when tab or search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery, selectedHostel]);

    // Submit New Parcel Log
    const handleCreateParcel = async (e) => {
        e.preventDefault();
        if (!formData.student_name.trim() || !formData.room_number.trim()) {
            showToast("Student Name and Room Number are required.", "error");
            return;
        }

        setSubmitting(true);
        const res = await handleSaveParcel({
            studentName: formData.student_name.trim(),
            roomNumber: formData.room_number.trim(),
            courierCompany: formData.courier_company,
            trackingNumber: formData.tracking_number.trim() || null,
            parcelType: formData.parcel_type,
            notes: formData.notes.trim() || null
        });
        setSubmitting(false);

        if (res.ok) {
            showToast("Parcel recorded at gate successfully!", "success");
            setFormData({
                student_name: '', room_number: '', courier_company: 'Amazon',
                tracking_number: '', parcel_type: 'Package/Box', notes: ''
            });
        } else {
            showToast(res.error || "Failed to log parcel.", "error");
        }
    };

    // Open Handover Verification Modal
    const openHandoverModal = (parcel) => {
        setSelectedParcelForHandover(parcel);
        setHandoverMobile('');
        setHandoverName(parcel.student_name);
        setHandoverModalOpen(true);
    };

    // Submit Handover Delivery with Mobile Verification
    const handleConfirmHandover = async (e) => {
        e.preventDefault();
        if (!selectedParcelForHandover) return;

        const cleanPhone = handoverMobile.replace(/\D/g, '');
        if (cleanPhone.length !== 10) {
            showToast("Please enter a valid 10-digit mobile number.", "error");
            return;
        }

        setSubmittingHandover(true);
        const collector = handoverName.trim() || selectedParcelForHandover.student_name;
        const res = await handleDeliverParcel(selectedParcelForHandover.id, collector, cleanPhone);
        setSubmittingHandover(false);

        if (res.ok) {
            showToast(`Parcel successfully delivered to ${collector}!`, "success");
            setHandoverModalOpen(false);
            setSelectedParcelForHandover(null);
        } else {
            showToast(res.error || "Handover failed.", "error");
        }
    };

    // Format time helper
    const formatTime = (ts) => {
        if (!ts) return '';
        const d = new Date(ts);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • ' + d.toLocaleDateString([], { day: '2-digit', month: 'short' });
    };

    // Filter parcels by Tab and Search
    const filteredParcels = useMemo(() => {
        let list = parcels;
        if (activeTab === 'PENDING') {
            list = list.filter(p => p.status === 'PENDING');
        } else if (activeTab === 'COLLECTED') {
            list = list.filter(p => p.status === 'COLLECTED');
        }

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter(p =>
                (p.student_name && p.student_name.toLowerCase().includes(q)) ||
                (p.room_number && p.room_number.toLowerCase().includes(q)) ||
                (p.courier_company && p.courier_company.toLowerCase().includes(q)) ||
                (p.tracking_number && p.tracking_number.toLowerCase().includes(q))
            );
        }
        return list;
    }, [parcels, activeTab, searchQuery]);

    // KPI Counters
    const pendingCount = parcels.filter(p => p.status === 'PENDING').length;
    const todayCollectedCount = parcels.filter(p => p.status === 'COLLECTED').length;
    const totalTodayCount = parcels.length;

    // Pagination Calculation
    const totalPages = Math.ceil(filteredParcels.length / itemsPerPage);
    const paginatedParcels = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredParcels.slice(start, start + itemsPerPage);
    }, [filteredParcels, currentPage]);

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] font-body selection:bg-orange-100 selection:text-orange-600 flex transition-colors duration-200">
            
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
                        {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                        {toast.message}
                    </motion.div>
                )}
            </AnimatePresence>

            <SecuritySidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            <div className="flex-1 flex flex-col min-w-0 lg:pl-56">
                <SecurityNavbar setSidebarOpen={setSidebarOpen} />

                <main className="flex-1 overflow-y-auto pt-20 pb-32 lg:pb-12 px-4 sm:px-8">
                    <div className="max-w-7xl mx-auto space-y-6">

                        {/* Page Header Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
                                    <Package size={28} className="text-orange-600 dark:text-orange-400" /> Parcel Management
                                </h1>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    onClick={() => setAddModalOpen(true)}
                                    className="flex-1 sm:flex-none px-5 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-orange-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                                >
                                    <Plus size={18} /> Add
                                </button>

                                <button
                                    onClick={() => setActiveTab(activeTab === 'COLLECTED' ? 'PENDING' : 'COLLECTED')}
                                    title="Parcel History (Handover Completed)"
                                    className={`p-3 rounded-2xl border-2 transition-all flex items-center justify-center cursor-pointer active:scale-95 ${
                                        activeTab === 'COLLECTED'
                                            ? 'bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-600/20'
                                            : 'bg-white dark:bg-[#121215] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-[#27272a] hover:bg-slate-100 dark:hover:bg-[#18181b] shadow-sm'
                                    }`}
                                >
                                    <History size={18} />
                                </button>
                            </div>
                        </div>

                        {/* KPI Summary Cards */}
                        <div className="grid grid-cols-3 gap-2 sm:gap-4">
                            <button 
                                onClick={() => setActiveTab('PENDING')}
                                className={`bg-white dark:bg-[#121215] rounded-2xl p-3 sm:p-4 border-2 transition-all text-center flex flex-col items-center justify-center cursor-pointer ${
                                    activeTab === 'PENDING' ? 'border-orange-500 bg-orange-50/20 dark:bg-orange-950/30 shadow-md shadow-orange-500/10 ring-2 ring-orange-500/20' : 'border-slate-200 dark:border-[#27272a] shadow-sm hover:border-slate-300 dark:hover:border-zinc-700'
                                }`}
                            >
                                <span className="text-[10px] sm:text-xs font-black uppercase text-amber-600 dark:text-amber-400 tracking-wider block leading-none">
                                    Gate Par
                                </span>
                                <p className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-zinc-100 mt-1.5 leading-none">
                                    {pendingCount}
                                </p>
                            </button>

                            <button 
                                onClick={() => setActiveTab('COLLECTED')}
                                className={`bg-white dark:bg-[#121215] rounded-2xl p-3 sm:p-4 border-2 transition-all text-center flex flex-col items-center justify-center cursor-pointer ${
                                    activeTab === 'COLLECTED' ? 'border-orange-500 bg-orange-50/20 dark:bg-orange-950/30 shadow-md shadow-orange-500/10 ring-2 ring-orange-500/20' : 'border-slate-200 dark:border-[#27272a] shadow-sm hover:border-slate-300 dark:hover:border-zinc-700'
                                }`}
                            >
                                <span className="text-[10px] sm:text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider block leading-none">
                                    Handover
                                </span>
                                <p className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-zinc-100 mt-1.5 leading-none">
                                    {todayCollectedCount}
                                </p>
                            </button>

                            <div className="bg-white dark:bg-[#121215] rounded-2xl p-3 sm:p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm text-center flex flex-col items-center justify-center">
                                <span className="text-[10px] sm:text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider block leading-none">
                                    Total Today
                                </span>
                                <p className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-zinc-100 mt-1.5 leading-none">
                                    {totalTodayCount}
                                </p>
                            </div>
                        </div>

                        {/* Controls Bar: Hostel Selector, Subtabs & Search */}
                        <div className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                            
                            {/* Hostel Selector (Compact) */}
                            {hostelsList.length > 1 && (
                                <div className="w-full sm:w-52">
                                    <select
                                        value={selectedHostel}
                                        onChange={(e) => setSelectedHostel(e.target.value)}
                                        className="w-full px-3 py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600 cursor-pointer"
                                    >
                                        {hostelsList.map(h => (
                                            <option key={h.hostel_id || h.id} value={h.hostel_id || h.id}>
                                                {h.hostel_name || h.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Subtabs */}
                            <div className="hidden sm:flex items-center gap-2">
                                <button
                                    onClick={() => setActiveTab('PENDING')}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer ${
                                        activeTab === 'PENDING' ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20' : 'bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                                    }`}
                                >
                                    Gate Par ({pendingCount})
                                </button>

                                <button
                                    onClick={() => setActiveTab('COLLECTED')}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold text-center transition-all cursor-pointer ${
                                        activeTab === 'COLLECTED' ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20' : 'bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                                    }`}
                                >
                                    Handover ({parcels.filter(p => p.status === 'COLLECTED').length})
                                </button>
                            </div>

                            {/* Search Bar */}
                            <div className="relative flex-1 sm:w-56">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder="Search student, room, courier..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-orange-500"
                                />
                            </div>
                        </div>

                        {/* Content Data Area */}
                        {loading ? (
                            <div className="py-16 text-center">
                                <Loader2 size={32} className="animate-spin text-orange-600 dark:text-orange-400 mx-auto mb-2" />
                                <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">Parcels load ho rahe hain...</p>
                            </div>
                        ) : filteredParcels.length === 0 ? (
                            <div className="bg-white dark:bg-[#121215] rounded-3xl p-12 border-2 border-slate-200 dark:border-[#27272a] text-center space-y-3">
                                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-[#18181b] text-slate-400 dark:text-zinc-500 flex items-center justify-center mx-auto">
                                    <Package size={28} />
                                </div>
                                <h3 className="text-lg font-black text-slate-800 dark:text-zinc-200">Koi Parcel Record Nahi Mila</h3>
                                <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
                                    {activeTab === 'PENDING' 
                                        ? "Gate par filhaal koi pending parcel lene ke liye baaki nahi hai." 
                                        : "Handover completed parcels ka koi record nahi mila."}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                
                                {/* 📱 MOBILE & TABLET VIEW: RESPONSIVE CARDS */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 lg:hidden">
                                    {paginatedParcels.map((p, idx) => (
                                        <div key={p.id || idx} className="bg-white dark:bg-[#121215] rounded-2xl p-4 border-2 border-slate-200 dark:border-[#27272a] shadow-sm space-y-3 relative flex flex-col justify-between hover:border-orange-200 dark:hover:border-orange-900/50 transition-colors">
                                            <div className="space-y-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="space-y-0.5">
                                                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-zinc-100 leading-snug">{p.student_name}</h3>
                                                        <span className="inline-block px-2.5 py-0.5 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 border border-orange-100 dark:border-orange-900/50 rounded-md text-[11px] font-mono font-extrabold">
                                                            Room {p.room_number}
                                                        </span>
                                                    </div>

                                                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider shrink-0 ${
                                                        p.status === 'PENDING' 
                                                            ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50' 
                                                            : 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                                                    }`}>
                                                        {p.status === 'PENDING' ? 'At Gate' : 'Handed Over'}
                                                    </span>
                                                </div>

                                                <div className="bg-slate-50 dark:bg-[#18181b] p-3 rounded-xl border border-slate-100 dark:border-[#27272a] space-y-1.5 text-xs">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-extrabold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                                                            <Truck size={14} className="text-orange-600 dark:text-orange-400 shrink-0" /> {p.courier_company}
                                                        </span>
                                                        <span className="px-2 py-0.5 bg-white dark:bg-[#09090b] text-slate-600 dark:text-zinc-300 rounded border border-slate-200 dark:border-[#27272a] text-[10px] font-bold shrink-0">
                                                            {p.parcel_type}
                                                        </span>
                                                    </div>

                                                    {p.tracking_number && (
                                                        <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                                                            Tracking: <span className="font-bold text-slate-700 dark:text-zinc-300">{p.tracking_number}</span>
                                                        </p>
                                                    )}

                                                    <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold">
                                                        Received: {formatTime(p.received_at)} ({p.received_by_staff_name || 'Gate Staff'})
                                                    </p>

                                                    {p.status === 'COLLECTED' && (
                                                        <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold border-t border-slate-200 dark:border-[#27272a] pt-1.5 space-y-0.5">
                                                            <p>Handed over to: <span className="font-extrabold">{p.collected_by_name}</span></p>
                                                            {p.collected_by_mobile && (
                                                                <p className="font-mono text-[10px] flex items-center gap-1 text-emerald-800 dark:text-emerald-300">
                                                                    <Phone size={10} /> {p.collected_by_mobile} ({formatTime(p.collected_at)})
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {p.status === 'PENDING' && (
                                                <button
                                                    onClick={() => openHandoverModal(p)}
                                                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 mt-2"
                                                >
                                                    <CheckCircle2 size={15} /> Handover Karein
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                {/* 💻 DESKTOP VIEW: DATA TABLE */}
                                <div className="hidden lg:block bg-white dark:bg-[#121215] rounded-3xl border-2 border-slate-200 dark:border-[#27272a] shadow-sm overflow-hidden">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-slate-50 dark:bg-[#18181b] border-b border-slate-200 dark:border-[#27272a] text-[10px] font-black uppercase text-slate-400 dark:text-zinc-400 tracking-wider">
                                                    <th className="py-3.5 px-4 sm:px-6">Student Name</th>
                                                    <th className="py-3.5 px-4 sm:px-6">Room Number</th>
                                                    <th className="py-3.5 px-4 sm:px-6">Courier / Type</th>
                                                    <th className="py-3.5 px-4 sm:px-6">Received At</th>
                                                    <th className="py-3.5 px-4 sm:px-6">Status</th>
                                                    <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
                                                </tr>
                                            </thead>

                                            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-300">
                                                {paginatedParcels.map((p, idx) => (
                                                    <tr key={p.id || idx} className="hover:bg-slate-50/80 dark:hover:bg-[#18181b]/80 transition-colors">
                                                        <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900 dark:text-zinc-100">
                                                            {p.student_name}
                                                        </td>
                                                        <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-slate-700 dark:text-zinc-300">
                                                            Room {p.room_number}
                                                        </td>
                                                        <td className="py-3.5 px-4 sm:px-6">
                                                            <div className="space-y-0.5">
                                                                <span className="font-extrabold text-slate-900 dark:text-zinc-100 flex items-center gap-1">
                                                                    <Truck size={13} className="text-orange-600 dark:text-orange-400" /> {p.courier_company}
                                                                </span>
                                                                <p className="text-[10px] font-mono text-slate-400 dark:text-zinc-400">
                                                                    {p.parcel_type} {p.tracking_number ? `(${p.tracking_number})` : ''}
                                                                </p>
                                                            </div>
                                                        </td>
                                                        <td className="py-3.5 px-4 sm:px-6 font-mono text-slate-700 dark:text-zinc-300">
                                                            {formatTime(p.received_at)}
                                                        </td>
                                                        <td className="py-3.5 px-4 sm:px-6">
                                                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                                                p.status === 'PENDING' 
                                                                    ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50' 
                                                                    : 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                                                            }`}>
                                                                {p.status === 'PENDING' ? 'AT GATE' : 'HANDED OVER'}
                                                            </span>
                                                        </td>
                                                        <td className="py-3.5 px-4 sm:px-6 text-right">
                                                            {p.status === 'PENDING' ? (
                                                                <button
                                                                    onClick={() => openHandoverModal(p)}
                                                                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95"
                                                                >
                                                                    <CheckCircle2 size={14} /> Handover Karein
                                                                </button>
                                                            ) : (
                                                                <div className="text-right">
                                                                    <span className="text-[11px] font-bold text-slate-800 dark:text-zinc-200 block">
                                                                        {p.collected_by_name}
                                                                    </span>
                                                                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 block">
                                                                        📱 {p.collected_by_mobile || '-'}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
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
                                        totalItems={filteredParcels.length}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* 1. ADD PARCEL MODAL */}
            <AnimatePresence>
                {addModalOpen && (
                    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-5 shadow-2xl border-2 border-slate-200 dark:border-[#27272a] space-y-3 sm:space-y-4 my-auto"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-2.5">
                                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                                    <Package size={18} className="text-orange-600 dark:text-orange-400 shrink-0" /> Add Parcel
                                </h3>
                                <button
                                    onClick={() => setAddModalOpen(false)}
                                    className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full text-slate-400 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <form onSubmit={handleCreateParcel} className="space-y-2.5 sm:space-y-3">
                                {/* 2-Column Row 1: Student Name + Room Number */}
                                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                                    <div>
                                        <label className="text-[10px] font-extrabold uppercase text-slate-600 dark:text-zinc-400 tracking-wider block mb-1">
                                            Student Name *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Student name..."
                                            value={formData.student_name}
                                            onChange={(e) => setFormData(p => ({ ...p, student_name: e.target.value }))}
                                            className="w-full px-2.5 py-1.5 sm:py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[10px] font-extrabold uppercase text-slate-600 dark:text-zinc-400 tracking-wider block mb-1">
                                            Room No. *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Room (e.g. 101)..."
                                            value={formData.room_number}
                                            onChange={(e) => setFormData(p => ({ ...p, room_number: e.target.value }))}
                                            className="w-full px-2.5 py-1.5 sm:py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-500"
                                        />
                                    </div>
                                </div>

                                {/* 2-Column Row 2: Courier Company + Parcel Type Dropdowns */}
                                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                                    <div>
                                        <label className="text-[10px] font-extrabold uppercase text-slate-600 dark:text-zinc-400 tracking-wider block mb-1">
                                            Courier
                                        </label>
                                        <select
                                            value={formData.courier_company}
                                            onChange={(e) => setFormData(p => ({ ...p, courier_company: e.target.value }))}
                                            className="w-full px-2 py-1.5 sm:py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-500 cursor-pointer"
                                        >
                                            <option value="Amazon">Amazon</option>
                                            <option value="Flipkart">Flipkart</option>
                                            <option value="Swiggy">Swiggy</option>
                                            <option value="Zomato">Zomato</option>
                                            <option value="Myntra">Myntra</option>
                                            <option value="BlueDart">BlueDart</option>
                                            <option value="DTDC">DTDC</option>
                                            <option value="India Post">India Post</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="text-[10px] font-extrabold uppercase text-slate-600 dark:text-zinc-400 tracking-wider block mb-1">
                                            Parcel Type
                                        </label>
                                        <select
                                            value={formData.parcel_type}
                                            onChange={(e) => setFormData(p => ({ ...p, parcel_type: e.target.value }))}
                                            className="w-full px-2 py-1.5 sm:py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-500 cursor-pointer"
                                        >
                                            <option value="Package/Box">Package / Box</option>
                                            <option value="Envelope/Document">Envelope / Document</option>
                                            <option value="Food Delivery">Food Delivery</option>
                                            <option value="Grocery">Grocery</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Tracking ID */}
                                <div>
                                    <label className="text-[10px] font-extrabold uppercase text-slate-600 dark:text-zinc-400 tracking-wider block mb-1">
                                        Tracking ID (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Order ID / Tracking ID..."
                                        value={formData.tracking_number}
                                        onChange={(e) => setFormData(p => ({ ...p, tracking_number: e.target.value }))}
                                        className="w-full px-2.5 py-1.5 sm:py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-500"
                                    />
                                </div>

                                {/* Notes */}
                                <div>
                                    <label className="text-[10px] font-extrabold uppercase text-slate-600 dark:text-zinc-400 tracking-wider block mb-1">
                                        Notes (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Gate shelf 2..."
                                        value={formData.notes}
                                        onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                                        className="w-full px-2.5 py-1.5 sm:py-2 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-500"
                                    />
                                </div>

                                {/* Action Buttons: Cancel & Save */}
                                <div className="flex items-center gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setAddModalOpen(false)}
                                        className="flex-1 py-2 sm:py-2.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-extrabold text-xs transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="flex-1 py-2 sm:py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-black text-xs transition-all shadow-md shadow-orange-600/20 cursor-pointer flex items-center justify-center gap-1.5"
                                    >
                                        {submitting ? <Loader2 size={14} className="animate-spin" /> : <Package size={14} />}
                                        Save
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* 2. HANDOVER VERIFICATION MODAL */}
            <AnimatePresence>
                {handoverModalOpen && selectedParcelForHandover && (
                    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm overflow-y-auto">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-5 shadow-2xl border-2 border-slate-200 dark:border-[#27272a] space-y-3 sm:space-y-4 my-auto"
                        >
                            {/* Header */}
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

                            {/* Selected Parcel Summary Card */}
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
                                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold mt-0.5 block">
                                        Agar roommate ya kisi friend ne recieve kiya ho toh naam badlein.
                                    </span>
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
