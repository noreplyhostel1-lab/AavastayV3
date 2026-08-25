import React, { useState } from 'react';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useSubscription } from '@/context/SubscriptionContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { Search, Download, ScanFace, FileText, CheckCircle2 } from 'lucide-react';
import { useQRLogs } from '../hooks/useQRLogs';
import { exportQRLogsCSV, exportQRLogsPDF } from '../utils/qrLogsUtils';

export default function QRLogs() {
    const { user, profile, hostels, logout } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const userName = profile?.full_name || user?.user_metadata?.full_name || 'Admin';
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    // Paid module: only hostels with a paid+active plan are manageable.
    const managedHostels = hostels?.filter((h) => isHostelManaged(h.id)) || [];

    // Custom Hook encapsulating states and logic
    const {
        selectedHostel, setSelectedHostel,
        missingStudents,
        historicalMissing,
        loading,
        searchTerm, setSearchTerm,
        selectedDate, setSelectedDate,
        activeTab, setActiveTab,
        currentPage, setCurrentPage,
        itemsPerPage,
        filteredLogs,
        paginatedLogs,
        paginatedMissing,
        paginatedHistorical,
        totalPages,
        handleManualCheckIn
    } = useQRLogs(hostels);

    const handleDownloadCSV = () => {
        exportQRLogsCSV({ activeTab, filteredLogs, missingStudents, historicalMissing, selectedHostel, hostels });
    };

    const handleDownloadPDF = () => {
        exportQRLogsPDF({ activeTab, filteredLogs, missingStudents, historicalMissing, selectedHostel, hostels, selectedDate });
    };

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />
            
            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                <AdminNavbar 
                    userName={userName} 
                    userRole="admin" 
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)} 
                />

                <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-[1400px] mx-auto overflow-x-hidden space-y-6 animate-in fade-in duration-500">
                    {/* Header Control Strip */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm mb-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-xl lg:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                                <ScanFace className="text-orange-600" /> QR Logs & Reports
                            </h1>
                            <p className="text-sm font-medium text-slate-500 hidden sm:block">Monitor student check-ins and late entries</p>
                        </div>

                        <div className="flex items-center gap-3">
                            {activeTab === 'live_logs' && (
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none cursor-pointer"
                                />
                            )}
                            <select
                                value={selectedHostel}
                                onChange={(e) => setSelectedHostel(e.target.value)}
                                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none cursor-pointer"
                            >
                                    {managedHostels?.map(h => (
                                        <option key={h.id} value={h.id}>{h.name}</option>
                                    ))}
                            </select>
                        </div>
                        </div>
                    </div>

                    <div className="w-full space-y-6">
                        
                        {/* Tabs and Controls */}
                        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                            <div className="flex bg-slate-200/50 p-1 rounded-xl w-full sm:w-auto overflow-x-auto">
                                <button 
                                    onClick={() => setActiveTab('live_logs')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'live_logs' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Live Logs
                                </button>
                                <button 
                                    onClick={() => setActiveTab('current_missing')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'current_missing' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Missing Now ({missingStudents.length})
                                </button>
                                <button 
                                    onClick={() => setActiveTab('historical_missing')}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'historical_missing' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Historical Missing
                                </button>
                            </div>

                            <div className="flex items-center gap-3 w-full sm:w-auto">
                                {activeTab === 'live_logs' && (
                                    <div className="relative flex-1 sm:w-64">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <input 
                                            type="text" 
                                            placeholder="Search name or room..." 
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none"
                                        />
                                    </div>
                                )}
                                <button onClick={handleDownloadCSV} className="p-2 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 hover:text-orange-600 transition-colors" title="Export CSV">
                                    <Download size={18} />
                                </button>
                                <button onClick={handleDownloadPDF} className="p-2 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 hover:text-orange-600 transition-colors" title="Export PDF">
                                    <FileText size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Content Area */}
                        {loading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        ) : (
                            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        
                                        {activeTab === 'live_logs' && (
                                            <>
                                                <thead className="bg-slate-50 border-b border-slate-200">
                                                    <tr>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Student</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Room</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Out Time</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">In Time</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedLogs.length === 0 ? (
                                                        <tr><td colSpan="5" className="py-8 text-center text-slate-400 font-medium">No logs found</td></tr>
                                                    ) : paginatedLogs.map(log => (
                                                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="py-4 px-6 font-bold text-slate-700">{log.student_name}</td>
                                                            <td className="py-4 px-6 font-semibold text-slate-500">{log.room_number}</td>
                                                            <td className="py-4 px-6 text-sm font-semibold text-slate-500">
                                                                {log.out_time ? new Date(log.out_time).toLocaleString() : '-'}
                                                            </td>
                                                            <td className="py-4 px-6 text-sm font-semibold text-slate-500">
                                                                {log.in_time ? new Date(log.in_time).toLocaleString() : '-'}
                                                            </td>
                                                            <td className="py-4 px-6">
                                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${log.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                                                    {log.status === 'Completed' ? 'IN' : 'OUT'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </>
                                        )}

                                        {activeTab === 'current_missing' && (
                                            <>
                                                <thead className="bg-slate-50 border-b border-slate-200">
                                                    <tr>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Student</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Room</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Mobile</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Last Seen (Out)</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {missingStudents.length === 0 ? (
                                                        <tr>
                                                            <td colSpan="5" className="py-16 text-center">
                                                                <div className="flex flex-col items-center gap-3">
                                                                    <div className="w-16 h-16 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center">
                                                                        <CheckCircle2 size={32} />
                                                                    </div>
                                                                    <p className="text-slate-500 font-bold text-lg">All students are checked in!</p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ) : paginatedMissing.map(student => (
                                                        <tr key={student.tenant_id} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="py-4 px-6 font-bold text-slate-700">{student.full_name}</td>
                                                            <td className="py-4 px-6 font-semibold text-slate-500">{student.room_number}</td>
                                                            <td className="py-4 px-6 font-semibold text-slate-500">{student.mobile || 'N/A'}</td>
                                                            <td className="py-4 px-6 text-sm font-semibold text-rose-600">
                                                                {new Date(student.last_scan_time).toLocaleString()}
                                                            </td>
                                                            <td className="py-4 px-6 text-right">
                                                                <button 
                                                                    onClick={() => handleManualCheckIn(student.tenant_id)}
                                                                    className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-slate-800 transition-colors"
                                                                >
                                                                    Mark In
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </>
                                        )}

                                        {activeTab === 'historical_missing' && (
                                            <>
                                                <thead className="bg-slate-50 border-b border-slate-200">
                                                    <tr>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Student</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Room</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Auto-Logged Time</th>
                                                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Details</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedHistorical.length === 0 ? (
                                                        <tr><td colSpan="4" className="py-8 text-center text-slate-400 font-medium">No historical missing records found</td></tr>
                                                    ) : paginatedHistorical.map((log, idx) => (
                                                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                                            <td className="py-4 px-6 font-bold text-slate-700">{log.student_name}</td>
                                                            <td className="py-4 px-6 font-semibold text-slate-500">{log.room_number}</td>
                                                            <td className="py-4 px-6 text-sm font-semibold text-rose-600">
                                                                {new Date(log.scan_time).toLocaleString()}
                                                            </td>
                                                            <td className="py-4 px-6 text-sm font-medium text-slate-500">
                                                                {log.device_info}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </>
                                        )}
                                        
                                    </table>
                                </div>
                                
                                {/* Pagination Controls */}
                                <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                                    <span className="text-sm text-slate-500 font-medium">
                                        Showing <span className="font-bold text-slate-700">{((currentPage - 1) * itemsPerPage) + 1}</span> to <span className="font-bold text-slate-700">{Math.min(currentPage * itemsPerPage, activeTab === 'live_logs' ? filteredLogs.length : activeTab === 'current_missing' ? missingStudents.length : historicalMissing.length)}</span> of <span className="font-bold text-slate-700">{activeTab === 'live_logs' ? filteredLogs.length : activeTab === 'current_missing' ? missingStudents.length : historicalMissing.length}</span> entries
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <button 
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            disabled={currentPage === 1}
                                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-sm font-bold hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            Previous
                                        </button>
                                        <span className="px-4 py-1.5 text-sm font-bold text-slate-700">
                                            Page {currentPage} of {totalPages}
                                        </span>
                                        <button 
                                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                            disabled={currentPage === totalPages}
                                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-sm font-bold hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                        
                    </div>
                </main>
            </div>
        </div>
    );
}
