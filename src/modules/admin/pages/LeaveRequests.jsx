import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Plane, Loader2, Calendar, User, ClipboardList, Archive, ChevronDown, ListFilter, CheckCircle2 } from 'lucide-react';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import { useLeaveRequests } from '../hooks/useLeaveRequests';
import { getLeaveStatusStyle } from '../utils/leaveConstants.jsx';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import QRScannerModal from '../components/QRScannerModal';
import Toast from '../components/Toast';
import FloatingQRButton from '../../../components/FloatingQRButton';
import LeaveTraceModal from '../components/LeaveTraceModal';
import LeaveReviewModal from '../../../components/LeaveReviewModal';
import Pagination from '../../../components/Pagination';
import HostelSelect from '../components/HostelSelect';

export default function LeaveRequests() {
    const { user, userName, hostels, logout } = useAdminAuth();
    const { refresh: refreshBadges } = useAdminNotifications();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [selectedReviewLeave, setSelectedReviewLeave] = useState(null);

    const {
        loading,
        activeTab, setActiveTab,
        searchQuery, setSearchQuery,
        statusFilter, setStatusFilter,
        selectedHostel, setSelectedHostel,
        currentPage, setCurrentPage,
        itemsPerPage, totalFilteredItems, totalPages,
        paginatedLeaves,
        activeLeavesCount,
        processingId,
        isScannerOpen, setIsScannerOpen,
        selectedTraceLeave, setSelectedTraceLeave,
        toast, setToast,
        handleUpdateStatus,
        handleQRScan
    } = useLeaveRequests(user, hostels, refreshBadges);

    return (
        <div className="flex bg-[#F4F7FB] min-h-screen font-body selection:bg-orange-100 selection:text-orange-900">
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            {isMobileSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/40 z-40 md:hidden backdrop-blur-sm transition-opacity"
                    onClick={() => setIsMobileSidebarOpen(false)}
                />
            )}

            <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px] h-screen overflow-hidden">
                <AdminNavbar userName={userName} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

                <main className="flex-1 overflow-x-hidden overflow-y-auto scroll-smooth pb-24">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
                        {/* Page Header Area */}
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-2">
                            <div>
                                <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 tracking-tight leading-none mb-2">Leave Board</h1>
                                <p className="text-sm font-semibold text-slate-500">Monitor active passes and verify physical departures.</p>
                            </div>

                            <div className="flex p-1.5 bg-white border border-slate-200/50 rounded-[1.25rem] w-full sm:w-max shadow-sm">
                                <button
                                    onClick={() => setActiveTab('live')}
                                    className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${activeTab === 'live'
                                        ? 'bg-orange-600 text-white shadow-sm'
                                        : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                                        }`}
                                >
                                    <ClipboardList size={16} />
                                    Active Board
                                    {activeLeavesCount > 0 && (
                                        <span className={`ml-1.5 px-2 py-0.5 rounded-md text-[10px] ${activeTab === 'live' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}`}>
                                            {activeLeavesCount}
                                        </span>
                                    )}
                                </button>
                                <button
                                    onClick={() => setActiveTab('history')}
                                    className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${activeTab === 'history'
                                        ? 'bg-orange-600 text-white shadow-sm'
                                        : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                                        }`}
                                >
                                    <Archive size={16} />
                                    History Archive
                                </button>
                            </div>
                        </div>

                        {loading ? (
                            <div className="py-20 flex flex-col items-center justify-center">
                                <span className="animate-spin text-orange-500"><Search size={32} /></span>
                                <p className="text-slate-500 font-bold mt-4">Loading resources...</p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                    <HostelSelect
                                        value={selectedHostel}
                                        onChange={setSelectedHostel}
                                        allowAll={true}
                                        allowAllLabel="All Hostels"
                                        label="Filter by Hostel"
                                        excludeFree={false}
                                    />
                                </div>
                                {/* Filters Block for History */}
                                <AnimatePresence mode="popLayout">
                                    {activeTab === 'history' && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between"
                                        >
                                            <div className="relative w-full md:max-w-md">
                                                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                                <input
                                                    type="text"
                                                    placeholder="Search ID, Name or Keyword..."
                                                    value={searchQuery}
                                                    onChange={e => setSearchQuery(e.target.value)}
                                                    className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 text-sm font-semibold rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                />
                                            </div>
                                            <div className="flex items-center gap-3 w-full md:w-auto">
                                                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500 shrink-0">
                                                    <ListFilter size={18} />
                                                </div>
                                                <div className="relative w-full md:w-auto min-w-[200px]">
                                                    <select
                                                        value={statusFilter}
                                                        onChange={e => setStatusFilter(e.target.value)}
                                                        className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold rounded-xl py-3 pl-4 pr-10 appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-pointer"
                                                    >
                                                        <option value="All">All Historical Statuses</option>
                                                        <option value="Rejected">Rejected</option>
                                                        <option value="Verified">Verified (Completed)</option>
                                                        <option value="Expired">Expired (Ghosted)</option>
                                                    </select>
                                                    <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Common Pagination Wrapper */}
                                <div className="bg-white border border-slate-200/60 rounded-[2rem] p-1 sm:p-2 shadow-sm overflow-hidden">
                                    <AnimatePresence mode="wait">
                                        {activeTab === 'live' ? (
                                            <motion.div
                                                key="live"
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                transition={{ duration: 0.2 }}
                                                className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-4 p-2 sm:p-4"
                                            >
                                                {paginatedLeaves.length === 0 ? (
                                                    <div className="col-span-full py-24 flex flex-col items-center justify-center text-center">
                                                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-100">
                                                            <Plane size={32} className="text-slate-300 -rotate-45 ml-1" />
                                                        </div>
                                                        <h3 className="text-xl font-black text-slate-800 tracking-tight">System Clear</h3>
                                                        <p className="text-sm text-slate-500 font-medium mt-1">There are no pending or approved leaves sitting idle right now.</p>
                                                    </div>
                                                ) : paginatedLeaves.map((leave) => {
                                                    const statusObj = getLeaveStatusStyle(leave.status);
                                                    const StatusIcon = statusObj.icon;
                                                    const isPending = leave.status === 'Pending';
                                                    const isProcessing = processingId === leave.id;

                                                    return (
                                                        <div
                                                            key={leave.id}
                                                            onClick={() => isPending ? setSelectedReviewLeave(leave) : setSelectedTraceLeave(leave)}
                                                            className="bg-white border border-slate-200/70 rounded-3xl p-4 sm:p-5 lg:p-6 shadow-sm flex flex-col relative group cursor-pointer hover:shadow-md hover:border-slate-300 transition-all duration-300 overflow-hidden min-w-0"
                                                        >
                                                            <div className="flex justify-between items-start gap-3 mb-4 sm:mb-5">
                                                                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                                                                    {leave.tenant?._signed_photo_url ? (
                                                                        <img src={leave.tenant._signed_photo_url} className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover bg-slate-50 border border-slate-100 shadow-sm shrink-0" alt="Tenant" />
                                                                    ) : (
                                                                        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center font-bold text-sm border border-slate-200 shrink-0">
                                                                            <User size={20} />
                                                                        </div>
                                                                    )}
                                                                    <div className="flex flex-col text-left min-w-0">
                                                                        <div className="flex items-center gap-2 min-w-0">
                                                                            <h3 className="text-sm sm:text-[15px] font-[900] text-slate-800 line-clamp-1 truncate">{leave.tenant?.full_name || 'Unknown Student'}</h3>
                                                                            {leave.stay?.status && leave.stay.status !== 'Active' && (
                                                                                <span className="px-1.5 py-0.5 rounded-[4px] bg-rose-50 border border-rose-100 text-rose-600 text-[9px] font-black uppercase tracking-wider shrink-0">
                                                                                    {leave.stay.status}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-[11px] font-extrabold text-orange-600 font-mono tracking-wideset uppercase mt-0.5">{leave.local_tenant_id}</p>
                                                                        <p className="text-[10px] font-bold text-slate-400 font-mono tracking-widest leading-none mt-0.5">{leave.tenant?.aava_id}</p>
                                                                    </div>
                                                                </div>
                                                                <div className={`shrink-0 flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border ${statusObj.bg} ${statusObj.border} ${statusObj.color}`}>
                                                                    <StatusIcon size={14} strokeWidth={2.5} />
                                                                    <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider">{leave.status}</span>
                                                                </div>
                                                            </div>

                                                            <div className="bg-slate-50/80 border border-slate-100/80 rounded-[1.25rem] flex-1 flex flex-col gap-3 p-3.5 sm:p-4 min-w-0">
                                                                <div className="flex justify-between items-center gap-3 text-xs font-semibold text-slate-500">
                                                                    <div className="flex items-center gap-2 shrink-0"><Calendar size={13} className="opacity-70" /> Date Span</div>
                                                                    <span className="text-slate-800 text-right whitespace-nowrap">{new Date(leave.from_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} <span className="mx-1 text-slate-300">-</span> {new Date(leave.to_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                                                </div>
                                                                <div className="flex justify-between items-center gap-3 text-xs font-semibold text-slate-500">
                                                                    <div className="flex items-center gap-2 shrink-0"><MapPin size={13} className="opacity-70" /> Location</div>
                                                                    <span className="text-slate-800 text-right truncate min-w-0 max-w-[50%] sm:max-w-[150px]">{leave.destination || 'Not Specified'}</span>
                                                                </div>

                                                                <div className="mt-1.5 bg-white/60 p-3 rounded-xl border border-slate-200/50 min-w-0">
                                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Pass Reason</span>
                                                                    <p className="text-xs font-medium text-slate-600 line-clamp-2 leading-relaxed break-words">{leave.reason}</p>
                                                                </div>
                                                            </div>

                                                            {/* Action Buttons */}
                                                            <div className="mt-4 sm:mt-5 flex items-center gap-2.5 sm:gap-3">
                                                                {isPending ? (
                                                                    <>
                                                                        <button
                                                                            disabled={isProcessing}
                                                                            onClick={(e) => { e.stopPropagation(); setSelectedReviewLeave(leave); }}
                                                                            className="flex-1 py-3 bg-white border-2 border-rose-100 hover:bg-rose-50/50 hover:border-rose-200 text-rose-600 font-bold text-xs rounded-xl transition-all disabled:opacity-50 whitespace-nowrap"
                                                                        >
                                                                            Refuse
                                                                        </button>
                                                                        <button
                                                                            disabled={isProcessing}
                                                                            onClick={(e) => { e.stopPropagation(); setSelectedReviewLeave(leave); }}
                                                                            className="flex-[2] py-3 bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 font-bold text-xs rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
                                                                        >
                                                                            {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} className="drop-shadow-sm" />}
                                                                            Approve Pass
                                                                        </button>
                                                                    </>
                                                                ) : (
                                                                    <div className="w-full text-center text-xs font-extrabold tracking-widest uppercase text-slate-400 bg-slate-50 py-3.5 rounded-xl border border-slate-100/80 border-dashed whitespace-nowrap">
                                                                        Standing By for Departure
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )
                                                })}
                                            </motion.div>
                                        ) : (
                                            <motion.div
                                                key="history"
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                transition={{ duration: 0.2 }}
                                                className="flex flex-col gap-3 p-2 sm:p-4"
                                            >
                                                {paginatedLeaves.length === 0 ? (
                                                    <div className="py-20 text-center opacity-60">
                                                        <Archive size={40} className="mx-auto text-slate-300 mb-4" />
                                                        <p className="font-bold text-slate-500">No records found matching filters.</p>
                                                    </div>
                                                ) : paginatedLeaves.map(leave => {
                                                    const statusObj = getLeaveStatusStyle(leave.status);
                                                    const StatusIcon = statusObj.icon;

                                                    return (
                                                        <div
                                                            key={leave.id}
                                                            onClick={() => setSelectedTraceLeave(leave)}
                                                            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row gap-3.5 sm:gap-5 md:items-center relative group overflow-hidden cursor-pointer min-w-0"
                                                        >
                                                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 opacity-50 transition-colors ${statusObj.bar}`} />

                                                            {/* Top Row (Avatar + Status on Mobile) */}
                                                            <div className="flex justify-between items-start gap-3 md:w-[28%] shrink-0 pl-1.5 md:pl-0">
                                                                <div className="flex items-center gap-3 min-w-0">
                                                                    {leave.tenant?._signed_photo_url ? (
                                                                        <img src={leave.tenant._signed_photo_url} className="w-10 h-10 rounded-full object-cover bg-slate-50 border border-slate-200 shadow-sm shrink-0" alt="Tenant" />
                                                                    ) : (
                                                                        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center font-bold text-xs border border-slate-200 group-hover:bg-orange-50 group-hover:text-orange-600 transition-colors shrink-0">
                                                                            <User size={16} />
                                                                        </div>
                                                                    )}
                                                                    <div className="flex flex-col min-w-0">
                                                                        <h4 className="text-[13px] sm:text-sm font-extrabold text-slate-800 line-clamp-1 truncate">{leave.tenant?.full_name || 'Unknown Student'}</h4>
                                                                        <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                                                            <span className="text-[9px] sm:text-[10px] font-extrabold text-slate-500 font-mono tracking-widest uppercase">{leave.local_tenant_id}</span>
                                                                            <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                                                                            <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase truncate">{leave.type}</span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                {/* Mobile Status Badge */}
                                                                <div className={`md:hidden flex items-center gap-1 px-2.5 py-1 rounded-lg border shrink-0 ${statusObj.bg} ${statusObj.border} ${statusObj.color}`}>
                                                                    <StatusIcon size={12} strokeWidth={3} />
                                                                    <span className="text-[9px] font-black uppercase tracking-wider">{leave.status}</span>
                                                                </div>
                                                            </div>

                                                            {/* Dates & Location */}
                                                            <div className="flex-1 grid grid-cols-2 gap-2 sm:gap-4 bg-slate-50/50 rounded-xl p-2.5 sm:p-3 border border-slate-100 min-w-0">
                                                                <div className="border-r border-slate-200/80 pr-2 min-w-0">
                                                                    <span className="text-[8.5px] sm:text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5 block">Timeframe</span>
                                                                    <p className="text-[10.5px] sm:text-xs font-semibold text-slate-700 leading-tight flex items-center flex-wrap gap-1">
                                                                        <span className="whitespace-nowrap">{new Date(leave.from_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                                                        <span className="text-slate-300">-&gt;</span>
                                                                        <span className="whitespace-nowrap">{new Date(leave.to_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                                                    </p>
                                                                </div>
                                                                <div className="pl-1 md:pl-2 min-w-0">
                                                                    <span className="text-[8.5px] sm:text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5 block">Destination</span>
                                                                    <p className="text-[10.5px] sm:text-xs font-semibold text-slate-700 truncate min-w-0" title={leave.destination}>{leave.destination || 'Not Specified'}</p>
                                                                </div>
                                                            </div>

                                                            {/* Desktop Status */}
                                                            <div className="hidden md:flex w-36 flex-col items-end gap-1.5 shrink-0">
                                                                <div className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border ${statusObj.bg} ${statusObj.border} ${statusObj.color}`}>
                                                                    <StatusIcon size={14} strokeWidth={2.5} />
                                                                    <span className="text-[11px] font-black uppercase tracking-wider">{leave.status}</span>
                                                                </div>
                                                                <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">
                                                                    {new Date(leave.updated_at).toLocaleDateString('en-GB')}
                                                                </span>
                                                            </div>

                                                            {/* Mobile Updated At */}
                                                            <div className="md:hidden text-right -mt-1">
                                                                <span className="text-[8px] font-semibold text-slate-400/80 uppercase tracking-wider">
                                                                    Updated: {new Date(leave.updated_at).toLocaleDateString('en-GB')}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Pagination Controls */}
                                    <div className="border-t border-slate-100 bg-slate-50/30">
                                        <Pagination
                                            currentPage={currentPage}
                                            totalPages={totalPages}
                                            onPageChange={setCurrentPage}
                                            itemsPerPage={itemsPerPage}
                                            totalItems={totalFilteredItems}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </main>

                <FloatingQRButton onClick={() => setIsScannerOpen(true)} />

                <QRScannerModal
                    isOpen={isScannerOpen}
                    onClose={() => setIsScannerOpen(false)}
                    onScan={handleQRScan}
                />

                <LeaveReviewModal
                    isOpen={!!selectedReviewLeave}
                    leave={selectedReviewLeave}
                    onClose={() => setSelectedReviewLeave(null)}
                    onUpdateStatus={async (status, remarks) => {
                        const success = await handleUpdateStatus(selectedReviewLeave.id, status, remarks);
                        if (success) setSelectedReviewLeave(null);
                    }}
                    isUpdating={processingId === selectedReviewLeave?.id}
                />

                <LeaveTraceModal
                    isOpen={!!selectedTraceLeave}
                    leave={selectedTraceLeave}
                    onClose={() => setSelectedTraceLeave(null)}
                />

                {toast.show && (
                    <Toast message={toast.message} type={toast.type} onClose={() => setToast(prev => ({ ...prev, show: false }))} />
                )}
            </div>
        </div>
    );
}
