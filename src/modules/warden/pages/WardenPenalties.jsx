import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useWardenPenalties } from '../hooks/useWardenPenalties';
import { PENALTY_STATUS_TABS, PENALTY_ITEMS_PER_PAGE } from '../constants/wardenPenaltiesConstants';
import { 
    AlertTriangle, 
    ShieldAlert, 
    FileText, 
    IndianRupee, 
    Search, 
    ChevronLeft, 
    ChevronRight, 
    Building2, 
    X, 
    Clock, 
    ArrowUpRight, 
    CheckCircle2, 
    User,
    CalendarDays
} from 'lucide-react';
import Toast from '../../admin/components/Toast';
import { getPenaltyStatusStyle } from '../../admin/utils/penaltyConstants';

/**
 * Helper to get solid, flat luxury badge styling without gradients
 */
const getSolidStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
        case 'proposed':
            return {
                bg: 'bg-blue-600 dark:bg-blue-600',
                text: 'text-white',
                border: 'border-blue-700',
                label: 'Proposed'
            };
        case 'approved':
            return {
                bg: 'bg-emerald-600 dark:bg-emerald-600',
                text: 'text-white',
                border: 'border-emerald-700',
                label: 'Approved'
            };
        case 'paid':
        case 'settled':
            return {
                bg: 'bg-amber-600 dark:bg-amber-600',
                text: 'text-white',
                border: 'border-amber-700',
                label: 'Paid'
            };
        case 'rejected':
            return {
                bg: 'bg-rose-600 dark:bg-rose-600',
                text: 'text-white',
                border: 'border-rose-700',
                label: 'Rejected'
            };
        default:
            return {
                bg: 'bg-slate-700 dark:bg-slate-700',
                text: 'text-white',
                border: 'border-slate-800',
                label: status || 'Pending'
            };
    }
};

