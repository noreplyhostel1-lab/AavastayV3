import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, Wallet, Users, AlertCircle, ArrowUpRight, CheckCircle2, AlertTriangle, Plus, QrCode, X, Clock, CalendarDays, DoorOpen, MessageSquare, Phone, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

import QRScannerModal from '../../admin/components/QRScannerModal';
import PenaltyModal from '../components/PenaltyModal';
import AddEnquiryModal from '../../../components/AddEnquiryModal';
import Toast from '../../admin/components/Toast';

import { useWardenDashboard } from '../hooks/useWardenDashboard';
import { verifyWardenQRToken, undoWardenPenalty } from '../services/wardenDashboardService';
import { generateEnquiryWhatsAppUrl, parseScannedQRToken } from '../utils/wardenDashboardUtils';

export default function WardenDashboard() {
    const navigate = useNavigate();

    const {
        wardenData,
        assignedHostels,
        authLoading,
        loadingStats,
        dashData,
        recentPenalties,
        setRecentPenalties,
        loadingPenalties,
        todayFollowups,
        isFollowupsCollapsed,
        toggleFollowupsCollapsed,
        debouncedRefetch,
        fetchRecentPenalties,
    } = useWardenDashboard();

    // Speed Dial / Scanner / Modal States
    const [isFabOpen, setIsFabOpen] = useState(false);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [isPenaltyModalOpen, setIsPenaltyModalOpen] = useState(false);
    const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Handle QR Code Verification
    const handleDashboardQRScan = async (scannedData) => {
        setIsScannerOpen(false);
        if (!scannedData) return;

        setToast({ show: true, message: 'Verifying scanned pass...', type: 'success' });
        try {
            const finalToken = parseScannedQRToken(scannedData);
            const result = await verifyWardenQRToken(finalToken);
            setToast({ show: true, message: result.message, type: 'success' });
        } catch (err) {
            setToast({ show: true, message: err.message || 'QR Scan Failed', type: 'error' });
        }
    };

    // Handle Undo Penalty Action
    const handleUndoPenalty = async (penaltyId) => {
        if (window.confirm('Are you sure you want to undo this penalty?')) {
            try {
                await undoWardenPenalty(penaltyId);
                setToast({ show: true, message: 'Penalty undone successfully', type: 'success' });
                setRecentPenalties(prev => prev.filter(p => p.id !== penaltyId));
            } catch (err) {
                setToast({ show: true, message: err.message || 'Failed to undo penalty', type: 'error' });
            }
        }
    };

    // Auth Loading State
    if (authLoading) {
        return (
            <div className="p-8 max-w-7xl mx-auto flex items-center justify-center min-h-[50vh]">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-slate-500 dark:text-zinc-400 font-semibold text-sm">Loading Warden Command Center...</p>
                </div>
            </div>
        );
    }

    const occupancyPercent = dashData.totalStudents > 0 ? Math.round((dashData.totalStudents - dashData.activeLeaves) / dashData.totalStudents * 100) : 0;

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
            {/* Today's Enquiry Follow-ups Section (Collapsible & Mobile Optimized) */}
            {Array.isArray(todayFollowups) && todayFollowups.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-[#27272a] p-3.5 sm:p-6 shadow-sm relative overflow-hidden transition-all"
                >
                    <div className="flex items-center justify-between gap-2">
                        <div
                            onClick={toggleFollowupsCollapsed}
                            className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1 select-none"
                        >
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                    <h2 className="text-sm sm:text-lg font-black text-slate-900 dark:text-zinc-100 tracking-tight truncate">
                                        Today's Enquiry Follow-ups
                                    </h2>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-extrabold text-[9px] sm:text-[10px] uppercase tracking-wider border border-amber-200 dark:border-amber-800 shrink-0">
                                        {todayFollowups.length} Due
                                    </span>
                                </div>
                                <p className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-0.5 truncate hidden sm:block">
                                    Prospective leads requiring follow-up call or WhatsApp today
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                onClick={() => navigate('/warden/enquiries')}
                                className="px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-950/70 font-bold text-[11px] sm:text-xs border border-orange-200/60 dark:border-orange-900/60 transition-all flex items-center gap-1 cursor-pointer"
                            >
                                <span className="hidden sm:inline">View All</span> Enquiries <ArrowUpRight size={13} />
                            </button>

                            <button
                                onClick={toggleFollowupsCollapsed}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                title={isFollowupsCollapsed ? "Expand Section" : "Collapse Section"}
                            >
                                {isFollowupsCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                            </button>
                        </div>
                    </div>

                    <AnimatePresence>
                        {!isFollowupsCollapsed && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2 }}
                                className="mt-3.5 sm:mt-5 pt-3.5 sm:pt-5 border-t border-slate-100 dark:border-[#27272a] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 overflow-hidden"
                            >
                                {todayFollowups.slice(0, 6).map((lead) => (
                                    <div
                                        key={lead.id}
                                        className="bg-slate-50/70 dark:bg-[#18181b]/50 hover:bg-white dark:hover:bg-[#18181b] rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-[#27272a] p-3 sm:p-4 flex flex-col justify-between gap-2.5 hover:border-orange-500 dark:hover:border-orange-500 transition-colors shadow-2xs group"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-2">
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="text-xs sm:text-base font-extrabold sm:font-black text-slate-900 dark:text-zinc-100 truncate group-hover:text-orange-500 transition-colors">
                                                        {lead.name}
                                                    </h3>
                                                    <p className="text-[10px] sm:text-xs font-bold font-mono text-slate-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
                                                        <Phone size={11} className="text-slate-400 dark:text-zinc-500 shrink-0" /> {lead.mobile}
                                                    </p>
                                                </div>
                                                <span className={`px-2 py-0.5 text-[8px] sm:text-[10px] font-black uppercase tracking-wider rounded-md sm:rounded-lg shrink-0 ${
                                                    lead.is_overdue
                                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                                                }`}>
                                                    {lead.is_overdue ? 'Overdue' : 'Due Today'}
                                                </span>
                                            </div>

                                            <div className="space-y-1 mb-2 text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-zinc-400">
                                                <div className="flex items-center gap-1.5 truncate">
                                                    <Building2 size={12} className="text-slate-400 dark:text-zinc-500 shrink-0" /> {lead.hostel_name}
                                                </div>
                                                <div className="flex items-center gap-1.5 truncate">
                                                    <span className="text-slate-400 dark:text-zinc-500 font-bold">Source:</span> {lead.source || 'Walk-in'}
                                                </div>
                                            </div>

                                            {lead.notes && (
                                                <div className="p-2 sm:p-2.5 bg-white dark:bg-[#121215] rounded-lg sm:rounded-xl border border-slate-200/60 dark:border-[#27272a]">
                                                    <p className="text-[10px] sm:text-xs font-medium text-slate-600 dark:text-zinc-300 italic line-clamp-1">
                                                        "{lead.notes}"
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                        <div className="pt-2 border-t border-slate-200/60 dark:border-[#27272a] flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-extrabold text-slate-500 dark:text-zinc-400">
                                                {lead.budget ? `₹${lead.budget}` : ''}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <a
                                                    href={`tel:${lead.mobile}`}
                                                    className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500 hover:text-white font-bold text-[10px] sm:text-xs border border-orange-200 dark:border-orange-900/60 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                                    title="Call Lead"
                                                >
                                                    <Phone size={11} /> Call
                                                </a>
                                                <a
                                                    href={generateEnquiryWhatsAppUrl(lead, wardenData?.full_name)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white font-bold text-[10px] sm:text-xs border border-emerald-200 dark:border-emerald-900/60 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                                    title="Send Follow-up WhatsApp Message"
                                                >
                                                    <MessageSquare size={11} /> WhatsApp
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            )}

            {/* Premium Hero Section */}
            <div className="bg-white dark:bg-[#121215] rounded-3xl p-4 sm:p-10 border-2 border-slate-200 dark:border-[#27272a] shadow-sm relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-orange-500/10 dark:bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-slate-500/5 dark:bg-slate-500/10 rounded-full blur-3xl pointer-events-none"></div>

                <div className="relative z-10 space-y-4 sm:space-y-5">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-bold text-[10px] sm:text-xs uppercase tracking-wider border border-orange-200 dark:border-orange-900/60">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-600"></span>
                            </span>
                            Active Duty
                        </div>
                        <div className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 font-bold text-[10px] sm:text-xs uppercase tracking-wider border border-slate-200 dark:border-[#27272a]">
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                        </div>
                    </div>

                    <h1 className="text-3xl sm:text-5xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight leading-tight">
                        Warden <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-orange-400">Command Center</span>
                    </h1>

                    <p className="text-slate-500 dark:text-zinc-400 font-semibold max-w-xl text-xs sm:text-base leading-relaxed">
                        Welcome back, <span className="text-slate-700 dark:text-zinc-200 font-bold">{wardenData?.full_name || 'Warden'}</span>. All operational systems are online for your assigned properties.
                    </p>

                    <div className="space-y-2 relative z-20">
                        <span className="text-[10px] sm:text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest block">Assigned Locations ({assignedHostels.length})</span>
                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                            {assignedHostels.length > 0 ? (
                                assignedHostels.map((hostel) => (
                                    <div
                                        key={hostel.id}
                                        onClick={() => navigate(`/warden/hostel/${hostel.id}`)}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-[#18181b] text-slate-700 dark:text-zinc-300 font-bold text-[11px] sm:text-xs border border-slate-200 dark:border-[#27272a] hover:border-orange-500 dark:hover:border-orange-500 hover:bg-orange-50/30 dark:hover:bg-orange-950/10 cursor-pointer transition-all duration-200 active:scale-95"
                                    >
                                        <Building2 className="w-3.5 h-3.5 text-orange-500" />
                                        {hostel.name}
                                    </div>
                                ))
                            ) : (
                                <span className="text-xs sm:text-sm font-semibold text-slate-400 dark:text-zinc-500">No properties assigned</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="relative z-10 w-full lg:w-auto flex flex-col gap-3 sm:gap-4">
                    <div className="bg-slate-50 dark:bg-[#18181b]/50 p-4 sm:p-5 rounded-2xl border border-slate-200/50 dark:border-[#27272a] flex flex-col gap-3 sm:gap-4">
                        <div className="flex items-center justify-between gap-4 sm:gap-12">
                            <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-zinc-400">Total Students</span>
                            <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-zinc-100">
                                {loadingStats ? '—' : dashData.totalStudents}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 sm:gap-12">
                            <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-zinc-400">Currently On Leave</span>
                            <span className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400">
                                {loadingStats ? '—' : dashData.activeLeaves}
                            </span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-[#27272a] h-1.5 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-1.5 rounded-full transition-all duration-700" style={{ width: `${occupancyPercent}%` }}></div>
                        </div>
                    </div>

                    <div
                        onClick={() => navigate('/warden/overdue')}
                        className="bg-rose-50 dark:bg-rose-950/20 p-4 sm:p-5 rounded-2xl border border-rose-200 dark:border-rose-900/50 flex items-center justify-between gap-4 sm:gap-8 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-950/30 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-rose-200 dark:bg-rose-900/60 flex items-center justify-center shrink-0">
                                <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-rose-600 dark:text-rose-400" />
                            </div>
                            <div>
                                <h3 className="text-rose-700 dark:text-rose-400 font-bold text-xs sm:text-sm">Overdue Students</h3>
                                <p className="text-rose-600/80 dark:text-rose-500/80 text-[10px] sm:text-xs font-semibold">Pending dues follow-up</p>
                            </div>
                        </div>
                        <span className="text-2xl sm:text-3xl font-black text-rose-700 dark:text-rose-400">
                            {loadingStats ? '—' : dashData.overdueStudentCount}
                        </span>
                    </div>
                </div>
            </div>

            {/* 6 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                <div
                    onClick={() => navigate('/warden/leaves')}
                    className="bg-white dark:bg-[#121215] p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Leave Management</span>
                        <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <CalendarDays className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-slate-900 dark:text-zinc-100">
                                {loadingStats ? '—' : dashData.pendingLeaves}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-1">Pending Approvals</p>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold text-slate-700 dark:text-zinc-300">
                                {loadingStats ? '—' : dashData.activeLeaves}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Active Leaves</p>
                        </div>
                    </div>
                </div>

                <div
                    onClick={() => navigate('/warden/visitor-passes')}
                    className="bg-white dark:bg-[#121215] p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Visitor Passes</span>
                        <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <Users className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-slate-900 dark:text-zinc-100">
                                {loadingStats ? '—' : dashData.pendingVisitors}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-1">Pending Approval</p>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold text-slate-700 dark:text-zinc-300">
                                {loadingStats ? '—' : dashData.todayVisitors}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Expected Today</p>
                        </div>
                    </div>
                </div>

                <div
                    onClick={() => navigate('/warden/overdue')}
                    className="bg-rose-50 dark:bg-rose-950/20 p-5 sm:p-6 rounded-2xl border-2 border-rose-200 dark:border-rose-900/50 shadow-sm flex flex-col justify-between hover:border-rose-500 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Overdue Students</span>
                        <div className={`w-10 h-10 rounded-xl bg-rose-200 dark:bg-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-400 ${dashData.overdueStudentCount > 0 ? 'animate-pulse' : ''}`}>
                            <Clock className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-rose-700 dark:text-rose-400">
                                {loadingStats ? '—' : dashData.overdueStudentCount}
                            </p>
                            <p className="text-xs font-bold text-rose-600/80 dark:text-rose-500/80 mt-1 flex items-center gap-1">
                                {dashData.overdueStudentCount > 0 ? (
                                    <><AlertCircle className="w-3.5 h-3.5" /> Action required</>
                                ) : (
                                    <><CheckCircle2 className="w-3.5 h-3.5" /> All clear</>
                                )}
                            </p>
                        </div>
                        {dashData.totalOverdueDue > 0 && (
                            <div className="text-right">
                                <p className="text-lg font-bold text-rose-700 dark:text-rose-300">₹{dashData.totalOverdueDue.toLocaleString()}</p>
                                <p className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">Total Due</p>
                            </div>
                        )}
                    </div>
                </div>

                <div
                    onClick={() => navigate('/warden/pre-booking')}
                    className="bg-white dark:bg-[#121215] p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Prebooking Arrivals</span>
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                            <DoorOpen className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-slate-900 dark:text-zinc-100">
                                {loadingStats ? '—' : dashData.activePrebookings}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-1">Active Bookings</p>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold text-slate-700 dark:text-zinc-300">
                                {loadingStats ? '—' : dashData.arrivingThisWeek}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Arriving This Wk</p>
                        </div>
                    </div>
                </div>

                <div
                    onClick={() => navigate('/warden/complaints')}
                    className="bg-white dark:bg-[#121215] p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Active Tickets</span>
                        <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <MessageSquare className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <p className="text-3xl font-black text-slate-900 dark:text-zinc-100">
                            {loadingStats ? '—' : dashData.activeComplaints}
                        </p>
                        <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-1 flex items-center justify-between">
                            Open & In Progress
                            <span className="text-orange-600 dark:text-orange-400 font-bold">View All →</span>
                        </p>
                    </div>
                </div>

                <div
                    onClick={() => navigate('/warden/petty-cash')}
                    className="bg-white dark:bg-[#121215] p-5 sm:p-6 rounded-2xl border-2 border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col justify-between hover:border-orange-500/50 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Petty Cash Budget</span>
                        <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <Wallet className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <p className="text-3xl font-black text-slate-900 dark:text-zinc-100">
                                {loadingStats ? '—' : `₹${dashData.totalAllocated.toLocaleString()}`}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-1">Allocated</p>
                        </div>
                        <div className="text-right">
                            <p className="text-lg font-bold text-orange-600 dark:text-orange-400">
                                {loadingStats ? '—' : `₹${dashData.totalSpent.toLocaleString()}`}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Spent</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-w-0">
                <div className="bg-white dark:bg-[#121215] rounded-3xl p-4 sm:p-8 border-2 border-slate-200 dark:border-[#27272a] shadow-sm min-w-0 w-full overflow-hidden">
                    <h2 className="text-lg font-black text-slate-900 dark:text-zinc-100 mb-6">Student Overview</h2>
                    {loadingStats || dashData.attendanceData.length === 0 ? (
                        <div className="h-64 flex items-center justify-center">
                            {loadingStats ? (
                                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <p className="text-sm text-slate-400 dark:text-zinc-500 font-semibold">No student data available yet</p>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="h-64 w-full overflow-hidden">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={dashData.attendanceData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={90}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {dashData.attendanceData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex flex-wrap justify-center gap-4 mt-4">
                                {dashData.attendanceData.map(entry => (
                                    <div key={entry.name} className="flex items-center gap-2">
                                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></span>
                                        <span className="text-xs font-bold text-slate-600 dark:text-zinc-400">{entry.name} ({entry.value})</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                <div className="bg-white dark:bg-[#121215] rounded-3xl p-4 sm:p-8 border-2 border-slate-200 dark:border-[#27272a] shadow-sm min-w-0 w-full overflow-hidden">
                    <h2 className="text-lg font-black text-slate-900 dark:text-zinc-100 mb-6">Weekly Complaints Trend</h2>
                    {loadingStats ? (
                        <div className="h-64 flex items-center justify-center">
                            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dashData.complaintsTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
                                    <RechartsTooltip
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="new" name="New Tickets" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            {/* Recently Proposed Penalties */}
            <div className="bg-white dark:bg-[#121215] rounded-3xl p-4 sm:p-8 border-2 border-slate-200 dark:border-[#27272a] shadow-sm transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                    <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
                                Recent Penalties
                            </h2>
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-[10px] font-extrabold uppercase tracking-wider border border-rose-200 dark:border-rose-900/60 shrink-0">
                                Undo Window (15m)
                            </span>
                            {recentPenalties.length > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 text-xs font-bold font-mono">
                                    {recentPenalties.length} logged
                                </span>
                            )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            Disciplinary actions proposed in the last 24 hours. You can undo proposed penalties within 15 minutes.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate('/warden/penalties')}
                        className="self-start sm:self-auto text-xs font-bold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 flex items-center gap-1 hover:underline transition-all cursor-pointer"
                    >
                        <span>View all penalties</span>
                        <ArrowUpRight size={14} />
                    </button>
                </div>

                {loadingPenalties ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : recentPenalties.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-[#27272a] rounded-2xl">
                        <AlertTriangle className="w-12 h-12 text-slate-300 dark:text-zinc-700 mx-auto mb-3 opacity-60" />
                        <h3 className="text-base sm:text-lg font-bold text-slate-700 dark:text-zinc-300">No Recent Penalties</h3>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
                            You haven't proposed any penalties in the last 24 hours.
                        </p>
                    </div>
                ) : (
                    <motion.div 
                        initial="hidden"
                        animate="visible"
                        variants={{
                            hidden: { opacity: 0 },
                            visible: {
                                opacity: 1,
                                transition: { staggerChildren: 0.05 }
                            }
                        }}
                        className="flex flex-col divide-y divide-slate-200/80 dark:divide-[#27272a] rounded-2xl border border-slate-200 dark:border-[#27272a] overflow-hidden bg-slate-50/40 dark:bg-[#18181b]/30"
                    >
                        {recentPenalties.map((penalty, idx) => {
                            const createdAt = new Date(penalty.created_at);
                            const now = new Date();
                            const diffMinutes = (now - createdAt) / (1000 * 60);
                            const minutesLeft = Math.max(0, Math.ceil(15 - diffMinutes));
                            const canUndo = diffMinutes <= 15;

                            const studentName = penalty.tenant_name || penalty.tenant_stays?.tenant_name || penalty.name || 'Student';
                            const localId = penalty.local_tenant_id || penalty.tenant_stays?.local_tenant_id || penalty.local_id || 'ID N/A';
                            const roomNo = penalty.room_number || penalty.room_no || penalty.rooms?.room_number || 'N/A';
                            const initial = studentName.charAt(0).toUpperCase() || 'S';

                            return (
                                <motion.div
                                    key={penalty.id || idx}
                                    variants={{
                                        hidden: { opacity: 0, y: 10 },
                                        visible: { opacity: 1, y: 0, transition: { duration: 0.25 } }
                                    }}
                                    className="p-3.5 sm:p-4 hover:bg-white dark:hover:bg-[#18181b] transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 group"
                                >
                                    {/* Left: Avatar + Student Name + ID + Room + Reason */}
                                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-100 to-orange-100 dark:from-rose-950/60 dark:to-orange-950/60 border border-rose-200/80 dark:border-rose-900/60 flex items-center justify-center text-rose-700 dark:text-rose-400 font-black text-sm shrink-0 shadow-2xs">
                                            {initial}
                                        </div>
                                        
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h4 className="font-extrabold text-slate-900 dark:text-zinc-100 text-sm truncate leading-snug">
                                                    {studentName}
                                                </h4>
                                                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-mono text-[10px] font-bold border border-slate-200 dark:border-zinc-700 shrink-0">
                                                    {localId}
                                                </span>
                                                <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 shrink-0">
                                                    • Room {roomNo}
                                                </span>
                                                {penalty.hostel_name && (
                                                    <span className="hidden lg:inline-flex text-[10px] font-semibold text-slate-400 dark:text-zinc-500 truncate max-w-[150px]">
                                                        • {penalty.hostel_name}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 mt-1">
                                                <FileText size={13} className="text-slate-400 dark:text-zinc-500 shrink-0" />
                                                <span className="truncate max-w-md lg:max-w-xl font-medium">
                                                    {penalty.reason || 'No violation details specified'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Status + Time + Amount + Undo Action */}
                                    <div className="flex items-center justify-between md:justify-end gap-3 sm:gap-4 shrink-0 pl-13 md:pl-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-[#27272a]/60">
                                        <div className="flex items-center gap-2.5">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${
                                                penalty.status === 'proposed'
                                                    ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50'
                                                    : penalty.status === 'approved'
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50'
                                                    : penalty.status === 'rejected'
                                                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/50'
                                                    : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50'
                                            }`}>
                                                {penalty.status || 'PROPOSED'}
                                            </span>

                                            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 dark:text-zinc-500">
                                                <Clock size={12} />
                                                <span>
                                                    {createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="text-right min-w-[65px]">
                                            <span className="font-black text-base text-rose-600 dark:text-rose-400">
                                                ₹{Number(penalty.amount || 0).toLocaleString()}
                                            </span>
                                        </div>

                                        {canUndo && penalty.status === 'proposed' && (
                                            <button
                                                type="button"
                                                onClick={() => handleUndoPenalty(penalty.id)}
                                                className="py-1.5 px-3 bg-white dark:bg-zinc-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 hover:text-rose-600 dark:text-zinc-200 dark:hover:text-rose-400 border border-slate-200 dark:border-zinc-700 hover:border-rose-300 dark:hover:border-rose-900 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer shadow-2xs shrink-0 active:scale-95"
                                                title={`Undo within 15 minutes (${minutesLeft}m left)`}
                                            >
                                                <X size={13} className="text-rose-500" />
                                                <span className="hidden sm:inline">Undo ({minutesLeft}m)</span>
                                                <span className="sm:hidden">Undo</span>
                                            </button>
                                        )}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </motion.div>
                )}
            </div>

            {/* Speed Dial Floating Action Button */}
            <div className="fixed bottom-6 right-6 lg:bottom-10 lg:right-10 z-50 flex flex-col items-end gap-3">
                <AnimatePresence>
                    {isFabOpen && (
                        <>
                            <motion.button
                                initial={{ opacity: 0, y: 15, scale: 0.8 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 15, scale: 0.8 }}
                                transition={{ delay: 0.2, duration: 0.2 }}
                                onClick={() => { setIsFabOpen(false); setIsEnquiryModalOpen(true); }}
                                className="flex items-center gap-3 pr-2 group"
                            >
                                <span className="bg-white dark:bg-[#18181b] px-3 py-1.5 rounded-lg shadow-sm text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-200 border border-slate-100 dark:border-[#27272a] opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    Add Enquiry
                                </span>
                                <div className="w-12 h-12 bg-white dark:bg-[#18181b] rounded-full shadow-lg flex items-center justify-center text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:scale-105 transition-all border border-slate-100 dark:border-[#27272a]">
                                    <Plus size={20} />
                                </div>
                            </motion.button>

                            <motion.button
                                initial={{ opacity: 0, y: 15, scale: 0.8 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 15, scale: 0.8 }}
                                transition={{ delay: 0.1, duration: 0.2 }}
                                onClick={() => { setIsFabOpen(false); setIsPenaltyModalOpen(true); }}
                                className="flex items-center gap-3 pr-2 group"
                            >
                                <span className="bg-white dark:bg-[#18181b] px-3 py-1.5 rounded-lg shadow-sm text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-200 border border-slate-100 dark:border-[#27272a] opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    Add Penalty
                                </span>
                                <div className="w-12 h-12 bg-white dark:bg-[#18181b] rounded-full shadow-lg flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:scale-105 transition-all border border-slate-100 dark:border-[#27272a]">
                                    <AlertTriangle size={20} />
                                </div>
                            </motion.button>

                            <motion.button
                                initial={{ opacity: 0, y: 15, scale: 0.8 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 15, scale: 0.8 }}
                                transition={{ delay: 0, duration: 0.2 }}
                                onClick={() => { setIsFabOpen(false); setIsScannerOpen(true); }}
                                className="flex items-center gap-3 pr-2 group"
                            >
                                <span className="bg-white dark:bg-[#18181b] px-3 py-1.5 rounded-lg shadow-sm text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-200 border border-slate-100 dark:border-[#27272a] opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    Scan QR Code
                                </span>
                                <div className="w-12 h-12 bg-white dark:bg-[#18181b] rounded-full shadow-lg flex items-center justify-center text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:scale-105 transition-all border border-slate-100 dark:border-[#27272a]">
                                    <QrCode size={20} />
                                </div>
                            </motion.button>
                        </>
                    )}
                </AnimatePresence>

                <button
                    onClick={() => setIsFabOpen(!isFabOpen)}
                    className="w-14 h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-full shadow-[0_8px_30px_rgb(234,88,12,0.3)] hover:shadow-[0_8px_30px_rgb(234,88,12,0.4)] flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                >
                    <motion.div animate={{ rotate: isFabOpen ? 45 : 0 }} transition={{ duration: 0.2 }}>
                        <Plus size={26} strokeWidth={2.5} />
                    </motion.div>
                </button>
            </div>

            {/* Modals and Toasts */}
            <QRScannerModal
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScan={handleDashboardQRScan}
            />

            <AddEnquiryModal
                isOpen={isEnquiryModalOpen}
                onClose={() => setIsEnquiryModalOpen(false)}
                hostels={assignedHostels}
                isWarden={true}
                onSave={() => {
                    setToast({ show: true, message: 'Enquiry added successfully!', type: 'success' });
                    debouncedRefetch();
                }}
            />

            <PenaltyModal
                isOpen={isPenaltyModalOpen}
                onClose={() => {
                    setIsPenaltyModalOpen(false);
                    setTimeout(() => {
                        fetchRecentPenalties();
                    }, 500);
                }}
            />

            <Toast
                isOpen={!!toast.message}
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ show: false, message: '', type: 'success' })}
            />
        </div>
    );
}

