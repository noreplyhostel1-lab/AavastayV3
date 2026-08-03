import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { supabase } from '@/services/supabase';
import {
    AlertTriangle, Search, CheckCircle2, Clock,
    Users, DoorOpen, Phone, ImagePlus, X, CalendarClock,
    MessageSquare, Loader2, ArrowRight, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useWardenComplaints } from '../hooks/useWardenComplaints';
import { CATEGORIES, TABS_ACTIVE_MODE, TABS_HISTORY_MODE, COMPLAINTS_PER_PAGE } from '../constants/wardenComplaintsConstants';

const StatusBadge = ({ status }) => {
    switch (status) {
        case 'Open':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded-lg sm:rounded-xl border border-rose-100 dark:border-rose-900/60 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 animate-pulse"></span> Open
                </span>
            );
        case 'In Progress':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg sm:rounded-xl border border-amber-100 dark:border-amber-900/60 shrink-0">
                    <Clock size={11} strokeWidth={3} /> In Progress
                </span>
            );
        case 'Resolved':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg sm:rounded-xl border border-emerald-100 dark:border-emerald-900/60 shrink-0">
                    <CheckCircle2 size={11} strokeWidth={3} /> Resolved
                </span>
            );
        case 'Cancelled':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg sm:rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
                    <X size={11} strokeWidth={3} /> Cancelled
                </span>
            );
        default:
            return null;
    }
};

