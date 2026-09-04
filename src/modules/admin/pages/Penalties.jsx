import React, { useState, useMemo } from 'react';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { usePenalties } from '../hooks/usePenalties';
import { useSubscription } from '@/context/SubscriptionContext';
import { getPenaltyStatusStyle } from '../utils/penaltyConstants.jsx';
import { AlertTriangle, Check, X, ShieldAlert, FileText, IndianRupee, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';

const ITEMS_PER_PAGE = 8;

export default function Penalties() {
    const { user, userName, logout, hostels: contextHostels } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const managedHostels = (contextHostels || []).filter(h => isHostelManaged(h.id));
    
    // Layout & Filter states
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [selectedHostelId, setSelectedHostelId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    
    const {
        penalties,
        loading,
        processingId,
        toast, setToast,
        handleAction
    } = usePenalties(user, selectedHostelId);

    // Filter logic - handles both flat (admin RPC flat) and nested (legacy) shapes
    const filteredPenalties = useMemo(() => {
        return penalties.filter(item => {
            const localId = item.local_tenant_id || item.tenant_stays?.local_tenant_id || '';
            const roomNum = item.room_number || item.tenant_stays?.rooms?.room_number || '';
            const hostelName = item.hostel_name || item.hostels?.name || item.hostel_name_alias || '';
            const matchesSearch = 
                localId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                roomNum.toString().toLowerCase().includes(searchQuery.toLowerCase()) ||
                (item.reason || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                hostelName.toLowerCase().includes(searchQuery.toLowerCase());
            
            const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [penalties, searchQuery, statusFilter]);

    // Reset page on filter change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter, selectedHostelId]);

    // Pagination logic
    const totalPages = Math.ceil(filteredPenalties.length / ITEMS_PER_PAGE) || 1;
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedPenalties = filteredPenalties.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] flex font-body text-slate-900 dark:text-slate-100 transition-colors duration-200">
            <AdminSidebar isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} onLogout={logout} />
            <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px] transition-all duration-300">
                <AdminNavbar
                    isMobileSidebarOpen={isMobileSidebarOpen}
                    setIsMobileSidebarOpen={setIsMobileSidebarOpen}
                    hostels={managedHostels}
                    selectedHostel={managedHostels?.find(h => h.id === selectedHostelId)}
                    onHostelChange={(h) => setSelectedHostelId(h?.id || '')}
                    userName={userName || 'Admin'}
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 p-3 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden">
                    {loading ? (
                        <div className="flex items-center justify-center min-h-[50vh]">
                            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500 pb-10">
                            {/* Header - Mobile version (Only text "Penalties") */}
                            <div className="block sm:hidden px-1 pt-1 pb-1">
                                <h1 className="text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight">
                                    Penalties
                                </h1>
                            </div>

                            {/* Header - Desktop version */}
                            <div className="hidden sm:block bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 md:p-10 border-2 border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden transition-colors">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                                    <div>
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs uppercase tracking-wider mb-3 border border-rose-200 dark:border-rose-900/60">
                                            <ShieldAlert size={14} />
                                            Disciplinary Actions
                                        </div>
                                        <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-none mb-2">
                                            Penalty Management
                                        </h1>
                                        <p className="text-slate-500 dark:text-slate-400 font-medium max-w-2xl text-xs sm:text-base">
                                            Review and manage penalties proposed by wardens. Approved penalties are automatically added to the student's next rent invoice.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Filters & Search */}
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-3 transition-colors">
                                <div className="relative w-full">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                                    <input
                                        type="text"
                                        placeholder="Search student ID, room number, or penalty reason..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-orange-500 transition-colors"
                                    />
                                </div>

                                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                                    {[
                                        { id: 'all', label: 'All Statuses' },
                                        { id: 'proposed', label: 'Proposed / Pending' },
                                        { id: 'approved', label: 'Approved' },
                                        { id: 'rejected', label: 'Rejected' },
                                        { id: 'waived', label: 'Waived' },
                                        { id: 'paid', label: 'Paid' }
                                    ].map(tab => (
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

                            {/* List */}
                            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
                                {filteredPenalties.length === 0 ? (
                                    <div className="text-center py-20 px-4">
                                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <AlertTriangle className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                                        </div>
                                        <h3 className="text-lg font-black text-slate-900 dark:text-white">No Penalties Found</h3>
                                        <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto font-medium text-xs sm:text-sm">
                                            {searchQuery || statusFilter !== 'all' ? 'No penalty records matching your query.' : 'There are currently no penalties proposed by wardens or present in the system.'}
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        {/* Desktop Table View */}
                                        <div className="hidden md:block overflow-x-auto">
                                            <table className="w-full text-left border-collapse">
                                                <thead>
                                                    <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                                                        <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Student</th>
                                                        <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Hostel</th>
                                                        <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Reason</th>
                                                        <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Amount</th>
                                                        <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Status</th>
                                                        <th className="py-4 px-6 font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs text-right">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                                    {paginatedPenalties.map((penalty) => (
                                                        <tr key={penalty.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                                            <td className="py-4 px-6">
                                                                <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                                                                    {penalty.local_tenant_id || penalty.tenant_stays?.local_tenant_id || penalty.student_id || 'N/A'}
                                                                </div>
                                                                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                                                                    Room: {penalty.room_number || penalty.tenant_stays?.rooms?.room_number || 'N/A'}
                                                                </div>
                                                            </td>
                                                            <td className="py-4 px-6 font-bold text-xs text-slate-700 dark:text-slate-300">
                                                                {penalty.hostel_name || penalty.hostels?.name || penalty.hostel_name_alias || 'N/A'}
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
                                                            <td className="py-4 px-6">
                                                                <div className="flex items-center justify-end gap-2">
                                                                    {penalty.status === 'proposed' && (
                                                                        <>
                                                                            <button
                                                                                onClick={() => handleAction(penalty.id, 'approve')}
                                                                                disabled={processingId === penalty.id}
                                                                                className="px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-400 text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
                                                                                title="Approve Penalty"
                                                                            >
                                                                                <Check size={15} />
                                                                                <span>Approve</span>
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleAction(penalty.id, 'reject')}
                                                                                disabled={processingId === penalty.id}
                                                                                className="px-3 py-1.5 rounded-lg bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/50 dark:hover:bg-orange-900/60 text-orange-700 dark:text-orange-400 text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
                                                                                title="Reject Penalty"
                                                                            >
                                                                                <X size={15} />
                                                                                <span>Reject</span>
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                    {penalty.status === 'approved' && (
                                                                        <button
                                                                            onClick={() => handleAction(penalty.id, 'waive')}
                                                                            disabled={processingId === penalty.id}
                                                                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors disabled:opacity-50"
                                                                        >
                                                                            Waive
                                                                        </button>
                                                                    )}
                                                                    {(penalty.status !== 'paid' && penalty.status !== 'approved') && (
                                                                        <button
                                                                            onClick={() => handleAction(penalty.id, 'delete')}
                                                                            disabled={processingId === penalty.id}
                                                                            className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-400 transition-colors disabled:opacity-50"
                                                                            title="Delete Permanently"
                                                                        >
                                                                            <X size={16} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Mobile Card View */}
                                        <div className="block md:hidden divide-y divide-slate-200 dark:divide-slate-800">
                                            {paginatedPenalties.map((penalty) => (
                                                <div key={penalty.id} className="p-4 space-y-3">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <span className="font-black text-sm text-slate-900 dark:text-white block">
                                                                {penalty.local_tenant_id || penalty.tenant_stays?.local_tenant_id || 'N/A'}
                                                            </span>
                                                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                                                {penalty.hostel_name || penalty.hostels?.name || 'N/A'} • Room {penalty.room_number || penalty.tenant_stays?.rooms?.room_number || 'N/A'}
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

                                                    {/* Actions for Mobile */}
                                                    <div className="flex items-center justify-end gap-2 pt-1">
                                                        {penalty.status === 'proposed' && (
                                                            <>
                                                                <button
                                                                    onClick={() => handleAction(penalty.id, 'approve')}
                                                                    disabled={processingId === penalty.id}
                                                                    className="px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-400 text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
                                                                >
                                                                    <Check size={14} /> Approve
                                                                </button>
                                                                <button
                                                                    onClick={() => handleAction(penalty.id, 'reject')}
                                                                    disabled={processingId === penalty.id}
                                                                    className="px-3 py-1.5 rounded-lg bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/50 dark:hover:bg-orange-900/60 text-orange-700 dark:text-orange-400 text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
                                                                >
                                                                    <X size={14} /> Reject
                                                                </button>
                                                            </>
                                                        )}
                                                        {penalty.status === 'approved' && (
                                                            <button
                                                                onClick={() => handleAction(penalty.id, 'waive')}
                                                                disabled={processingId === penalty.id}
                                                                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors disabled:opacity-50"
                                                            >
                                                                Waive
                                                            </button>
                                                        )}
                                                        {(penalty.status !== 'paid' && penalty.status !== 'approved') && (
                                                            <button
                                                                onClick={() => handleAction(penalty.id, 'delete')}
                                                                disabled={processingId === penalty.id}
                                                                className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-400 transition-colors disabled:opacity-50"
                                                            >
                                                                <X size={15} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Pagination Controls */}
                                        {totalPages > 1 && (
                                            <div className="px-4 py-3.5 border-t-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-3">
                                                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                                    Showing <span className="text-slate-900 dark:text-white">{startIndex + 1}</span> to <span className="text-slate-900 dark:text-white">{Math.min(startIndex + ITEMS_PER_PAGE, filteredPenalties.length)}</span> of <span className="text-slate-900 dark:text-white">{filteredPenalties.length}</span> penalties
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
                </main>
            </div>
            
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
