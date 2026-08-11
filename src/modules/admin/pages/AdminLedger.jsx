import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  BookOpen, Building2, Calendar, Search, ArrowDownRight, ArrowUpRight,
  Filter, Download, MoreVertical, IndianRupee, FileText,
  Clock, LayoutGrid, List, ChevronRight, ChevronLeft, Info,
  Settings, ToggleLeft, ToggleRight, AlertTriangle, Wrench, Trophy, Plus, History, ArrowRight, ArrowDown,
  Lightbulb, CheckCircle2, Activity, Percent, Zap, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Components
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import TransactionDetailsModal from '../components/TransactionDetailsModal';
import Toast from '../components/Toast';
import StatusBadge from '../components/StatusBadge';
import CategoryBreakdownChart from '../components/CategoryBreakdownChart';
import CashFlowTrendChart from '../components/CashFlowTrendChart';
import AddTransactionModal from '../components/AddTransactionModal';

// Hooks & Context
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useLedgerData } from '../hooks/useLedgerData';
import { useLedgerFilters } from '../hooks/useLedgerFilters';
import { useWidgetVisibility } from '../hooks/useWidgetVisibility';

// Utils & Constants
import {
  formatINR, computeStats, exportStatementCSV,
  computeInsights, computeHealthScore, computeRunningBalanceMap, isRealised
} from '../utils/ledgerUtils';
import { WIDGET_DEFINITIONS, CATEGORIES, SMART_SEARCH_HINTS } from '../constants/ledgerConstants';

const ITEMS_PER_PAGE = 25;

const INSIGHT_META = {
  good: { icon: CheckCircle2, chip: 'bg-emerald-100 text-emerald-700' },
  warn: { icon: AlertTriangle, chip: 'bg-amber-100 text-amber-700' },
  bad: { icon: AlertTriangle, chip: 'bg-rose-100 text-rose-700' },
  info: { icon: Lightbulb, chip: 'bg-orange-100 text-orange-700' }
};

