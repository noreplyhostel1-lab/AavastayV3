import React, { useState } from 'react';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { usePenalties } from '../hooks/usePenalties';
import { getPenaltyStatusStyle } from '../utils/penaltyConstants.jsx';
import { AlertTriangle, Check, X, ShieldAlert, FileText, IndianRupee } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';

export default function Penalties() {
    const { user, userName, logout, hostels: contextHostels } = useAdminAuth();
    
    // Layout states
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [selectedHostelId, setSelectedHostelId] = useState('');
    
    const {
        penalties,
        loading,
        processingId,
        toast, setToast,
        handleAction
    } = usePenalties(user, selectedHostelId);

    return (
        <div className="min-h-screen bg-slate-50 flex font-body">
            <AdminSidebar isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} onLogout={logout} />
            <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px] transition-all duration-300">
                <AdminNavbar
                    isMobileSidebarOpen={isMobileSidebarOpen}
                    setIsMobileSidebarOpen={setIsMobileSidebarOpen}
                    hostels={contextHostels}
                    selectedHostel={contextHostels?.find(h => h.id === selectedHostelId)}
                    onHostelChange={(h) => setSelectedHostelId(h.id)}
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
                            {/* Header */}
                            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 md:p-10 border-2 border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                                    <div>
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs uppercase tracking-wider mb-3 border border-rose-200 dark:border-rose-900/60">
                                            <ShieldAlert size={14} />
                                            Disciplinary Actions
                                        </div>
                                        <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-none mb-2">
                                            Penalty Management
                                        </h1>
                                        <p className="text-slate-500 dark:text-slate-400 font-medium max-w-2xl">
                                            Review and manage penalties proposed by wardens. Approved penalties are automatically added to the student's next rent invoice.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* List */}
                            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                                {penalties.length === 0 ? (
                                    <div className="text-center py-20 px-4">
                                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <AlertTriangle className="w-8 h-8 text-slate-400" />
                                        </div>
                                        <h3 className="text-lg font-black text-slate-900 dark:text-white">No Penalties Found</h3>
                                        <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto font-medium">
                                            There are currently no penalties proposed by wardens or present in the system.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                                                    <th className="py-4 px-6 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Student</th>
                                                    <th className="py-4 px-6 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Hostel</th>
                                                    <th className="py-4 px-6 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Reason</th>
                                                    <th className="py-4 px-6 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Amount</th>
                                                    <th className="py-4 px-6 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Status</th>
                                                    <th className="py-4 px-6 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                                {penalties.map((penalty) => (
                                                    <tr key={penalty.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                                                        <td className="py-4 px-6">
                                                            <div className="font-bold text-slate-900 dark:text-white">
                                                                {penalty.tenant_stays?.local_tenant_id}
                                                            </div>
                                                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                                Room: {penalty.tenant_stays?.rooms?.room_number || 'N/A'}
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-6 font-medium text-slate-700 dark:text-slate-300">
                                                            {penalty.hostels?.name || 'N/A'}
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <div className="flex items-center gap-2 max-w-xs">
                                                                <FileText size={16} className="text-slate-400 shrink-0" />
                                                                <span className="font-medium text-slate-700 dark:text-slate-300 truncate" title={penalty.reason}>
                                                                    {penalty.reason}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className="font-black text-rose-600 dark:text-rose-400 flex items-center">
                                                                <IndianRupee size={14} className="mr-0.5" />
                                                                {penalty.amount}
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getPenaltyStatusStyle(penalty.status)}`}>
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
                                                                            className="p-2 rounded-lg bg-green-100 hover:bg-green-200 dark:bg-green-900/30 dark:hover:bg-green-900/50 text-green-700 dark:text-green-400 transition-colors disabled:opacity-50"
                                                                            title="Approve Penalty"
                                                                        >
                                                                            <Check size={18} />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleAction(penalty.id, 'reject')}
                                                                            disabled={processingId === penalty.id}
                                                                            className="p-2 rounded-lg bg-orange-100 hover:bg-orange-200 dark:bg-orange-900/30 dark:hover:bg-orange-900/50 text-orange-700 dark:text-orange-400 transition-colors disabled:opacity-50"
                                                                            title="Reject Penalty"
                                                                        >
                                                                            <X size={18} />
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
                                                                        className="p-2 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-700 dark:text-red-400 transition-colors disabled:opacity-50"
                                                                        title="Delete Permanently"
                                                                    >
                                                                        <X size={18} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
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
