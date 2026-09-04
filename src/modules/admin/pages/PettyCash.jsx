import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { usePettyCash } from '../hooks/usePettyCash';
import CategoryBreakdownChart from '../components/CategoryBreakdownChart';
import HostelSelect from '../components/HostelSelect';
import { useSubscription } from '../../../context/SubscriptionContext';
import { 
  formatINR, 
  monthValueFromDate, 
  monthNow, 
  formatMonthLabel, 
  isProbablyMemo, 
  cardInfoContent, 
  StatusBadge 
} from '../utils/pettyCashConstants';
import {
  Wallet, Search, CheckCircle2, Clock, AlertCircle, X,
  FileText, PlusCircle, ArrowRight, Download, RefreshCw, Eye,
  Filter, Calendar, Building2, Coins, TrendingUp, Receipt,
  ShieldCheck, Trash2, Printer, ExternalLink, ChevronLeft,
  ChevronRight, ChevronDown, ChevronUp, Layers, Plus,
  AlertTriangle, Loader2, FileSpreadsheet, HelpCircle,
  ArrowUpRight, Check, Send, Info, IndianRupee, ZoomIn, ZoomOut
} from 'lucide-react';

export default function PettyCash() {
  const { userName, logout, hostels: contextHostels = [] } = useAdminAuth();
  const { isHostelManaged } = useSubscription();
  
  // Layout states for Sidebar
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Destructure everything from our hook
  const {
    toast, setToast,
    loading, busy, busyMessage,
    activeTab, setActiveTab,
    infoModal, setInfoModal,
    hostels,
    selectedHostel, setSelectedHostel,
    month, setMonth,
    amount, setAmount,
    groupBy, setGroupBy,
    expandedGroups, setExpandedGroups,
    recordsMonthFilter, setRecordsMonthFilter,
    filterCategory, setFilterCategory,
    filterStatus, setFilterStatus,
    searchQuery, setSearchQuery,
    currentPage, setCurrentPage,
    rowsPerPage, setRowsPerPage,
    confirm, setConfirm, closeConfirm,
    reject, setReject,
    billViewer, setBillViewer,
    memoViewer, setMemoViewer,
    remainingCard,
    visibleAllocationRows, visibleReplenishments,
    
    // Computed Data
    hostelIdToName, allocationById, availableRecordMonths, normalizedRecordsMonth,
    viewExpenses, summaryStats, expenseStats, filteredExpenses,
    totalPages, pageSlice, allocationRows,
    hasMoreAllocationRows, hasMoreReplenishments,

    // Actions
    handleAllocate, handleDeleteAllocation,
    handleApproveExpense, handleConfirmExpense,
    handleOpenReject, handleSubmitReject, handleReopenExpense,
    exportToCSV, openBill, openMemo, handleDownload,
    handleAllocationHistoryScroll, handleReplenishmentScroll,
    refreshAll, reopeningExpenseId
  } = usePettyCash(contextHostels);
  const managedHostels = hostels.filter(h=>isHostelManaged(h.id));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-body transition-colors duration-300">
      <AdminSidebar isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} onLogout={logout} />
      <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px] transition-all duration-300">
        <AdminNavbar
          isMobileSidebarOpen={isMobileSidebarOpen}
          setIsMobileSidebarOpen={setIsMobileSidebarOpen}
          hostels={contextHostels}
          selectedHostel={contextHostels.find(h => h.id === selectedHostel)}
          onHostelChange={(h) => setSelectedHostel(h.id)}
          userName={userName || 'Admin'}
          onToggleSidebar={() => setIsMobileSidebarOpen(true)}
        />

        <main className="flex-1 px-3 sm:px-8 pt-3 sm:pt-4 pb-16 w-full max-w-7xl mx-auto overflow-x-hidden">
          {toast.message && (
            <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
          )}

          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500 pb-16">
            
            {/* 1. TOP BAR WITH 2 BUTTONS & DROPDOWN + SUMMARY CARDS */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-2 lg:flex lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3.5">
                <button
                  onClick={() => setActiveTab('send_money')}
                  className={`col-span-1 px-3 sm:px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 sm:gap-2 text-center ${
                    activeTab === 'send_money'
                      ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Send size={16} className="shrink-0" />
                  <span className="truncate">Send Monthly Cash</span>
                </button>
                <button
                  onClick={() => setActiveTab('review_bills')}
                  className={`col-span-1 px-3 sm:px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 sm:gap-2 text-center ${
                    activeTab === 'review_bills'
                      ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Receipt size={16} className="shrink-0" />
                  <span className="truncate">Review Expense Bills</span>
                  {expenseStats.submitted > 0 && (
                    <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black shrink-0">
                      {expenseStats.submitted}
                    </span>
                  )}
                </button>

                {/* Simple Month Selector */}
                <div className="col-span-1 md:col-span-3 xl:col-span-1 flex items-center justify-end xl:justify-end gap-2 sm:gap-3 mt-0 md:mt-1 xl:mt-0">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden md:inline shrink-0">Filter Month:</span>
                  <div className="relative w-full md:w-64 xl:w-52">
                    <select
                      value={recordsMonthFilter}
                      onChange={(e) => {
                        setRecordsMonthFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full h-11 sm:h-12 rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 sm:px-4 pr-9 text-xs sm:text-sm font-bold text-slate-900 dark:text-white appearance-none focus:outline-none focus:border-orange-500 transition-all truncate"
                    >
                      <option value="all">All Months</option>
                      {availableRecordMonths.map(monthOption => (
                        <option key={monthOption} value={monthOption}>{formatMonthLabel(monthOption)}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 shrink-0" />
                  </div>
                </div>
              </div>
            </div>

            {/* TAB 1: SEND MONEY TO WARDENS */}
            <AnimatePresence mode="wait">
              {activeTab === 'send_money' && (
                <motion.div
                  key="send_money"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {/* Send Money Form */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Send className="text-orange-500 shrink-0" size={20} />
                        <span>Assign Monthly Cash to Warden</span>
                      </h2>
                      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold">
                        <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0"></span>
                        <span>Viewing Current Month. To check previous allocations, change <strong>Filter Month</strong> above ↑</span>
                      </div>
                    </div>

                    <form onSubmit={handleAllocate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="sm:col-span-2 lg:col-span-1">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                          Select Hostel Property <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            value={selectedHostel}
                            onChange={async (e) => {
                              const v = e.target.value;
                              setSelectedHostel(v);
                              await refreshAll(v, month);
                            }}
                            className="w-full h-12 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 px-4 pr-10 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 transition-all appearance-none"
                          >
                            <option value="">Choose Hostel...</option>
                            {managedHostels.map(h => (
                              <option key={h.id} value={h.id}>{h.name}</option>
                            ))}
                          </select>
                          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                          Month <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="month"
                          value={month}
                          onChange={async (e) => {
                            const v = e.target.value;
                            setMonth(v);
                            if (selectedHostel) await loadRemainingAtWarden(selectedHostel, v);
                          }}
                          className="w-full h-12 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 px-4 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                          Amount to Send (₹) <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">₹</span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={amount}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val !== '' && Number(val) < 0) return;
                              setAmount(val);
                            }}
                            placeholder="e.g. 15000"
                            className="w-full h-12 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 pl-9 pr-4 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 transition-all"
                          />
                        </div>
                      </div>

                      <div className="flex items-end">
                        <button
                          type="submit"
                          disabled={busy || !selectedHostel || !amount || Number(amount) <= 0}
                          className="w-full h-12 rounded-2xl bg-slate-900 hover:bg-orange-600 dark:bg-white dark:text-slate-900 dark:hover:bg-orange-500 dark:hover:text-white text-white font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
                        >
                          {busy ? <Loader2 size={18} className="animate-spin" /> : <IndianRupee size={18} />}
                          <span>Send Cash</span>
                        </button>
                      </div>
                    </form>

                    {/* Concise Summary Cards directly matching Send Cash section without clutter or banner */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5 mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                      {/* Card 1: CASH SENT */}
                      <div
                        onClick={() => setInfoModal('money_sent')}
                        className="group bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between cursor-pointer hover:border-orange-500/50 hover:shadow-md transition-all relative"
                      >
                        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                          <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                            Cash Sent
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-orange-500 group-hover:text-white transition-colors" title="Click for info">
                              <Info size={12} />
                            </span>
                          </span>
                          <IndianRupee size={18} className="text-orange-500" />
                        </div>
                        <div className="mt-2">
                          <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">{formatINR(summaryStats.totalAllocated)}</div>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
                            <span>Total sent to wardens</span>
                            <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 opacity-0 group-hover:opacity-100 transition-opacity">Info →</span>
                          </p>
                        </div>
                      </div>

                      {/* Card 2: WARDEN BALANCE */}
                      <div
                        onClick={() => setInfoModal('current_balance')}
                        className="group bg-emerald-600 text-white p-4 rounded-2xl shadow-md flex flex-col justify-between cursor-pointer hover:bg-emerald-700 transition-all relative"
                      >
                        <div className="flex items-center justify-between text-emerald-100">
                          <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                            Warden Balance
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-700/80 text-emerald-100 group-hover:bg-white group-hover:text-emerald-700 transition-colors" title="Click for info">
                              <Info size={12} />
                            </span>
                          </span>
                          <ShieldCheck size={18} />
                        </div>
                        <div className="mt-2">
                          <div className="text-lg sm:text-xl font-black text-white">{formatINR(summaryStats.remaining)}</div>
                          <p className="text-[11px] font-semibold text-emerald-100 mt-2 pt-2 border-t border-emerald-500/40 flex items-center justify-between">
                            <span>Remaining in-hand cash</span>
                            <span className="text-[10px] font-bold text-white opacity-0 group-hover:opacity-100 transition-opacity">Info →</span>
                          </p>
                        </div>
                      </div>

                      {/* Card 3: TOTAL AVAILABLE */}
                      <div
                        onClick={() => setInfoModal('hostel_budget')}
                        className="group bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between cursor-pointer hover:border-blue-500/50 hover:shadow-md transition-all relative"
                      >
                        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                          <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                            Total Available
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-blue-500 group-hover:text-white transition-colors" title="Click for info">
                              <Info size={12} />
                            </span>
                          </span>
                          <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center text-[10px] font-bold">🏢</span>
                        </div>
                        <div className="mt-2">
                          <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                            {selectedHostel ? (
                              remainingCard.loading ? (
                                <span className="text-base text-slate-400">Checking...</span>
                              ) : (
                                remainingCard.remaining === null ? '₹0.00' : formatINR(remainingCard.remaining + remainingCard.spent)
                              )
                            ) : (
                              <span className="text-base text-slate-400 font-bold">Select Hostel</span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between truncate">
                            <span className="truncate">{selectedHostel ? `₹${remainingCard.base} (Mo) + ₹${remainingCard.carry} (CF)` : 'Pick a hostel above'}</span>
                            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1">Info →</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* History Table of Cash Sent - Redesigned Structured View */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7 shadow-sm">
                    {/* Header Controls */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-start sm:items-center gap-3.5">
                        <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-900 dark:text-white shrink-0">
                          <Layers size={20} />
                        </div>
                        <div>
                          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                            History of Money Sent to Wardens
                          </h3>
                          <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                            Every time you assign money to a hostel property, it is securely recorded here.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-start sm:self-auto">
                        <label className="flex items-center gap-2.5 cursor-pointer select-none px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors">
                          <input
                            type="checkbox"
                            checked={groupBy}
                            onChange={(e) => setGroupBy(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-orange-600 focus:ring-orange-500"
                          />
                          <span>Group by Hostel & Month</span>
                        </label>
                      </div>
                    </div>

                    {/* Content Section */}
                    {allocationRows.length === 0 ? (
                      <div className="py-14 text-center rounded-2xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800">
                        <IndianRupee className="mx-auto text-slate-300 dark:text-slate-600 mb-3" size={36} />
                        <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No money sent records found for this selected filter.</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Assign cash using the form above or switch month filters.</p>
                      </div>
                    ) : groupBy ? (
                      /* Grouped Mode: Clean Solid Accordion Cards */
                      <div className="space-y-3.5">
                        {visibleAllocationRows.filter(r => r.kind === 'group').map(r => {
                          const g = r.group;
                          const hostelName = hostelIdToName[g.hostel_id] || String(g.hostel_id);
                          const expanded = expandedGroups.has(g.key);
                          return (
                            <div key={g.key} className="rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-all shadow-sm">
                              {/* Group Bar */}
                              <div
                                onClick={() => {
                                  setExpandedGroups(prev => {
                                    const next = new Set(prev);
                                    if (next.has(g.key)) next.delete(g.key);
                                    else next.add(g.key);
                                    return next;
                                  });
                                }}
                                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-900/90 transition-colors"
                              >
                                <div className="flex items-start sm:items-center gap-3.5">
                                  <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center shrink-0 font-bold">
                                    <Building2 size={18} />
                                  </div>
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h4 className="text-base font-black text-slate-900 dark:text-white">{hostelName}</h4>
                                      <span className="px-2.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold">
                                        {formatMonthLabel(g.month_year)}
                                      </span>
                                    </div>
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                                      {g.items.length} {g.items.length === 1 ? 'allocation transaction' : 'allocation transactions'} recorded in this period
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-5 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200 dark:border-slate-800">
                                  <div className="text-left sm:text-right">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Sent</div>
                                    <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">{formatINR(g.total)}</div>
                                  </div>

                                  <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm shrink-0">
                                    <span>{expanded ? 'Hide Breakdown' : 'View Breakdown'}</span>
                                    {expanded ? <ChevronUp size={15} className="text-orange-600" /> : <ChevronDown size={15} className="text-slate-400" />}
                                  </div>
                                </div>
                              </div>

                              {/* Expanded Individual Entries */}
                              <AnimatePresence>
                                {expanded && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="border-t-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-2.5"
                                  >
                                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
                                      Individual Allocations Breakdown
                                    </div>
                                    {g.items.map((item, idx) => (
                                      <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                        <div className="flex items-center gap-3">
                                          <div className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold text-xs shrink-0">
                                            #{idx + 1}
                                          </div>
                                          <div>
                                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                              Assigned on {item.created_at ? new Date(item.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                                            </div>
                                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                              Monthly budget assignment directly to warden
                                            </div>
                                          </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-200/60 dark:border-slate-800/60">
                                          <div className="text-base font-black text-slate-900 dark:text-white">
                                            {formatINR(item.amount || item.allocated_amount || 0)}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleDeleteAllocation(item.id);
                                            }}
                                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors flex items-center gap-1.5 shrink-0"
                                            title="Remove assigned money"
                                          >
                                            <Trash2 size={14} />
                                            <span>Remove</span>
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* Flat Mode: High-Density Structured Table with Zero Wasted Space */
                      <div className="overflow-x-auto rounded-2xl border-2 border-slate-200 dark:border-slate-800">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead className="bg-slate-100 dark:bg-slate-950 border-b-2 border-slate-200 dark:border-slate-800">
                            <tr>
                              <th className="px-5 py-3.5 font-black uppercase text-[11px] tracking-wider text-slate-600 dark:text-slate-300">Hostel Property</th>
                              <th className="px-5 py-3.5 font-black uppercase text-[11px] tracking-wider text-slate-600 dark:text-slate-300">Target Month</th>
                              <th className="px-5 py-3.5 font-black uppercase text-[11px] tracking-wider text-slate-600 dark:text-slate-300">Date Assigned</th>
                              <th className="px-5 py-3.5 font-black uppercase text-[11px] tracking-wider text-right text-slate-600 dark:text-slate-300">Amount Sent (₹)</th>
                              <th className="px-5 py-3.5 font-black uppercase text-[11px] tracking-wider text-center text-slate-600 dark:text-slate-300">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                            {visibleAllocationRows.map((r) => {
                              const a = r.allocation;
                              const hostelName = hostelIdToName[a.hostel_id] || String(a.hostel_id);
                              return (
                                <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                  <td className="px-5 py-4 font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                                    <Building2 size={16} className="text-orange-600 shrink-0" />
                                    <span className="truncate">{hostelName}</span>
                                  </td>
                                  <td className="px-5 py-4">
                                    <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold">
                                      {formatMonthLabel(a.month_year)}
                                    </span>
                                  </td>
                                  <td className="px-5 py-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                                    {a.created_at ? new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                                  </td>
                                  <td className="px-5 py-4 text-right font-black text-base text-slate-900 dark:text-white">
                                    {formatINR(a.amount || a.allocated_amount || 0)}
                                  </td>
                                  <td className="px-5 py-4 text-center">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteAllocation(a.id)}
                                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors inline-flex items-center gap-1.5"
                                      title="Remove assigned money"
                                    >
                                      <Trash2 size={14} />
                                      <span>Remove</span>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* TAB 2: REVIEW EXPENSE BILLS */}
              {activeTab === 'review_bills' && (
                <motion.div
                  key="review_bills"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {/* Explanation Box Removed as per request */}

                  {/* Category Breakdown Chart right inside Review Bills tab */}
                  <CategoryBreakdownChart expenses={viewExpenses} />

                  {/* Filter Toolbar */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                        {['All', 'submitted', 'approved', 'rejected'].map((statusOption) => {
                          const label = statusOption === 'All' ? 'All Bills' : statusOption === 'submitted' ? 'Pending' : statusOption === 'approved' ? 'Approved & Paid' : 'Rejected';
                          return (
                            <button
                              key={statusOption}
                              onClick={() => {
                                setFilterStatus(statusOption);
                                setCurrentPage(1);
                              }}
                              className={`w-full sm:w-auto px-2 sm:px-4 py-2.5 rounded-2xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center text-center ${
                                filterStatus === statusOption
                                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        onClick={exportToCSV}
                        disabled={filteredExpenses.length === 0}
                        className="px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 font-bold text-xs text-slate-700 dark:text-slate-300 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                      >
                        <FileSpreadsheet size={16} className="text-emerald-500" /> Download CSV
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="relative sm:col-span-2">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          type="text"
                          placeholder="Search item description, category, or hostel name..."
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                          }}
                          className="w-full h-12 bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl pl-11 pr-4 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 transition-all placeholder:font-normal placeholder:text-slate-400"
                        />
                      </div>

                      <div className="relative">
                        <select
                          value={filterCategory}
                          onChange={(e) => {
                            setFilterCategory(e.target.value);
                            setCurrentPage(1);
                          }}
                          className="w-full h-12 bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl px-4 pr-10 text-sm font-bold text-slate-900 dark:text-white appearance-none focus:outline-none focus:border-orange-500 transition-all"
                        >
                          <option value="">All Categories</option>
                          {Array.from(new Set(viewExpenses.map(e => e.category).filter(Boolean))).map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                        <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  {/* Bills Table */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Receipt className="text-orange-500" size={20} /> Submitted Expense Bills
                      </h3>
                      <span className="text-xs font-bold text-slate-400">Showing {filteredExpenses.length} bill(s)</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm min-w-[960px]">
                        <thead className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                          <tr>
                            <th className="px-5 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Date</th>
                            <th className="px-5 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Property</th>
                            <th className="px-5 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Description</th>
                            <th className="px-5 py-3 font-semibold text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Category</th>
                            <th className="px-5 py-3 font-semibold text-[11px] uppercase tracking-wide text-right text-slate-500 dark:text-slate-400">Amount (₹)</th>
                            <th className="px-5 py-3 font-semibold text-[11px] uppercase tracking-wide text-center text-slate-500 dark:text-slate-400">Attachment</th>
                            <th className="px-5 py-3 font-semibold text-[11px] uppercase tracking-wide text-center text-slate-500 dark:text-slate-400">Status</th>
                            <th className="px-5 py-3 font-semibold text-[11px] uppercase tracking-wide text-center text-slate-500 dark:text-slate-400">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {filteredExpenses.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="px-6 py-16 text-center">
                                <p className="text-sm font-bold text-slate-400">No expense bills match your search or filter right now.</p>
                              </td>
                            </tr>
                          ) : pageSlice.map(exp => {
                            const memo = isProbablyMemo(exp);
                            const alloc = allocationById.get(exp.allocation_id);
                            const hostelName = hostelIdToName[alloc?.hostel_id || exp.hostel_id] || 'Unknown';
                            const status = String(exp.status || '').toLowerCase();

                            let actions = null;
                            if (status === 'submitted' || status === 'pending') {
                              actions = (
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmExpense(exp.id)}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5"
                                  >
                                    <Check size={15} strokeWidth={3} /> Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenReject(exp.id)}
                                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white dark:bg-rose-950/40 dark:hover:bg-rose-600 dark:text-rose-300 font-bold text-xs transition-all flex items-center gap-1"
                                  >
                                    <X size={15} strokeWidth={3} /> Reject
                                  </button>
                                </div>
                              );
                            } else if (status === 'rejected') {
                              const canReopen = exp.rejection_at && exp.updated_at
                                ? (new Date(exp.updated_at).getTime() > new Date(exp.rejection_at).getTime())
                                : true;

                              actions = canReopen ? (
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    disabled={reopeningExpenseId === exp.id}
                                    onClick={() => handleReopenExpense(exp.id)}
                                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-70 disabled:cursor-not-allowed"
                                  >
                                    {reopeningExpenseId === exp.id ? (
                                      <>
                                        <Loader2 className="animate-spin" size={14} />
                                        <span>Restoring...</span>
                                      </>
                                    ) : (
                                      <span>Check Again</span>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveExpense(exp.id)}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
                                  >
                                    Approve
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs font-bold text-slate-400">—</span>
                              );
                            } else {
                              actions = <span className="text-xs font-bold text-slate-400">—</span>;
                            }

                            return (
                              <tr key={exp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                <td className="px-5 py-4 whitespace-nowrap">
                                  <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">ID:</span>
                                      <span className="font-bold text-slate-900 dark:text-white text-[13px]">{exp.petty_cash_id || '—'}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Exp:</span>
                                      <span className="font-bold text-slate-900 dark:text-white text-[13px]">{exp.expense_date ? new Date(exp.expense_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</span>
                                    </div>
                                    {(exp.submitted_at || exp.created_at) && (
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400/80 dark:text-orange-500/80">Sub:</span>
                                        <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                                          {new Date(exp.submitted_at || exp.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="px-5 py-4 font-bold text-slate-900 dark:text-white text-[13px]">
                                  <div className="flex items-center gap-1.5">
                                    <Building2 size={14} className="text-orange-500 shrink-0" />
                                    <span>{hostelName}</span>
                                  </div>
                                  {exp.submitted_by_name && (
                                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 pl-5">
                                      by {exp.submitted_by_name}
                                    </div>
                                  )}
                                </td>
                                <td className="px-5 py-4 text-slate-800 dark:text-slate-200 font-medium text-[13px] max-w-[200px]">
                                  {memo ? (
                                    <span className="inline-flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/50 text-[11px] font-bold">
                                      <Receipt size={12} /> Memo
                                    </span>
                                  ) : (
                                    <span className="line-clamp-2 leading-snug" title={exp.description || ''}>{exp.description || '—'}</span>
                                  )}
                                </td>
                                <td className="px-5 py-4 text-slate-600 dark:text-slate-400 font-medium">
                                  <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 text-[11px] font-bold whitespace-nowrap">
                                    {exp.category || 'Other'}
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-right font-black text-slate-900 dark:text-white text-[13px] whitespace-nowrap">
                                  {formatINR(exp.amount)}
                                </td>
                                <td className="px-5 py-4 text-center whitespace-nowrap">
                                  {(memo || (exp.memo_items && Array.isArray(exp.memo_items) && exp.memo_items.length > 0)) ? (
                                    <button
                                      type="button"
                                      onClick={() => openMemo(exp.bill_url, exp.memo_items, exp)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-500 hover:text-white text-orange-600 dark:text-orange-300 font-bold text-[11px] transition-all"
                                    >
                                      <Eye size={13} /> View
                                    </button>
                                  ) : ((exp.bill_urls && exp.bill_urls.length > 0) || exp.bill_url) ? (
                                    <button
                                      type="button"
                                      onClick={() => openBill(exp)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-900 hover:text-white dark:hover:bg-white dark:hover:text-slate-900 text-slate-700 dark:text-slate-300 font-bold text-[11px] transition-all"
                                    >
                                      <Eye size={13} />
                                      <span>View</span>
                                      {(exp.bill_urls && exp.bill_urls.length > 1) && (
                                        <span className="bg-orange-600 text-white px-1 py-0.5 rounded-sm text-[9px] font-black leading-none ml-1">
                                          {exp.bill_urls.length}
                                        </span>
                                      )}
                                    </button>
                                  ) : (
                                    <span className="text-[11px] font-bold text-slate-300 dark:text-slate-600">No Photo</span>
                                  )}
                                </td>
                                <td className="px-5 py-4 text-center">
                                  <StatusBadge status={status} />
                                </td>
                                <td className="px-5 py-4 text-center whitespace-nowrap">{actions}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-950/50">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, filteredExpenses.length)} of {filteredExpenses.length} bills
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-700 dark:text-slate-300 transition-colors"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`w-10 h-10 rounded-xl font-bold text-xs transition-all ${
                                currentPage === page
                                  ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {page}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-700 dark:text-slate-300 transition-colors"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* TAB 3: EXTRA MONEY REQUESTS */}

            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Busy Loading Overlay */}
      <AnimatePresence>
        {busy && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[99999] bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl flex items-center gap-4"
            >
              <Loader2 className="animate-spin text-orange-600 dark:text-orange-500" size={28} />
              <div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white">{busyMessage}</h4>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Please wait for a moment.</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      {typeof document !== 'undefined' && createPortal(
        <ConfirmationModal
          isOpen={confirm.open}
          onClose={closeConfirm}
          onConfirm={() => confirm.onConfirm && confirm.onConfirm()}
          title={confirm.title || 'Please Confirm'}
          message={confirm.message}
          confirmText={confirm.confirmText || 'Confirm'}
          cancelText="Cancel"
          isLoading={busy}
          isDestructive={confirm.confirmText === 'Remove Budget' || confirm.confirmText === 'Decline Request'}
        />,
        document.body
      )}

      {/* Rejection Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {reject.open && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/50 dark:bg-slate-950/70 backdrop-blur-sm"
                onClick={() => setReject({ open: false, expenseId: null, reason: '' })}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col"
              >
                <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-950/60">
                  <div>
                    <h3 className="text-lg font-[1000] text-slate-900 dark:text-white flex items-center gap-2">
                      <X className="text-rose-500" size={22} /> Decline Expense Bill
                    </h3>
                    <p className="text-xs font-semibold text-slate-400 mt-0.5">Tell the warden why this bill cannot be approved.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReject({ open: false, expenseId: null, reason: '' })}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="p-6">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Reason for Rejection <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={reject.reason}
                    onChange={(e) => setReject(s => ({ ...s, reason: e.target.value }))}
                    className="w-full rounded-2xl bg-slate-50 dark:bg-slate-950 p-4 text-sm font-semibold text-slate-900 dark:text-white border-2 border-slate-100 dark:border-slate-800 focus:border-rose-500 focus:outline-none transition-all placeholder:text-slate-400"
                    placeholder="e.g. Bill photo is blurry, duplicate bill submitted, item not allowed under petty cash..."
                  />
                  <div className="mt-7 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setReject({ open: false, expenseId: null, reason: '' })}
                      className="h-12 px-6 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-bold transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={reject.isDeclining}
                      onClick={handleSubmitReject}
                      className="h-12 px-6 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-black shadow-lg shadow-rose-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {reject.isDeclining ? (
                        <>
                          <Loader2 className="animate-spin text-white" size={18} />
                          <span>Declining...</span>
                        </>
                      ) : (
                        <span>Decline Bill</span>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Bill Attachment Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {billViewer.open && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
                onClick={() => setBillViewer({ open: false, url: '', urls: [], activeIndex: 0, scale: 1 })}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-5xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col"
              >
                <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-4 bg-slate-50/60 dark:bg-slate-950/60">
                  {/* First Row */}
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col">
                        <h3 className="text-[1.1rem] sm:text-lg font-[1000] text-slate-900 dark:text-white flex items-center gap-2.5">
                          <FileText className="text-orange-500 shrink-0" size={22} /> <span className="truncate">Expense Bill Photo</span>
                        </h3>
                        {billViewer.submitter && (
                          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-0.5 sm:ml-8 truncate">
                            Submitted by {billViewer.submitter}
                          </p>
                        )}
                      </div>
                      {billViewer.urls && billViewer.urls.length > 1 && (
                        <div className="hidden sm:flex items-center gap-1.5 bg-orange-100 dark:bg-orange-950/60 px-3 py-1 rounded-full border border-orange-200 dark:border-orange-800 shrink-0">
                          <span className="text-xs font-black text-orange-700 dark:text-orange-300">
                            Attachment {billViewer.activeIndex + 1} of {billViewer.urls.length}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setBillViewer({ open: false, url: '', urls: [], activeIndex: 0, scale: 1 })}
                      className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors ml-2 shrink-0"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  
                  {/* Second Row */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 w-full">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      {billViewer.urls && billViewer.urls.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => setBillViewer(s => {
                              const nextIdx = (s.activeIndex - 1 + s.urls.length) % s.urls.length;
                              return { ...s, activeIndex: nextIdx, url: s.urls[nextIdx], scale: 1 };
                            })}
                            className="flex-1 sm:flex-none justify-center px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-1"
                          >
                            <ChevronLeft size={16} /> Prev
                          </button>
                          <button
                            type="button"
                            onClick={() => setBillViewer(s => {
                              const nextIdx = (s.activeIndex + 1) % s.urls.length;
                              return { ...s, activeIndex: nextIdx, url: s.urls[nextIdx], scale: 1 };
                            })}
                            className="flex-1 sm:flex-none justify-center px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-1"
                          >
                            Next <ChevronRight size={16} />
                          </button>
                        </>
                      )}
                    </div>
                    
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                      <div className="flex items-center justify-center gap-1 border border-slate-200 dark:border-slate-800 rounded-xl p-1 bg-white dark:bg-slate-900 shadow-sm flex-1 sm:flex-none">
                        <button
                          type="button"
                          onClick={() => setBillViewer(s => ({ ...s, scale: Math.max(0.3, Number(s.scale || 1) - 0.25) }))}
                          className="px-2.5 py-1.5 rounded-lg bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                          title="Zoom Out"
                        >
                          <ZoomOut size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setBillViewer(s => ({ ...s, scale: 1 }))}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors"
                          title="Reset Zoom"
                        >
                          100%
                        </button>
                        <button
                          type="button"
                          onClick={() => setBillViewer(s => ({ ...s, scale: Math.min(3.5, Number(s.scale || 1) + 0.25) }))}
                          className="px-2.5 py-1.5 rounded-lg bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                          title="Zoom In"
                        >
                          <ZoomIn size={16} />
                        </button>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => handleDownload(billViewer.url, `bill_${(billViewer.activeIndex || 0) + 1}`)}
                        className="flex-1 sm:flex-none justify-center px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                      >
                        <Download size={14} /> Download
                      </button>
                    </div>
                  </div>
                </div>
                <div className="p-6 bg-slate-100/80 dark:bg-slate-950/80 overflow-auto flex-1 flex items-center justify-center min-h-[50vh]">
                  {String(billViewer.url || '').toLowerCase().includes('.pdf') ? (
                    <iframe
                      src={billViewer.url}
                      className="w-full h-[75vh] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white"
                      title="PDF Viewer"
                    />
                  ) : (
                    <div className="relative transition-transform duration-200 ease-out" style={{ transform: `scale(${billViewer.scale})` }}>
                      <img
                        alt="Attached Bill"
                        src={billViewer.url}
                        className="max-w-full h-auto max-h-[75vh] object-contain shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white"
                        onDragStart={(e) => e.preventDefault()}
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Digital Cash Memo Viewer Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {memoViewer.open && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
                onClick={() => setMemoViewer({ open: false, url: '', html: '', meta: '' })}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col"
              >
                <div className="px-3 sm:px-6 py-3 sm:py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-slate-50/60 dark:bg-slate-950/60">
                  <div className="flex justify-between items-start sm:block w-full sm:w-auto">
                    <div className="min-w-0 pr-2">
                      <h3 className="text-base sm:text-lg font-[1000] text-slate-900 dark:text-white flex items-center gap-2 truncate">
                        <Receipt className="text-orange-500 shrink-0" size={20} /> <span className="truncate">Digital Cash Voucher</span>
                      </h3>
                      <p className="text-[10px] sm:text-xs font-semibold text-slate-400 mt-0.5 truncate">{memoViewer.meta || 'Verified Warden Voucher'}</p>
                    </div>
                    {/* Close button for Mobile (top right) */}
                    <button
                      type="button"
                      onClick={() => setMemoViewer({ open: false, url: '', html: '', meta: '' })}
                      className="sm:hidden p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors shrink-0"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto mt-1 sm:mt-0">
                    <button
                      type="button"
                      onClick={() => { try { window.print(); } catch (_) {} }}
                      className="w-full justify-center sm:w-auto px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-1.5"
                    >
                      <Printer size={14} /> Print
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(memoViewer.url, 'memo')}
                      className="w-full justify-center sm:w-auto px-3 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                    >
                      <Download size={14} /> Download
                    </button>
                    {/* Close button for Desktop (right) */}
                    <button
                      type="button"
                      onClick={() => setMemoViewer({ open: false, url: '', html: '', meta: '' })}
                      className="hidden sm:flex p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors ml-1"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
                <div className="p-3 sm:p-6 bg-slate-100/80 dark:bg-slate-950/80 overflow-y-auto overflow-x-hidden flex-1">
                  <div
                    className="bg-white text-slate-900 p-4 sm:p-8 rounded-[1rem] sm:rounded-3xl shadow-xl border border-slate-200 max-w-3xl mx-auto font-mono text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: memoViewer.html }}
                  />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Info Modal for Cards (Hinglish & Hindi) */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {infoModal && cardInfoContent[infoModal] && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm"
                onClick={() => setInfoModal(null)}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[2.2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 z-10 flex flex-col max-h-[90vh]"
              >
                <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/80">
                  <h3 className="text-lg sm:text-xl font-[1000] text-slate-900 dark:text-white flex items-center gap-2.5">
                    <Info className={cardInfoContent[infoModal].iconColor} size={24} />
                    <span>{cardInfoContent[infoModal].title}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setInfoModal(null)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 sm:p-8 space-y-6 overflow-y-auto">
                  {/* Hinglish Section */}
                  <div className="bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/40 rounded-3xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-orange-700 dark:text-orange-400">
                      <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                      Explanation in Hinglish (सरल भाषा)
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                        {cardInfoContent[infoModal].hinglish.question}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {cardInfoContent[infoModal].hinglish.answer}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-orange-200/60 dark:border-orange-800/40">
                      <p className="text-xs font-semibold text-orange-800 dark:text-orange-300">
                        💡 <strong>Important Tip:</strong> {cardInfoContent[infoModal].hinglish.tip}
                      </p>
                    </div>
                  </div>

                  {/* Hindi Section (Devanagari) */}
                  <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-3xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      हिन्दी में जानकारी (Devanagari Script)
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                        {cardInfoContent[infoModal].hindi.question}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed font-medium">
                        {cardInfoContent[infoModal].hindi.answer}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40">
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        💡 <strong>सुझाव:</strong> {cardInfoContent[infoModal].hindi.tip}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setInfoModal(null)}
                    className="h-12 px-6 rounded-2xl bg-slate-900 hover:bg-orange-600 dark:bg-white dark:text-slate-900 dark:hover:bg-orange-500 dark:hover:text-white text-white font-bold text-sm transition-all shadow-md"
                  >
                    Samjh Gya / Got It 👍
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
