import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import { attendanceService } from '@/services/attendanceService';
import {
    Building2, Search, CheckCircle2, AlertTriangle, ChevronRight, Loader2, Save
} from 'lucide-react';
import Toast from '../../admin/components/Toast';
import ConfirmationModal from '../../../components/ConfirmationModal';

const getIndiaToday = () => {
    const indiaTime = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const year = indiaTime.getFullYear();
    const month = String(indiaTime.getMonth() + 1).padStart(2, '0');
    const day = String(indiaTime.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export default function WardenAttendance() {
    const { wardenData } = useWardenAuth();

    // Core States
    const [attendanceHostels, setAttendanceHostels] = useState([]);
    const [selectedHostel, setSelectedHostel] = useState('');
    const [selectedDate, setSelectedDate] = useState('');

    // Data States
    const [students, setStudents] = useState([]);
    const [attendance, setAttendance] = useState(new Map());
    const [submitMeta, setSubmitMeta] = useState(null);

    // UI States
    const [loading, setLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const LIMIT = 50;
    const [toast, setToast] = useState({ message: '', type: '' });
    const [isMarkAllModalOpen, setIsMarkAllModalOpen] = useState(false);

    // Dirty tracking (last server-persisted snapshot vs local edits)
    const loadedRef = useRef(new Map());
    const dirtyRef = useRef(false);
    const stateRef = useRef({ hostel: '', date: '' });
    stateRef.current = { hostel: selectedHostel, date: selectedDate };

    /**
     * Load the authoritative hostel list from the warden RPC.
     * The server ONLY returns hostels the warden is currently assigned to
     * (dynamic allocation + temporal window) - the client cannot spoof access.
     */
    useEffect(() => {
        let active = true;
        attendanceService.wardenGetAttendanceHostels()
            .then(list => {
                if (!active) return;
                setAttendanceHostels(list);
                if (list.length > 0) setSelectedHostel(prev => prev || list[0].id);
            })
            .catch(err => {
                console.error('Failed to load warden attendance hostels:', err);
                if (active) setToast({ message: 'Failed to load your assigned hostels.', type: 'error' });
            });
        return () => { active = false; };
    }, []);

    // Default to today (IST)
    useEffect(() => {
        if (!selectedDate) setSelectedDate(getIndiaToday());
    }, [selectedDate]);

    const fetchAttendanceSheet = useCallback(async (hostelId, targetDate, silent = false, isLoadMore = false) => {
        if (!hostelId || !targetDate) return;
        
        if (isLoadMore) {
            setLoadingMore(true);
        } else if (!silent) {
            setLoading(true);
        }

        try {
            const currentPage = isLoadMore ? page + 1 : 0;
            const offset = currentPage * LIMIT;
            const result = await attendanceService.wardenGetAttendanceSheet(hostelId, targetDate, LIMIT, offset);
            
            if (isLoadMore) {
                setStudents(prev => [...prev, ...result.students]);
                setAttendance(prev => {
                    const next = new Map(prev);
                    result.attendanceMap.forEach((val, key) => next.set(key, val));
                    return next;
                });
                loadedRef.current = new Map([...loadedRef.current, ...result.attendanceMap]);
                setPage(currentPage);
            } else {
                setStudents(result.students);
                setAttendance(result.attendanceMap);
                loadedRef.current = result.attendanceMap;
                setPage(0);
                setSubmitMeta(null);
                dirtyRef.current = false;
            }
            
            setHasMore(result.students.length === LIMIT);
            setHasLoadedOnce(true);
        } catch (err) {
            console.error('Failed to load attendance logs:', err);
            if (!silent && !isLoadMore) setToast({ message: err.message || 'Failed to fetch attendance', type: 'error' });
        } finally {
            if (isLoadMore) setLoadingMore(false);
            else if (!silent) setLoading(false);
        }
    }, [page]);

    const observer = useRef();
    const lastElementRef = useCallback(node => {
        if (loading || loadingMore) return;
        if (observer.current) observer.current.disconnect();
        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore) {
                fetchAttendanceSheet(selectedHostel, selectedDate, true, true);
            }
        });
        if (node) observer.current.observe(node);
    }, [loading, loadingMore, hasMore, selectedHostel, selectedDate, fetchAttendanceSheet]);

    const handleLoadAttendance = useCallback(async () => {
        if (!selectedHostel || !selectedDate) return;
        await fetchAttendanceSheet(selectedHostel, selectedDate);
    }, [selectedHostel, selectedDate, fetchAttendanceSheet]);

    // Dirty tracking: local edits vs the last persisted snapshot
    const hasUnsavedChanges = useMemo(() => {
        const loaded = loadedRef.current;
        if (attendance.size !== loaded.size) return true;
        for (const [studentId, status] of attendance) {
            if (loaded.get(studentId) !== status) return true;
        }
        return false;
    }, [attendance]);
    dirtyRef.current = hasUnsavedChanges;

    /**
     * Realtime sync (warden template): silently refresh on DB changes, but
     * NEVER clobber the warden's in-progress edits (dirty guard).
     */
    useEffect(() => {
        if (!hasLoadedOnce) return;

        const channelId = `warden_attendance_realtime_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs' }, () => {
                if (!dirtyRef.current && stateRef.current.hostel && stateRef.current.date) {
                    fetchAttendanceSheet(stateRef.current.hostel, stateRef.current.date, true);
                }
            })
            .subscribe();

        // Mobile visibility fix - silently refresh when tab becomes visible
        const handleVisibility = () => {
            if (document.visibilityState === 'visible' && !dirtyRef.current && stateRef.current.hostel && stateRef.current.date) {
                fetchAttendanceSheet(stateRef.current.hostel, stateRef.current.date, true);
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        const handleFocus = () => {
            if (!dirtyRef.current && stateRef.current.hostel && stateRef.current.date) {
                fetchAttendanceSheet(stateRef.current.hostel, stateRef.current.date, true);
            }
        };
        window.addEventListener('focus', handleFocus);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
        };
    }, [hasLoadedOnce, fetchAttendanceSheet]);

    const handleStatusChange = useCallback((studentId, newStatus) => {
        if (attendance.get(studentId) === 'Leave') {
            setToast({ message: "System Restricted: Tenant is on an approved Leave.", type: "warning" });
            return;
        }

        setAttendance(prev => {
            const next = new Map(prev);
            next.set(studentId, newStatus);
            return next;
        });
    }, [attendance]);

    const triggerMarkAllPresent = useCallback(() => {
        setAttendance(prev => {
            const next = new Map(prev);
            students.forEach(r => {
                if (r.is_active && prev.get(r.student_id) !== 'Leave') {
                    next.set(r.student_id, 'Present');
                }
            });
            return next;
        });
        setIsMarkAllModalOpen(false);
        setToast({ message: 'Marked all available active students as present.', type: 'info' });
    }, [students]);

    const handleSaveAttendance = useCallback(async () => {
        if (!selectedHostel || !selectedDate) return;
        setIsSubmitting(true);
        try {
            const rawDataArray = [];
            students.forEach(s => {
                if (!s.is_active && !attendance.has(s.student_id)) return;
                const status = attendance.get(s.student_id) || 'Absent';
                rawDataArray.push({ student_id: s.student_id, status });
            });

            const result = await attendanceService.wardenSubmitAttendance(selectedHostel, selectedDate, rawDataArray);

            setSubmitMeta({
                wardenName: wardenData?.full_name || 'Warden',
                timestamp: new Date(),
                forcedLeave: result.forced_leave || 0
            });
            await fetchAttendanceSheet(selectedHostel, selectedDate, true);
            setToast({ message: 'Attendance records securely logged!', type: 'success' });
        } catch (err) {
            console.error('Failed to submit attendance:', err);
            setToast({ message: 'Failed to log attendance records.', type: 'error' });
        } finally {
            setIsSubmitting(false);
        }
    }, [selectedHostel, selectedDate, students, attendance, wardenData, fetchAttendanceSheet]);

    const selectedHostelMeta = useMemo(() => {
        return attendanceHostels.find(h => h.id === selectedHostel) || null;
    }, [attendanceHostels, selectedHostel]);

    const groupedStudents = useMemo(() => {
        const filtered = students.filter(s => {
            const hay = `${s.full_name} ${s.aava_id || ''} ${s.rooms?.number || ''}`.toLowerCase();
            return hay.includes(searchTerm.toLowerCase());
        });

        const groups = {};
        filtered.forEach(s => {
            const roomNum = s.rooms?.number || 'Unassigned';
            if (!groups[roomNum]) groups[roomNum] = [];
            groups[roomNum].push(s);
        });

        const sortedRooms = Object.keys(groups).sort((a, b) => {
            if (a === 'Unassigned') return 1;
            if (b === 'Unassigned') return -1;
            const numA = parseInt(a, 10);
            const numB = parseInt(b, 10);
            if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
            return a.localeCompare(b);
        });

        return sortedRooms.map(r => ({
            room: r,
            students: groups[r]
        }));
    }, [students, searchTerm]);

    const metricsBase = students.filter(s => s.is_active || attendance.has(s.student_id));
    const totalActive = metricsBase.length;

    let counts = { present: 0, absent: 0, leave: 0 };
    metricsBase.forEach(s => {
        const status = attendance.get(s.student_id) || 'Absent';
        if (status === 'Present') counts.present++;
        else if (status === 'Leave') counts.leave++;
        else counts.absent++;
    });

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 pb-24 md:pb-12 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            {/* FULL WIDTH MAIN CONTENT */}
            <main className="w-full max-w-7xl mx-auto px-4 sm:px-10 py-5 sm:py-8 space-y-4 sm:space-y-6">

                {/* Control Panel */}
                <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-xl sm:rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3 sm:gap-4 items-center w-full transition-colors">
                    <div className="flex-1 w-full relative">
                        <select
                            value={selectedHostel}
                            onChange={(e) => setSelectedHostel(e.target.value)}
                            className="w-full pl-3 sm:pl-5 pr-8 py-2.5 sm:py-3.5 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold text-slate-800 dark:text-white focus:outline-none focus:border-orange-500 transition-all appearance-none cursor-pointer"
                        >
                            <option value="" disabled>Select property...</option>
                            {attendanceHostels.map(h => (
                                <option key={h.id} value={h.id}>
                                    {h.name}{h.valid_until ? ' (Temporary)' : ''}
                                </option>
                            ))}
                        </select>
                        <ChevronRight size={16} className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-500 rotate-90" />
                    </div>
                    <div className="flex-1 w-full relative">
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="w-full px-3 sm:px-5 py-2.5 sm:py-3.5 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold text-slate-800 dark:text-white focus:outline-none focus:border-orange-500 transition-all cursor-pointer"
                        />
                    </div>
                    <div className="w-full sm:w-auto">
                        <button
                            onClick={handleLoadAttendance}
                            disabled={loading}
                            className="w-full sm:w-32 py-2.5 sm:py-3.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-70 active:scale-95 shadow-[0_4px_12px_rgb(249,115,22,0.25)]"
                        >
                            {loading ? <Loader2 size={16} className="animate-spin" /> : <span>Load</span>}
                        </button>
                    </div>
                </div>



                {hasLoadedOnce && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 sm:space-y-6 w-full">

                        {/* Status Stats Block */}
                        <div className="grid grid-cols-3 gap-2 sm:gap-4 w-full">
                            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 rounded-xl sm:rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center text-center transition-colors">
                                <span className="text-[9px] sm:text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-0.5 sm:mb-1">Present</span>
                                <span className="text-xl sm:text-3xl font-[1000] text-emerald-700 dark:text-emerald-300">{counts.present}</span>
                            </div>
                            <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 rounded-xl sm:rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center text-center transition-colors">
                                <span className="text-[9px] sm:text-xs font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-0.5 sm:mb-1">Absent</span>
                                <span className="text-xl sm:text-3xl font-[1000] text-rose-700 dark:text-rose-300">{counts.absent}</span>
                            </div>
                            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 rounded-xl sm:rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center text-center transition-colors">
                                <span className="text-[9px] sm:text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest mb-0.5 sm:mb-1">Leave</span>
                                <span className="text-xl sm:text-3xl font-[1000] text-amber-700 dark:text-amber-300">{counts.leave}</span>
                            </div>
                        </div>

                        {/* Top Action Buttons */}
                        {students.length > 0 && (
                            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 w-full">
                                <div className="flex-1">
                                    <button
                                        onClick={() => setIsMarkAllModalOpen(true)}
                                        disabled={isSubmitting}
                                        className="w-full py-3 sm:py-4 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl text-[11px] sm:text-sm font-black text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
                                    >
                                        <CheckCircle2 size={16} className="text-slate-400 dark:text-slate-500" /> Mark All Present
                                    </button>
                                </div>
                                <div className="flex-[2]">
                                    <div className="relative w-full">
                                        {hasUnsavedChanges && (
                                            <span className="absolute -top-2.5 right-3 sm:right-4 px-2 py-0.5 bg-amber-100 dark:bg-amber-950 border border-amber-200 dark:border-amber-900 rounded-full text-[9px] font-black text-amber-700 dark:text-amber-300 uppercase tracking-widest shadow-sm z-10">
                                                Unsaved
                                            </span>
                                        )}
                                        <button
                                            onClick={handleSaveAttendance}
                                            disabled={isSubmitting}
                                            className="w-full py-3 sm:py-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl sm:rounded-2xl text-[11px] sm:text-sm font-black flex items-center justify-center gap-2 shadow-[0_4px_12px_rgb(249,115,22,0.25)] transition-all active:scale-95"
                                        >
                                            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                            Submit Attendance
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Room Wise Student List */}
                        {loading ? (
                            <div className="py-12 sm:py-20 flex flex-col items-center w-full bg-white dark:bg-slate-900 rounded-2xl sm:rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
                                <Loader2 className="animate-spin text-orange-500 w-8 h-8 mb-3 sm:w-10 sm:h-10 sm:mb-4" />
                                <span className="text-xs sm:text-sm font-bold text-slate-400 dark:text-slate-500 tracking-wider">Syncing Database...</span>
                            </div>
                        ) : groupedStudents.length === 0 && students.length > 0 ? (
                            <div className="py-12 sm:py-16 text-center w-full bg-white dark:bg-slate-900 rounded-2xl sm:rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm transition-colors">
                                <p className="text-sm sm:text-lg font-bold text-slate-400 dark:text-slate-500">No rooms match your search.</p>
                            </div>
                        ) : (
                            <div className="space-y-4 sm:space-y-6 w-full">
                                {groupedStudents.map((group, index) => {
                                    const isLast = index === groupedStudents.length - 1;
                                    return (
                                    <div key={group.room} ref={isLast ? lastElementRef : null} className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-[2rem] overflow-hidden border border-slate-100 dark:border-slate-800 shadow-[0_2px_12px_rgba(0,0,0,0.02)] w-full transition-colors">

                                        {/* Room Header Strip */}
                                        <div className="bg-orange-50/70 dark:bg-orange-950/30 border-b border-orange-100/60 dark:border-orange-900/40 px-4 sm:px-6 py-3 flex items-center justify-between">
                                            <div className="flex items-center gap-2 sm:gap-3">
                                                <div className="p-1.5 sm:p-2.5 bg-white dark:bg-slate-900 rounded-lg sm:rounded-xl shadow-sm border border-orange-200/60 dark:border-orange-900/50 flex items-center justify-center">
                                                    <Building2 className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-orange-500 dark:text-orange-400" />
                                                </div>
                                                <span className="font-[1000] text-sm sm:text-lg text-slate-800 dark:text-white tracking-tight">
                                                    {group.room === 'Unassigned' ? 'Unassigned' : `Room ${group.room}`}
                                                </span>
                                            </div>
                                            <span className="bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg text-[9px] sm:text-[11px] font-black uppercase tracking-widest border border-orange-100 dark:border-orange-900/50 shadow-sm">
                                                {group.students.length} <span className="hidden sm:inline">Resident{group.students.length !== 1 ? 's' : ''}</span>
                                            </span>
                                        </div>

                                        {/* Students Rows */}
                                        <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
                                            {group.students.map((student) => {
                                                const status = attendance.get(student.student_id) || 'Absent';
                                                const isOnLeave = status === 'Leave';
                                                const isInactive = !student.is_active;

                                                return (
                                                    <div
                                                        key={student.student_id}
                                                        className={`p-4 sm:px-8 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 transition-colors ${isInactive ? 'opacity-50 bg-slate-50 dark:bg-slate-950 grayscale' : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/40'}`}
                                                    >
                                                        {/* Avatar, Name, ID */}
                                                        <div className="flex items-center gap-3 sm:gap-4">
                                                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-orange-100 to-orange-50 dark:from-orange-950/60 dark:to-orange-900/40 text-orange-600 dark:text-orange-400 font-[1000] text-lg sm:text-xl flex items-center justify-center shrink-0 border border-orange-200/50 dark:border-orange-900/50 shadow-inner">
                                                                {student.full_name.charAt(0)}
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
                                                                    {student.full_name}
                                                                </span>
                                                                <span className="text-[10px] sm:text-xs font-bold text-slate-400 dark:text-slate-500 mt-0.5 sm:mt-1 tracking-wide">
                                                                    ID: {student.aava_id || student.student_id.substring(0, 8)}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Action Buttons Group */}
                                                        <div className={`flex items-center gap-1.5 sm:gap-3 ${isInactive || isOnLeave ? 'pointer-events-none' : ''}`}>
                                                            {/* Leave Button */}
                                                            <button
                                                                onClick={() => { if (!isOnLeave) setToast({ message: 'Leaves are automated based on approved requests.', type: 'warning' }) }}
                                                                className={`flex-1 sm:w-28 px-1 py-2.5 sm:px-2 sm:py-3 rounded-lg sm:rounded-xl text-[9px] sm:text-[11px] font-black uppercase tracking-wider border transition-all duration-200 
                                                                    ${status === 'Leave'
                                                                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/60 shadow-sm'
                                                                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600'}`}
                                                            >
                                                                Leave
                                                            </button>

                                                            {/* Absent Button */}
                                                            <button
                                                                onClick={() => handleStatusChange(student.student_id, 'Absent')}
                                                                className={`flex-1 sm:w-28 px-1 py-2.5 sm:px-2 sm:py-3 rounded-lg sm:rounded-xl text-[9px] sm:text-[11px] font-black uppercase tracking-wider border transition-all duration-200 
                                                                    ${status === 'Absent' && !isOnLeave
                                                                        ? 'bg-rose-500 text-white border-rose-600 shadow-[0_2px_8px_rgb(244,63,94,0.3)]'
                                                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:border-rose-200 dark:hover:border-rose-900/50 hover:text-rose-500 shadow-sm'}`}
                                                            >
                                                                Absent
                                                            </button>

                                                            {/* Present Button */}
                                                            <button
                                                                onClick={() => handleStatusChange(student.student_id, 'Present')}
                                                                className={`flex-1 sm:w-28 px-1 py-2.5 sm:px-2 sm:py-3 rounded-lg sm:rounded-xl text-[9px] sm:text-[11px] font-black uppercase tracking-wider border transition-all duration-200 
                                                                    ${status === 'Present'
                                                                        ? 'bg-emerald-500 text-white border-emerald-600 shadow-[0_2px_8px_rgb(16,185,129,0.3)]'
                                                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:border-emerald-200 dark:hover:border-emerald-900/50 hover:text-emerald-500 shadow-sm'}`}
                                                            >
                                                                Present
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    );
                                })}
                                {loadingMore && (
                                    <div className="py-6 flex flex-col items-center w-full">
                                        <div className="w-6 h-6 border-2 border-slate-200 border-t-[#ea580c] rounded-full animate-spin mb-2"></div>
                                        <span className="text-xs font-bold text-slate-400 tracking-wider">Loading more...</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </motion.div>
                )}
            </main>

            {/* Modals */}
            <ConfirmationModal
                isOpen={isMarkAllModalOpen}
                onClose={() => setIsMarkAllModalOpen(false)}
                onConfirm={triggerMarkAllPresent}
                title="Mark All Present?"
                message="Students on approved LEAVE will be automatically preserved. Continue?"
                confirmText="Yes, Mark All"
                cancelText="Cancel"
                isDestructive={false}
            />

            <Toast isOpen={!!toast.message} message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: '' })} />
        </div>
    );
}
