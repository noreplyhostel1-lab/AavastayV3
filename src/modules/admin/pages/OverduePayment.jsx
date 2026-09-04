import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Building, AlertCircle, LayoutGrid, List, MessageSquare, Loader2, Send, FileText, CheckSquare, Square, Check } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useSubscription } from '../../../context/SubscriptionContext';
import { useOverduePayment } from '../hooks/useOverduePayment';

export default function OverduePayment() {
    const { userName, logout, user, hostels } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const managedHostels = (hostels || []).filter(h=>isHostelManaged(h.id));
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        searchQuery, setSearchQuery,
        selectedHostel, setSelectedHostel,
        viewMode, setViewMode,
        loading,
        filteredStudents,
        totalDeficit,
        reportSelectedHostels,
        isSendingReport,
        reportSuccess,
        reportStudents,
        reportTotalAmount,
        toastMessage, setToastMessage,
        handleHostelReportToggle,
        handleSelectAllHostels,
        handleSendReport
    } = useOverduePayment(user, hostels);

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            {/* Sidebar */}
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">

                {/* Global Toast Notifier */}
                {toastMessage && (
                    <Toast
                        type={toastMessage.type}
                        message={toastMessage.message}
                        onClose={() => setToastMessage(null)}
                    />
                )}

                {/* Navbar */}
                <AdminNavbar onToggleSidebar={() => setIsMobileSidebarOpen(true)} userName={userName} />

                <main className="flex-1 p-4 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden space-y-6">

                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
                        <div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Overdue Rent</h1>
                            <p className="text-slate-500 mt-1 font-medium">Track and actively manage overdue balances for tenants.</p>
                        </div>

                        {/* Quick Stats Block matches TenantList style roughly */}
                        <div className="bg-white rounded-[1.5rem] p-4 shadow-sm border border-slate-100 flex items-center gap-6 self-start md:self-auto">
                            <div>
                                <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1">Total Deficit</p>
                                <p className="text-xl font-bold text-slate-900">₹{totalDeficit.toLocaleString('en-IN')}</p>
                            </div>
                            <div className="w-px h-10 bg-slate-100"></div>
                            <div>
                                <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1">Overdue Students</p>
                                <p className="text-xl font-bold text-red-600">{filteredStudents.length}</p>
                            </div>
                        </div>
                    </div>

                    {/* Filter Section directly mimicking TenantList.jsx layout */}
                    <div className="bg-white rounded-[2rem] p-4 flex flex-col lg:flex-row gap-4 shadow-sm border border-slate-100 relative z-20">

                        <div className="flex-1 relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                            <input
                                type="text"
                                placeholder="Search by name or Aava ID..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-orange-500 focus:bg-white transition-all font-bold text-slate-700 text-sm"
                            />
                        </div>

                        <div className="flex flex-col lg:flex-row gap-4">
                            <div className="relative w-full lg:w-48 shrink-0">
                                <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                <select
                                    value={selectedHostel}
                                    onChange={(e) => setSelectedHostel(e.target.value)}
                                    className="w-full appearance-none pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-orange-500 focus:bg-white transition-all font-bold text-slate-700 text-sm"
                                >
                                    <option value="all">All Hostels</option>
                                    {managedHostels && managedHostels.map(h => (
                                        <option key={h.id} value={h.name}>{h.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl w-full lg:w-auto self-stretch">
                                <button
                                    onClick={() => setViewMode('card')}
                                    className={`flex-1 lg:flex-none flex items-center justify-center gap-2 py-2 px-4 rounded-xl font-bold transition-all text-sm ${viewMode === 'card' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <LayoutGrid size={16} /> Card
                                </button>
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={`flex-1 lg:flex-none flex items-center justify-center gap-2 py-2 px-4 rounded-xl font-bold transition-all text-sm ${viewMode === 'list' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <List size={16} /> List
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Content Section mimicking TenantList */}
                    {loading ? (
                        <div className="py-20 flex flex-col items-center justify-center">
                            <span className="animate-spin text-orange-500"><Loader2 size={32} /></span>
                            <p className="text-slate-500 font-bold mt-4">Loading overdue records...</p>
                        </div>
                    ) : filteredStudents.length === 0 ? (
                        <div className="bg-white rounded-[2rem] p-16 border border-slate-100 text-center shadow-sm">
                            <AlertCircle size={48} className="mx-auto text-emerald-300 mb-4" />
                            <h3 className="text-xl font-black text-slate-700 mb-2">No Overdue Students</h3>
                            <p className="text-slate-500 font-medium">Everyone is completely caught up on their payments (or no match found).</p>
                        </div>
                    ) : viewMode === 'card' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <AnimatePresence>
                                {filteredStudents.map((t) => (
                                    <motion.div
                                        key={t.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 hover:shadow-lg hover:border-orange-200 transition-all active:scale-[0.98] group relative overflow-hidden flex flex-col"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-br from-orange-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                                        <div className="flex justify-between items-start mb-5 relative z-10">
                                            <div>
                                                <h3 className="text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">{t.name}</h3>
                                                <p className="text-sm font-bold text-slate-400">{t.hostel} • Room {t.roomNumber}</p>
                                            </div>
                                            <span className="bg-orange-100 text-orange-600 px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider">
                                                {t.id}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 relative z-10 mb-5">
                                            <div className="bg-slate-50 p-3 rounded-2xl">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Base Rent</p>
                                                <p className="text-slate-700 font-bold">₹{t.baseRent.toLocaleString()}</p>
                                            </div>
                                            <div className="bg-red-50 border border-red-100 p-3 rounded-2xl">
                                                <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest mb-1">Late Penalty</p>
                                                <p className="text-red-700 font-bold">+ ₹{t.lateFee.toLocaleString()}</p>
                                            </div>
                                            <div className="col-span-2 bg-slate-50 p-3 rounded-2xl">
                                                <div className="flex justify-between items-end">
                                                    <div>
                                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Due</p>
                                                        <p className="text-xl text-slate-900 font-[1000]">₹{t.totalDue.toLocaleString()}</p>
                                                    </div>
                                                    <span className="text-xs font-bold text-red-500 bg-red-100/50 px-2 py-1 rounded-lg">
                                                        {t.daysOverdue} Days Late
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <button className="w-full mt-auto relative z-10 bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-orange-600 transition-colors text-sm flex items-center justify-center gap-2">
                                            <MessageSquare size={16} /> Send Reminder
                                        </button>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    ) : (
                        <div className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-slate-100">
                            <div className="overflow-x-auto custom-scrollbar">
                                <table className="w-full text-left min-w-[700px]">
                                    <thead className="bg-slate-50 border-b border-slate-100">
                                        <tr>
                                            <th className="px-6 py-5 text-xs font-bold text-slate-500 uppercase tracking-widest">Aava ID</th>
                                            <th className="px-6 py-5 text-xs font-bold text-slate-500 uppercase tracking-widest">Tenant Details</th>
                                            <th className="px-6 py-5 text-xs font-bold text-slate-500 uppercase tracking-widest">Rent & Penalty</th>
                                            <th className="px-6 py-5 text-xs font-bold text-slate-500 uppercase tracking-widest">Total Due</th>
                                            <th className="px-6 py-5 text-xs font-bold text-slate-500 uppercase tracking-widest text-center">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredStudents.map(t => (
                                            <tr
                                                key={t.id}
                                                className="hover:bg-orange-50/50 transition-colors group"
                                            >
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="bg-slate-100 text-slate-700 font-bold px-3 py-1.5 rounded-lg text-xs group-hover:bg-orange-100 group-hover:text-orange-700 transition-colors">
                                                        {t.id}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-slate-900">{t.name}</span>
                                                        <span className="text-xs font-bold text-slate-500">{t.hostel} • {t.roomNumber}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex flex-col gap-1">
                                                        <span className="text-sm font-bold text-slate-700">₹{t.baseRent.toLocaleString()}</span>
                                                        <span className="text-[10px] font-bold text-red-500 uppercase tracking-wider">+ ₹{t.lateFee.toLocaleString()} Late</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="text-base font-[1000] text-slate-900">₹{t.totalDue.toLocaleString()}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <button className="bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-700 font-bold px-4 py-2 rounded-xl text-xs transition-colors shadow-sm">
                                                        Notify
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* NEW SECTION: GENERATE OVERDUE REPORTS FOR WARDENS */}
                    <div className="mt-8 bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-200 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-[500px] h-64 bg-gradient-to-br from-orange-400/5 to-transparent rounded-bl-[200px] pointer-events-none" />

                        <div className="relative z-10">
                            <div className="mb-6">
                                <h2 className="text-2xl font-[1000] text-slate-900 tracking-tight flex items-center gap-2">
                                    <FileText className="text-orange-500" /> Delegate Reports to Wardens
                                </h2>
                                <p className="text-slate-500 font-medium">Select properties to automatically generate and send real-time overdue records to assigned wardens.</p>
                            </div>

                            {/* Selection Area */}
                            <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 mb-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
                                    <h3 className="font-bold text-slate-700 uppercase tracking-widest text-xs">Select Properties</h3>
                                    <button
                                        onClick={handleSelectAllHostels}
                                        className="text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-100 hover:bg-orange-200 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 w-max"
                                    >
                                        {reportSelectedHostels.length === managedHostels.length ? <CheckSquare size={14} /> : <Square size={14} />}
                                        {reportSelectedHostels.length === managedHostels.length ? 'Deselect All' : 'Select All'}
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    {managedHostels && managedHostels.map(h => {
                                        const isSelected = reportSelectedHostels.includes(h.name);
                                        return (
                                            <button
                                                key={h.id}
                                                onClick={() => handleHostelReportToggle(h.name)}
                                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border-2 ${isSelected
                                                    ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-sm'
                                                    : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                                                    }`}
                                            >
                                                {isSelected ? <CheckSquare size={16} className="text-orange-500" /> : <Square size={16} className="text-slate-300" />}
                                                {h.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Dynamic Calculation Stats & Action */}
                            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 bg-slate-900 p-6 rounded-2xl text-white">
                                <div className="flex items-center gap-6 md:gap-12">
                                    <div>
                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Target Hostels</p>
                                        <p className="text-2xl font-black">{reportSelectedHostels.length}</p>
                                    </div>
                                    <div className="w-px h-12 bg-slate-700/50"></div>
                                    <div>
                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Overdue Records</p>
                                        <p className="text-2xl font-black text-orange-400">{reportStudents.length}</p>
                                    </div>
                                    <div className="w-px h-12 bg-slate-700/50 hidden sm:block"></div>
                                    <div className="hidden sm:block">
                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Recoverable Value</p>
                                        <p className="text-2xl font-[1000]">₹{reportTotalAmount.toLocaleString()}</p>
                                    </div>
                                </div>

                                <button
                                    disabled={reportSelectedHostels.length === 0 || isSendingReport || reportSuccess}
                                    onClick={handleSendReport}
                                    className={`flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-black text-sm transition-all ${reportSuccess
                                        ? 'bg-emerald-500 text-white'
                                        : reportSelectedHostels.length === 0
                                            ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                                            : 'bg-orange-500 hover:bg-orange-400 text-white shadow-[0_0_20px_rgba(249,115,22,0.3)]'
                                        }`}
                                >
                                    {isSendingReport ? (
                                        <><Loader2 size={18} className="animate-spin" /> Compiling Report...</>
                                    ) : reportSuccess ? (
                                        <><Check size={18} /> Dispatched Successfully!</>
                                    ) : (
                                        <><Send size={18} /> Dispatch Reports</>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                </main>
            </div>
        </div>
    );
}
