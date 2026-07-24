import React, { useState } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useWardenPenalties } from '../hooks/useWardenPenalties';
import { AlertTriangle, ShieldAlert, FileText, IndianRupee } from 'lucide-react';
import Toast from '../../admin/components/Toast';
import { getPenaltyStatusStyle } from '../../admin/utils/penaltyConstants';

export default function WardenPenalties() {
    const { user, userName, logout, hostels: contextHostels } = useWardenAuth();
    
    // Layout states
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [selectedHostelId, setSelectedHostelId] = useState('');
    
    const {
        penalties,
        loading,
        toast, setToast
    } = useWardenPenalties(user, selectedHostelId);

    return (
        <div className="w-full animate-in fade-in duration-500 pb-12 mx-auto px-4 md:px-8 mt-6">
            {loading ? (
                <div className="flex items-center justify-center min-h-[50vh]">
                    <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : (
                <div className="space-y-6 sm:space-y-8">
                    {/* Header */}
                    <div className="bg-white rounded-[1.5rem] sm:rounded-3xl p-5 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 relative overflow-hidden">
                        <div className="relative z-10 w-full md:w-auto">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs uppercase tracking-wider mb-3 border border-rose-200 dark:border-rose-900/60">
                                <ShieldAlert size={14} />
                                Disciplinary Actions
                            </div>
                            <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 tracking-tight leading-none mb-2">
                                Proposed Penalties
                            </h1>
                            <p className="text-slate-500 font-medium max-w-2xl text-sm sm:text-base">
                                View the status of penalties you've proposed to the admin. Note that only admins can approve or reject penalties. You can propose new penalties from the Students section.
                            </p>
                        </div>
                    </div>

                    {/* List */}
                    <div className="bg-white rounded-[1.5rem] sm:rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden">
                        {penalties.length === 0 ? (
                            <div className="text-center py-20 px-4">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <AlertTriangle className="w-8 h-8 text-slate-400" />
                                </div>
                                <h3 className="text-lg font-black text-slate-900">No Penalties Found</h3>
                                <p className="text-slate-500 mt-1 max-w-sm mx-auto font-medium">
                                    You haven't proposed any penalties yet, or they have been permanently removed.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50 border-b border-slate-200">
                                            <th className="py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Student</th>
                                            <th className="py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Hostel</th>
                                            <th className="py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Reason</th>
                                            <th className="py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Amount</th>
                                            <th className="py-4 px-6 font-bold text-slate-500 uppercase tracking-wider text-xs">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                        {penalties.map((penalty) => (
                                            <tr key={penalty.id} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="py-4 px-6">
                                                    <div className="font-bold text-slate-900">
                                                        {penalty.local_tenant_id}
                                                    </div>
                                                    <div className="text-xs font-medium text-slate-500">
                                                        Room: {penalty.room_number || 'N/A'}
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6 font-medium text-slate-700">
                                                    {penalty.hostel_name || 'N/A'}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center gap-2 max-w-xs">
                                                        <FileText size={16} className="text-slate-400 shrink-0" />
                                                        <span className="font-medium text-slate-700 truncate" title={penalty.reason}>
                                                            {penalty.reason}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span className="font-black text-rose-600 flex items-center">
                                                        <IndianRupee size={14} className="mr-0.5" />
                                                        {penalty.amount}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getPenaltyStatusStyle(penalty.status)}`}>
                                                        {penalty.status}
                                                    </span>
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
