import { useState, useEffect, useMemo, useCallback } from 'react';
import { attendanceService } from '@/services/attendanceService';

export function useAttendance(user, hostels) {
    // Core States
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

    useEffect(() => {
        if (!user) return;
        const indiaTime = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
        const year = indiaTime.getFullYear();
        const month = String(indiaTime.getMonth() + 1).padStart(2, '0');
        const day = String(indiaTime.getDate()).padStart(2, '0');
        const todayStr = `${year}-${month}-${day}`;

        if (!selectedDate) setSelectedDate(todayStr);
        if (hostels && hostels.length > 0 && !selectedHostel) {
            setSelectedHostel(hostels[0].id);
        }
    }, [user, hostels]);

    const fetchAttendanceSheet = async (hostelId, targetDate) => {
        setLoading(true);
        try {
            const result = await attendanceService.getAttendanceSheet(hostelId, targetDate);
            setStudents(result.students);
            setAttendance(result.attendanceMap);
            setSubmitMeta(null);
            setHasLoadedOnce(true);
        } catch (err) {
            if (err.code === '42P01') {
                console.warn('Database table "attendance_logs" does not exist yet!');
                setStudents([]);
                setHasLoadedOnce(true);
                return;
            }
            console.error('Failed to load attendance logs:', err);
            showToast('Failed to load attendance logs', 'error');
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
            showToast("System Restricted: Tenant is currently on an approved Leave.", "warning");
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
        showToast('Marked all active students as present.', 'info');
    };

    const handleSaveAttendance = async () => {
        if (!selectedHostel || !selectedDate) return;
        setIsSubmitting(true);
        try {
            const rawDataArray = [];
            students.forEach(s => {
                if (!attendance.has(s.student_id)) return;
                const status = attendance.get(s.student_id);
                rawDataArray.push({ student_id: s.student_id, status });
            });

            await attendanceService.submitAttendance(selectedHostel, selectedDate, rawDataArray);

            setSubmitMeta({ wardenName: user?.user_metadata?.full_name || 'Admin', timestamp: new Date() });
            
            // Re-fetch implicitly to confirm
            await fetchAttendanceSheet(selectedHostel, selectedDate);
            showToast('Attendance records saved successfully!', 'success');
        } catch (err) {
            console.error('Failed to submit attendance:', err);
            showToast('Failed to save attendance records.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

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
        selectedHostel, setSelectedHostel,
        selectedDate, setSelectedDate,
        students, setStudents,
        attendance, setAttendance,
        submitMeta, setSubmitMeta,
        toastConfig, setToastConfig, showToast,
        isMarkAllModalOpen, setIsMarkAllModalOpen,
        loading, setLoading,
        isSubmitting, setIsSubmitting,
        searchTerm, setSearchTerm,
        hasLoadedOnce, setHasLoadedOnce,
        
        handleLoadAttendance,
        handleStatusChange,
        triggerMarkAllPresent,
        handleSaveAttendance,
        
        filteredStudents,
        groupedStudents,
        metrics
    };
}
