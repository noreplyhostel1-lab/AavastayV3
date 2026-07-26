import React from 'react';
import {
    Search, Download, ScanFace, FileText, CheckCircle2, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useWardenQRLogs } from '../hooks/useWardenQRLogs';

export default function WardenQRLogs() {
    const {
        hostels,
        selectedHostel,
        setSelectedHostel,
        loading,
        searchTerm,
        setSearchTerm,
        selectedDate,
        setSelectedDate,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        missingStudents,
        historicalMissing,
        paginatedLogs,
        paginatedMissing,
        paginatedHistorical,
        totalCount,
        totalPages,
        handleManualCheckIn,
        handleExportCSV,
        handleExportPDF
    } = useWardenQRLogs();

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-100 pb-24 md:pb-12 transition-colors duration-200">
            <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-6">

                {/* Header Control Strip */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 sm:p-3 bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900/50 rounded-2xl text-orange-600 dark:text-orange-400 shrink-0">
                                <ScanFace size={24} strokeWidth={2.5} />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">QR Logs & Reports</h1>
                                <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Monitor student check-ins and late entries</p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
                            {activeTab === 'live_logs' && (
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none cursor-pointer"
                                />
                            )}
                            <select
                                value={selectedHostel}
                                onChange={(e) => setSelectedHostel(e.target.value)}
                                className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none cursor-pointer"
                            >
                                {hostels?.map(h => (
                                    <option key={h.hostel_id || h.id} value={h.hostel_id || h.id}>{h.hostel_name || h.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <div className="w-full space-y-4 sm:space-y-6">

                    {/* Tabs and Controls */}
                    <div className="flex flex-col md:flex-row gap-3 sm:gap-4 justify-between items-stretch md:items-center">
                        <div className="flex bg-slate-200/60 dark:bg-slate-900/80 p-1.5 rounded-2xl w-full md:w-auto overflow-x-auto scrollbar-none">
                            <button
                                type="button"
                                onClick={() => setActiveTab('live_logs')}
                                className={`flex-1 md:flex-initial px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black whitespace-nowrap transition-all ${activeTab === 'live_logs' ? 'bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                            >
                                Live Logs
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('current_missing')}
                                className={`flex-1 md:flex-initial px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black whitespace-nowrap transition-all ${activeTab === 'current_missing' ? 'bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                            >
                                Missing Now ({missingStudents.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('historical_missing')}
                                className={`flex-1 md:flex-initial px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black whitespace-nowrap transition-all ${activeTab === 'historical_missing' ? 'bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                            >
                                Historical Missing
                            </button>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3 w-full md:w-auto">
                            {activeTab === 'live_logs' && (
                                <div className="relative flex-1 md:w-64">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                                    <input
                                        type="text"
                                        placeholder="Search name or room..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none shadow-sm"
                                    />
                                </div>
                            )}
                            <div className="flex items-center gap-2 shrink-0">
                                <button type="button" onClick={handleExportCSV} className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-orange-600 dark:hover:text-orange-400 transition-colors shadow-sm" title="Export CSV">
                                    <Download size={18} />
                                </button>
                                <button type="button" onClick={handleExportPDF} className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-orange-600 dark:hover:text-orange-400 transition-colors shadow-sm" title="Export PDF">
                                    <FileText size={18} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Content Area */}
                    {loading ? (
                        <div className="flex items-center justify-center py-20 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-sm">
                            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-sm overflow-hidden transition-colors">
                            
                            {/* Mobile Card List */}
                            <div className="block lg:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
                                {activeTab === 'live_logs' && (
                                    paginatedLogs.length === 0 ? (
                                        <div className="p-8 text-center text-slate-400 dark:text-slate-500 font-bold text-sm">No logs found</div>
                                    ) : (
                                        paginatedLogs.map((log, index) => (
                                            <div key={`mob-log-${log.id || log.tenant_id}-${index}`} className="p-4 space-y-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <h4 className="font-extrabold text-slate-900 dark:text-white text-base">{log.student_name}</h4>
                                                        <p className="text-xs font-bold text-slate-400 dark:text-slate-500">Room {log.room_number || 'N/A'}</p>
                                                    </div>
                                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider border ${log.status === 'Completed' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-900/60' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/60 dark:border-rose-900/60'}`}>
                                                        {log.status === 'Completed' ? 'IN' : 'OUT'}
                                                    </span>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80 text-xs">
                                                    <div>
                                                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">Out Time</p>
                                                        <p className="font-bold text-slate-700 dark:text-slate-300 mt-0.5">{log.out_time ? new Date(log.out_time).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">In Time</p>
                                                        <p className="font-bold text-slate-700 dark:text-slate-300 mt-0.5">{log.in_time ? new Date(log.in_time).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )
                                )}

                                {activeTab === 'current_missing' && (
                                    missingStudents.length === 0 ? (
                                        <div className="py-12 px-4 text-center">
                                            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
                                                <CheckCircle2 size={28} />
                                            </div>
                                            <p className="text-slate-700 dark:text-slate-200 font-extrabold text-base">All students are checked in!</p>
                                        </div>
                                    ) : (
                                        paginatedMissing.map((student, index) => (
                                            <div key={`mob-missing-${student.tenant_id}-${index}`} className="p-4 space-y-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <h4 className="font-extrabold text-slate-900 dark:text-white text-base">{student.full_name}</h4>
                                                        <p className="text-xs font-bold text-slate-400 dark:text-slate-500">Room {student.room_number || 'N/A'} • {student.mobile || 'No Mobile'}</p>
                                                    </div>
                                                    <button
                                                        onClick={() => handleManualCheckIn(student.tenant_id)}
                                                        className="px-3.5 py-1.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-black rounded-xl shadow-sm hover:bg-slate-800 dark:hover:bg-white transition-colors"
                                                    >
                                                        Mark In
                                                    </button>
                                                </div>
                                                <div className="bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-100 dark:border-rose-900/40 text-xs">
                                                    <p className="text-[10px] font-black text-rose-500 dark:text-rose-400 uppercase">Last Seen (Out)</p>
                                                    <p className="font-extrabold text-rose-700 dark:text-rose-300 mt-0.5">{new Date(student.last_scan_time).toLocaleString()}</p>
                                                </div>
                                            </div>
                                        ))
                                    )
                                )}

                                {activeTab === 'historical_missing' && (
                                    paginatedHistorical.length === 0 ? (
                                        <div className="p-8 text-center text-slate-400 dark:text-slate-500 font-bold text-sm">No historical missing records found</div>
                                    ) : (
                                        paginatedHistorical.map((log, idx) => (
                                            <div key={`mob-hist-${log.id || idx}-${idx}`} className="p-4 space-y-2 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                                                <div className="flex items-center justify-between">
                                                    <h4 className="font-extrabold text-slate-900 dark:text-white text-base">{log.student_name}</h4>
                                                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500">Room {log.room_number}</span>
                                                </div>
                                                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">Auto-Logged: {new Date(log.scan_time).toLocaleString()}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">{log.device_info}</p>
                                            </div>
                                        ))
                                    )
                                )}
                            </div>

                            {/* Desktop Table View */}
                            <div className="hidden lg:block overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    {activeTab === 'live_logs' && (
                                        <>
                                            <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800">
                                                <tr>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Student</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Room</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Out Time</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">In Time</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                                {paginatedLogs.length === 0 ? (
                                                    <tr><td colSpan="5" className="py-8 text-center text-slate-400 dark:text-slate-500 font-bold">No logs found</td></tr>
                                                ) : paginatedLogs.map((log, index) => (
                                                    <tr key={`desk-log-${log.id || log.tenant_id}-${index}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                                                        <td className="py-4 px-6 font-bold text-slate-800 dark:text-slate-100">{log.student_name}</td>
                                                        <td className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">{log.room_number}</td>
                                                        <td className="py-4 px-6 text-sm font-semibold text-slate-500 dark:text-slate-400">
                                                            {log.out_time ? new Date(log.out_time).toLocaleString() : '-'}
                                                        </td>
                                                        <td className="py-4 px-6 text-sm font-semibold text-slate-500 dark:text-slate-400">
                                                            {log.in_time ? new Date(log.in_time).toLocaleString() : '-'}
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider border ${log.status === 'Completed' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-900/60' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/60 dark:border-rose-900/60'}`}>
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
                                            <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800">
                                                <tr>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Student</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Room</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Mobile</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Last Seen (Out)</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-right">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                                {missingStudents.length === 0 ? (
                                                    <tr>
                                                        <td colSpan="5" className="py-16 text-center">
                                                            <div className="flex flex-col items-center gap-3">
                                                                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400 rounded-2xl flex items-center justify-center">
                                                                    <CheckCircle2 size={32} />
                                                                </div>
                                                                <p className="text-slate-700 dark:text-slate-200 font-extrabold text-lg">All students are checked in!</p>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ) : paginatedMissing.map((student, index) => (
                                                    <tr key={`desk-missing-${student.tenant_id}-${index}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                                                        <td className="py-4 px-6 font-bold text-slate-800 dark:text-slate-100">{student.full_name}</td>
                                                        <td className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">{student.room_number}</td>
                                                        <td className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">{student.mobile || 'N/A'}</td>
                                                        <td className="py-4 px-6 text-sm font-semibold text-rose-600 dark:text-rose-400">
                                                            {new Date(student.last_scan_time).toLocaleString()}
                                                        </td>
                                                        <td className="py-4 px-6 text-right">
                                                            <button
                                                                onClick={() => handleManualCheckIn(student.tenant_id)}
                                                                className="px-4 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-black rounded-xl shadow-sm hover:bg-slate-800 dark:hover:bg-white transition-colors"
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
                                            <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800">
                                                <tr>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Student</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Room</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Auto-Logged Time</th>
                                                    <th className="py-4 px-6 text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Details</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                                {paginatedHistorical.length === 0 ? (
                                                    <tr><td colSpan="4" className="py-8 text-center text-slate-400 dark:text-slate-500 font-bold">No historical missing records found</td></tr>
                                                ) : paginatedHistorical.map((log, idx) => (
                                                    <tr key={`desk-hist-${log.id || idx}-${idx}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                                                        <td className="py-4 px-6 font-bold text-slate-800 dark:text-slate-100">{log.student_name}</td>
                                                        <td className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">{log.room_number}</td>
                                                        <td className="py-4 px-6 text-sm font-semibold text-rose-600 dark:text-rose-400">
                                                            {new Date(log.scan_time).toLocaleString()}
                                                        </td>
                                                        <td className="py-4 px-6 text-sm font-medium text-slate-500 dark:text-slate-400">
                                                            {log.device_info}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </>
                                    )}
                                </table>
                            </div>

                            {/* 25 Items per page Pagination Controls */}
                            <div className="px-4 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-3 transition-colors">
                                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold text-center sm:text-left">
                                    Showing <span className="font-extrabold text-slate-800 dark:text-white">{totalCount > 0 ? ((currentPage - 1) * 25) + 1 : 0}</span> to <span className="font-extrabold text-slate-800 dark:text-white">{Math.min(currentPage * 25, totalCount)}</span> of <span className="font-extrabold text-slate-800 dark:text-white">{totalCount}</span> entries
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                                    >
                                        <ChevronLeft size={16} /> <span className="hidden sm:inline">Previous</span>
                                    </button>
                                    <span className="px-3 py-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                                        Page {currentPage} of {totalPages}
                                    </span>
                                    <button
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                                    >
                                        <span className="hidden sm:inline">Next</span> <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
