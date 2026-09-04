import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { attendanceService } from '@/services/attendanceService';
import { supabase } from '@/services/supabase';

const getIndiaToday = () => {
    const indiaTime = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const year = indiaTime.getFullYear();
    const month = String(indiaTime.getMonth() + 1).padStart(2, '0');
    const day = String(indiaTime.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export function useAttendance(user, fallbackHostels = []) {
    // Core States
    const [hostels, setHostels] = useState([]);
    const [selectedHostel, setSelectedHostel] = useState('');
    const [selectedDate, setSelectedDate] = useState('');

    // Data States
    const [students, setStudents] = useState([]);
    const [attendance, setAttendance] = useState(new Map());
    const [submitMeta, setSubmitMeta] = useState(null);

    // UI states
    const [toastConfig, setToastConfig] = useState(null);
    const showToast = useCallback((message, type = 'success') => setToastConfig({ message, type }), []);

    const [isMarkAllModalOpen, setIsMarkAllModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const LIMIT = 50;

    // Snapshot of the last server-persisted state (used for dirty tracking)
    const loadedRef = useRef(new Map());
    const loadedRefs = useRef({ hostel: '', date: '' });
    const dirtyRef = useRef(false);

    /**
     * Fetch the authoritative hostel list from the RPC layer.
     * The server returns ONLY hostels the caller owns - the client can never
     * scope itself into another admin's property (multitenancy-proof).
     * ATTENDANCE IS FREE per subscription architecture: no paidHostelIds filter.
     * Verified: plan limits features do not include attendance, so all hostels are visible.
     */
    useEffect(() => {
        if (!user) return;
        let active = true;
        attendanceService.getAttendanceHostels()
            .then(list => { if (active) setHostels(list); })
            .catch(err => {
                console.error('Attendance hostels RPC unavailable, falling back to context:', err);
                if (active) setHostels(fallbackHostels || []);
            });
        return () => { active = false; };
    }, [user, fallbackHostels]);

    // Defaults: today (IST) + first accessible hostel
    useEffect(() => {
        if (!user) return;
        if (!selectedDate) setSelectedDate(getIndiaToday());
        if (hostels.length > 0 && !selectedHostel) {
            setSelectedHostel(hostels[0].id);
        }
    }, [user, hostels]);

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
            const result = await attendanceService.getAttendanceSheet(hostelId, targetDate, LIMIT, offset);
            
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
            loadedRefs.current = { hostel: hostelId, date: targetDate };
            setHasLoadedOnce(true);
        } catch (err) {
            console.error('Failed to load attendance logs:', err);
            if (!silent && !isLoadMore) showToast('Failed to load attendance logs', 'error');
        } finally {
            if (isLoadMore) setLoadingMore(false);
            else if (!silent) setLoading(false);
        }
    }, [page, showToast]);

    const handleLoadAttendance = useCallback(async () => {
        if (!selectedHostel || !selectedDate) return;
        await fetchAttendanceSheet(selectedHostel, selectedDate);
    }, [selectedHostel, selectedDate, fetchAttendanceSheet]);

    // Dirty tracking: any local change vs the last persisted snapshot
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
     * Realtime sync: silently refresh when another staff member updates the
     * sheet, BUT never clobber the user's in-progress edits (dirty guard).
     */
    useEffect(() => {
        if (!hasLoadedOnce || !selectedHostel) return;

        const channelId = `admin_attendance_realtime_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs' }, () => {
                if (!dirtyRef.current) {
                    fetchAttendanceSheet(selectedHostel, selectedDate, true);
                }
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [hasLoadedOnce, selectedHostel, selectedDate, fetchAttendanceSheet]);

    const handleStatusChange = useCallback((studentId, newStatus) => {
        if (attendance.get(studentId) === 'Leave') {
            showToast("System Restricted: Tenant is currently on an approved Leave.", "warning");
            return;
        }

        setAttendance(prev => {
            const next = new Map(prev);
            next.set(studentId, newStatus);
            return next;
        });
    }, [attendance, showToast]);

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
        showToast('Marked all active students as present.', 'info');
    }, [students, showToast]);

    const handleSaveAttendance = useCallback(async () => {
        if (!selectedHostel || !selectedDate) return;
        setIsSubmitting(true);
        try {
            const rawDataArray = [];
            attendance.forEach((status, studentId) => {
                rawDataArray.push({ student_id: studentId, status });
            });

            const result = await attendanceService.submitAttendance(selectedHostel, selectedDate, rawDataArray);

            setSubmitMeta({
                wardenName: user?.user_metadata?.full_name || 'Admin',
                timestamp: new Date(),
                forcedLeave: result.forced_leave || 0,
                skipped: result.skipped || 0
            });

            // Re-fetch silently to confirm server truth
            await fetchAttendanceSheet(selectedHostel, selectedDate, true);
            showToast('Attendance records saved successfully!', 'success');
        } catch (err) {
            console.error('Failed to submit attendance:', err);
            showToast('Failed to save attendance records.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    }, [selectedHostel, selectedDate, attendance, user, fetchAttendanceSheet, showToast]);

    const filteredStudents = useMemo(() => {
        const filtered = students.filter(s => {
            const hay = `${s.full_name} ${s.student_id} ${s.rooms?.number || ''}`.toLowerCase();
            return hay.includes(searchTerm.toLowerCase());
        });
        filtered.sort((a, b) => {
            if (a.is_active === b.is_active) return 0;
            return a.is_active ? -1 : 1;
        });
        return filtered;
    }, [students, searchTerm]);

    const groupedStudents = useMemo(() => {
        const groups = {};
        filteredStudents.forEach(s => {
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
    }, [filteredStudents]);

    const metricsBase = useMemo(() => {
        return students.filter(s => s.is_active || attendance.has(s.student_id));
    }, [students, attendance]);

    const metrics = useMemo(() => {
        let counts = { present: 0, absent: 0, leave: 0, totalActive: metricsBase.length };
        metricsBase.forEach(s => {
            const status = attendance.get(s.student_id) || 'Absent';
            if (status === 'Present') counts.present++;
            else if (status === 'Leave') counts.leave++;
            else counts.absent++;
        });
        return counts;
    }, [metricsBase, attendance]);

    return {
        hostels,
        selectedHostel, setSelectedHostel,
        selectedDate, setSelectedDate,
        students, setStudents,
        attendance, setAttendance,
        submitMeta, setSubmitMeta,
        hasUnsavedChanges,
        toastConfig, setToastConfig, showToast,
        isMarkAllModalOpen, setIsMarkAllModalOpen,
        loading, setLoading,
        isSubmitting, setIsSubmitting,
        searchTerm, setSearchTerm,
        hasLoadedOnce, setHasLoadedOnce,
        page, hasMore, loadingMore,
        fetchAttendanceSheet,

        handleLoadAttendance,
        handleStatusChange,
        triggerMarkAllPresent,
        handleSaveAttendance,

        filteredStudents,
        groupedStudents,
        metrics
    };
}
