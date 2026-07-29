import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
    UserCheck, Clock, CheckCircle2,
    XCircle, X, Search, QrCode, Phone,
    Calendar, Loader2, ArrowRight,
    LayoutGrid, List, MapPin, Building,
    ChevronLeft, ChevronRight
} from 'lucide-react';
import Toast from '../../admin/components/Toast';
import QRScannerModal from '../../admin/components/QRScannerModal';
import { useWardenVisitorPasses } from '../hooks/useWardenVisitorPasses';
import { formatPassDate, formatTimeRange } from '../utils/wardenVisitorPassesUtils';
import { VISITOR_PASSES_PER_PAGE } from '../constants/wardenVisitorPassesConstants';

const StatusBadge = ({ status }) => {
    switch (status) {
        case 'Pending':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg sm:rounded-xl border border-amber-100 dark:border-amber-900/60 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse"></span> Pending
                </span>
            );
        case 'Approved':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg sm:rounded-xl border border-emerald-100 dark:border-emerald-900/60 shrink-0">
                    <CheckCircle2 size={11} strokeWidth={3} /> Approved
                </span>
            );
        case 'Rejected':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded-lg sm:rounded-xl border border-rose-100 dark:border-rose-900/60 shrink-0">
                    <XCircle size={11} strokeWidth={3} /> Rejected
                </span>
            );
        case 'Used':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 rounded-lg sm:rounded-xl border border-blue-100 dark:border-blue-900/60 shrink-0">
                    <UserCheck size={11} strokeWidth={3} /> Used
                </span>
            );
        case 'Expired':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg sm:rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
                    <Clock size={11} strokeWidth={3} /> Expired
                </span>
            );
        default:
            return null;
    }
};

