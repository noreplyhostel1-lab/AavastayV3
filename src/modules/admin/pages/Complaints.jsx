import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import Pagination from '../../../components/Pagination';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useAdminComplaints } from '../hooks/useAdminComplaints';
import { useSubscription } from '@/context/SubscriptionContext';
import { supabase } from '@/services/supabase';
import { COMPLAINT_CATEGORIES } from '../utils/complaintConstants.jsx';
import {
    AlertTriangle, Search, CalendarDays, Phone, ImagePlus, X, Box,
    Users, DoorOpen, MessageSquare, Loader2, ArrowRight, Clock, CheckCircle2,
    Eye, Wrench
} from 'lucide-react';

/**
 * Status Badge with Flat Solid Premium Tones (No gradients)
 * - Open: Solid Navy/Blue
 * - In Progress: Solid Emerald
 * - Resolved: Solid Muted Gold/Amber
 * - Cancelled: Solid Charcoal/Slate
 */
const StatusBadgeSolid = ({ status, isUrgent = false }) => {
    if (isUrgent) {
        return (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white bg-orange-600 px-2.5 py-0.5 rounded-full shadow-2xs shrink-0">
                <AlertTriangle size={10} strokeWidth={3} /> Urgent
            </span>
        );
    }

    switch (status) {
        case 'Open':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white bg-blue-600 px-2.5 py-0.5 rounded-full shadow-2xs shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span> Open
                </span>
            );
        case 'In Progress':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white bg-emerald-600 px-2.5 py-0.5 rounded-full shadow-2xs shrink-0">
                    <Clock size={10} strokeWidth={3} /> In Progress
                </span>
            );
        case 'Resolved':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white bg-amber-600 px-2.5 py-0.5 rounded-full shadow-2xs shrink-0">
                    <CheckCircle2 size={10} strokeWidth={3} /> Resolved
                </span>
            );
        case 'Cancelled':
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white bg-slate-700 px-2.5 py-0.5 rounded-full shadow-2xs shrink-0">
                    <X size={10} strokeWidth={3} /> Cancelled
                </span>
            );
        default:
            return (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white bg-slate-700 px-2.5 py-0.5 rounded-full shadow-2xs shrink-0">
                    {status || 'Pending'}
                </span>
            );
    }
};

