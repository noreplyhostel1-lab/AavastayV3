import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
    Clock, CheckCircle2, XCircle, X, Search, QrCode,
    Loader2, ArrowRight, LayoutGrid, List,
    MapPin, FileText, Building
} from 'lucide-react';
import Toast from '../../admin/components/Toast';
import LeaveReviewModal from '../../../components/LeaveReviewModal';
import Pagination from '../../../components/Pagination';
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
        totalCount,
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
                                        className={`bg-white dark:bg-slate-900 border flex border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/50 hover:shadow-xl hover:shadow-orange-500/10 transition-all group overflow-hidden relative cursor-pointer min-w-0
                                            ${layoutView === 'card' ? 'flex-col rounded-[2rem] p-4 sm:p-6 gap-3.5 sm:gap-4' : 'flex-col sm:flex-row items-start sm:items-center justify-between rounded-3xl p-4 sm:p-5 gap-3.5 sm:gap-5'}`}
                                        onClick={() => { setSelectedLeave(l); setAdminRemarks(''); }}
                                    >
                                        {layoutView === 'card' ? (
                                            <>
                                                {/* Identity — strict 2-column: name | status / leave type | room */}
                                                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900/50 text-orange-600 dark:text-orange-400 flex items-center justify-center font-black text-xs sm:text-sm shrink-0">
                                                            {l.tenant_name ? l.tenant_name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() : '?'}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">Student</p>
                                                            <h3 className="font-black text-slate-900 dark:text-white text-sm sm:text-base truncate">{l.tenant_name || 'Unknown Tenant'}</h3>
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end items-start min-w-0">
                                                        <StatusBadge status={l.status} />
                                                    </div>
                                                    <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800 min-w-0">
                                                        <FileText size={13} className="text-orange-500 dark:text-orange-400 shrink-0" />
                                                        <span className="text-[11px] sm:text-xs font-extrabold text-slate-700 dark:text-slate-300 truncate">{l.leave_type || 'Leave'}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800 min-w-0 justify-end">
                                                        <span className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest shrink-0">Room</span>
                                                        <span className="text-[11px] sm:text-xs font-extrabold text-slate-700 dark:text-slate-300 truncate">{l.room_number}</span>
                                                    </div>
                                                </div>

                                                {/* Hostel — full name, never truncated */}
                                                <div className="flex items-start gap-2.5 bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-3 sm:p-3.5 border border-slate-100 dark:border-slate-800 min-w-0">
                                                    <Building size={16} className="text-orange-500 dark:text-orange-400 shrink-0 mt-0.5" />
                                                    <div className="min-w-0">
                                                        <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">Hostel</p>
                                                        <p className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-200 leading-snug break-words">{l.hostel_name}</p>
                                                    </div>
                                                </div>

                                                {/* Duration — two clean date blocks */}
                                                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                                                    <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950/50 p-3 sm:p-3.5 min-w-0">
                                                        <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Leave Out</p>
                                                        <p className="font-extrabold text-slate-800 dark:text-slate-200 text-sm sm:text-base whitespace-nowrap">{formatLeaveDate(l.from_date)}</p>
                                                    </div>
                                                    <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950/50 p-3 sm:p-3.5 min-w-0">
                                                        <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Return By</p>
                                                        <p className="font-extrabold text-slate-800 dark:text-slate-200 text-sm sm:text-base whitespace-nowrap">{formatLeaveDate(l.to_date)}</p>
                                                    </div>
                                                </div>

                                                {/* Destination — full, wraps */}
                                                <div className="flex items-start gap-2.5 min-w-0">
                                                    <MapPin size={15} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                                                    <div className="min-w-0">
                                                        <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">Destination</p>
                                                        <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 break-words">{l.destination_address || 'Not specified'}</p>
                                                    </div>
                                                </div>

                                                {/* Leave reason — full, wraps */}
                                                <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 sm:p-3.5 min-w-0">
                                                    <p className="text-[9px] sm:text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Leave Reason</p>
                                                    <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed break-words">{l.reason || 'No reason provided'}</p>
                                                </div>

                                                {/* Review CTA */}
                                                <div className="mt-auto pt-1">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setSelectedLeave(l); setAdminRemarks(''); }}
                                                        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white font-extrabold text-sm shadow-sm transition-colors active:scale-[0.99]"
                                                    >
                                                        Review Application <ArrowRight size={16} />
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full pl-3 gap-4">
                                                <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-y-3 gap-x-4 items-center w-full">
                                                    <div className="sm:col-span-4 min-w-0">
                                                        <h3 className="font-black text-slate-900 dark:text-white text-lg group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors truncate">{l.tenant_name}</h3>
                                                        <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1.5 text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1 min-w-0">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <Building size={12} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                                <span className="truncate">{l.hostel_name}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <span className="opacity-50 px-0.5 hidden sm:inline shrink-0">•</span>
                                                                <span className="sm:hidden text-slate-400/70 shrink-0">Rm</span>
                                                                <span className="shrink-0"><span className="hidden sm:inline">Rm </span>{l.room_number}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="sm:col-span-4 bg-slate-50/50 dark:bg-slate-950/50 sm:bg-transparent rounded-xl p-2.5 sm:p-0 min-w-0">
                                                        <p className="font-extrabold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5 whitespace-nowrap">
                                                            <Clock size={14} className="text-orange-400 shrink-0" />
                                                            {formatLeaveDate(l.from_date)}
                                                            <span className="text-slate-300 dark:text-slate-700 mx-1">→</span>
                                                            {formatLeaveDate(l.to_date)}
                                                        </p>
                                                        <p className="text-[10px] font-black text-orange-600 dark:text-orange-400 mt-1 uppercase tracking-widest">{l.leave_type}</p>
                                                    </div>
                                                    <div className="sm:col-span-4 bg-slate-50/50 dark:bg-slate-950/50 sm:bg-transparent rounded-xl p-2.5 sm:p-0 min-w-0">
                                                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 truncate min-w-0">
                                                            <MapPin size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                                            <span className="truncate">{l.destination_address || 'Not specified'}</span>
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
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-2 sm:p-3 border border-slate-200 dark:border-slate-800 shadow-sm mt-6 transition-colors">
                                <Pagination
                                    currentPage={currentPage}
                                    totalPages={totalPages}
                                    onPageChange={setCurrentPage}
                                    itemsPerPage={LEAVE_REQUESTS_PER_PAGE}
                                    totalItems={totalCount}
                                />
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Application Review Modal */}
            <LeaveReviewModal
                isOpen={!!selectedLeave}
                leave={selectedLeave}
                onClose={() => setSelectedLeave(null)}
                onUpdateStatus={handleUpdateStatus}
                isUpdating={isUpdating}
            />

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
