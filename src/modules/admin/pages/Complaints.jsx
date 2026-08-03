import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import Pagination from '../../../components/Pagination';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useAdminComplaints } from '../hooks/useAdminComplaints';
import { supabase } from '@/services/supabase';
import { COMPLAINT_CATEGORIES, ComplaintStatusBadge } from '../utils/complaintConstants.jsx';
import {
    AlertTriangle, Search, CalendarClock, Phone, ImagePlus, X, Box,
    Users, DoorOpen, MessageSquare, Loader2, ArrowRight
} from 'lucide-react';

export default function AdminComplaints() {
    const { userName, logout, hostels: contextHostels } = useAdminAuth();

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
        <div className="min-h-screen bg-slate-50 flex font-body">
            <AdminSidebar isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} onLogout={logout} />
            <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px] transition-all duration-300">
                <AdminNavbar
                    isMobileSidebarOpen={isMobileSidebarOpen}
                    setIsMobileSidebarOpen={setIsMobileSidebarOpen}
                    hostels={contextHostels || []}
                    selectedHostel={(contextHostels || []).find(h => h.id === selectedHostelId)}
                    onHostelChange={(h) => setSelectedHostelId(h.id)}
                    userName={userName || 'Admin'}
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 p-3 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden">
                    {toast.message && (
                        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
                    )}
                    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500 pb-10">
                        {/* Header Box */}
                        <div className="bg-white rounded-[1.5rem] sm:rounded-3xl p-5 sm:p-8 shadow-sm border border-slate-100 relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6">
                            <div className="relative z-10 w-full md:w-auto">
                                <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight flex items-center gap-3">
                                    <AlertTriangle className="text-orange-500 shrink-0" size={32} strokeWidth={2.5} />
                                    Complaints<span className="hidden sm:inline"> Desk</span>
                                </h1>
                                <p className="hidden sm:block text-slate-500 mt-2 font-medium text-sm sm:text-base">
                                    Manage and resolve issues reported by tenants across your assigned hostels.
                                </p>
                            </div>

                            {/* Segmented Control Pill */}
                            <div className="relative z-10 w-full md:w-auto bg-slate-100/70 p-1 sm:p-1.5 rounded-full flex items-center shadow-inner border border-slate-200/50">
                                <button
                                    onClick={() => setViewMode('active')}
                                    className={`flex-1 md:flex-none relative px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${viewMode === 'active'
                                        ? 'text-orange-600 bg-white shadow-[0_2px_10px_rgb(0,0,0,0.06)]'
                                        : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                >
                                    Active Issues
                                </button>
                                <button
                                    onClick={() => setViewMode('history')}
                                    className={`flex-1 md:flex-none relative px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${viewMode === 'history'
                                        ? 'text-slate-900 bg-white shadow-[0_2px_10px_rgb(0,0,0,0.06)]'
                                        : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                >
                                    History Records
                                </button>
                            </div>
                            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none opacity-60" />
                        </div>

                        {/* Quick Stats Grid */}
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                            <div className="col-span-2 lg:col-span-1 bg-white rounded-[1.25rem] sm:rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-100 relative overflow-hidden flex flex-col justify-center">
                                <span className="text-slate-500 font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1">Total {viewMode === 'active' ? 'Issues' : 'Records'}</span>
                                <span className="text-3xl sm:text-4xl font-black text-slate-900">{isLoading ? '-' : (viewMode === 'active' ? (stats.open + (stats.in_progress || stats.inProgress || 0)) : (stats.resolved + stats.cancelled))}</span>
                            </div>
                            <div className={`${viewMode === 'active' ? 'bg-rose-50 border-rose-100' : 'bg-emerald-50 border-emerald-100'} rounded-[1.25rem] sm:rounded-3xl p-5 sm:p-6 shadow-sm border relative overflow-hidden flex flex-col justify-center`}>
                                <span className={`${viewMode === 'active' ? 'text-rose-700' : 'text-emerald-700'} font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1`}>{viewMode === 'active' ? 'Open Issues' : 'Resolved'}</span>
                                <span className={`text-3xl sm:text-4xl font-black ${viewMode === 'active' ? 'text-rose-800' : 'text-emerald-800'}`}>{isLoading ? '-' : (viewMode === 'active' ? stats.open : stats.resolved)}</span>
                            </div>
                            <div className={`${viewMode === 'active' ? 'bg-amber-50 border-amber-100' : 'bg-slate-50 border-slate-200'} rounded-[1.25rem] sm:rounded-3xl p-5 sm:p-6 shadow-sm border relative overflow-hidden flex flex-col justify-center`}>
                                <span className={`${viewMode === 'active' ? 'text-amber-700' : 'text-slate-500'} font-bold uppercase tracking-widest text-[10px] sm:text-xs mb-1`}>{viewMode === 'active' ? 'In Progress' : 'Cancelled'}</span>
                                <span className={`text-3xl sm:text-4xl font-black ${viewMode === 'active' ? 'text-amber-800' : 'text-slate-800'}`}>{isLoading ? '-' : (viewMode === 'active' ? (stats.in_progress || stats.inProgress || 0) : stats.cancelled)}</span>
                            </div>
                        </div>

                        {/* Tools Panel: Search & Tabs */}
                        <div className="bg-white rounded-[1.5rem] sm:rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100">
                            <div className="flex flex-col lg:flex-row items-center gap-3 sm:gap-5">
                                <div className="grid grid-cols-3 sm:flex gap-2 sm:gap-1 w-full lg:w-auto">
                                    {tabsToRender.map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => setActiveTab(tab)}
                                            className={`flex justify-center items-center px-1.5 sm:px-6 py-3 sm:py-2.5 rounded-xl sm:rounded-full text-[10px] sm:text-sm font-bold transition-all ${activeTab === tab
                                                ? 'bg-orange-500 sm:bg-slate-100 text-white sm:text-slate-900 shadow-md shadow-orange-500/20 sm:shadow-sm'
                                                : 'bg-slate-50 sm:bg-transparent text-slate-500 hover:bg-slate-100 sm:hover:bg-slate-50 hover:text-slate-700 border border-slate-200/60 sm:border-transparent'
                                                }`}
                                        >
                                            <span className="truncate leading-tight text-center">{tab}</span>
                                        </button>
                                    ))}
                                </div>

                                <div className="flex-1 w-full relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                        <Search size={18} strokeWidth={2.5} />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search by name, room or title..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-3 pl-12 pr-4 text-slate-900 font-semibold focus:border-orange-500 focus:bg-white outline-none transition-colors"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Complaints List & Pagination Wrapper */}
                        <div className="bg-white border border-slate-100 rounded-3xl p-1 sm:p-2 shadow-sm">
                            {isLoading ? (
                                <div className="py-20 flex justify-center items-center">
                                    <Loader2 className="animate-spin text-orange-500" size={32} />
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-4 p-2 sm:p-4">
                                        <AnimatePresence mode="popLayout">
                                            {paginatedComplaints.length > 0 ? (
                                                paginatedComplaints.map(complaint => {
                                                    const catConfig = COMPLAINT_CATEGORIES.find(c => c.id === (complaint.category || 'other').toLowerCase()) || COMPLAINT_CATEGORIES[4];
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
                                                            className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 hover:border-orange-200 shadow-sm transition-all flex flex-col group relative"
                                                        >
                                                            <div className="grid grid-cols-2 gap-y-4 gap-x-3 mb-5 pb-4 border-b border-slate-100">
                                                                <div>
                                                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Complaint No</p>
                                                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-700 bg-slate-100 px-2 py-1 rounded-md">
                                                                        {complaint.complaint_uid || 'ID PENDING'}
                                                                    </span>
                                                                </div>
                                                                <div>
                                                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Category</p>
                                                                    <span className={`text-[10px] font-black uppercase tracking-widest ${catConfig.color}`}>
                                                                        {catConfig.label}
                                                                    </span>
                                                                </div>
                                                                <div>
                                                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Date</p>
                                                                    <p className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                                                                        <CalendarClock size={12} /> {dateFormatted}
                                                                    </p>
                                                                </div>
                                                                <div className="flex flex-col items-start">
                                                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Status</p>
                                                                    <ComplaintStatusBadge status={complaint.status} />
                                                                </div>
                                                            </div>

                                                            <div className="mb-5 flex-1">
                                                                <h3 className="text-lg font-[1000] text-slate-900 tracking-tight mb-2">
                                                                    {complaint.title}
                                                                </h3>
                                                                <p className="text-slate-500 text-sm font-medium leading-relaxed mb-4">
                                                                    {complaint.description}
                                                                </p>

                                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 sm:p-4 bg-slate-50 rounded-2xl border border-slate-100/60 mb-2">
                                                                    <div className="flex items-start gap-2.5">
                                                                        <Users className="text-slate-400 mt-0.5 shrink-0" size={14} />
                                                                        <div>
                                                                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Tenant</p>
                                                                            <p className="text-xs font-bold text-slate-700 line-clamp-1">{complaint.tenant_name}</p>
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex items-start gap-2.5">
                                                                        <DoorOpen className="text-slate-400 mt-0.5 shrink-0" size={14} />
                                                                        <div>
                                                                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Property / Loc</p>
                                                                            <p className="text-xs font-bold text-slate-700 line-clamp-2" title={`${complaint.hostel_name} • ${complaint.floor_name} • Room ${complaint.room_number}`}>
                                                                                {complaint.hostel_name} • {complaint.floor_name.split(' ')[0]} • R{complaint.room_number}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex items-start gap-2.5">
                                                                        <Phone className="text-slate-400 mt-0.5 shrink-0" size={14} />
                                                                        <div>
                                                                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Contact</p>
                                                                            <p className="text-xs font-bold text-slate-700">{complaint.tenant_mobile}</p>
                                                                        </div>
                                                                    </div>
                                                                    {complaint.location_details && (
                                                                        <div className="flex items-start gap-2.5">
                                                                            <AlertTriangle className="text-slate-400 mt-0.5 shrink-0" size={14} />
                                                                            <div>
                                                                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Location Note</p>
                                                                                <p className="text-xs font-bold text-slate-700 line-clamp-1">{complaint.location_details}</p>
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {viewMode === 'history' && (
                                                                    <div className="mb-4">
                                                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Traceability Timeline</h4>
                                                                        <div className="relative pl-3 border-l-2 border-slate-200 space-y-3">
                                                                            <div className="relative">
                                                                                <span className="absolute -left-[17px] top-1 w-2 h-2 rounded-full bg-slate-300 ring-4 ring-white"></span>
                                                                                <p className="text-xs text-slate-500 font-medium">Submitted on <span className="font-bold text-slate-700">{dateFormatted}</span></p>
                                                                            </div>
                                                                            <div className="relative">
                                                                                <span className={`absolute -left-[17px] top-1 w-2 h-2 rounded-full ${complaint.status === 'Resolved' ? 'bg-emerald-500' : 'bg-slate-500'} ring-4 ring-white`}></span>
                                                                                <p className="text-xs text-slate-500 font-medium">{complaint.status} on <span className="font-bold text-slate-700">{terminalDate || 'Unknown Date'}</span></p>
                                                                                {complaint.admin_remarks && (
                                                                                    <p className="mt-1.5 text-[11px] font-medium text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                                                                        "{complaint.admin_remarks}"
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <div className="grid grid-cols-2 gap-2.5 pt-3.5 border-t border-slate-100">
                                                                {complaint.photo_url ? (
                                                                    <button
                                                                        onClick={() => window.open(
                                                                            supabase.storage.from('complaints_media').getPublicUrl(complaint.photo_url).data.publicUrl, '_blank'
                                                                        )}
                                                                        className="w-full justify-center text-slate-600 hover:text-orange-600 text-[10px] font-bold flex items-center gap-1 transition-colors bg-slate-50 hover:bg-orange-50 px-2 py-2 rounded-lg"
                                                                    >
                                                                        <ImagePlus size={13} /> View Evidence
                                                                    </button>
                                                                ) : (
                                                                    <span className="w-full justify-center text-slate-300 text-[10px] font-bold flex items-center gap-1 px-2 py-2 bg-slate-50/50 rounded-lg">
                                                                        <ImagePlus size={13} /> No Photo
                                                                    </span>
                                                                )}

                                                                <button
                                                                    onClick={() => openUpdateModal(complaint)}
                                                                    className="w-full justify-center text-orange-600 hover:text-white bg-orange-50 hover:bg-orange-500 text-[10px] font-bold flex items-center gap-1 px-2 py-2 rounded-lg transition-all"
                                                                >
                                                                    Update Status <ArrowRight size={13} />
                                                                </button>
                                                            </div>
                                                        </motion.div>
                                                    );
                                                })
                                            ) : (
                                                <motion.div
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    className="col-span-full py-16 sm:py-24 flex flex-col items-center justify-center bg-gradient-to-b from-white to-slate-50/50 rounded-3xl sm:rounded-[2.5rem] border-2 border-dashed border-slate-200 px-6 text-center"
                                                >
                                                    <div className="w-20 h-20 sm:w-24 sm:h-24 bg-white rounded-[2rem] flex items-center justify-center text-slate-300 mb-6 shadow-sm ring-1 ring-slate-100">
                                                        <MessageSquare size={36} strokeWidth={1.5} />
                                                    </div>
                                                    <h3 className="text-xl sm:text-2xl font-[1000] text-slate-800 mb-2 tracking-tight">Queue is Empty</h3>
                                                    <p className="text-slate-500 font-semibold text-sm sm:text-base max-w-sm leading-relaxed">
                                                        No complaints found matching this criteria.
                                                    </p>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                    
                                    {/* Pagination Controls */}
                            <div className="mt-4 border-t border-slate-100">
                                <Pagination
                                    currentPage={pagination.currentPage}
                                    totalPages={pagination.totalPages}
                                    onPageChange={setCurrentPage}
                                    itemsPerPage={pagination.itemsPerPage}
                                    totalItems={pagination.totalItems}
                                />
                            </div>
                                </>
                            )}
                        </div>

                        {/* Resolve/Update Modal */}
                        {typeof document !== 'undefined' && createPortal(
                            <AnimatePresence>
                                {selectedComplaint && (
                                    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-0">
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                                            onClick={() => !isUpdating && setSelectedComplaint(null)}
                                        />
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                            className="relative w-full max-w-lg bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 z-10 flex flex-col max-h-[90vh] sm:max-h-[85vh]"
                                        >
                                            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
                                                <h3 className="text-lg font-[1000] text-slate-900 flex items-center gap-2">
                                                    Update Ticket <span className="text-slate-400 text-xs font-bold bg-slate-200 px-2 py-1 rounded-md">#{selectedComplaint.id.split('-')[0].toUpperCase()}</span>
                                                </h3>
                                                <button
                                                    onClick={() => !isUpdating && setSelectedComplaint(null)}
                                                    disabled={isUpdating}
                                                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all disabled:opacity-50"
                                                >
                                                    <X size={20} />
                                                </button>
                                            </div>

                                            <form onSubmit={handleUpdateStatus} className="p-5 sm:p-6 space-y-5 overflow-y-auto hide-scrollbar">
                                                <div className="space-y-3">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Ticket Status</label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {['Open', 'In Progress', 'Resolved', 'Cancelled'].map(state => (
                                                            <button
                                                                type="button"
                                                                key={state}
                                                                onClick={() => setStatusUpdate(state)}
                                                                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border-2 transition-all ${statusUpdate === state
                                                                    ? 'border-orange-500 bg-orange-50 text-orange-600 shadow-sm'
                                                                    : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                                                                    }`}
                                                            >
                                                                <span className="text-[11px] font-bold text-center leading-tight">{state}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Admin Remarks (Optional)</label>
                                                    <textarea
                                                        rows="3"
                                                        value={adminRemarks}
                                                        onChange={(e) => setAdminRemarks(e.target.value)}
                                                        placeholder="Write a resolution note or status update for the tenant..."
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 resize-none"
                                                    />
                                                </div>

                                                <div className="pt-2 sticky bottom-0 bg-white pb-1">
                                                    <button
                                                        type="submit"
                                                        disabled={isUpdating || (statusUpdate === selectedComplaint.status && adminRemarks === (selectedComplaint.admin_remarks || ''))}
                                                        className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500 text-white font-bold py-3.5 rounded-2xl shadow-[0_8px_20px_rgb(15,23,42,0.15)] transition-all active:scale-[0.98]"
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
