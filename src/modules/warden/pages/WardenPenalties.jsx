import React, { useState } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useWardenPenalties } from '../hooks/useWardenPenalties';
import { PENALTY_STATUS_TABS, PENALTY_ITEMS_PER_PAGE } from '../constants/wardenPenaltiesConstants';
import { AlertTriangle, ShieldAlert, FileText, IndianRupee, Search, ChevronLeft, ChevronRight, Building2 } from 'lucide-react';
import Toast from '../../admin/components/Toast';
import { getPenaltyStatusStyle } from '../../admin/utils/penaltyConstants';

export default function WardenPenalties() {
    const { user, hostels: contextHostels } = useWardenAuth();
    const [selectedHostelId, setSelectedHostelId] = useState('');
    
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
                    {/* Header - Mobile version (Only text "Penalties") */}
                    <div className="block sm:hidden px-1 pt-1 pb-1">
                        <h1 className="text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight">
                            Penalties
                        </h1>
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
                                    placeholder="Search by student ID, room, or reason..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                                />
                            </div>

                            {/* Hostel Selector if multiple hostels */}
                            {contextHostels && contextHostels.length > 1 && (
                                <div className="relative sm:w-56 shrink-0">
                                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
                                    <select
                                        value={selectedHostelId}
                                        onChange={(e) => setSelectedHostelId(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-9 pr-8 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-orange-500 cursor-pointer appearance-none truncate"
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
                            {PENALTY_STATUS_TABS.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setStatusFilter(tab.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                                        statusFilter === tab.id
                                            ? 'bg-orange-600 text-white shadow-sm'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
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
                                            {paginatedPenalties.map((penalty) => (
                                                <tr key={penalty.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                                    <td className="py-4 px-6">
                                                        <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                                                            {penalty.local_tenant_id}
                                                        </div>
                                                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                                                            Room: {penalty.room_number || 'N/A'}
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
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile Cards View */}
                                <div className="block md:hidden divide-y divide-slate-200 dark:divide-slate-800">
                                    {paginatedPenalties.map((penalty) => (
                                        <div key={penalty.id} className="p-4 space-y-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <span className="font-black text-sm text-slate-900 dark:text-white block">
                                                        {penalty.local_tenant_id}
                                                    </span>
                                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                                        {penalty.hostel_name} • Room {penalty.room_number || 'N/A'}
                                                    </span>
                                                </div>
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${getPenaltyStatusStyle(penalty.status)}`}>
                                                    {penalty.status}
                                                </span>
                                            </div>

                                            <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                                                <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 min-w-0 pr-2">
                                                    <FileText size={14} className="text-slate-400 shrink-0" />
                                                    <span className="truncate">{penalty.reason}</span>
                                                </div>
                                                <span className="font-black text-rose-600 dark:text-rose-400 shrink-0 text-sm">
                                                    ₹{Number(penalty.amount).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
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
                                                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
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
                                                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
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