export default function AdminComplaints() {
    const { userName, logout, hostels: contextHostels } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const managedHostels = (contextHostels || []).filter(h => isHostelManaged(h.id));

    // Layout states
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [selectedHostelId, setSelectedHostelId] = useState('');

    const {
        isLoading,
        viewMode, setViewMode,
        activeTab, setActiveTab,
        searchQuery, setSearchQuery,
        toast, setToast,
        currentPage, setCurrentPage,
        pagination,
        paginatedComplaints,
        selectedComplaint, setSelectedComplaint,
        statusUpdate, setStatusUpdate,
        adminRemarks, setAdminRemarks,
        isUpdating,
        handleUpdateStatus,
        openUpdateModal,
        stats,
        tabsToRender,
        adminHostels,
    } = useAdminComplaints({ hostelId: selectedHostelId });

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] flex text-slate-800 dark:text-zinc-100 transition-colors duration-200">
            <AdminSidebar isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} onLogout={logout} />
            <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px] transition-all duration-300">
                <AdminNavbar
                    isMobileSidebarOpen={isMobileSidebarOpen}
                    setIsMobileSidebarOpen={setIsMobileSidebarOpen}
                    hostels={managedHostels}
                    selectedHostel={managedHostels.find(h => h.id === selectedHostelId)}
                    onHostelChange={(h) => setSelectedHostelId(h.id)}
                    userName={userName || 'Admin'}
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 p-3 sm:p-6 lg:p-8 w-full max-w-7xl mx-auto overflow-x-hidden">
                    {toast.message && (
                        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
                    )}
                    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-500 pb-16">
                        
                        {/* ========================================================================= */}
                        {/* 1. HEADER SECTION - MOBILE MODE (Primary Focus: Centered, Luxury Dividers) */}
                        {/* ========================================================================= */}
                        <div className="block sm:hidden text-center py-2 px-1 space-y-3">
                            <div className="flex items-center justify-center gap-2">
                                <div className="h-[1px] w-6 bg-slate-300 dark:bg-slate-700" />
                                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                    Issue Tracking
                                </span>
                                <div className="h-[1px] w-6 bg-slate-300 dark:bg-slate-700" />
                            </div>

                            <h1 className="text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-2">
                                <AlertTriangle className="text-orange-600 shrink-0" size={24} strokeWidth={2.5} />
                                Complaints Desk
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                                Manage and resolve student issues across your properties
                            </p>

                            {/* Mobile Pill Tabs with Aavastay Orange active state */}
                            <div className="pt-1 flex justify-center">
                                <div className="w-full max-w-sm bg-slate-100 dark:bg-slate-800/90 p-1 rounded-2xl flex items-center border border-slate-200 dark:border-slate-700/80 shadow-2xs">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('active')}
                                        className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                            viewMode === 'active'
                                                ? 'bg-orange-600 text-white shadow-xs'
                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                        }`}
                                    >
                                        Active Issues
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('history')}
                                        className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                            viewMode === 'history'
                                                ? 'bg-orange-600 text-white shadow-xs'
                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                        }`}
                                    >
                                        Past Records
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* ========================================================================= */}
                        {/* 2. HEADER SECTION - DESKTOP / TABLET MODE (Preserved Unchanged)            */}
                        {/* ========================================================================= */}
                        <div className="hidden sm:flex bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 relative overflow-hidden transition-colors">
                            <div className="relative z-10 w-full md:w-auto">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs uppercase tracking-wider mb-3 border border-slate-200 dark:border-slate-700">
                                    <AlertTriangle className="text-orange-600" size={14} />
                                    Issue Tracking
                                </div>
                                <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-none mb-2">
                                    Complaints Desk
                                </h1>
                                <p className="text-slate-500 dark:text-slate-400 font-medium max-w-2xl text-sm sm:text-base">
                                    Manage, monitor, and resolve student issues across your properties.
                                </p>
                            </div>

                            {/* Segmented Control Pill */}
                            <div className="relative z-10 w-full md:w-auto bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl flex items-center border border-slate-200 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('active')}
                                    className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                                        viewMode === 'active'
                                            ? 'bg-orange-600 text-white shadow-xs'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    Active Issues
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('history')}
                                    className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                                        viewMode === 'history'
                                            ? 'bg-orange-600 text-white shadow-xs'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    History Records
                                </button>
                            </div>
                        </div>

                        {/* Quick Stats Grid (Desktop / Tablet) */}
                        <div className="hidden sm:grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-center transition-colors">
                                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1">
                                    Total {viewMode === 'active' ? 'Issues' : 'Records'}
                                </span>
                                <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                                    {isLoading ? '-' : (viewMode === 'active' ? (stats.open + (stats.in_progress || stats.inProgress || 0)) : (stats.resolved + stats.cancelled))}
                                </span>
                            </div>
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-center transition-colors">
                                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1">
                                    {viewMode === 'active' ? 'Open Tickets' : 'Resolved Tickets'}
                                </span>
                                <span className={`text-2xl sm:text-3xl font-black ${viewMode === 'active' ? 'text-blue-600' : 'text-emerald-600'}`}>
                                    {isLoading ? '-' : (viewMode === 'active' ? stats.open : stats.resolved)}
                                </span>
                            </div>
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col justify-center transition-colors">
                                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1">
                                    {viewMode === 'active' ? 'In Progress' : 'Cancelled'}
                                </span>
                                <span className={`text-2xl sm:text-3xl font-black ${viewMode === 'active' ? 'text-amber-600' : 'text-slate-600 dark:text-slate-300'}`}>
                                    {isLoading ? '-' : (viewMode === 'active' ? (stats.in_progress || stats.inProgress || 0) : stats.cancelled)}
                                </span>
                            </div>
                        </div>

                        {/* ========================================================================= */}
                        {/* 3. SEARCH & FILTERS SECTION (Mobile-optimized chips + Rounded Search bar)  */}
                        {/* ========================================================================= */}
                        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2.5 sm:space-y-3 transition-colors">
                            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3">
                                {/* Search Input */}
                                <div className="relative flex-1 min-w-0">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={17} />
                                    <input
                                        type="text"
                                        placeholder="Search by title, student, student ID, or room..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-orange-600 transition-colors"
                                    />
                                </div>

                                {/* Filter Chips */}
                                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 shrink-0">
                                    {tabsToRender.map((tab) => {
                                        const isActive = activeTab === tab;
                                        return (
                                            <button
                                                key={tab}
                                                type="button"
                                                onClick={() => setActiveTab(tab)}
                                                className={`px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                                                    isActive
                                                        ? 'bg-orange-600 text-white shadow-xs'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {tab}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* ========================================================================= */}
                        {/* 4. COMPLAINT CARDS (Mobile Focus: Spacious, Clear Info, No Truncation)    */}
                        {/* ========================================================================= */}
                        {isLoading ? (
                            <div className="py-24 flex justify-center items-center">
                                <Loader2 className="animate-spin text-orange-600" size={36} />
                            </div>
                        ) : paginatedComplaints.length === 0 ? (
                            <div className="py-16 sm:py-24 flex flex-col items-center justify-center bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 px-6 text-center transition-colors">
                                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 dark:text-slate-500 mb-4">
                                    <MessageSquare size={28} />
                                </div>
                                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1">Queue is Empty</h3>
                                <p className="text-slate-500 dark:text-slate-400 font-medium text-xs sm:text-sm max-w-sm">
                                    {searchQuery || activeTab !== 'All' ? 'No tickets match your filter criteria.' : 'No issues found in this queue.'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-6">
                                <AnimatePresence mode="popLayout">
                                    {paginatedComplaints.map((complaint) => {
                                        const catConfig = COMPLAINT_CATEGORIES.find(c => c.id === (complaint.category || 'other').toLowerCase()) || COMPLAINT_CATEGORIES[4];
                                        const dateFormatted = new Date(complaint.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

                                        const tenantName = complaint.student_name || complaint.tenant_name || complaint.full_name || complaint.name || 'Tenant';
                                        const tenantMobile = complaint.student_phone || complaint.tenant_mobile || complaint.phone || complaint.mobile || '';
                                        const localTenantId = complaint.local_tenant_id || complaint.aava_id || '';
                                        const roomNo = complaint.room_number || complaint.room_no || 'N/A';
                                        const hostelName = complaint.hostel_name || 'Hostel';
                                        const isUrgent = complaint.priority?.toLowerCase() === 'high' || complaint.priority?.toLowerCase() === 'urgent';

                                        return (
                                            <motion.div
                                                layout
                                                initial={{ opacity: 0, scale: 0.98 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.98 }}
                                                transition={{ duration: 0.2 }}
                                                key={complaint.id}
                                                onClick={() => openUpdateModal(complaint)}
                                                className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer"
                                            >
                                                <div className="space-y-3">
                                                    {/* TOP ROW: Complaint ID + Status Badge */}
                                                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <span className="font-mono text-[11px] sm:text-xs font-black text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg shrink-0">
                                                                #{complaint.complaint_uid || (complaint.id ? complaint.id.split('-')[0].toUpperCase() : 'ID')}
                                                            </span>
                                                        </div>
                                                        <StatusBadgeSolid status={complaint.status} isUrgent={isUrgent} />
                                                    </div>

                                                    {/* MIDDLE ROW: Category + Date */}
                                                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                                                        <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-700 dark:text-slate-300">
                                                            <Wrench size={13} className="text-orange-600 shrink-0" />
                                                            {catConfig.label}
                                                        </span>
                                                        <span className="flex items-center gap-1 font-semibold text-[11px]">
                                                            <CalendarDays size={12} className="text-slate-400" />
                                                            {dateFormatted}
                                                        </span>
                                                    </div>

                                                    {/* DETAILS SECTION: Title & Description */}
                                                    <div className="space-y-1.5">
                                                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                                                            {complaint.title}
                                                        </h3>
                                                        <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                                                            {complaint.description}
                                                        </p>
                                                    </div>

                                                    {/* TENANT LOCATION & CONTACT SECTION (Clutter-Free, Fully Visible) */}
                                                    <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                                                        {/* Line 1: Student Identity with Badge */}
                                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <Users size={13} className="text-orange-600 dark:text-orange-400 shrink-0" />
                                                                <span className="font-extrabold text-slate-900 dark:text-slate-100 text-xs sm:text-sm break-words">
                                                                    {tenantName}
                                                                </span>
                                                                {localTenantId && (
                                                                    <span className="font-mono text-[10px] font-black text-slate-700 dark:text-slate-300 bg-slate-200/80 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700 px-1.5 py-0.5 rounded-md shrink-0">
                                                                        {localTenantId}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {/* Contact Number Call Link */}
                                                            {tenantMobile && tenantMobile !== '—' && tenantMobile !== 'N/A' && (
                                                                <a
                                                                    href={`tel:${tenantMobile}`}
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    className="inline-flex items-center gap-1 font-mono font-bold text-xs text-slate-800 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded-md shadow-2xs transition-colors shrink-0"
                                                                    title="Call Student"
                                                                >
                                                                    <Phone size={11} className="text-orange-600" />
                                                                    <span>{tenantMobile}</span>
                                                                </a>
                                                            )}
                                                        </div>

                                                        {/* Line 2: Property & Room Details */}
                                                        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-200/60 dark:border-slate-850 text-[11px] flex-wrap gap-1">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <DoorOpen size={13} className="text-slate-400 shrink-0" />
                                                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                                                    {hostelName} • Room {roomNo}
                                                                </span>
                                                            </div>
                                                            {complaint.location_details && (
                                                                <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded text-right">
                                                                    {complaint.location_details}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* BOTTOM ROW: Photo trigger & Action CTA */}
                                                <div 
                                                    className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {complaint.photo_url ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => window.open(supabase.storage.from('complaints_media').getPublicUrl(complaint.photo_url).data.publicUrl, '_blank')}
                                                            className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer"
                                                        >
                                                            <Eye size={13} /> View Photo
                                                        </button>
                                                    ) : (
                                                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">No attachments</span>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => openUpdateModal(complaint)}
                                                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-600 hover:text-white dark:hover:bg-orange-600 text-orange-600 dark:text-orange-400 text-xs font-black transition-all cursor-pointer"
                                                    >
                                                        <span>Update</span> <ArrowRight size={12} />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>
                        )}

                        {/* Pagination Controls */}
                        {!isLoading && paginatedComplaints.length > 0 && (
                            <div className="mt-4 border-t border-slate-200 dark:border-slate-800 pt-4">
                                <Pagination
                                    currentPage={pagination.currentPage}
                                    totalPages={pagination.totalPages}
                                    onPageChange={setCurrentPage}
                                    itemsPerPage={pagination.itemsPerPage}
                                    totalItems={pagination.totalItems}
                                />
                            </div>
                        )}

                        {/* ========================================================================= */}
                        {/* 5. ACTION MODAL (Mobile Bottom Sheet Modal that slides up / Center on sm+) */}
                        {/* ========================================================================= */}
                        {typeof document !== 'undefined' && createPortal(
                            <AnimatePresence>
                                {selectedComplaint && (
                                    <div className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4">
                                        {/* Backdrop */}
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs"
                                            onClick={() => !isUpdating && setSelectedComplaint(null)}
                                        />

                                        {/* Modal Container: Bottom Sheet on Mobile, Centered Modal on sm+ */}
                                        <motion.div
                                            initial={{ opacity: 0, y: 100 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 100 }}
                                            transition={{ duration: 0.25, ease: 'easeOut' }}
                                            className="relative w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 z-10 flex flex-col max-h-[90vh] sm:max-h-[85vh] transition-colors"
                                        >
                                            {/* Mobile Pull Indicator Bar */}
                                            <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 sm:hidden shrink-0" />

                                            {/* Modal Header */}
                                            <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-slate-950/70 shrink-0">
                                                <div className="flex items-center gap-2.5">
                                                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                                                        Ticket #{selectedComplaint.complaint_uid || (selectedComplaint.id ? selectedComplaint.id.split('-')[0].toUpperCase() : 'ID')}
                                                    </h3>
                                                    <StatusBadgeSolid status={selectedComplaint.status} />
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => !isUpdating && setSelectedComplaint(null)}
                                                    disabled={isUpdating}
                                                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl transition-all disabled:opacity-50 cursor-pointer"
                                                >
                                                    <X size={18} />
                                                </button>
                                            </div>

                                            <form onSubmit={handleUpdateStatus} className="p-5 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto custom-scrollbar flex-1">
                                                {/* Complaint Summary Details */}
                                                <div className="bg-slate-50 dark:bg-slate-950 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h4 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base leading-snug">
                                                            {selectedComplaint.title}
                                                        </h4>
                                                        {selectedComplaint.category && (
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 bg-slate-200/80 dark:bg-slate-800 px-2 py-0.5 rounded shrink-0">
                                                                {selectedComplaint.category}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-slate-600 dark:text-zinc-300 font-medium leading-relaxed">
                                                        {selectedComplaint.description}
                                                    </p>

                                                    {/* Tenant Details Grid in Modal (Spacious 1-col on mobile, 2-col on sm+) */}
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                                                        {/* Student Identity */}
                                                        <div className="flex flex-col gap-1 p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Student ID / Tenant</span>
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <strong className="text-slate-900 dark:text-white text-xs sm:text-sm font-extrabold">
                                                                    {selectedComplaint.student_name || selectedComplaint.tenant_name || selectedComplaint.name || 'Tenant'}
                                                                </strong>
                                                                {(selectedComplaint.local_tenant_id || selectedComplaint.aava_id) && (
                                                                    <span className="font-mono text-[10px] font-black text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-300/80 dark:border-slate-700 px-1.5 py-0.5 rounded shrink-0">
                                                                        {selectedComplaint.local_tenant_id || selectedComplaint.aava_id}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Contact Phone */}
                                                        <div className="flex flex-col gap-1 p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Contact Number</span>
                                                            <div className="flex items-center justify-between gap-1.5">
                                                                <strong className="text-slate-900 dark:text-white text-xs sm:text-sm font-mono font-bold">
                                                                    {selectedComplaint.student_phone || selectedComplaint.tenant_mobile || selectedComplaint.mobile || '—'}
                                                                </strong>
                                                                {(selectedComplaint.student_phone || selectedComplaint.tenant_mobile) && (
                                                                    <a
                                                                        href={`tel:${selectedComplaint.student_phone || selectedComplaint.tenant_mobile}`}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 hover:bg-orange-600 hover:text-white text-[11px] font-bold transition-colors shrink-0"
                                                                        title="Call Student"
                                                                    >
                                                                        <Phone size={11} /> Call
                                                                    </a>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Room Location */}
                                                        <div className="flex flex-col gap-1 p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Room Location</span>
                                                            <strong className="text-slate-900 dark:text-white text-xs sm:text-sm">
                                                                {selectedComplaint.hostel_name || 'Hostel'} • Room {selectedComplaint.room_number || 'N/A'}
                                                            </strong>
                                                        </div>

                                                        {/* Specific Location Details */}
                                                        {selectedComplaint.location_details && (
                                                            <div className="flex flex-col gap-1 p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/70 dark:border-slate-800">
                                                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Specific Location</span>
                                                                <strong className="text-slate-900 dark:text-white text-xs sm:text-sm">
                                                                    {selectedComplaint.location_details}
                                                                </strong>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Status Pill Selectors with Aavastay Orange Active Highlight */}
                                                <div className="space-y-2">
                                                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                                        Update Ticket Status
                                                    </label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {[
                                                            { id: 'Open', label: 'Open' },
                                                            { id: 'In Progress', label: 'In Progress' },
                                                            { id: 'Resolved', label: 'Resolved' },
                                                            { id: 'Cancelled', label: 'Cancelled' }
                                                        ].map(({ id, label }) => {
                                                            const isSelected = statusUpdate === id;
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    key={id}
                                                                    onClick={() => setStatusUpdate(id)}
                                                                    className={`py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl sm:rounded-2xl border-2 text-xs font-black transition-all cursor-pointer ${
                                                                        isSelected
                                                                            ? 'border-orange-600 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 shadow-xs'
                                                                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                                                                    }`}
                                                                >
                                                                    {label}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                {/* Resolution Remarks Text Box */}
                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                                        Resolution Remarks (Optional)
                                                    </label>
                                                    <textarea
                                                        rows="3"
                                                        value={adminRemarks}
                                                        onChange={(e) => setAdminRemarks(e.target.value)}
                                                        placeholder="Add resolution details or updates for the tenant..."
                                                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl p-3 sm:p-3.5 text-xs sm:text-sm text-slate-900 dark:text-white font-medium focus:outline-none focus:border-orange-600 transition-colors resize-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                                    />
                                                </div>

                                                {/* Full Width Orange Save Changes Button */}
                                                <div className="pt-2 sticky bottom-0 bg-white dark:bg-slate-900 pb-2 sm:pb-1">
                                                    <button
                                                        type="submit"
                                                        disabled={isUpdating || (statusUpdate === selectedComplaint.status && adminRemarks === (selectedComplaint.admin_remarks || ''))}
                                                        className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-black py-3.5 rounded-xl sm:rounded-2xl shadow-sm transition-all duration-200 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-xs sm:text-sm"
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
                </main>
            </div>
        </div>
    );
}
