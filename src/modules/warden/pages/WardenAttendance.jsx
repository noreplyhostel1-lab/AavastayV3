import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import {
    Calendar, Building2, Search, CheckCircle2, XCircle, AlertCircle, Users, CheckSquare, X, ChevronRight, UserCheck, Check, Fingerprint, Loader2, Save
} from 'lucide-react';
import Toast from '../../admin/components/Toast';
import ConfirmationModal from '../../../components/ConfirmationModal';

export default function WardenAttendance() {
    const { wardenData } = useWardenAuth();

    // Core States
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
    const [toast, setToast] = useState({ message: '', type: '' });
    const [isMarkAllModalOpen, setIsMarkAllModalOpen] = useState(false);

    // Initial Setup
    useEffect(() => {
        if (!wardenData) return;

        const indiaTime = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
        const year = indiaTime.getFullYear();
        const month = String(indiaTime.getMonth() + 1).padStart(2, '0');
        const day = String(indiaTime.getDate()).padStart(2, '0');
        const todayStr = `${year}-${month}-${day}`;

        if (!selectedDate) setSelectedDate(todayStr);

        if (wardenData.hostels && wardenData.hostels.length > 0 && !selectedHostel) {
            setSelectedHostel(wardenData.hostels[0].id);
        }
    }, [wardenData]);

    const fetchAttendanceSheet = async (hostelId, targetDate) => {
        setLoading(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_get_attendance_sheet', {
                p_hostel_id: hostelId,
                p_target_date: targetDate
            });

            if (error) {
                if (error.code === '42P01') {
                    console.warn('Database table "attendance_logs" does not exist yet!');
                    setStudents([]);
                    setHasLoadedOnce(true);
                    return;
                }
                throw error;
            }
            if (data && !data.success) throw new Error(data.error);

            setStudents(data?.students || []);

            const newAttendanceMap = new Map();
            (data?.logs || []).forEach(log => {
                newAttendanceMap.set(log.student_id, log.status);
            });

            setAttendance(newAttendanceMap);
            setSubmitMeta(null);
            setHasLoadedOnce(true);
        } catch (err) {
            console.error('Failed to load attendance logs:', err);
            setToast({ message: err.message || 'Failed to fetch attendance', type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleLoadAttendance = async () => {
        if (!selectedHostel || !selectedDate) return;
        await fetchAttendanceSheet(selectedHostel, selectedDate);
    };

    const handleStatusChange = (studentId, newStatus) => {
        if (attendance.get(studentId) === 'Leave') {
            setToast({ message: "System Restricted: Tenant is on an approved Leave.", type: "warning" });
            return;
        }

        setAttendance(prev => {
            const next = new Map(prev);
            next.set(studentId, newStatus);
            return next;
        });
    };

    const triggerMarkAllPresent = () => {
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
    };

    const handleSaveAttendance = async () => {
        if (!selectedHostel || !selectedDate) return;
        setIsSubmitting(true);
        try {
            const rawDataArray = [];
            students.forEach(s => {
                if (!s.is_active && !attendance.has(s.student_id)) return;
                const status = attendance.get(s.student_id) || 'Absent';
                rawDataArray.push({ student_id: s.student_id, status });
            });

            const { data, error } = await supabase.rpc('rpc_warden_submit_attendance', {
                p_hostel_id: selectedHostel,
                p_target_date: selectedDate,
                p_attendance_data: rawDataArray
            });

            if (error) throw error;
            if (!data.success) throw new Error(data.error);

            setSubmitMeta({ wardenName: wardenData?.full_name || 'Warden', timestamp: new Date() });
            await fetchAttendanceSheet(selectedHostel, selectedDate);
            setToast({ message: 'Attendance records securely logged!', type: 'success' });
        } catch (err) {
            console.error('Failed to submit attendance:', err);
            setToast({ message: 'Failed to log attendance records.', type: 'error' });
        } finally {
            setIsSubmitting(false);
        }
    };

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
                            {(wardenData?.hostels || []).map((h, i) => (
                                <option key={h.id || i} value={h.id}>{h.name}</option>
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
                                {groupedStudents.map((group) => (
                                    <div key={group.room} className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-[2rem] overflow-hidden border border-slate-100 dark:border-slate-800 shadow-[0_2px_12px_rgba(0,0,0,0.02)] w-full transition-colors">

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
                                ))}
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
