import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
    Clock, CheckCircle2, XCircle, X, Search, QrCode,
    Calendar, Loader2, ArrowRight, LayoutGrid, List,
    MapPin, FileText, Phone, Building, User,
    ChevronLeft, ChevronRight
} from 'lucide-react';
import Toast from '../../admin/components/Toast';
import { useWardenLeaveRequests } from '../hooks/useWardenLeaveRequests';
import { formatLeaveDate } from '../utils/wardenLeaveRequestsUtils';
import { LEAVE_REQUESTS_PER_PAGE } from '../constants/wardenLeaveRequestsConstants';

const StatusBadge = ({ status }) => {
    switch (status) {
        case 'Pending':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-amber-100/50 dark:border-amber-900/50 shadow-sm shrink-0">
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse border border-amber-200 dark:border-amber-800"></span> Pending
                </span>
            );
        case 'Approved':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-emerald-100/50 dark:border-emerald-900/50 shadow-sm shrink-0">
                    <CheckCircle2 size={14} className="text-emerald-500 dark:text-emerald-400" /> Approved
                </span>
            );
        case 'Verified':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-orange-100/50 dark:border-orange-900/50 shadow-sm shrink-0">
                    <QrCode size={14} className="text-orange-500 dark:text-orange-400" /> Scanned
                </span>
            );
        case 'Rejected':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-rose-100/50 dark:border-rose-900/50 shadow-sm shrink-0">
                    <XCircle size={14} className="text-rose-500 dark:text-rose-400" /> Rejected
                </span>
            );
        case 'Expired':
            return (
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-700/50 shadow-sm shrink-0">
                    <Clock size={14} className="text-slate-400 dark:text-slate-500" /> Expired
                </span>
            );
        default:
            return (
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl shadow-sm shrink-0">
                    {status}
                </span>
            );
    }
};