export default function WardenVisitorPasses() {
    const {
        viewMode,
        setViewMode,
        searchQuery,
        setSearchQuery,
        layoutView,
        setLayoutView,
        currentPage,
        setCurrentPage,
        totalPages,
        toast,
        setToast,
        selectedPass,
        setSelectedPass,
        isScannerOpen,
        setIsScannerOpen,
        adminRemarks,
        setAdminRemarks,
        isUpdating,
        isLoading,
        filteredPasses,
        paginatedPasses,
        handleUpdateStatus,
        handleScan
    } = useWardenVisitorPasses();

    return (
        <div className="w-full max-w-7xl animate-in fade-in duration-500 pb-12 mx-auto px-4 md:px-8 mt-4 sm:mt-6 text-slate-800 dark:text-slate-100">
            <div className="space-y-5 sm:space-y-6">

                {/* Header Section - Mobile version (Text only + Toggle Buttons) */}
                <div className="block sm:hidden space-y-3 px-1 pt-1 pb-1">
                    <h1 className="text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
                        <UserCheck className="text-orange-500 shrink-0" size={24} strokeWidth={2.5} />
                        Visitor Passes
                    </h1>

                    <div className="w-full bg-slate-100/70 dark:bg-slate-800/70 p-1 rounded-full flex items-center shadow-inner border border-slate-200/50 dark:border-slate-700/50">
                        <button
                            onClick={() => setViewMode('active')}
                            className={`flex-1 px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 ${viewMode === 'active'
                                ? 'text-orange-600 dark:text-orange-400 bg-white dark:bg-slate-900 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                        >
                            Pending Activity
                        </button>
                        <button
                            onClick={() => setViewMode('history')}
                            className={`flex-1 px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 ${viewMode === 'history'
                                ? 'text-slate-900 dark:text-white bg-white dark:bg-slate-900 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                        >
                            History Records
                        </button>
                    </div>
                </div>

                {/* Header Section - Desktop version */}
                <div className="hidden sm:flex bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 relative overflow-hidden transition-colors">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <div className="bg-orange-50 dark:bg-orange-950/40 p-1.5 rounded-lg text-orange-600 dark:text-orange-400">
                                <UserCheck size={16} />
                            </div>
                            <span className="text-xs font-black uppercase tracking-widest text-orange-600 dark:text-orange-400">Gate Security</span>
                        </div>
                        <h1 className="text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight">Visitor Passes</h1>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">Manage and authorize tenant entry requests securely.</p>
                    </div>

                    {/* Toggle Buttons */}
                    <div className="flex w-full md:w-auto bg-slate-100/70 dark:bg-slate-800/70 p-1 sm:p-1.5 rounded-full border border-slate-200/50 dark:border-slate-700/50 shrink-0">
                        <button
                            onClick={() => setViewMode('active')}
                            className={`flex-1 md:flex-none whitespace-nowrap text-center px-4 py-2 sm:px-6 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${viewMode === 'active'
                                ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                        >
                            Pending Activity
                        </button>
                        <button
                            onClick={() => setViewMode('history')}
                            className={`flex-1 md:flex-none whitespace-nowrap text-center px-4 py-2 sm:px-6 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${viewMode === 'history'
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                        >
                            History Records
                        </button>
                    </div>
                </div>

                {/* Search and Layout Toolbar */}
                <div className="flex flex-col md:flex-row gap-3 sm:gap-4 mb-6">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                        <input
                            type="text"
                            placeholder="Search by pass id, visitor name, tenant, or room..."
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl pl-11 pr-4 py-3.5 text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-orange-500 transition-all shadow-sm"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 rounded-2xl shrink-0 self-end md:self-auto shadow-sm">
                        <button
                            onClick={() => setLayoutView('card')}
                            className={`p-2.5 rounded-xl transition-all ${layoutView === 'card' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200/60 dark:border-slate-700' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                        >
                            <LayoutGrid size={18} />
                        </button>
                        <button
                            onClick={() => setLayoutView('list')}
                            className={`p-2.5 rounded-xl transition-all ${layoutView === 'list' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200/60 dark:border-slate-700' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                        >
                            <List size={18} />
                        </button>
                    </div>
                </div>

                {/* List / Grid Display */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                        <Loader2 className="animate-spin mb-4 text-orange-500" size={32} />
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Syncing with active assigned properties...</p>
                    </div>
                ) : filteredPasses.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-dashed rounded-[2rem] h-64 transition-colors">
                        <UserCheck size={48} className="mb-4 text-slate-300 dark:text-slate-600" strokeWidth={1.5} />
                        <p className="text-base font-bold text-slate-700 dark:text-slate-200">No Visitor Passes Found</p>
                        <p className="text-sm text-slate-400 dark:text-slate-500 font-medium">Any incoming passes for your assigned hostels will appear here.</p>
                    </div>
                ) : (
                    <>
                        <div className={layoutView === 'card' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6" : "flex flex-col gap-3 sm:gap-4"}>
                            {paginatedPasses.map((pass) => (
                                <motion.div
                                    key={pass.id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`bg-white dark:bg-slate-900 border flex border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/50 hover:shadow-xl hover:shadow-orange-500/10 transition-all group overflow-hidden relative cursor-pointer ${layoutView === 'card' ? 'flex-col rounded-[1.5rem] p-4 sm:p-5' : 'flex-col sm:flex-row items-start sm:items-center justify-between rounded-2xl p-4 sm:p-5'
                                        }`}
                                    onClick={() => setSelectedPass(pass)}
                                >
                                    {/* Status Strip Indicator */}
                                    <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${pass.status === 'Pending' ? 'bg-amber-400' : pass.status === 'Approved' ? 'bg-emerald-400' : pass.status === 'Rejected' ? 'bg-rose-400' : 'bg-slate-400'}`}></div>

                                    {layoutView === 'card' ? (
                                        <>
                                            <div className="flex justify-between items-start mb-3 sm:mb-4 ml-2 gap-2">
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="font-extrabold text-slate-900 dark:text-white text-lg sm:text-xl group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors truncate">{pass.visitor_name}</h3>
                                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase mt-1 tracking-wider flex-wrap">
                                                        <span className="bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-md border border-orange-100 dark:border-orange-900/50">{pass.pass_uid}</span>
                                                        <span className="mx-0.5">•</span>
                                                        <span>{pass.relation}</span>
                                                    </div>
                                                </div>
                                                <StatusBadge status={pass.status} />
                                            </div>

                                            <div className="bg-slate-50/80 dark:bg-slate-950/80 rounded-xl p-3.5 grid grid-cols-2 gap-3 sm:gap-4 mb-4 ml-2 border border-slate-100 dark:border-slate-800 group-hover:bg-orange-50/50 dark:group-hover:bg-orange-950/20 group-hover:border-orange-100 dark:group-hover:border-orange-900/40 transition-colors">
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1"><MapPin size={10} /> Destination</p>
                                                    <p className="font-bold text-slate-700 dark:text-slate-300 text-xs sm:text-sm mt-1 truncate leading-tight">
                                                        {pass.hostel_name}
                                                    </p>
                                                    <p className="font-semibold text-slate-500 dark:text-slate-400 text-xs leading-tight mt-0.5 truncate">{pass.tenant_name}</p>
                                                    <p className="font-bold text-orange-600 dark:text-orange-400 text-[11px] leading-tight mt-0.5">Room {pass.room_number}</p>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1"><Calendar size={10} /> Visit Schedule</p>
                                                    <p className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm mt-1 leading-tight truncate">
                                                        {formatPassDate(pass.visit_date)}
                                                    </p>
                                                    <p className="font-bold text-orange-600 dark:text-orange-400 text-xs mt-0.5 leading-tight flex items-center gap-1 truncate">
                                                        <Clock size={12} className="shrink-0" />
                                                        {formatTimeRange(pass.check_in_time, pass.check_out_time)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-auto ml-2 flex items-center justify-between text-xs gap-2">
                                                <div className="font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 p-1.5 px-3 bg-slate-100 dark:bg-slate-800 rounded-lg truncate">
                                                    <Phone size={14} className="text-slate-400 dark:text-slate-500 shrink-0" /> {pass.visitor_phone}
                                                </div>
                                                <span className="text-orange-500 dark:text-orange-400 font-bold group-hover:text-orange-600 dark:group-hover:text-orange-300 flex items-center gap-1 bg-orange-50 dark:bg-orange-950/40 px-3 py-1.5 rounded-lg border border-transparent group-hover:border-orange-200 dark:group-hover:border-orange-800 transition-all shrink-0">
                                                    Review <ArrowRight size={14} />
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        /* List Layout */
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full ml-3 gap-3 sm:gap-4">
                                            <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-center w-full">
                                                <div className="sm:col-span-4 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                        <h3 className="font-extrabold text-slate-900 dark:text-white text-base group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors truncate">{pass.visitor_name}</h3>
                                                        <span className="bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 px-1.5 py-0.5 rounded-md border border-orange-100 dark:border-orange-900/50 text-[10px] font-bold uppercase tracking-wider">{pass.pass_uid}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase truncate">
                                                        <span>{pass.relation}</span>
                                                        <span className="mx-0.5">•</span>
                                                        <Phone size={12} className="shrink-0" /> {pass.visitor_phone}
                                                    </div>
                                                </div>

                                                <div className="sm:col-span-4 bg-slate-50 dark:bg-slate-950 sm:bg-transparent p-2 sm:p-0 rounded-lg -ml-1 sm:ml-0 min-w-0">
                                                    <p className="font-bold text-slate-900 dark:text-white text-sm truncate">{pass.hostel_name}</p>
                                                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                                                        <span className="truncate">{pass.tenant_name}</span>
                                                        <span className="text-slate-300 dark:text-slate-700">|</span>
                                                        <span className="text-orange-600 dark:text-orange-400 font-bold whitespace-nowrap">Room {pass.room_number}</span>
                                                    </p>
                                                </div>

                                                <div className="sm:col-span-4 bg-slate-50 dark:bg-slate-950 sm:bg-transparent p-2 sm:p-0 rounded-lg -ml-1 sm:ml-0 min-w-0">
                                                    <p className="font-bold text-slate-900 dark:text-white text-sm">
                                                        {formatPassDate(pass.visit_date, { day: 'numeric', month: 'short' })}
                                                    </p>
                                                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {formatTimeRange(pass.check_in_time, pass.check_out_time)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-row-reverse sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2.5 w-full sm:w-auto mt-2 sm:mt-0 pt-2.5 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-800">
                                                <StatusBadge status={pass.status} />
                                                <button className="text-orange-600 dark:text-orange-400 font-bold flex items-center gap-1 text-xs sm:opacity-0 sm:-translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all bg-orange-50 dark:bg-orange-950/40 sm:bg-transparent px-3 py-1.5 sm:p-0 rounded-lg">
                                                    Review <ArrowRight size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                        </div>

                        {/* Pagination Bar */}
                        {filteredPasses.length > 0 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mt-6 transition-colors">
                                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center sm:text-left">
                                    Showing <span className="font-bold text-slate-800 dark:text-white">{((currentPage - 1) * VISITOR_PASSES_PER_PAGE) + 1}</span> to <span className="font-bold text-slate-800 dark:text-white">{Math.min(currentPage * VISITOR_PASSES_PER_PAGE, filteredPasses.length)}</span> of <span className="font-bold text-slate-800 dark:text-white">{filteredPasses.length}</span> passes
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
            </div>

            {/* Status Update Modal (Rendered via Portal for Mobile Responsiveness) */}
            {typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {selectedPass && (
                        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                                onClick={() => !isUpdating && setSelectedPass(null)}
                            />

                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                                className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl bg-white dark:bg-slate-900 rounded-[1.75rem] sm:rounded-3xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col max-h-[90vh] sm:max-h-[85vh] transition-colors"
                            >
                                {/* Modal Header */}
                                <div className="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50 shrink-0">
                                    <div>
                                        <h2 className="text-base sm:text-lg font-[1000] text-slate-900 dark:text-white flex items-center gap-2">
                                            Review Request <span className="text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md">#{selectedPass.pass_uid}</span>
                                        </h2>
                                    </div>
                                    <button
                                        onClick={() => !isUpdating && setSelectedPass(null)}
                                        className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors shrink-0 disabled:opacity-50"
                                        disabled={isUpdating}
                                    >
                                        <X size={18} className="sm:w-5 sm:h-5" />
                                    </button>
                                </div>

                                {/* Modal Scrollable Content */}
                                <div className="p-4 sm:p-6 overflow-y-auto hide-scrollbar flex-1 space-y-3.5 sm:space-y-5">
                                    {/* Top: Status & Document Box */}
                                    <div className="flex flex-row items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950 p-3 sm:p-4 border border-slate-100 dark:border-slate-800 rounded-xl sm:rounded-2xl">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1 flex items-center gap-1">
                                                <Clock size={11} /> Status
                                            </p>
                                            <StatusBadge status={selectedPass.status} />
                                        </div>
                                        <div className="text-right min-w-0">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5 truncate">{selectedPass.doc_type || 'ID Card'}</p>
                                            <p className="text-xs sm:text-sm font-black text-slate-800 dark:text-white tracking-wide font-mono truncate">{selectedPass.doc_number || 'N/A'}</p>
                                        </div>
                                    </div>

                                    {/* Middle: Visitor & Host Grid */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                        {/* Visitor Box */}
                                        <div className="space-y-1.5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm p-3.5 sm:p-4 rounded-xl sm:rounded-2xl min-w-0">
                                            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                                                <UserCheck size={11} /> Visitor Info
                                            </p>
                                            <p className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg truncate">{selectedPass.visitor_name}</p>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5 font-mono truncate">
                                                <Phone size={13} className="text-slate-400 dark:text-slate-500 shrink-0" /> {selectedPass.visitor_phone}
                                            </p>
                                            <div className="pt-1">
                                                <span className="inline-flex bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider border border-orange-200/50 dark:border-orange-900/40">
                                                    {selectedPass.relation}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Host Box */}
                                        <div className="space-y-1.5 bg-orange-50/70 dark:bg-orange-950/30 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-orange-100 dark:border-orange-900/40 min-w-0">
                                            <p className="text-[10px] font-black text-orange-500 dark:text-orange-400 uppercase tracking-widest flex items-center gap-1">
                                                <Building size={11} /> Target Host
                                            </p>
                                            <p className="font-black text-slate-900 dark:text-white text-base sm:text-lg leading-tight truncate">{selectedPass.hostel_name || 'N/A'}</p>
                                            <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 truncate">{selectedPass.tenant_name}</p>
                                            <div className="pt-1">
                                                <span className="inline-flex px-2 py-0.5 bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-400 font-extrabold text-[10px] rounded-md shadow-sm uppercase tracking-wider">
                                                    Room {selectedPass.room_number}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Third Section: Timing & Purpose Grid */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                        <div className="flex items-center gap-3 bg-blue-50/50 dark:bg-blue-950/30 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-blue-100/50 dark:border-blue-900/40 min-w-0">
                                            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
                                                <Calendar size={18} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Visit Schedule</p>
                                                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                                    {formatPassDate(selectedPass.visit_date, { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </p>
                                                <p className="text-xs font-bold text-blue-600 dark:text-blue-400 truncate">
                                                    {formatTimeRange(selectedPass.check_in_time, selectedPass.check_out_time)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="bg-slate-50 dark:bg-slate-950 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-center min-w-0">
                                            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1 flex items-center gap-1">Purpose of Visit</p>
                                            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug break-words">{selectedPass.purpose || 'Personal visit'}</p>
                                        </div>
                                    </div>

                                    {selectedPass.status === 'Approved' && selectedPass.verify_token && (
                                        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 p-3.5 sm:p-4 rounded-xl flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase">Verification Token</p>
                                                <p className="font-mono text-emerald-900 dark:text-emerald-200 font-bold select-all text-xs sm:text-sm mt-0.5 truncate">{selectedPass.verify_token}</p>
                                            </div>
                                            <QrCode className="text-emerald-500 dark:text-emerald-400 shrink-0" size={28} />
                                        </div>
                                    )}

                                    {selectedPass.status === 'Pending' && (
                                        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                                            <label className="text-[10px] sm:text-[11px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider">Admin Remarks (Optional)</label>
                                            <textarea
                                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-orange-500 transition-all resize-none shadow-sm"
                                                rows="2"
                                                placeholder="Enter reason for rejection or approval note..."
                                                value={adminRemarks}
                                                onChange={(e) => setAdminRemarks(e.target.value)}
                                            ></textarea>
                                        </div>
                                    )}
                                </div>

                                {/* Modal Footer Buttons */}
                                {selectedPass.status === 'Pending' && (
                                    <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex gap-2.5 sm:gap-3 shrink-0">
                                        <button
                                            className="flex-1 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition-all disabled:opacity-50"
                                            onClick={() => handleUpdateStatus('Rejected')}
                                            disabled={isUpdating}
                                        >
                                            Reject
                                        </button>
                                        <button
                                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
                                            onClick={() => handleUpdateStatus('Approved')}
                                            disabled={isUpdating}
                                        >
                                            {isUpdating ? <Loader2 size={16} className="animate-spin" /> : 'Approve Pass'}
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}

            {/* QR Scanner */}
            <QRScannerModal
                isOpen={isScannerOpen}
                onScan={handleScan}
                onClose={() => setIsScannerOpen(false)}
            />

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
