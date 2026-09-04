import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import QRScannerModal from '../components/QRScannerModal';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import {
    UserCheck, Clock,
    X, Search, QrCode, Phone,
    Calendar, Loader2,
    Building, ShieldCheck
} from 'lucide-react';
import { useVisitorPasses } from '../visitorPasses/useVisitorPasses';
import VisitorPassCard, { VisitorPassStatusBadge } from '../../../components/VisitorPassCard';
import Pagination from '../../../components/Pagination';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import VisitorPassTraceTimeline from '../visitorPasses/components/VisitorPassTraceTimeline';
import { useSubscription } from '../../../context/SubscriptionContext';

export default function AdminVisitorPasses() {
    const { userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const { markModuleAsRead } = useAdminNotifications();

    React.useEffect(() => {
        markModuleAsRead(['visitor_new']);
    }, [markModuleAsRead]);

    const {
        contextHostels,
        selectedHostelId, setSelectedHostelId,
        isLoading,
        viewMode, setViewMode,
        statusFilter, setStatusFilter,
        searchQuery, setSearchQuery,
        toast, setToast,
        selectedPass, setSelectedPass,
        isScannerOpen, setIsScannerOpen,
        adminRemarks, setAdminRemarks,
        isUpdating,
        handleUpdateStatus,
        handleScan,
        filteredPasses,
        paginatedPasses,
        currentPage, setCurrentPage,
        totalPages,
        filteredCount
    } = useVisitorPasses();

    const { isHostelManaged } = useSubscription();
    const managedHostels = contextHostels?.filter(h => isHostelManaged(h.id)) || [];

    return (
        <div className="min-h-screen bg-slate-50 flex">
            <AdminSidebar
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
                onLogout={logout}
            />

            <div className="flex-1 min-w-0 flex flex-col lg:ml-[211px] h-screen overflow-hidden">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                    hostels={managedHostels}
                    selectedHostelId={selectedHostelId}
                    setSelectedHostelId={setSelectedHostelId}
                />

                <main className="flex-1 overflow-auto">
                    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
                        {/* Header Section */}
                        <div className="relative bg-white rounded-3xl p-6 sm:p-8 md:p-10 border border-slate-200 overflow-hidden shadow-sm flex flex-col md:flex-row md:items-end justify-between gap-6">
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="bg-orange-100 p-2.5 rounded-2xl text-orange-600 shadow-sm border border-orange-200">
                                        <UserCheck size={24} strokeWidth={2.5} />
                                    </div>
                                    <h2 className="text-sm font-bold text-orange-600 tracking-wider uppercase">Gate Security</h2>
                                </div>
                                <h1 className="text-3xl sm:text-4xl md:text-5xl font-[1000] text-slate-900 tracking-tight leading-none">
                                    Visitor Passes
                                </h1>
                                <p className="text-slate-500 mt-2 font-medium text-sm sm:text-base">
                                    Manage and authorize tenant entry requests securely.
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
                                    Pending Activity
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

                            {/* Decorative blur */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none opacity-60" />
                        </div>

                        {/* Filters Container */}
                        <div className="flex flex-col gap-4">
                            {/* Search and Scan Row */}
                            <div className="flex flex-col sm:flex-row gap-4">
                                <div className="relative group flex-1">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Search className="text-slate-400 group-focus-within:text-orange-500 transition-colors" size={20} />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search by pass id, visitor name, tenant, or room..."
                                        className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-4 py-3.5 text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all shadow-sm"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                                <button
                                    onClick={() => setIsScannerOpen(true)}
                                    className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-md shrink-0 focus:outline-none focus:ring-4 focus:ring-slate-900/20"
                                >
                                    <QrCode size={20} className="text-orange-400" />
                                    Scan Pass
                                </button>
                            </div>

                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                {/* Secondary Filter Pills (Only in History Mode) */}
                                {viewMode === 'history' ? (
                                    <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1 w-full sm:w-auto">
                                        {['All', 'Approved', 'Rejected', 'Used', 'Expired'].map(filterOption => (
                                            <button
                                                key={filterOption}
                                                onClick={() => setStatusFilter(filterOption)}
                                                className={`px-4 py-2 shrink-0 rounded-xl text-xs font-bold transition-all ${statusFilter === filterOption
                                                    ? 'bg-orange-500 text-white shadow-sm'
                                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200'
                                                    }`}
                                            >
                                                {filterOption}
                                            </button>
                                        ))}
                                    </div>
                                ) : <div />}
                            </div>
                        </div>

                        {/* List */}
                        {isLoading ? (
                            <div className="flex flex-col flex-1 items-center justify-center p-12 text-slate-400">
                                <Loader2 className="animate-spin mb-4 text-orange-500" size={32} />
                                <p className="text-sm font-medium text-slate-500">Loading passes...</p>
                            </div>
                        ) : filteredPasses.length === 0 ? (
                            <div className="flex flex-col flex-1 items-center justify-center p-12 text-slate-400 bg-white border border-slate-200 border-dashed rounded-2xl h-64">
                                <UserCheck size={48} className="mb-4 text-slate-300" strokeWidth={1.5} />
                                <p className="text-base font-bold text-slate-600">No Visitor Passes Found</p>
                                <p className="text-sm text-slate-400 font-medium">Try different filters or terms</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {paginatedPasses.map((pass) => (
                                        <VisitorPassCard
                                            key={pass.id}
                                            pass={pass}
                                            layout="card"
                                            onSelect={(p) => setSelectedPass(p)}
                                        />
                                    ))}
                                </div>

                                {filteredCount > 0 && (
                                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm">
                                        <Pagination
                                            currentPage={currentPage}
                                            totalPages={totalPages}
                                            onPageChange={setCurrentPage}
                                            itemsPerPage={10}
                                            totalItems={filteredCount}
                                        />
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </main>
            </div>

            {/* Modal Detail View */}
            <AnimatePresence>
                {selectedPass && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedPass(null)} />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="bg-white mx-2 rounded-3xl w-full max-w-[95vw] sm:max-w-xl md:max-w-2xl shadow-2xl overflow-hidden relative z-10 flex flex-col max-h-[85vh]"
                        >
                            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div>
                                    <h2 className="text-lg font-black text-slate-900">Review Request</h2>
                                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest">{selectedPass.pass_uid}</p>
                                </div>
                                <button
                                    onClick={() => setSelectedPass(null)}
                                    className="p-2 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
                                >
                                    <X size={20} className="text-slate-500" />
                                </button>
                            </div>

                            <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4 sm:space-y-5">
                                {/* Top: Status and ID details */}
                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-slate-50 p-3 sm:p-4 border border-slate-100 rounded-2xl">
                                    <div>
                                        <p className="text-[10px] sm:text-xs font-bold uppercase text-slate-400 mb-1.5 flex items-center gap-1"><Clock size={12} /> Pass Status</p>
                                        <VisitorPassStatusBadge status={selectedPass.status} />
                                    </div>
                                    <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-4">
                                        <p className="text-[10px] sm:text-xs font-bold uppercase text-slate-400 mb-1">{selectedPass.doc_type}</p>
                                        <p className="text-sm sm:text-base font-black text-slate-800 tracking-wide">{selectedPass.doc_number}</p>
                                    </div>
                                </div>

                                {/* Middle: Visitor & Host Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Visitor Box */}
                                    <div className="space-y-1.5 bg-white border border-slate-100 shadow-sm p-4 rounded-2xl">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1"><UserCheck size={12} /> Visitor Info</p>
                                        <p className="font-extrabold text-slate-900 text-lg">{selectedPass.visitor_name}</p>
                                        <p className="text-sm font-semibold text-slate-600 flex items-center gap-1.5"><Phone size={14} className="text-slate-400" /> {selectedPass.visitor_phone}</p>
                                        <div className="pt-1">
                                            <span className="inline-flex mt-1 bg-orange-100 text-orange-700 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">{selectedPass.relation}</span>
                                        </div>
                                    </div>

                                    {/* Host Box */}
                                    <div className="space-y-1.5 bg-orange-50/70 p-4 rounded-2xl border border-orange-100 shadow-[inset_0_2px_4px_rgba(255,165,0,0.03)]">
                                        <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest flex items-center gap-1"><Building size={12} /> Target Host</p>
                                        <p className="font-black text-slate-900 text-lg leading-tight">{selectedPass.hostel_name}</p>
                                        <p className="text-sm font-bold text-slate-700 truncate">{selectedPass.tenant_name}</p>
                                        <div className="flex flex-wrap gap-2 pt-1 border-t border-orange-200/50 mt-2">
                                            <span className="px-2 py-0.5 bg-white border border-orange-200 text-orange-700 font-extrabold text-[10px] rounded-md shadow-sm uppercase tracking-wider">Room {selectedPass.room_number}</span>
                                            <span className="px-2 py-0.5 bg-orange-400/10 text-orange-800 font-black text-[10px] rounded-md uppercase tracking-wider truncate">{selectedPass.floor_name}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Third Section: Timing & Purpose Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="flex items-start gap-3 bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50">
                                        <div className="w-10 h-10 shrink-0 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                                            <Calendar size={18} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">Visit Schedule</p>
                                            <p className="text-sm font-bold text-slate-900 mt-0.5">
                                                {new Date(selectedPass.visit_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                                            </p>
                                            <p className="text-xs font-bold text-blue-600 mt-0.5">
                                                {selectedPass.check_in_time.substring(0, 5)} - {selectedPass.check_out_time.substring(0, 5)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col justify-center">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">Purpose of Visit</p>
                                        <p className="text-sm font-medium text-slate-700 leading-snug">{selectedPass.purpose}</p>
                                    </div>
                                </div>

                                {selectedPass.status === 'Approved' && selectedPass.verify_token && (
                                    <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center justify-between">
                                        <div>
                                            <p className="text-xs font-bold text-emerald-600 uppercase">Verification Token</p>
                                            <p className="font-mono text-emerald-900 font-bold select-all mt-1">{selectedPass.verify_token}</p>
                                        </div>
                                        <QrCode className="text-emerald-500" size={32} />
                                    </div>
                                )}

                                <VisitorPassTraceTimeline pass={selectedPass} />

                                {selectedPass.status === 'Pending' && (
                                    <div className="space-y-2 pt-2 border-t border-slate-100">
                                        <label className="text-[11px] font-black text-slate-700 uppercase tracking-wider">Admin Remarks (Optional)</label>
                                        <textarea
                                            className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-shadow resize-none shadow-sm"
                                            rows="2"
                                            placeholder="Enter reason for rejection or approval note..."
                                            value={adminRemarks}
                                            onChange={(e) => setAdminRemarks(e.target.value)}
                                        ></textarea>
                                    </div>
                                )}
                            </div>

                            {selectedPass.status === 'Pending' && (
                                <div className="p-4 border-t border-slate-100 bg-slate-50 flex gap-3">
                                    <button
                                        className="flex-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 py-3 rounded-xl font-bold transition-colors disabled:opacity-50"
                                        onClick={() => handleUpdateStatus('Rejected')}
                                        disabled={isUpdating}
                                    >
                                        Reject
                                    </button>
                                    <button
                                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold transition-colors shadow-lg shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center"
                                        onClick={() => handleUpdateStatus('Approved')}
                                        disabled={isUpdating}
                                    >
                                        {isUpdating ? <Loader2 size={18} className="animate-spin" /> : 'Approve Pass'}
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <Toast
                isOpen={!!toast.message}
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: '', type: 'success' })}
            />

            <QRScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScan={handleScan}
            />
        </div>
    );
}
