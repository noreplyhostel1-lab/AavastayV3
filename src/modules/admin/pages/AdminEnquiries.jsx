import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, 
    Phone, 
    MapPin, 
    Calendar, 
    Clock, 
    Search, 
    Plus, 
    X, 
    MessageSquare, 
    ArrowUpRight, 
    ChevronDown, 
    ChevronRight,
    IndianRupee,
    CheckCircle2,
    FileText,
    Building2
} from 'lucide-react';
import AddEnquiryModal from '../../../components/AddEnquiryModal';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminEnquiries } from '../hooks/useAdminEnquiries';

/**
 * Returns solid flat luxury status styling (Zero gradients)
 */
const getStatusBadgeSolid = (status) => {
    switch (status?.toLowerCase()) {
        case 'pending':
            return 'bg-blue-600 dark:bg-blue-600 text-white';
        case 'follow-up':
            return 'bg-amber-600 dark:bg-amber-600 text-white';
        case 'converted':
            return 'bg-emerald-600 dark:bg-emerald-600 text-white';
        case 'closed':
            return 'bg-slate-700 dark:bg-slate-700 text-white';
        default:
            return 'bg-slate-700 dark:bg-slate-700 text-white';
    }
};

const STATUS_OPTIONS = [
    { id: 'All', label: 'All Statuses' },
    { id: 'Pending', label: 'Pending' },
    { id: 'Follow-up', label: 'Follow-up' },
    { id: 'Converted', label: 'Converted' },
    { id: 'Closed', label: 'Closed' }
];

/**
 * Single Enquiry Card Component with luxury layout hierarchy and solid flat tones
 */