export default function WardenLeaveRequests() {
    const {
        viewMode,
        setViewMode,
        layoutView,
        setLayoutView,
        searchQuery,
        setSearchQuery,
        currentPage,
        setCurrentPage,
        totalPages,
        isLoading,
        toast,
        setToast,
        selectedLeave,
        setSelectedLeave,
        adminRemarks,
        setAdminRemarks,
        isUpdating,
        filteredLeaves,
        paginatedLeaves,
        handleUpdateStatus
    } = useWardenLeaveRequests();

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-100 pb-24 md:pb-12 transition-colors duration-200">
            {/* Header - Glassmorphism, Responsive */}
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 shadow-sm transition-colors">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="py-4 md:py-6 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <span className="bg-orange-100 dark:bg-orange-950/40 p-2 sm:p-2.5 rounded-2xl shadow-inner border border-orange-200/50 dark:border-orange-900/40 shrink-0">
                                <FileText className="text-orange-600 dark:text-orange-400" size={24} strokeWidth={2.5} />
                            </span>
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-none">Leave Requests</h1>
                                <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mt-1">Manage and verify tenant applications</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
                {/* Filters Row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 mb-6 sm:mb-8 w-full">
                    {/* View Mode Toggle */}
                    <div className="flex bg-white/60 dark:bg-slate-900/60 backdrop-blur-md p-1.5 rounded-2xl w-full md:w-auto shadow-sm border border-slate-200/60 dark:border-slate-800 font-extrabold relative z-0">
                        <div className={`absolute inset-y-1.5 w-[calc(50%-0.375rem)] rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700 transition-all duration-300 ease-out z-10 ${viewMode === 'active' ? 'left-1.5' : 'left-[calc(50%+0.1875rem)]'}`} />
                        <button
                            onClick={() => setViewMode('active')}
                            className={`relative z-20 flex-1 md:w-40 px-4 py-2.5 rounded-xl text-sm transition-colors text-center ${viewMode === 'active' ? 'text-orange-600 dark:text-orange-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                        >
                            Action Center
                        </button>
                        <button
                            onClick={() => setViewMode('history')}
                            className={`relative z-20 flex-1 md:w-40 px-4 py-2.5 rounded-xl text-sm transition-colors text-center ${viewMode === 'history' ? 'text-orange-600 dark:text-orange-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                        >
                            Past Logs
                        </button>
                    </div>

                    {/* Search & Layout Toggles */}
                    <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
                        <div className="relative flex-1 md:w-64 lg:w-80 group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-orange-500 transition-colors" size={18} strokeWidth={2.5} />
                            <input
                                type="text"
                                placeholder="Search tenant or room..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all shadow-sm placeholder:font-semibold placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            />
                        </div>
                        <div className="hidden sm:flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 shadow-sm shrink-0">
                            <button
                                onClick={() => setLayoutView('card')}
                                className={`p-2.5 rounded-xl transition-all ${layoutView === 'card' ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 shadow-sm border border-orange-100 dark:border-orange-900/50' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
                            >
                                <LayoutGrid size={18} strokeWidth={2.5} />
                            </button>
                            <button
                                onClick={() => setLayoutView('list')}
                                className={`p-2.5 rounded-xl transition-all ${layoutView === 'list' ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 shadow-sm border border-orange-100 dark:border-orange-900/50' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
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
                        <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Syncing database records...</p>
                    </div>
                ) : filteredLeaves.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 bg-white/50 dark:bg-slate-900/50 border-2 border-slate-200 dark:border-slate-800 border-dashed rounded-[2rem] min-h-[300px] transition-colors">
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 mb-4">
                            <FileText size={48} className="text-slate-300 dark:text-slate-600" strokeWidth={1} />
                        </div>
                        <p className="text-lg font-black text-slate-700 dark:text-slate-200">No {viewMode === 'active' ? 'pending or active' : 'past'} requests</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400 font-semibold mt-1 text-center max-w-sm">Tenant leaves and exit passes will appear here once submitted.</p>
                    </div>
                ) : (
                    <>
                        <div className={`grid gap-4 sm:gap-6 ${layoutView === 'card' ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1 lg:grid-cols-2'}`}>
                            <AnimatePresence mode="popLayout">
                                {paginatedLeaves.map((l) => (
                                    <motion.div
                                        key={l.id}
                                        layout
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        whileHover={{ y: -4 }}
                                        transition={{ duration: 0.2 }}
                                        className={`bg-white dark:bg-slate-900 border flex border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/50 hover:shadow-xl hover:shadow-orange-500/10 transition-all group overflow-hidden relative cursor-pointer
                                            ${layoutView === 'card' ? 'flex-col rounded-[2rem] p-5 sm:p-6' : 'flex-col sm:flex-row items-start sm:items-center justify-between rounded-3xl p-4 sm:p-5'}`}
                                        onClick={() => { setSelectedLeave(l); setAdminRemarks(''); }}
                                    >
                                        {/* Left Accent Bar */}
                                        <div className={`absolute top-0 bottom-0 left-0 w-1.5 sm:w-2 transition-colors ${l.status === 'Pending' ? 'bg-amber-400' :
                                            l.status === 'Approved' ? 'bg-emerald-400' :
                                                l.status === 'Verified' ? 'bg-orange-500' :
                                                    l.status === 'Rejected' ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-700'
                                            }`}></div>

                                        {layoutView === 'card' ? (
                                            <>
                                                <div className="flex items-start justify-between mb-4 pl-3 sm:pl-4 gap-2">
                                                    <div className="flex-1 min-w-0 pr-2">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <h3 className="font-black text-slate-900 dark:text-white text-lg sm:text-xl group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors truncate">{l.tenant_name}</h3>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest truncate">
                                                            <Building size={12} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                            <span className="truncate">{l.hostel_name}</span>
                                                            <span className="opacity-50">•</span>
                                                            {l.room_number !== 'N/A' && <span>Rm {l.room_number}</span>}
                                                        </div>
                                                    </div>
                                                    <StatusBadge status={l.status} />
                                                </div>

                                                <div className="bg-slate-50/70 dark:bg-slate-950/70 rounded-2xl p-4 mb-4 ml-3 sm:ml-4 border border-slate-100 dark:border-slate-800 flex-1">
                                                    <div className="flex items-center justify-between gap-2 mb-3">
                                                        <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                                            <Calendar size={14} className="text-orange-400" /> Duration
                                                        </span>
                                                        <span className="text-[10px] sm:text-xs font-black text-orange-600 dark:text-orange-400 bg-orange-100/50 dark:bg-orange-950/40 px-2 py-0.5 rounded-lg border border-orange-200/50 dark:border-orange-900/50">
                                                            {l.leave_type}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex-1">
                                                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold mb-0.5 uppercase tracking-wider">Leave Out</p>
                                                            <p className="font-extrabold text-slate-800 dark:text-slate-200 text-sm sm:text-base">
                                                                {formatLeaveDate(l.from_date)}
                                                            </p>
                                                        </div>
                                                        <div className="w-8 h-px bg-slate-300 dark:bg-slate-700"></div>
                                                        <div className="flex-1 text-right">
                                                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold mb-0.5 uppercase tracking-wider">Return By</p>
                                                            <p className="font-extrabold text-slate-800 dark:text-slate-200 text-sm sm:text-base">
                                                                {formatLeaveDate(l.to_date)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="mt-auto ml-3 sm:ml-4 flex items-center justify-between text-xs gap-2">
                                                    <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100/80 dark:bg-slate-800/80 rounded-xl font-bold text-slate-600 dark:text-slate-300 max-w-[60%] border border-slate-200/50 dark:border-slate-700/50 truncate">
                                                        <MapPin size={14} className="text-orange-500 dark:text-orange-400 shrink-0" />
                                                        <span className="truncate">{l.destination_address || 'Not specified'}</span>
                                                    </div>
                                                    <button className="text-orange-600 dark:text-orange-400 font-extrabold group-hover:text-amber-500 dark:group-hover:text-amber-400 flex items-center gap-1.5 bg-orange-50 dark:bg-orange-950/40 group-hover:bg-amber-50 dark:group-hover:bg-amber-950/40 px-3.5 py-2 rounded-xl transition-all border border-orange-100 dark:border-orange-900/50 group-hover:border-amber-200 dark:group-hover:border-amber-900/50 shrink-0">
                                                        Review <ArrowRight size={14} />
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full pl-3 gap-4">
                                                <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-y-3 gap-x-4 items-center w-full">
                                                    <div className="sm:col-span-4">
                                                        <h3 className="font-black text-slate-900 dark:text-white text-lg group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors truncate">{l.tenant_name}</h3>
                                                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">
                                                            <Building size={12} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                            <span className="truncate">{l.hostel_name}</span>
                                                            <span className="opacity-50 px-0.5">•</span>
                                                            Rm {l.room_number}
                                                        </div>
                                                    </div>
                                                    <div className="sm:col-span-4 bg-slate-50/50 dark:bg-slate-950/50 sm:bg-transparent rounded-xl p-2.5 sm:p-0">
                                                        <p className="font-extrabold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
                                                            <Clock size={14} className="text-orange-400" />
                                                            {formatLeaveDate(l.from_date)}
                                                            <span className="text-slate-300 dark:text-slate-700 mx-1">→</span>
                                                            {formatLeaveDate(l.to_date)}
                                                        </p>
                                                        <p className="text-[10px] font-black text-orange-600 dark:text-orange-400 mt-1 uppercase tracking-widest">{l.leave_type}</p>
                                                    </div>
                                                    <div className="sm:col-span-4 bg-slate-50/50 dark:bg-slate-950/50 sm:bg-transparent rounded-xl p-2.5 sm:p-0">
                                                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 truncate">
                                                            <MapPin size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                            {l.destination_address || 'Not specified'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex flex-row-reverse sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-800">
                                                    <StatusBadge status={l.status} />
                                                    <button className="text-orange-600 dark:text-orange-400 font-extrabold flex items-center gap-1 text-xs sm:opacity-0 sm:-translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all bg-orange-50 dark:bg-orange-950/40 sm:bg-transparent px-3.5 py-2 sm:p-0 rounded-xl">
                                                        Review <ArrowRight size={14} className="sm:hidden" />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>

                        {/* Pagination Bar */}
                        {filteredLeaves.length > 0 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mt-6 transition-colors">
                                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center sm:text-left">
                                    Showing <span className="font-bold text-slate-800 dark:text-white">{((currentPage - 1) * LEAVE_REQUESTS_PER_PAGE) + 1}</span> to <span className="font-bold text-slate-800 dark:text-white">{Math.min(currentPage * LEAVE_REQUESTS_PER_PAGE, filteredLeaves.length)}</span> of <span className="font-bold text-slate-800 dark:text-white">{filteredLeaves.length}</span> requests
                                </p>

                                <div className="flex items-center gap-1.5 flex-wrap justify-center">
                                    <button
                                        onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 text-xs font-bold"
                                    >
                                        <ChevronLeft size={16} /> <span className="hidden sm:inline">Prev</span>
                                    </button>

                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                        <button
                                            key={page}
                                            onClick={() => setCurrentPage(page)}
                                            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-xs font-bold transition-all ${currentPage === page
                                                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                                                : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                                }`}
                                        >
                                            {page}
                                        </button>
                                    ))}

                                    <button
                                        onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 text-xs font-bold"
                                    >
                                        <span className="hidden sm:inline">Next</span> <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Application Review Modal - Rendered via Portal */}
            {typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {selectedLeave && (
                        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                                onClick={() => !isUpdating && setSelectedLeave(null)}
                            />
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                                className="bg-white dark:bg-slate-900 w-full max-w-xl md:max-w-2xl rounded-3xl shadow-2xl overflow-hidden relative z-10 flex flex-col max-h-[90vh] sm:max-h-[85vh] border border-slate-100 dark:border-slate-800 transition-colors"
                            >
                                <div className="p-4 sm:p-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50 shrink-0">
                                    <div className="flex items-center gap-3 w-full pr-8">
                                        <div className={`p-2.5 sm:p-3 rounded-2xl shadow-inner ${selectedLeave.status === 'Pending' ? 'bg-amber-100/50 dark:bg-amber-950/50' : 'bg-slate-100 dark:bg-slate-800'}`}>
                                            <FileText className={selectedLeave.status === 'Pending' ? 'text-amber-500 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'} size={22} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">Application Review</h2>
                                            <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5">{selectedLeave.leave_type}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => !isUpdating && setSelectedLeave(null)}
                                        className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-full transition-colors shrink-0"
                                    >
                                        <X size={18} strokeWidth={2.5} />
                                    </button>
                                </div>

                                <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-5 hide-scrollbar bg-slate-50/30 dark:bg-slate-950/30">
                                    {/* Status & Duration Banner */}
                                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/60 dark:border-slate-800 shadow-sm rounded-3xl relative overflow-hidden">
                                        <div className={`absolute top-0 left-0 bottom-0 w-2 ${selectedLeave.status === 'Pending' ? 'bg-amber-400' :
                                            selectedLeave.status === 'Approved' ? 'bg-emerald-400' :
                                                selectedLeave.status === 'Verified' ? 'bg-orange-500' :
                                                    selectedLeave.status === 'Rejected' ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-700'
                                            }`}></div>

                                        <div className="pl-2">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 flex items-center gap-1.5">
                                                <Clock size={12} /> Current Status
                                            </p>
                                            <StatusBadge status={selectedLeave.status} />
                                            {selectedLeave.verify_token && (
                                                <p className="mt-3 text-[10px] font-black tracking-widest text-slate-400 dark:text-slate-500 uppercase">
                                                    Token ID: <span className="text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded ml-1">{selectedLeave.verify_token.split('-')[1]}</span>
                                                </p>
                                            )}
                                        </div>
                                        <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 pt-3 sm:pt-0 sm:pl-5 pr-1">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1.5">Sanctioned Duration</p>
                                            <p className="text-base sm:text-lg font-black text-orange-600 dark:text-orange-400 tracking-tight leading-none mb-1">
                                                {formatLeaveDate(selectedLeave.from_date)}
                                                <span className="text-orange-300 dark:text-orange-700 mx-1.5">→</span>
                                                {formatLeaveDate(selectedLeave.to_date)}
                                            </p>
                                            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                                (Inclusive of travel days)
                                            </p>
                                        </div>
                                    </div>

                                    {/* Identity & Sub Details */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm p-4 sm:p-5 rounded-3xl">
                                            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                                                <User size={16} className="text-slate-500 dark:text-slate-400" />
                                            </div>
                                            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Tenant Identity</p>
                                            <p className="font-black text-slate-900 dark:text-white text-lg leading-snug">{selectedLeave.tenant_name}</p>
                                            <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-2.5 mt-2 border border-slate-100 dark:border-slate-800">
                                                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-1.5 font-mono">
                                                    <Phone size={14} className="text-slate-400 dark:text-slate-500" /> {selectedLeave.tenant_mobile}
                                                </p>
                                                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2 truncate">
                                                    <Building size={14} className="text-slate-400 dark:text-slate-500 shrink-0" /> Rm {selectedLeave.room_number} · {selectedLeave.hostel_name}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-2 bg-orange-50/70 dark:bg-orange-950/30 p-4 sm:p-5 rounded-3xl border border-orange-100 dark:border-orange-900/40">
                                            <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm mb-3">
                                                <MapPin size={16} className="text-orange-500 dark:text-orange-400" />
                                            </div>
                                            <p className="text-[10px] font-black text-orange-500 dark:text-orange-400 uppercase tracking-widest">Destination Address</p>
                                            <p className="font-extrabold text-slate-800 dark:text-slate-200 text-sm leading-snug break-words">
                                                {selectedLeave.destination_address || 'Not specified by tenant'}
                                            </p>

                                            <div className="pt-3 mt-3 border-t border-orange-200/50 dark:border-orange-900/40">
                                                <p className="text-[10px] font-black text-orange-500 dark:text-orange-400 uppercase tracking-widest mb-1">Guardian Contact</p>
                                                <p className="text-sm font-black text-slate-800 dark:text-slate-200 tracking-wide font-mono flex items-center gap-1.5">
                                                    {selectedLeave.guardian_contact || 'N/A'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Reason Block */}
                                    <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800 shadow-sm">
                                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                            <FileText size={14} /> Official Reason Provided
                                        </p>
                                        <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                                            {selectedLeave.reason || 'No reason specified.'}
                                        </p>
                                    </div>

                                    {/* Input / Remarks logic */}
                                    {selectedLeave.status === 'Pending' && (
                                        <div className="space-y-2 pt-1">
                                            <label className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest flex items-center gap-1">
                                                Official Remarks (Optional)
                                            </label>
                                            <textarea
                                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 transition-all resize-none shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                                rows="2"
                                                placeholder="Add remarks before taking action..."
                                                value={adminRemarks}
                                                onChange={(e) => setAdminRemarks(e.target.value)}
                                            ></textarea>
                                        </div>
                                    )}

                                    {/* Existing Remarks */}
                                    {selectedLeave.status !== 'Pending' && selectedLeave.reviewer_remark && (
                                        <div className={`p-4 rounded-2xl border ${selectedLeave.status === 'Approved' || selectedLeave.status === 'Verified' ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/60' : 'bg-rose-50 dark:bg-rose-950/40 border-rose-100 dark:border-rose-900/60'}`}>
                                            <p className={`text-[10px] font-black uppercase tracking-widest mb-1.5 ${selectedLeave.status === 'Approved' || selectedLeave.status === 'Verified' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                                Reviewer Remarks
                                            </p>
                                            <p className={`text-xs sm:text-sm font-bold ${selectedLeave.status === 'Approved' || selectedLeave.status === 'Verified' ? 'text-emerald-900 dark:text-emerald-200' : 'text-rose-900 dark:text-rose-200'}`}>
                                                {selectedLeave.reviewer_remark}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* Action Buttons - Always at bottom */}
                                {selectedLeave.status === 'Pending' && (
                                    <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-3 shrink-0">
                                        <button
                                            className="flex-1 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-2 border-rose-100 dark:border-rose-900/60 hover:border-rose-200 dark:hover:border-rose-800 py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide transition-all disabled:opacity-50"
                                            onClick={() => handleUpdateStatus('Rejected')}
                                            disabled={isUpdating}
                                        >
                                            REJECT
                                        </button>
                                        <button
                                            className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide transition-all shadow-[0_8px_20px_rgb(16,185,129,0.3)] disabled:opacity-50 flex items-center justify-center"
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
                </AnimatePresence>,
                document.body
            )}

            {toast.show && (
                <Toast
                    isOpen={!!toast.message}
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast({ message: '', type: 'success' })}
                />
            )}
        </div>
    );
}