export default function WardenPenalties() {
    const { user, wardenData } = useWardenAuth();
    const contextHostels = wardenData?.hostels || [];
    const [selectedHostelId, setSelectedHostelId] = useState('');
    const [selectedPenaltyDetail, setSelectedPenaltyDetail] = useState(null);
    
    const {
        filteredPenalties,
        paginatedPenalties,
        loading,
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
        currentPage,
        setCurrentPage,
        totalPages,
        startIndex,
        stats,
        toast,
        setToast
    } = useWardenPenalties(user, selectedHostelId);

    return (
        <div className="w-full max-w-7xl animate-in fade-in duration-500 pb-16 mx-auto px-3 sm:px-6 md:px-8 mt-4 sm:mt-6 text-slate-800 dark:text-slate-100">
            {loading ? (
                <div className="flex items-center justify-center min-h-[50vh]">
                    <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : (
                <div className="space-y-5 sm:space-y-6">
                    {/* Header - Mobile version (Centered, subtle luxury divider, mini stats, solid tones) */}
                    <div className="block sm:hidden text-center py-2 px-1 space-y-3">
                        <div className="flex items-center justify-center gap-2">
                            <div className="h-[1px] w-6 bg-slate-300 dark:bg-slate-700" />
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                Disciplinary Management
                            </span>
                            <div className="h-[1px] w-6 bg-slate-300 dark:bg-slate-700" />
                        </div>

                        <h1 className="text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight">
                            Penalties
                        </h1>

                        {/* Mobile Mini Stat Badges (Solid Flat Tones - No Gradients) */}
                        <div className="grid grid-cols-3 gap-2 pt-1">
                            <div className="bg-slate-100 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-center shadow-2xs">
                                <p className="text-[9px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Total</p>
                                <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">{stats.totalPenaltiesCount}</p>
                            </div>
                            <div className="bg-amber-100/70 dark:bg-amber-950/60 p-2.5 rounded-xl border border-amber-300 dark:border-amber-800 text-center shadow-2xs">
                                <p className="text-[9px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">Pending</p>
                                <p className="text-base font-black text-amber-800 dark:text-amber-300 mt-0.5">{stats.pendingCount}</p>
                            </div>
                            <div className="bg-emerald-100/70 dark:bg-emerald-950/60 p-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 text-center shadow-2xs">
                                <p className="text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Value</p>
                                <p className="text-base font-black text-emerald-800 dark:text-emerald-300 mt-0.5">₹{stats.totalAmount.toLocaleString()}</p>
                            </div>
                        </div>
                    </div>

                    {/* Header - Desktop version */}
                    <div className="hidden sm:block bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden transition-colors">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                            <div>
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs uppercase tracking-wider mb-3 border border-rose-200 dark:border-rose-900/60">
                                    <ShieldAlert size={14} />
                                    Disciplinary Actions
                                </div>
                                <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-none mb-2">
                                    Proposed Penalties
                                </h1>
                                <p className="text-slate-500 dark:text-slate-400 font-medium max-w-2xl text-sm sm:text-base">
                                    View status of penalties proposed to management. Admins approve or reject penalty requests, which then automatically append to rent invoices.
                                </p>
                            </div>

                            {/* Summary Stats Cards */}
                            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 shrink-0">
                                <div className="bg-slate-50 dark:bg-slate-950 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Total</p>
                                    <p className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">{stats.totalPenaltiesCount}</p>
                                </div>
                                <div className="bg-amber-50/50 dark:bg-amber-950/20 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-amber-200 dark:border-amber-900/40">
                                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Pending</p>
                                    <p className="text-lg sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5">{stats.pendingCount}</p>
                                </div>
                                <div className="bg-rose-50/50 dark:bg-rose-950/20 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-rose-200 dark:border-rose-900/40">
                                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Value</p>
                                    <p className="text-lg sm:text-2xl font-black text-rose-600 dark:text-rose-400 mt-0.5">₹{stats.totalAmount.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Filter & Search Bar */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                            {/* Search Input */}
                            <div className="relative flex-1 min-w-0">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search by student, ID, room, or reason..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-slate-800 dark:focus:border-slate-300 transition-colors"
                                />
                            </div>

                            {/* Hostel Selector if multiple hostels */}
                            {contextHostels && contextHostels.length > 1 && (
                                <div className="relative sm:w-56 shrink-0">
                                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
                                    <select
                                        value={selectedHostelId}
                                        onChange={(e) => setSelectedHostelId(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-9 pr-8 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-slate-800 dark:focus:border-slate-300 cursor-pointer appearance-none truncate"
                                    >
                                        <option value="">All Hostels</option>
                                        {contextHostels.map(h => (
                                             <option key={h.id} value={h.id}>{h.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </div>

                        {/* Status Filter Tabs */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                            {PENALTY_STATUS_TABS.map(tab => {
                                const isActive = statusFilter === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => setStatusFilter(tab.id)}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                                            isActive
                                                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Penalties List / Table */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
                        {filteredPenalties.length === 0 ? (
                            <div className="text-center py-16 px-4">
                                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <AlertTriangle className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                                </div>
                                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">No Penalties Found</h3>
                                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto font-medium">
                                    {searchQuery || statusFilter !== 'all' ? 'No penalties match your search or filter parameters.' : 'You haven\'t proposed any penalties yet.'}
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Desktop Table */}
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                                                <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Student</th>
                                                <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Hostel</th>
                                                <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Reason</th>
                                                <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Amount</th>
                                                <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                            {paginatedPenalties.map((penalty) => {
                                                const studentName = penalty.tenant_name || penalty.tenant_stays?.tenant_name || penalty.name || penalty.local_tenant_id;
                                                return (
                                                    <tr key={penalty.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                                        <td className="py-4 px-6">
                                                            <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                                                                {studentName}
                                                            </div>
                                                            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                                                                <span className="font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold border border-slate-200 dark:border-slate-700">{penalty.local_tenant_id}</span>
                                                                <span>•</span>
                                                                <span>Room {penalty.room_number || 'N/A'}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-6 font-bold text-xs text-slate-700 dark:text-slate-300">
                                                            {penalty.hostel_name || 'N/A'}
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <div className="flex items-center gap-2 max-w-xs">
                                                                <FileText size={15} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                                <span className="font-semibold text-xs text-slate-700 dark:text-slate-300 truncate" title={penalty.reason}>
                                                                    {penalty.reason}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className="font-black text-sm text-rose-600 dark:text-rose-400 flex items-center">
                                                                <IndianRupee size={14} className="mr-0.5" />
                                                                {Number(penalty.amount).toLocaleString()}
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${getPenaltyStatusStyle(penalty.status)}`}>
                                                                {penalty.status}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile Luxury Cards View (Solid Colors, No Gradients, Tap for Detail Sheet) */}
                                <div className="block md:hidden p-3 space-y-3 bg-slate-50/50 dark:bg-slate-950/40">
                                    {paginatedPenalties.map((penalty, idx) => {
                                        const studentName = penalty.tenant_name || penalty.tenant_stays?.tenant_name || penalty.name || 'Student';
                                        const localId = penalty.local_tenant_id || penalty.tenant_stays?.local_tenant_id || penalty.local_id || 'ID N/A';
                                        const roomNo = penalty.room_number || penalty.room_no || penalty.rooms?.room_number || 'N/A';
                                        const hostelName = penalty.hostel_name || 'Hostel Branch';
                                        const statusBadge = getSolidStatusBadge(penalty.status);
                                        const createdAt = penalty.created_at ? new Date(penalty.created_at) : null;
                                        const initial = studentName.charAt(0).toUpperCase() || 'S';

                                        return (
                                            <motion.div
                                                key={penalty.id || idx}
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ duration: 0.2, delay: idx * 0.03 }}
                                                onClick={() => setSelectedPenaltyDetail(penalty)}
                                                className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs active:scale-[0.99] transition-all cursor-pointer space-y-3 hover:border-slate-300 dark:hover:border-slate-700"
                                            >
                                                {/* Top Row: Student Name + Solid Flat Status Badge */}
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-black text-xs text-slate-800 dark:text-slate-200 shrink-0">
                                                            {initial}
                                                        </div>
                                                        <span className="font-black text-sm text-slate-900 dark:text-white truncate">
                                                            {studentName}
                                                        </span>
                                                    </div>

                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${statusBadge.bg} ${statusBadge.text} shrink-0 shadow-2xs`}>
                                                        {statusBadge.label}
                                                    </span>
                                                </div>

                                                {/* Middle Row: Hostel Name + Room Number in muted clean text */}
                                                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                                    <Building2 size={13} className="shrink-0 text-slate-400 dark:text-slate-500" />
                                                    <span className="truncate">{hostelName}</span>
                                                    <span>•</span>
                                                    <span className="font-bold text-slate-700 dark:text-slate-300">Room {roomNo}</span>
                                                </div>

                                                {/* Reason & Amount Box */}
                                                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
                                                    <div className="flex items-start gap-2 min-w-0 flex-1">
                                                        <FileText size={14} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                                                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
                                                            {penalty.reason || 'No violation description recorded'}
                                                        </p>
                                                    </div>
                                                    <div className="text-right shrink-0">
                                                        <span className="font-black text-base text-rose-600 dark:text-rose-400">
                                                            ₹{Number(penalty.amount || 0).toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Bottom Row: Local Tenant ID + Date + View Action */}
                                                <div className="flex items-center justify-between pt-0.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] border border-slate-200 dark:border-slate-700">
                                                            {localId}
                                                        </span>
                                                        {createdAt && (
                                                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                                                {createdAt.toLocaleDateString([], { month: 'short', day: 'numeric' })}, {createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            </span>
                                                        )}
                                                    </div>
                                                    
                                                    <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-bold text-[11px]">
                                                        <span>Details</span>
                                                        <ArrowUpRight size={13} />
                                                    </div>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </div>

                                {/* Pagination Controls */}
                                {totalPages > 1 && (
                                    <div className="px-4 py-3.5 border-t-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-3">
                                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                            Showing <span className="text-slate-900 dark:text-white">{startIndex + 1}</span> to <span className="text-slate-900 dark:text-white">{Math.min(startIndex + PENALTY_ITEMS_PER_PAGE, filteredPenalties.length)}</span> of <span className="text-slate-900 dark:text-white">{filteredPenalties.length}</span> penalties
                                        </p>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                                disabled={currentPage === 1}
                                                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                                            >
                                                <ChevronLeft size={14} />
                                                <span>Prev</span>
                                            </button>
                                            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 px-2">
                                                {currentPage} / {totalPages}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                                disabled={currentPage === totalPages}
                                                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                                            >
                                                <span>Next</span>
                                                <ChevronRight size={14} />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Mobile Penalty Detail Drawer / Modal (Smooth Spring Slide-Up) */}
            <AnimatePresence>
                {selectedPenaltyDetail && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs">
                        <motion.div
                            initial={{ opacity: 0, y: 100 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 100 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
                        >
                            {/* Modal Header */}
                            <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-sm flex items-center justify-center shrink-0">
                                        {(selectedPenaltyDetail.tenant_name || selectedPenaltyDetail.local_tenant_id || 'S').charAt(0).toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-base font-black text-slate-900 dark:text-white truncate">
                                            {selectedPenaltyDetail.tenant_name || selectedPenaltyDetail.local_tenant_id}
                                        </h3>
                                        <p className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                                            {selectedPenaltyDetail.local_tenant_id}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedPenaltyDetail(null)}
                                    className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs">
                                {/* Amount & Status Grid */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
                                            Penalty Amount
                                        </span>
                                        <span className="text-xl font-black text-rose-600 dark:text-rose-400">
                                            ₹{Number(selectedPenaltyDetail.amount || 0).toLocaleString()}
                                        </span>
                                    </div>

                                    <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
                                            Current Status
                                        </span>
                                        {(() => {
                                            const badge = getSolidStatusBadge(selectedPenaltyDetail.status);
                                            return (
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${badge.bg} ${badge.text}`}>
                                                    {badge.label}
                                                </span>
                                            );
                                        })()}
                                    </div>
                                </div>

                                {/* Hostel & Room Info */}
                                <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500 dark:text-slate-400 font-semibold">Hostel Branch</span>
                                        <span className="font-bold text-slate-900 dark:text-white">{selectedPenaltyDetail.hostel_name || 'N/A'}</span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800/60 pt-2">
                                        <span className="text-slate-500 dark:text-slate-400 font-semibold">Room Assigned</span>
                                        <span className="font-bold text-slate-900 dark:text-white">Room {selectedPenaltyDetail.room_number || 'N/A'}</span>
                                    </div>
                                    {selectedPenaltyDetail.created_at && (
                                        <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800/60 pt-2">
                                            <span className="text-slate-500 dark:text-slate-400 font-semibold">Logged At</span>
                                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                                {new Date(selectedPenaltyDetail.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Violation Reason */}
                                <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1.5">
                                        Reason / Violation Description
                                    </span>
                                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                                        {selectedPenaltyDetail.reason || 'No violation remarks specified.'}
                                    </p>
                                </div>

                                {/* Lifecycle Steps / Timeline */}
                                <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-2.5">
                                        Review Timeline
                                    </span>
                                    <div className="space-y-3">
                                        <div className="flex items-start gap-2.5">
                                            <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                                                ✓
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900 dark:text-white">Proposed by Warden</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">Incident reported and queued for management verification</p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2.5">
                                            <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5 ${
                                                selectedPenaltyDetail.status === 'approved' || selectedPenaltyDetail.status === 'paid'
                                                    ? 'bg-emerald-600 text-white'
                                                    : selectedPenaltyDetail.status === 'rejected'
                                                    ? 'bg-rose-600 text-white'
                                                    : 'bg-amber-500 text-white'
                                            }`}>
                                                {selectedPenaltyDetail.status === 'approved' || selectedPenaltyDetail.status === 'paid' ? '✓' : selectedPenaltyDetail.status === 'rejected' ? '✕' : '•'}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900 dark:text-white">Management Approval</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    {selectedPenaltyDetail.status === 'approved'
                                                        ? 'Approved by Admin'
                                                        : selectedPenaltyDetail.status === 'rejected'
                                                        ? 'Rejected by Admin'
                                                        : 'Awaiting admin decision'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2.5">
                                            <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5 ${
                                                selectedPenaltyDetail.status === 'paid'
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                                            }`}>
                                                {selectedPenaltyDetail.status === 'paid' ? '✓' : '3'}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900 dark:text-white">Billing Settlement</p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    {selectedPenaltyDetail.status === 'paid'
                                                        ? 'Settled & Paid'
                                                        : 'Appended to student monthly invoice on approval'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                                <button
                                    type="button"
                                    onClick={() => setSelectedPenaltyDetail(null)}
                                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                                >
                                    Close Details
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            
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