const EnquiryCard = ({ enq, onOpenDetails, onStatusChange }) => {
    const initial = (enq.name || 'L').charAt(0).toUpperCase();

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => onOpenDetails(enq)}
            className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27272a] p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group cursor-pointer"
        >
            <div>
                {/* Top Row: Name + Status Badge (Solid flat color) */}
                <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] flex items-center justify-center font-black text-sm text-slate-800 dark:text-zinc-200 shrink-0 shadow-2xs">
                            {initial}
                        </div>
                        <div className="min-w-0 flex-1">
                            <h3 className="font-extrabold text-slate-900 dark:text-zinc-100 text-sm sm:text-base truncate leading-snug">
                                {enq.name}
                            </h3>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                                <Phone size={12} className="text-slate-400 shrink-0" />
                                <span className="font-mono font-bold text-slate-700 dark:text-zinc-300 truncate">
                                    {enq.mobile || 'No phone'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${getStatusBadgeSolid(enq.status)} shrink-0 shadow-2xs`}>
                        {enq.status || 'Pending'}
                    </span>
                </div>

                {/* Middle Row: Source & Move-In Date */}
                <div className="grid grid-cols-2 gap-2 py-2.5 border-t border-slate-100 dark:border-[#27272a]/60 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-400">
                        <MapPin size={13} className="text-slate-400 shrink-0" />
                        <span className="truncate">Source: <strong className="text-slate-800 dark:text-zinc-200">{enq.source || 'Direct'}</strong></span>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 text-slate-600 dark:text-zinc-400 text-right">
                        <Calendar size={13} className="text-slate-400 shrink-0" />
                        <span className="truncate">Move-in: <strong className="text-slate-800 dark:text-zinc-200">{enq.expected_move_in || 'Flexible'}</strong></span>
                    </div>
                </div>

                {/* Details Section: Notes & Budget Box */}
                <div className="p-3 bg-slate-50 dark:bg-[#18181b] rounded-xl border border-slate-200/70 dark:border-[#27272a] space-y-2 mt-1">
                    <p className="text-xs font-medium text-slate-700 dark:text-zinc-300 line-clamp-2 leading-relaxed italic">
                        "{enq.notes || 'No specific requirements noted'}"
                    </p>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 dark:border-zinc-800 text-xs">
                        <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">Budget Estimate</span>
                        <span className="font-black text-slate-900 dark:text-white">
                            {enq.budget ? `₹${Number(enq.budget).toLocaleString()} / mo` : 'Not stated'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Bottom Row: Update Status dropdown */}
            <div 
                className="mt-3.5 pt-3 border-t border-slate-100 dark:border-[#27272a]/60 flex items-center justify-between gap-2"
                onClick={(e) => e.stopPropagation()}
            >
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Update Status:
                </span>
                {enq.status !== 'Converted' && enq.status !== 'Closed' ? (
                    <select
                        value={enq.status}
                        onChange={(e) => onStatusChange(enq.id, e.target.value)}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-zinc-200 font-bold text-xs border border-slate-200 dark:border-zinc-700 outline-none cursor-pointer transition-colors"
                    >
                        <option value="Pending">Pending</option>
                        <option value="Follow-up">Follow-up</option>
                        <option value="Converted">Converted</option>
                        <option value="Closed">Closed</option>
                    </select>
                ) : (
                    <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">
                        Locked ({enq.status})
                    </span>
                )}
            </div>
        </motion.div>
    );
};

export default function AdminEnquiries() {
    const { userName, hostels, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        loading,
        isModalOpen, setIsModalOpen,
        searchTerm, setSearchTerm,
        statusFilter, setStatusFilter,
        currentPage, setCurrentPage,
        paginatedEnquiries,
        totalPages,
        handleSaveEnquiry,
        handleStatusChange
    } = useAdminEnquiries();

    const [selectedEnquiryForDrawer, setSelectedEnquiryForDrawer] = useState(null);

    return (
        <div className="flex min-h-[100dvh] bg-[#F8FAFC] dark:bg-[#09090b] text-slate-800 dark:text-zinc-100 transition-colors duration-200">
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />
            
            <main className="flex-1 lg:ml-64 w-full h-[100dvh] overflow-y-auto overflow-x-hidden">
                <AdminNavbar 
                    userName={userName || 'Admin'} 
                    userRole="admin" 
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)} 
                />

                <div className="p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
                    {/* Header Section - Mobile Mode (Centered, luxury typography, subtle lines) */}
                    <div className="block sm:hidden text-center py-2 px-1 space-y-2 mb-2">
                        <div className="flex items-center justify-center gap-2">
                            <div className="h-[1px] w-6 bg-slate-300 dark:bg-slate-700" />
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                Lead Acquisition
                            </span>
                            <div className="h-[1px] w-6 bg-slate-300 dark:bg-slate-700" />
                        </div>

                        <h1 className="text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight">
                            Lead Management / Enquiries
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                            Track and manage walk-ins, calls, and inquiries
                        </p>

                        <div className="pt-2 flex justify-center">
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(true)}
                                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-black text-xs transition-all shadow-xs flex items-center gap-2 justify-center cursor-pointer"
                            >
                                <Plus size={16} />
                                <span>Add New Enquiry</span>
                            </button>
                        </div>
                    </div>

                    {/* Header Section - Desktop / Tablet Mode */}
                    <div className="hidden sm:block bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden transition-colors">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div>
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs uppercase tracking-wider mb-3 border border-slate-200 dark:border-slate-700">
                                    <Users size={14} />
                                    Lead Acquisition
                                </div>
                                <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-none mb-2">
                                    Lead Management / Enquiries
                                </h1>
                                <p className="text-slate-500 dark:text-slate-400 font-medium max-w-2xl text-sm sm:text-base">
                                    Track and manage walk-ins, calls, and website inquiries across all properties.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsModalOpen(true)}
                                className="px-6 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-extrabold text-xs sm:text-sm transition-all shadow-sm flex items-center gap-2 justify-center shrink-0 cursor-pointer"
                            >
                                <Plus size={18} />
                                <span>Add New Enquiry</span>
                            </button>
                        </div>
                    </div>

                    {/* Search & Status Filters Bar */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
                        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                            {/* Search Input */}
                            <div className="relative flex-1 min-w-0">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search by lead name or mobile..."
                                    value={searchTerm}
                                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                    className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-slate-800 dark:focus:border-slate-300 transition-colors"
                                />
                            </div>

                            {/* Status Filter Pill Buttons */}
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar shrink-0">
                                {STATUS_OPTIONS.map(opt => {
                                    const isActive = statusFilter === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => { setStatusFilter(opt.id); setCurrentPage(1); }}
                                            className={`px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                                                isActive
                                                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Enquiries Grid: Mobile 1 column, Tablet (md) 2 columns, Desktop (xl) 3 columns */}
                    {loading ? (
                        <div className="flex justify-center items-center py-24">
                            <div className="w-10 h-10 border-4 border-slate-800 dark:border-white border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : paginatedEnquiries.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <Users size={48} className="text-slate-300 dark:text-slate-700 mx-auto mb-3 opacity-60" />
                            <h3 className="text-lg font-black text-slate-800 dark:text-white">No Enquiries Found</h3>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto font-medium">
                                {searchTerm || statusFilter !== 'All' ? 'No records match your filters.' : 'No customer inquiries logged yet.'}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                            {paginatedEnquiries.map((enq) => (
                                <EnquiryCard
                                    key={enq.id}
                                    enq={enq}
                                    onOpenDetails={(e) => setSelectedEnquiryForDrawer(e)}
                                    onStatusChange={handleStatusChange}
                                />
                            ))}
                        </div>
                    )}

                    {/* Pagination Controls */}
                    {!loading && totalPages > 1 && (
                        <div className="flex justify-center items-center gap-3 pt-6">
                            <button 
                                type="button"
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                Previous
                            </button>
                            <span className="text-xs font-black text-slate-600 dark:text-slate-400 px-2">
                                Page {currentPage} of {totalPages}
                            </span>
                            <button 
                                type="button"
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>

                {/* Enquiry Slide-Over Detail Drawer */}
                <AnimatePresence>
                    {selectedEnquiryForDrawer && (
                        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end p-0 bg-black/60 backdrop-blur-xs">
                            <motion.div
                                initial={{ opacity: 0, x: 100 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 100 }}
                                transition={{ duration: 0.25, ease: 'easeOut' }}
                                className="bg-white dark:bg-slate-900 w-full sm:max-w-md h-full sm:h-screen border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-y-auto flex flex-col justify-between"
                            >
                                <div>
                                    {/* Drawer Header */}
                                    <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 sticky top-0 z-10">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-12 h-12 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-lg flex items-center justify-center shrink-0 shadow-sm">
                                                {(selectedEnquiryForDrawer.name || 'L').charAt(0).toUpperCase()}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                                                    {selectedEnquiryForDrawer.name}
                                                </h3>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${getStatusBadgeSolid(selectedEnquiryForDrawer.status)}`}>
                                                        {selectedEnquiryForDrawer.status}
                                                    </span>
                                                    <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                                        {selectedEnquiryForDrawer.mobile}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setSelectedEnquiryForDrawer(null)}
                                            className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>

                                    {/* Drawer Body Content */}
                                    <div className="p-5 sm:p-6 space-y-5 text-xs">
                                        {/* Action Buttons Row */}
                                        <div className="grid grid-cols-2 gap-2.5">
                                            {selectedEnquiryForDrawer.mobile && (
                                                <a
                                                    href={`tel:${selectedEnquiryForDrawer.mobile}`}
                                                    className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors shadow-2xs cursor-pointer"
                                                >
                                                    <Phone size={14} className="fill-current" />
                                                    <span>Call Lead</span>
                                                </a>
                                            )}
                                            {selectedEnquiryForDrawer.mobile && (
                                                <a
                                                    href={`https://wa.me/${selectedEnquiryForDrawer.mobile.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${selectedEnquiryForDrawer.name}, regarding your hostel accommodation inquiry with AavaStay...`)}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors shadow-2xs cursor-pointer"
                                                >
                                                    <MessageSquare size={14} />
                                                    <span>WhatsApp</span>
                                                </a>
                                            )}
                                        </div>

                                        {/* Inquiry Meta Grid */}
                                        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                                Lead Details
                                            </span>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-500 dark:text-slate-400 font-semibold">Acquisition Source</span>
                                                <span className="font-extrabold text-slate-900 dark:text-white">
                                                    {selectedEnquiryForDrawer.source || 'Walk-in'}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800/60 pt-2">
                                                <span className="text-slate-500 dark:text-slate-400 font-semibold">Expected Move-in</span>
                                                <span className="font-bold text-slate-900 dark:text-white">
                                                    {selectedEnquiryForDrawer.expected_move_in || 'Flexible Date'}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800/60 pt-2">
                                                <span className="text-slate-500 dark:text-slate-400 font-semibold">Estimated Budget</span>
                                                <span className="font-black text-rose-600 dark:text-rose-400">
                                                    {selectedEnquiryForDrawer.budget ? `₹${Number(selectedEnquiryForDrawer.budget).toLocaleString()} / mo` : 'Not specified'}
                                                </span>
                                            </div>
                                            {selectedEnquiryForDrawer.created_at && (
                                                <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800/60 pt-2">
                                                    <span className="text-slate-500 dark:text-slate-400 font-semibold">Inquiry Logged</span>
                                                    <span className="font-medium text-slate-700 dark:text-slate-300">
                                                        {new Date(selectedEnquiryForDrawer.created_at).toLocaleDateString([], { dateStyle: 'medium' })}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Requirement Notes */}
                                        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                                Notes & Special Requests
                                            </span>
                                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-relaxed italic">
                                                "{selectedEnquiryForDrawer.notes || 'No notes provided for this lead.'}"
                                            </p>
                                        </div>

                                        {/* Update Status in Drawer */}
                                        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                                Status Lifecycle
                                            </span>
                                            <div className="flex items-center justify-between gap-3 pt-1">
                                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Change Status:</span>
                                                <select
                                                    value={selectedEnquiryForDrawer.status}
                                                    onChange={(e) => {
                                                        const nextStatus = e.target.value;
                                                        handleStatusChange(selectedEnquiryForDrawer.id, nextStatus);
                                                        setSelectedEnquiryForDrawer(prev => prev ? { ...prev, status: nextStatus } : null);
                                                    }}
                                                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-zinc-100 font-bold text-xs border border-slate-300 dark:border-slate-700 outline-none cursor-pointer"
                                                >
                                                    <option value="Pending">Pending</option>
                                                    <option value="Follow-up">Follow-up</option>
                                                    <option value="Converted">Converted</option>
                                                    <option value="Closed">Closed</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Drawer Footer */}
                                <div className="p-4 sm:p-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky bottom-0">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedEnquiryForDrawer(null)}
                                        className="w-full py-3 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                                    >
                                        Close Details
                                    </button>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>

                <AddEnquiryModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    hostels={hostels || []}
                    onSave={handleSaveEnquiry}
                />
            </main>
        </div>
    );
}