export default function WardenComplaints() {
    const {
        viewMode,
        setViewMode,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        currentPage,
        setCurrentPage,
        totalPages,
        selectedComplaint,
        setSelectedComplaint,
        filteredComplaints,
        paginatedComplaints,
        stats,
        isLoading,
        statusUpdate,
        setStatusUpdate,
        adminRemarks,
        setAdminRemarks,
        isUpdating,
        toast,
        setToast,
        handleUpdateStatus,
        openUpdateModal,
        assignedHostels,
        selectedHostelId,
        setSelectedHostelId,
    } = useWardenComplaints();

    const tabsToRender = viewMode === 'active' ? TABS_ACTIVE_MODE : TABS_HISTORY_MODE;

    return (
        <div className="w-full max-w-7xl animate-in fade-in duration-500 pb-12 mx-auto px-4 md:px-8 mt-4 sm:mt-6 text-slate-800 dark:text-slate-100">
            <div className="space-y-5 sm:space-y-8">

                {/* Header Section - Mobile version (Text + Toggle buttons) */}
                <div className="block sm:hidden space-y-3 px-1 pt-1 pb-1">
                    <h1 className="text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
                        <AlertTriangle className="text-orange-500 shrink-0" size={24} strokeWidth={2.5} />
                        Complaints Desk
                    </h1>

                    <div className="w-full bg-slate-100/70 dark:bg-slate-800/70 p-1 rounded-full flex items-center shadow-inner border border-slate-200/50 dark:border-slate-700/50">
                        <button
                            onClick={() => setViewMode('active')}
                            className={`flex-1 px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 ${viewMode === 'active'
                                ? 'text-orange-600 dark:text-orange-400 bg-white dark:bg-slate-900 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                        >
                            Active Issues
                        </button>
                        <button
                            onClick={() => setViewMode('history')}
                            className={`flex-1 px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 ${viewMode === 'history'
                                ? 'text-slate-900 dark:text-white bg-white dark:bg-slate-900 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                        >
                            Past Records
                        </button>
                    </div>
                </div>

                {/* Header Section - Desktop version */}
                <div className="hidden sm:flex bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 relative overflow-hidden transition-colors">
                    <div className="relative z-10 w-full md:w-auto">
                        <h1 className="text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                            <AlertTriangle className="text-orange-500 shrink-0" size={32} strokeWidth={2.5} />
                            Complaints Desk
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium text-sm sm:text-base">
                            Manage and resolve student issues for your assigned properties.
                        </p>
                    </div>

                    <div className="relative z-10 w-full md:w-auto flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                        <div className="relative z-10 w-full md:w-auto bg-slate-100/70 dark:bg-slate-800/70 p-1 sm:p-1.5 rounded-full flex items-center shadow-inner border border-slate-200/50 dark:border-slate-700/50">
                            <button
                                onClick={() => setViewMode('active')}
                                className={`flex-1 md:flex-none px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${viewMode === 'active'
                                    ? 'text-orange-600 dark:text-orange-400 bg-white dark:bg-slate-900 shadow-sm'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                    }`}
                            >
                                Active Issues
                            </button>
                            <button
                                onClick={() => setViewMode('history')}
                                className={`flex-1 md:flex-none px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${viewMode === 'history'
                                    ? 'text-slate-900 dark:text-white bg-white dark:bg-slate-900 shadow-sm'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                    }`}
                            >
                                Past Records
                            </button>
                        </div>
                        
                        {/* Hostel Selector */}
                        {assignedHostels.length > 1 && (
                            <select
                                value={selectedHostelId || ''}
                                onChange={(e) => setSelectedHostelId(e.target.value)}
                                className="w-full sm:w-64 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 px-4 text-slate-900 dark:text-white font-semibold focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 outline-none transition-colors"
                            >
                                <option value="">All Hostels</option>
                                {assignedHostels.map(h => (
                                    <option key={h.id} value={h.id}>{h.name}</option>
                                ))}
                            </select>
                        )}
                    </div>
                </div>

                {/* KPI Stats (Hidden on Mobile) */}
                <div className="hidden sm:grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    <div className="col-span-2 lg:col-span-1 bg-white dark:bg-slate-900 rounded-[1.25rem] sm:rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-center transition-colors">
                        <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1">Total {viewMode === 'active' ? 'Issues' : 'Records'}</span>
                        <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">{viewMode === 'active' ? (stats.open + (stats.in_progress || stats.inProgress || 0)) : (stats.resolved + stats.cancelled)}</span>
                    </div>
                    <div className={`${viewMode === 'active' ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-100 dark:border-rose-900/40' : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900/40'} rounded-[1.25rem] sm:rounded-3xl p-5 sm:p-6 shadow-sm border flex flex-col justify-center transition-colors`}>
                        <span className={`${viewMode === 'active' ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'} font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1`}>{viewMode === 'active' ? 'Open Issues' : 'Resolved'}</span>
                        <span className={`text-3xl sm:text-4xl font-black ${viewMode === 'active' ? 'text-rose-800 dark:text-rose-300' : 'text-emerald-800 dark:text-emerald-300'}`}>{viewMode === 'active' ? stats.open : stats.resolved}</span>
                    </div>
                    <div className={`${viewMode === 'active' ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/40' : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'} rounded-[1.25rem] sm:rounded-3xl p-5 sm:p-6 shadow-sm border flex flex-col justify-center transition-colors`}>
                        <span className={`${viewMode === 'active' ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'} font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1`}>{viewMode === 'active' ? 'In Progress' : 'Cancelled'}</span>
                        <span className={`text-3xl sm:text-4xl font-black ${viewMode === 'active' ? 'text-amber-800 dark:text-amber-300' : 'text-slate-800 dark:text-slate-200'}`}>{viewMode === 'active' ? (stats.in_progress || stats.inProgress || 0) : stats.cancelled}</span>
                    </div>
                </div>

                {/* Tools Panel */}
                <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] sm:rounded-3xl p-4 sm:p-5 border-2 border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
                    <div className="flex flex-col lg:flex-row items-center gap-3 sm:gap-5">
                        <div className="grid grid-cols-3 sm:flex gap-2 sm:gap-1 w-full lg:w-auto">
                            {tabsToRender.map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`flex justify-center items-center px-1.5 sm:px-6 py-3 sm:py-2.5 rounded-xl sm:rounded-full text-[10px] sm:text-sm font-bold transition-all ${activeTab === tab
                                        ? 'bg-orange-500 sm:bg-slate-100 dark:sm:bg-slate-800 text-white sm:text-slate-900 dark:sm:text-white shadow-md shadow-orange-500/20 sm:shadow-sm'
                                        : 'bg-slate-50 dark:bg-slate-950 sm:bg-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200'
                                        }`}
                                >
                                    <span className="truncate leading-tight text-center">{tab}</span>
                                </button>
                            ))}
                        </div>

                        <div className="flex-1 w-full relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                                <Search size={18} strokeWidth={2.5} />
                            </div>
                            <input
                                type="text"
                                placeholder="Search complaints..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-3 pl-12 pr-4 text-slate-900 dark:text-white font-semibold focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            />
                        </div>
                    </div>
                </div>

                {toast.show && (
                    <div className="fixed bottom-4 right-4 z-50">
                        <div className={`p-4 rounded-xl shadow-lg border text-sm font-bold flex items-center gap-3 ${toast.type === 'error' ? 'bg-red-50 dark:bg-red-950/80 text-red-600 dark:text-red-300 border-red-100 dark:border-red-900/60' : 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900/60'
                            }`}>
                            <AlertTriangle size={18} />
                            {toast.message}
                            <button onClick={() => setToast({ ...toast, show: false })} className="ml-4 opacity-50 hover:opacity-100"><X size={16} /></button>
                        </div>
                    </div>
                )}

                {/* Complaints List */}
                {isLoading ? (
                    <div className="py-20 flex justify-center items-center">
                        <Loader2 className="animate-spin text-orange-500" size={32} />
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                            <AnimatePresence mode="popLayout">
                                {paginatedComplaints.length > 0 ? (
                                    paginatedComplaints.map(complaint => {
                                        const catConfig = CATEGORIES.find(c => c.id === (complaint.category || 'other').toLowerCase()) || CATEGORIES[4];
                                        const Icon = catConfig.icon;
                                        const dateFormatted = new Date(complaint.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

                                        let terminalDate = null;
                                        if (complaint.status === 'Resolved' && complaint.resolved_at) {
                                            terminalDate = new Date(complaint.resolved_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                                        } else if (complaint.status === 'Cancelled' && complaint.cancelled_at) {
                                            terminalDate = new Date(complaint.cancelled_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                                        }

                                        return (
                                            <motion.div
                                                layout
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                key={complaint.id}
                                                className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col group relative transition-colors"
                                            >
                                                {/* Card Header Top Row */}
                                                <div className="grid grid-cols-2 gap-y-4 gap-x-3 mb-4 sm:mb-5 pb-4 border-b border-slate-100 dark:border-slate-800">
                                                    <div>
                                                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1.5">Complaint No</p>
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                                                            {complaint.complaint_uid || 'ID PENDING'}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1.5">Category</p>
                                                        <span className={`text-[10px] font-black uppercase tracking-widest ${catConfig.color}`}>
                                                            {catConfig.label}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1">Date</p>
                                                        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                                                            <CalendarClock size={12} /> {dateFormatted}
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-col items-start">
                                                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1.5">Status</p>
                                                        <StatusBadge status={complaint.status} />
                                                    </div>
                                                </div>

                                                {/* Body */}
                                                <div className="mb-4 sm:mb-5 flex-1">
                                                    <h3 className="text-base sm:text-lg font-[1000] text-slate-900 dark:text-white tracking-tight mb-1.5 sm:mb-2">
                                                        {complaint.title}
                                                    </h3>
                                                    <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium leading-relaxed mb-3 sm:mb-4">
                                                        {complaint.description}
                                                    </p>

                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 p-3 sm:p-4 bg-slate-50 dark:bg-slate-950 rounded-xl sm:rounded-2xl border border-slate-100/60 dark:border-slate-800 mb-2">
                                                        <div className="flex items-start gap-2 min-w-0">
                                                            <Users className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={13} />
                                                            <div className="min-w-0">
                                                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Tenant</p>
                                                                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{complaint.tenant_name}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-start gap-2 min-w-0">
                                                            <DoorOpen className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={13} />
                                                            <div className="min-w-0">
                                                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Loc</p>
                                                                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                                                                    {complaint.hostel_name} • R{complaint.room_number}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-start gap-2 min-w-0">
                                                            <Phone className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={13} />
                                                            <div className="min-w-0">
                                                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Contact</p>
                                                                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono truncate">{complaint.tenant_mobile}</p>
                                                            </div>
                                                        </div>
                                                        {complaint.location_details && (
                                                            <div className="flex items-start gap-2 min-w-0">
                                                                <AlertTriangle className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={13} />
                                                                <div className="min-w-0">
                                                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Location Note</p>
                                                                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{complaint.location_details}</p>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {viewMode === 'history' && (
                                                        <div className="mb-3 sm:mb-4">
                                                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Traceability Timeline</h4>
                                                            <div className="relative pl-3 border-l-2 border-slate-200 dark:border-slate-800 space-y-2.5">
                                                                <div className="relative">
                                                                    <span className="absolute -left-[17px] top-1 w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700 ring-4 ring-white dark:ring-slate-900"></span>
                                                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Submitted on <span className="font-bold text-slate-700 dark:text-slate-300">{dateFormatted}</span></p>
                                                                </div>
                                                                <div className="relative">
                                                                    <span className={`absolute -left-[17px] top-1 w-2 h-2 rounded-full ${complaint.status === 'Resolved' ? 'bg-emerald-500' : 'bg-slate-500 dark:bg-slate-700'} ring-4 ring-white dark:ring-slate-900`}></span>
                                                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{complaint.status} on <span className="font-bold text-slate-700 dark:text-slate-300">{terminalDate || 'Unknown Date'}</span></p>
                                                                    {complaint.admin_remarks && (
                                                                        <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 p-2 sm:p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                                                                            "{complaint.admin_remarks}"
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Footer Actions */}
                                                <div className="grid grid-cols-2 gap-2.5 pt-3.5 border-t border-slate-100 dark:border-slate-800">
                                                    {complaint.photo_url ? (
                                                        <button
                                                            onClick={() => window.open(supabase.storage.from('complaints_media').getPublicUrl(complaint.photo_url).data.publicUrl, '_blank')}
                                                            className="w-full justify-center text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 text-[10px] font-bold flex items-center gap-1 transition-colors bg-slate-50 dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-950/40 px-2 py-2 rounded-lg"
                                                        >
                                                            <ImagePlus size={13} /> <span className="truncate">View Evidence</span>
                                                        </button>
                                                    ) : (
                                                        <span className="w-full justify-center text-slate-300 dark:text-slate-600 text-[10px] font-bold flex items-center gap-1 px-2 py-2 bg-slate-50/50 dark:bg-slate-800/50 rounded-lg">
                                                            <ImagePlus size={13} /> No Photo
                                                        </span>
                                                    )}

                                                    <button
                                                        onClick={() => openUpdateModal(complaint)}
                                                        className="w-full justify-center text-orange-600 dark:text-orange-400 hover:text-white bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-500 dark:hover:bg-orange-600 text-[10px] font-bold flex items-center gap-1 px-2 py-2 rounded-lg transition-all"
                                                    >
                                                        <span>Update Status</span> <ArrowRight size={13} />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        );
                                    })
                                ) : (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="col-span-full py-16 sm:py-24 flex flex-col items-center justify-center bg-white dark:bg-slate-900 rounded-3xl sm:rounded-[2.5rem] border-2 border-dashed border-slate-200 dark:border-slate-800 px-6 text-center transition-colors"
                                    >
                                        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-slate-50 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center text-slate-300 dark:text-slate-600 mb-6 shadow-sm border border-slate-100 dark:border-slate-800">
                                            <MessageSquare size={36} strokeWidth={1.5} />
                                        </div>
                                        <h3 className="text-xl sm:text-2xl font-[1000] text-slate-800 dark:text-white mb-2 tracking-tight">Queue is Empty</h3>
                                        <p className="text-slate-500 dark:text-slate-400 font-semibold text-sm sm:text-base max-w-sm leading-relaxed">
                                            No active tickets found. Exceptional work managing the grounds!
                                        </p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Pagination Bar */}
                        {filteredComplaints.length > 0 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mt-6 transition-colors">
                                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center sm:text-left">
                                    Showing <span className="font-bold text-slate-800 dark:text-white">{((currentPage - 1) * COMPLAINTS_PER_PAGE) + 1}</span> to <span className="font-bold text-slate-800 dark:text-white">{Math.min(currentPage * COMPLAINTS_PER_PAGE, filteredComplaints.length)}</span> of <span className="font-bold text-slate-800 dark:text-white">{filteredComplaints.length}</span> complaints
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

            {/* Resolution Modal */}
            {typeof document !== 'undefined' && createPortal(
                <AnimatePresence>
                    {selectedComplaint && (
                        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
                            <motion.div
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                                onClick={() => setSelectedComplaint(null)}
                            />
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col max-h-[90vh] sm:max-h-[85vh] transition-colors"
                            >
                                <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950/50 shrink-0">
                                    <h3 className="text-lg font-[1000] text-slate-900 dark:text-white flex items-center gap-2">
                                        Update Ticket <span className="text-slate-500 dark:text-slate-400 text-xs font-bold bg-slate-200 dark:bg-slate-800 px-2 py-1 rounded-md">#{selectedComplaint.complaint_uid || 'ID'}</span>
                                    </h3>
                                    <button
                                        onClick={() => !isUpdating && setSelectedComplaint(null)}
                                        disabled={isUpdating}
                                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all disabled:opacity-50"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                <form onSubmit={handleUpdateStatus} className="p-5 sm:p-6 space-y-5 overflow-y-auto hide-scrollbar">
                                    <div className="space-y-3">
                                        <label className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Ticket Status</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {['Open', 'In Progress', 'Resolved', 'Cancelled'].map(state => (
                                                <button
                                                    type="button"
                                                    key={state}
                                                    onClick={() => setStatusUpdate(state)}
                                                    className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border-2 transition-all ${statusUpdate === state
                                                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 shadow-sm'
                                                        : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-500 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-700'
                                                        }`}
                                                >
                                                    <span className="text-[11px] font-bold text-center leading-tight">{state}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Resolution Remarks (Optional)</label>
                                        <textarea
                                            rows="3"
                                            value={adminRemarks}
                                            onChange={(e) => setAdminRemarks(e.target.value)}
                                            placeholder="Write a resolution note or status update for the tenant..."
                                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-3 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none"
                                        />
                                    </div>

                                    <div className="pt-2 sticky bottom-0 bg-white dark:bg-slate-900 pb-1">
                                        <button
                                            type="submit"
                                            disabled={isUpdating || (statusUpdate === selectedComplaint.status && adminRemarks === (selectedComplaint.admin_remarks || ''))}
                                            className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 dark:disabled:text-slate-600 font-bold py-3.5 rounded-2xl shadow-[0_8px_20px_rgb(15,23,42,0.15)] transition-all active:scale-[0.98]"
                                        >
                                            {isUpdating ? (
                                                <><Loader2 className="animate-spin" size={18} /> Updating...</>
                                            ) : (
                                                'Save Changes'
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </div>
    );
}