export default function AdminLedger() {
  const { logout, userName, hostels } = useAdminAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [currentPage, setCurrentPage] = useState(1);

  const showToast = (message, type = 'success') => setToast({ message, type });

  const availableHostels = useMemo(() => [
    { id: 'all', name: 'All Hostels' },
    ...(hostels || []).map(h => ({ id: h.id, name: h.name }))
  ], [hostels]);

  // Hooks
  const { transactions, isLoading, isSubmitting, fetchTransactions, handleSaveTransaction } = useLedgerData();
  const { visibleWidgets, toggleWidget } = useWidgetVisibility();

  const filters = useLedgerFilters(transactions, availableHostels);
  const { filteredTransactions } = filters;

  // Pagination Logic (25 items per page)
  useEffect(() => {
    setCurrentPage(1);
  }, [
    filteredTransactions.length,
    filters.searchQuery, filters.monthFilter, filters.selectedHostel,
    filters.txTypeFilter, filters.statusFilter, filters.categoryFilter,
    filters.minAmount, filters.maxAmount, filters.dateFrom, filters.dateTo
  ]);

  const totalPages = Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE) || 1;
  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredTransactions.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredTransactions, currentPage]);

  const [isWidgetMenuOpen, setIsWidgetMenuOpen] = useState(false);

  const widgetMenuRef = useRef(null);

  useEffect(() => {
    fetchTransactions().catch(err => showToast(err.message || 'Failed to fetch transactions', 'error'));
  }, [fetchTransactions]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (widgetMenuRef.current && !widgetMenuRef.current.contains(e.target)) {
        setIsWidgetMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const onSaveTransaction = async (formData) => {
    try {
      await handleSaveTransaction(formData);
      setIsAddExpenseModalOpen(false);
      showToast('Transaction saved successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save transaction', 'error');
    }
  };

  // ------- SMART ENGINE (pure client-side computation) -------
  const stats = useMemo(() => computeStats(filteredTransactions), [filteredTransactions]);

  const insights = useMemo(() => computeInsights(filteredTransactions, stats), [filteredTransactions, stats]);

  const healthScore = useMemo(
    () => computeHealthScore(filteredTransactions, stats),
    [filteredTransactions, stats]
  );

  const runningBalances = useMemo(
    () => computeRunningBalanceMap(filteredTransactions),
    [filteredTransactions]
  );

  const avgDailySpend = useMemo(() => {
    const realised = filteredTransactions.filter(isRealised);
    if (realised.length === 0 || stats.outflow === 0) return 0;
    const dates = realised.map(t => new Date(t.date).getTime());
    const days = Math.max(1, Math.round((Math.max(...dates) - Math.min(...dates)) / 86400000));
    return stats.outflow / days;
  }, [filteredTransactions, stats]);

  const collectionRate = useMemo(() => {
    const total = stats.inflow + stats.pendingIn;
    return total > 0 ? (stats.inflow / total) * 100 : 100;
  }, [stats]);

  const selectedHostelName = useMemo(
    () => availableHostels.find(h => h.id === filters.selectedHostel)?.name || 'All Hostels',
    [availableHostels, filters.selectedHostel]
  );

  return (
    <div className="flex min-h-screen bg-slate-50 font-body overflow-x-hidden">
      <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />
      <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
        <AdminNavbar userName={userName} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

        <main className="flex-1 w-full animate-in fade-in duration-500">
          <div className="pb-16 pt-3 sm:pt-6 px-4 sm:px-6 lg:px-8 space-y-6 max-w-7xl mx-auto">

            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-12 h-12 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-lg shadow-orange-500/20">
                    <BookOpen size={24} strokeWidth={2.5} />
                  </div>
                  <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Finance Ledger</h1>
                </div>
                <p className="text-sm font-semibold text-slate-500 ml-15">Intelligent master record of all income, expenses, and pending dues. Smart search + AI-style insights included.</p>
              </div>
              <div className="grid grid-cols-2 md:flex md:items-center gap-3 relative w-full md:w-auto mt-4 md:mt-0">

                {/* Customize Widgets Button */}
                <div className="relative" ref={widgetMenuRef}>
                  <button
                    onClick={() => setIsWidgetMenuOpen(!isWidgetMenuOpen)}
                    className={`w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-bold transition-all shadow-sm ${
                      isWidgetMenuOpen ? 'border-orange-500 bg-orange-50 text-orange-600' : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300'
                    }`}
                  >
                    <Settings size={16} />
                    <span>Customize</span>
                  </button>

                  <AnimatePresence>
                    {isWidgetMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute left-0 md:left-auto md:right-0 top-full mt-2 w-[calc(100vw-2rem)] max-w-xs md:w-64 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 overflow-hidden"
                      >
                        <div className="p-3 border-b border-slate-100 bg-slate-50/50">
                          <h4 className="text-sm font-black text-slate-800">Customize Widgets</h4>
                          <p className="text-[11px] font-semibold text-slate-500">Select cards to show on dashboard.</p>
                        </div>
                        <div className="p-2 max-h-[300px] overflow-y-auto">
                          {WIDGET_DEFINITIONS.map(widget => (
                            <div
                              key={widget.key}
                              onClick={() => toggleWidget(widget.key)}
                              className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors"
                            >
                              <span className="text-xs font-bold text-slate-700">{widget.label}</span>
                              {visibleWidgets[widget.key] ? (
                                <ToggleRight size={20} className="text-orange-500" />
                              ) : (
                                <ToggleLeft size={20} className="text-slate-300" />
                              )}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  onClick={() => {
                    if (filteredTransactions.length === 0) {
                      showToast('No transactions to download based on current filters.', 'error');
                      return;
                    }
                    exportStatementCSV(filteredTransactions);
                    showToast('Statement downloaded successfully!', 'success');
                  }}
                  className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold shadow-md hover:bg-slate-800 transition-colors"
                >
                  <Download size={16} /><span>Statement</span>
                </button>

                {/* Add Expense Button (Desktop) */}
                <button
                  onClick={() => setIsAddExpenseModalOpen(true)}
                  className="hidden md:flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-orange-500/30 hover:bg-orange-500 hover:shadow-orange-500/40 transition-all active:scale-95"
                >
                  <Plus size={18} strokeWidth={3} />
                  <span>Add Expense</span>
                </button>
              </div>
            </div>

            {/* DETAILED SUMMARY CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 auto-rows-fr">
              {visibleWidgets.inflow && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl"><ArrowDownRight size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Total completed income (Rent, Deposits, Fines)" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Total Income</div>
                    <div className="text-2xl font-black text-slate-900">{formatINR(stats.inflow)}</div>
                    <div className="mt-2 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md inline-block">+ {formatINR(stats.pendingIn)} Pending</div>
                  </div>
                </div>
              )}

              {visibleWidgets.outflow && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-rose-100 text-rose-600 rounded-xl"><ArrowUpRight size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Total completed expenses (Petty Cash, Refunds, Maintenance)" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Total Expense</div>
                    <div className="text-2xl font-black text-slate-900">{formatINR(stats.outflow)}</div>
                    <div className="mt-2 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-md inline-block">+ {formatINR(stats.pendingOut)} Pending</div>
                  </div>
                </div>
              )}

              {visibleWidgets.net && (
                <div className="bg-orange-600 p-5 rounded-3xl shadow-lg shadow-orange-500/20 relative overflow-hidden flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-white/20 text-white rounded-xl"><IndianRupee size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-orange-200 cursor-help" title="Total Balance (Total Income - Total Expense)" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-orange-100 uppercase tracking-wide mb-1">Total Balance</div>
                    <div className="text-2xl font-black text-white">{formatINR(stats.net)}</div>
                    <div className="mt-2 text-[10px] font-bold text-orange-100 bg-black/10 px-2 py-1 rounded-md inline-block">Realized Cash</div>
                  </div>
                </div>
              )}

              {visibleWidgets.pending && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-amber-100 text-amber-600 rounded-xl"><Clock size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Total money caught in pending transactions" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Pending (Baaki Hai)</div>
                    <div className="text-2xl font-black text-slate-900">{formatINR(stats.pendingIn + stats.pendingOut)}</div>
                    <div className="mt-2 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-md inline-block">Needs Review</div>
                  </div>
                </div>
              )}

              {visibleWidgets.penalty && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full animate-in zoom-in duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-purple-100 text-purple-600 rounded-xl"><AlertTriangle size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Income generated from late fees and rule violations." />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Penalties Collected</div>
                    <div className="text-2xl font-black text-slate-900">{formatINR(stats.penaltyTotal)}</div>
                    <div className="mt-2 text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-md inline-block">Extra Revenue</div>
                  </div>
                </div>
              )}

              {visibleWidgets.maintenance && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full animate-in zoom-in duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><Wrench size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Money spent exclusively on repairs and maintenance." />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Maintenance Spent</div>
                    <div className="text-2xl font-black text-slate-900">{formatINR(stats.maintenanceTotal)}</div>
                    <div className="mt-2 text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md inline-block">Property Upkeep</div>
                  </div>
                </div>
              )}

              {visibleWidgets.topExpense && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full animate-in zoom-in duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl"><Trophy size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="The category consuming the most funds this period." />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 inline-block mb-1">{stats.topCatName}</div>
                    <div className="text-xl font-black text-slate-900">{formatINR(stats.topCatAmount)}</div>
                    <div className="mt-2 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md inline-block">Highest Cost Driver</div>
                  </div>
                </div>
              )}

              {/* --- NEW SMART WIDGETS --- */}
              {visibleWidgets.health && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full animate-in zoom-in duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-orange-100 text-orange-600 rounded-xl"><Activity size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Computed from collection rate, pending volume and net balance." />
                  </div>
                  <div className="flex items-center gap-4">
                    <div
                      className="w-14 h-14 rounded-full shrink-0 relative"
                      style={{ background: `conic-gradient(#f97316 ${healthScore * 3.6}deg, #e2e8f0 0deg)` }}
                    >
                      <div className="absolute inset-0 m-[5px] bg-white rounded-full flex items-center justify-center">
                        <span className="text-sm font-black text-slate-900 relative z-10">{healthScore}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Ledger Health</div>
                      <div className="text-[10px] font-bold text-slate-500 leading-snug">
                        {healthScore >= 80 ? 'Healthy cash flow' : healthScore >= 50 ? 'Needs some attention' : 'At risk — review now'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {visibleWidgets.collection && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full animate-in zoom-in duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl"><Percent size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Realised income vs total expected income in this view." />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Collection Rate</div>
                    <div className="text-2xl font-black text-slate-900">{collectionRate.toFixed(1)}%</div>
                    <div className="mt-2 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md inline-block">of expected income</div>
                  </div>
                </div>
              )}

              {visibleWidgets.avgDaily && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full animate-in zoom-in duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-cyan-100 text-cyan-600 rounded-xl"><Zap size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Average realised outflow per active day in this view." />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Avg Daily Spend</div>
                    <div className="text-2xl font-black text-slate-900">{formatINR(avgDailySpend)}</div>
                    <div className="mt-2 text-[10px] font-bold text-cyan-600 bg-cyan-50 px-2 py-1 rounded-md inline-block">burn rate</div>
                  </div>
                </div>
              )}

              {visibleWidgets.largestTx && (
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col justify-between h-full animate-in zoom-in duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2 bg-violet-100 text-violet-600 rounded-xl"><Sparkles size={20} strokeWidth={3} /></div>
                    <Info size={16} className="text-slate-400 cursor-help" title="Largest single transaction in the current view." />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 inline-block mb-1">
                      {stats.largestTx ? stats.largestTx.category : '—'}
                    </div>
                    <div className="text-xl font-black text-slate-900">{stats.largestTx ? formatINR(stats.largestTx.amount) : '—'}</div>
                    <div className="mt-2 text-[10px] font-bold text-violet-600 bg-violet-50 px-2 py-1 rounded-md inline-block">
                      {stats.largestTx ? (stats.largestTx.type === 'income' ? 'Largest Income' : 'Largest Expense') : 'No records'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SMART INSIGHTS STRIP */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="text-orange-500 w-4.5 h-4.5" size={18} strokeWidth={2.5} />
                <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Smart Insights</h2>
                <span className="text-[10px] font-bold text-slate-400">auto-detected from current view</span>
              </div>
              <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
                {insights.map((ins, idx) => {
                  const meta = INSIGHT_META[ins.type] || INSIGHT_META.info;
                  const Icon = meta.icon;
                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.07 }}
                      className="min-w-[260px] sm:min-w-[300px] max-w-[320px] flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-start gap-3 hover:border-orange-200 transition-colors"
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.chip}`}>
                        <Icon size={17} strokeWidth={2.5} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-800">{ins.title}</span>
                          <span className="text-xs font-black text-slate-400 shrink-0">{ins.value}</span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-500 leading-snug mt-1 line-clamp-2">{ins.text}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* CHARTS ROW */}
            <div className="grid lg:grid-cols-2 gap-4">
              <CashFlowTrendChart transactions={transactions} hostelFilter={selectedHostelName === 'All Hostels' ? 'all' : selectedHostelName} />
              <CategoryBreakdownChart transactions={filteredTransactions} />
            </div>

            {/* ADVANCED FILTERS & SEARCH */}
            <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              {/* Quick date presets */}
              <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0">Quick:</span>
                {filters.DATE_PRESETS.map(p => (
                  <button
                    key={p.id}
                    onClick={() => filters.applyPreset(p.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                      !filters.overridePreset && filters.activePreset === p.id
                        ? 'bg-orange-600 text-white shadow-md shadow-orange-500/25'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500" />
                  <input
                    type="text"
                    placeholder="Smart Search: description, category, 'upi', '>500', '20-2500', 'jan', '2025-01', 'pending'..."
                    value={filters.searchQuery}
                    onChange={(e) => filters.setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-shadow"
                  />
                  {filters.searchQuery && (
                    <button
                      onClick={() => filters.setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-1 text-[10px] font-black text-slate-400 hover:text-rose-500 bg-white rounded-lg border border-slate-200 transition-colors"
                    >
                      CLEAR
                    </button>
                  )}
                  {/* Search syntax hints */}
                  {!filters.searchQuery && (
                    <div className="absolute left-11 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none hidden sm:flex">
                      {SMART_SEARCH_HINTS.slice(0, 4).map(h => (
                        <span key={h} className="text-[10px] font-bold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md">{h}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 overflow-x-auto hide-scrollbar">
                  <select value={filters.monthFilter} onChange={(e) => filters.setMonthFilter(e.target.value)} className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-700 cursor-pointer min-w-[140px]">
                    {filters.recentMonths.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                  <select value={filters.selectedHostel} onChange={(e) => filters.setSelectedHostel(e.target.value)} className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-700 cursor-pointer min-w-[160px]">
                    {availableHostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
                <div className="flex gap-2">
                  {[{ id: 'all', label: 'All Tx' }, { id: 'income', label: 'Income Only' }, { id: 'expense', label: 'Expense Only' }].map(tab => (
                    <button key={tab.id} onClick={() => filters.setTxTypeFilter(tab.id)} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${filters.txTypeFilter === tab.id ? 'bg-orange-100 text-orange-700' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                  <select value={filters.statusFilter} onChange={(e) => filters.setStatusFilter(e.target.value)} className="w-full sm:w-auto px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all">
                    <option value="all">Any Status</option>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>

                  <select value={filters.sortBy} onChange={(e) => filters.setSortBy(e.target.value)} className="w-full sm:w-auto px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all">
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="amount_high">Highest Amount</option>
                    <option value="amount_low">Lowest Amount</option>
                  </select>

                  <button
                    onClick={() => filters.setIsAdvancedFiltersOpen(!filters.isAdvancedFiltersOpen)}
                    className={`flex w-full sm:w-auto items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border outline-none ${filters.isAdvancedFiltersOpen ? 'bg-orange-50 border-orange-200 text-orange-600 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'}`}
                  >
                    <Filter size={14} />
                    <span>Filter</span>
                  </button>

                  <div className="flex w-full sm:w-auto bg-slate-50 p-1 rounded-xl border border-slate-200">
                    <button onClick={() => filters.setViewMode('list')} className={`flex-1 sm:flex-none flex justify-center items-center p-1.5 rounded-lg transition-all ${filters.viewMode === 'list' ? 'bg-white shadow text-slate-900' : 'text-slate-400'}`}><List size={16} /></button>
                    <button onClick={() => filters.setViewMode('grid')} className={`flex-1 sm:flex-none flex justify-center items-center p-1.5 rounded-lg transition-all ${filters.viewMode === 'grid' ? 'bg-white shadow text-slate-900' : 'text-slate-400'}`}><LayoutGrid size={16} /></button>
                  </div>
                </div>
              </div>

              {/* EXPANDABLE ADVANCED FILTERS PANEL */}
              <AnimatePresence>
                {filters.isAdvancedFiltersOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 sm:p-5 mt-4 flex flex-col gap-5">

                      {/* Row 1: Date Range and Category */}
                      <div className="flex flex-col md:flex-row gap-5">

                        {/* Date Range */}
                        <div className="flex flex-col gap-1.5 flex-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider pl-1">Date Range</label>
                          <div className="flex flex-col sm:flex-row items-center gap-2">
                            <input
                              type="date"
                              value={filters.dateFrom}
                              onChange={(e) => filters.setDateFrom(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all shadow-sm"
                            />
                            <ArrowDown size={14} className="text-slate-300 shrink-0 sm:hidden" />
                            <ArrowRight size={14} className="text-slate-300 shrink-0 hidden sm:block" />
                            <input
                              type="date"
                              value={filters.dateTo}
                              onChange={(e) => filters.setDateTo(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all shadow-sm"
                            />
                          </div>
                        </div>

                        {/* Category Filter */}
                        <div className="flex flex-col gap-1.5 flex-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider pl-1">Category</label>
                          <select
                            value={filters.categoryFilter}
                            onChange={(e) => filters.setCategoryFilter(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all cursor-pointer shadow-sm"
                          >
                            <option value="all">All Categories</option>
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                      </div>

                      {/* Row 2: Amount Range & Action Area */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider pl-1">Amount Range (₹)</label>
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <div className="flex items-center gap-2 w-full sm:w-2/3 md:w-1/2">
                            <div className="relative flex-1">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                              <input
                                type="number"
                                placeholder="Min"
                                value={filters.minAmount}
                                onChange={(e) => filters.setMinAmount(e.target.value)}
                                className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all shadow-sm"
                              />
                            </div>
                            <ArrowRight size={14} className="text-slate-300 shrink-0" />
                            <div className="relative flex-1">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                              <input
                                type="number"
                                placeholder="Max"
                                value={filters.maxAmount}
                                onChange={(e) => filters.setMaxAmount(e.target.value)}
                                className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all shadow-sm"
                              />
                            </div>
                          </div>

                          <div className="w-full sm:w-auto sm:ml-auto">
                            <button
                              onClick={() => {
                                filters.setDateFrom(''); filters.setDateTo(''); filters.setCategoryFilter('all');
                                filters.setMinAmount(''); filters.setMaxAmount(''); filters.applyPreset('all');
                              }}
                              className="w-full sm:w-auto flex items-center justify-center h-10 px-6 rounded-xl bg-white text-xs font-bold text-rose-500 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-all shadow-sm"
                            >
                              Clear All
                            </button>
                          </div>
                        </div>
                      </div>

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* TRANSACTIONS LIST */}
            <div>
              {isLoading ? (
                <div className="p-12 text-center rounded-3xl border-2 border-dashed border-slate-200 bg-white">
                  <div className="animate-spin w-8 h-8 mx-auto border-4 border-orange-500 border-t-transparent rounded-full mb-3" />
                  <h3 className="text-base font-black text-slate-800">Loading Transactions...</h3>
                </div>
              ) : filteredTransactions.length === 0 ? (
                <div className="p-12 text-center rounded-3xl border-2 border-dashed border-slate-200 bg-white">
                  <FileText className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                  <h3 className="text-base font-black text-slate-800">No Records Found</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1">Adjust your filters or try a different smart search.</p>
                </div>
              ) : (
                <>
                  <div className={filters.viewMode === 'list' ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'}>
                    {paginatedTransactions.map((tx) => {
                      const isIncome = tx.type === 'income';
                      const balance = runningBalances.get(tx.id ?? tx.transaction_id);
                      if (filters.viewMode === 'list') {
                        return (
                          <div key={tx.id} className="group flex flex-col p-4 bg-white rounded-3xl border border-slate-100 hover:border-orange-500/40 hover:shadow-md transition-all">

                            {/* ===================== MOBILE LAYOUT (xs to sm) ===================== */}
                            <div className="flex sm:hidden flex-col gap-2">
                              <div className="flex items-center justify-between w-full mb-1">
                                <div className="flex-1 flex justify-start">
                                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border-2 transition-colors ${isIncome ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600'}`}>
                                    {isIncome ? <ArrowDownRight strokeWidth={3} className="w-3.5 h-3.5" /> : <ArrowUpRight strokeWidth={3} className="w-3.5 h-3.5" />}
                                  </div>
                                </div>
                                <div className="flex-shrink-0 flex items-center gap-2">
                                  <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">{tx.category}</span>
                                  <div className="flex items-center gap-1 text-[9px] font-semibold text-slate-400 border-l border-slate-300 pl-2">
                                    <Calendar size={12} />
                                    {new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                  </div>
                                </div>
                                <div className="flex-1 flex items-center justify-end gap-1 shrink-0">
                                  {tx.isManual && (
                                    <button className="flex items-center gap-1 px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 text-[10px] font-bold rounded-lg transition-colors border border-slate-200/60">
                                      <History size={14} />
                                    </button>
                                  )}
                                  <button onClick={() => setSelectedTransaction(tx)} className="p-1 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors border border-slate-200/60">
                                    <MoreVertical size={16} />
                                  </button>
                                </div>
                              </div>
                              <h3 className="text-sm font-black text-slate-900 leading-tight line-clamp-2">{tx.description}</h3>
                              <div className="text-[10px] font-semibold text-slate-500">{tx.hostel}</div>
                              <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-1">
                                <StatusBadge status={tx.status} />
                                <div className="text-right">
                                  <div className={`text-xl font-black ${isIncome ? 'text-emerald-600' : 'text-slate-900'}`}>{isIncome ? '+' : '-'}{formatINR(tx.amount)}</div>
                                  {balance != null && <div className="text-[9px] font-bold text-slate-400">Bal: {formatINR(balance)}</div>}
                                </div>
                              </div>
                            </div>

                            {/* ===================== DESKTOP LAYOUT (sm and up) ===================== */}
                            <div className="hidden sm:flex flex-row items-center justify-between gap-4">
                              <div className="flex items-start gap-4 flex-1 min-w-0">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border-2 transition-colors ${isIncome ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600'}`}>
                                  {isIncome ? <ArrowDownRight strokeWidth={3} size={20} /> : <ArrowUpRight strokeWidth={3} size={20} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">{tx.category}</span>
                                    <span className="text-[10px] font-bold text-slate-400 border-l border-slate-300 pl-2">{tx.hostel}</span>
                                  </div>
                                  <h3 className="text-sm font-black text-slate-900 leading-tight truncate">{tx.description}</h3>
                                  <div className="flex items-center gap-3 mt-1.5 text-[11px] font-semibold text-slate-500">
                                    <div className="flex items-center gap-1"><Calendar size={12} />{new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                                    <div>TxID: {tx.transaction_id || tx.id}</div>
                                    <div className="uppercase">Method: {tx.method}</div>
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-2 shrink-0">
                                <div className="flex items-center gap-4">
                                  <StatusBadge status={tx.status} />
                                  <div className={`text-xl font-black ${isIncome ? 'text-emerald-600' : 'text-slate-900'}`}>
                                    {isIncome ? '+' : '-'}{formatINR(tx.amount)}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {balance != null && (
                                    <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${balance < 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-600'}`}>
                                      Bal: {formatINR(balance)}
                                    </span>
                                  )}
                                  {tx.isManual && (
                                    <button className="flex items-center gap-1 px-3 py-1 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 text-xs font-bold rounded-lg transition-colors border border-slate-200/60">
                                      <History size={14} />
                                      <span>History</span>
                                    </button>
                                  )}
                                  <button onClick={() => setSelectedTransaction(tx)} className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors border border-slate-200/60">
                                    <MoreVertical size={18} />
                                  </button>
                                </div>
                              </div>
                            </div>

                          </div>
                        );
                      }
                      return (
                        <div key={tx.id} className="relative group flex flex-col p-5 bg-white rounded-3xl border border-slate-100 hover:border-orange-500/40 hover:shadow-md transition-all">
                          <div className="absolute top-4 right-4 flex items-center gap-1">
                            {tx.isManual && (
                              <button className="flex items-center gap-1 px-2 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 text-[10px] font-bold rounded-lg transition-colors border border-slate-200/60">
                                <History size={14} />
                              </button>
                            )}
                            <button onClick={() => setSelectedTransaction(tx)} className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors border border-slate-200/60">
                              <ChevronRight size={18} />
                            </button>
                          </div>

                          <div className="flex items-start justify-between mb-4 pr-16">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border-2 transition-colors ${isIncome ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600'}`}>
                              {isIncome ? <ArrowDownRight strokeWidth={2.5} size={18} /> : <ArrowUpRight strokeWidth={2.5} size={18} />}
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 inline-block mb-2">{tx.category}</div>
                            <h3 className="text-sm font-black text-slate-900 leading-tight line-clamp-2 mb-1">{tx.description}</h3>
                            <div className="text-[10px] sm:text-xs font-semibold text-slate-500 truncate">{tx.hostel}</div>
                          </div>
                          <div className="border-t border-slate-100 mt-4 pt-4 flex items-center justify-between">
                            <StatusBadge status={tx.status} />
                            <div className="text-right">
                              <div className={`text-xl font-black ${isIncome ? 'text-emerald-600' : 'text-slate-900'}`}>{isIncome ? '+' : '-'}{formatINR(tx.amount)}</div>
                              {balance != null && <div className="text-[9px] font-bold text-slate-400">Bal: {formatINR(balance)}</div>}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* PAGINATION CONTROLS */}
                  {filteredTransactions.length > 0 && (
                    <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 sm:px-6 rounded-3xl border border-slate-200 shadow-sm">
                      <div className="text-xs font-semibold text-slate-500">
                        Showing <span className="font-bold text-slate-900">{((currentPage - 1) * ITEMS_PER_PAGE) + 1}</span> to <span className="font-bold text-slate-900">{Math.min(currentPage * ITEMS_PER_PAGE, filteredTransactions.length)}</span> of <span className="font-bold text-slate-900">{filteredTransactions.length}</span> transactions
                      </div>

                      {totalPages > 1 && (
                        <div className="flex items-center gap-1.5 flex-wrap justify-center">
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentPage(prev => Math.max(prev - 1, 1));
                              window.scrollTo({ top: 400, behavior: 'smooth' });
                            }}
                            disabled={currentPage === 1}
                            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <ChevronLeft size={16} />
                            <span className="hidden sm:inline">Previous</span>
                          </button>

                          {Array.from({ length: totalPages }, (_, i) => i + 1)
                            .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
                            .map((page, idx, arr) => {
                              const showEllipsis = idx > 0 && page - arr[idx - 1] > 1;
                              return (
                                <React.Fragment key={page}>
                                  {showEllipsis && <span className="px-1 text-slate-400 font-bold text-xs">...</span>}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCurrentPage(page);
                                      window.scrollTo({ top: 400, behavior: 'smooth' });
                                    }}
                                    className={`w-9 h-9 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                      currentPage === page
                                        ? 'bg-orange-600 text-white shadow-md shadow-orange-500/20'
                                        : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    {page}
                                  </button>
                                </React.Fragment>
                              );
                            })}

                          <button
                            type="button"
                            onClick={() => {
                              setCurrentPage(prev => Math.min(prev + 1, totalPages));
                              window.scrollTo({ top: 400, behavior: 'smooth' });
                            }}
                            disabled={currentPage === totalPages}
                            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <span className="hidden sm:inline">Next</span>
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

          </div>
        </main>
      </div>

      {/* Add Expense FAB (Mobile/Tablet) */}
      <div className="md:hidden fixed bottom-16 right-6 z-50">
        <div className="relative">
          <span className="absolute inset-2 rounded-full bg-orange-500 opacity-75 animate-ping" style={{ animationDuration: '2.5s' }}></span>

          <button
            onClick={() => setIsAddExpenseModalOpen(true)}
            className="relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 bg-orange-600 text-white rounded-full shadow-[0_0_20px_rgba(234,88,12,0.6)] hover:scale-105 active:scale-95 transition-all duration-300 group"
          >
            <Plus size={28} strokeWidth={3} className="group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </div>
      </div>

      <AddTransactionModal
        isOpen={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        onSave={onSaveTransaction}
        isSubmitting={isSubmitting}
        availableHostels={availableHostels}
      />

      <TransactionDetailsModal
        isOpen={!!selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
        transaction={selectedTransaction}
      />

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'info' })}
      />
    </div>
  );
}