import { supabase } from '@/services/supabase';

const VALID_STATUSES = new Set(['Present', 'Absent', 'Leave']);

/**
 * Build the attendance status map from the RPC sheet response.
 * Priority: per-student `attendance` object (server-enforced, includes the
 * server-side leave fallback), then raw `logs` array (backward compat).
 */
const buildAttendanceMap = (data) => {
    const students = data?.students || [];
    const logs = data?.logs || [];

    const logMap = new Map();
    logs.forEach(log => {
        if (VALID_STATUSES.has(log.status)) logMap.set(log.student_id, log.status);
    });

    const attendanceMap = new Map();
    students.forEach(s => {
        const att = s?.attendance;
        if (att && VALID_STATUSES.has(att.status)) {
            attendanceMap.set(s.student_id, att.status);
        } else if (logMap.has(s.student_id)) {
            attendanceMap.set(s.student_id, logMap.get(s.student_id));
        }
    });

    return { students, attendanceMap };
};

/** Strip anything that is not a known status / valid student id (anti-tamper). */
const sanitizeAttendanceData = (attendanceDataArray) => (
    (attendanceDataArray || [])
        .filter(item => item && item.student_id && VALID_STATUSES.has(item.status))
        .map(item => ({ student_id: item.student_id, status: item.status }))
);

export const attendanceService = {
    /**
     * Hostels the current user may manage attendance for.
     * Server-authoritative: returns ONLY admin-owned OR warden-assigned hostels.
     */
    getAttendanceHostels: async () => {
        const { data, error } = await supabase.rpc('rpc_get_attendance_hostels');
        if (error) throw error;
        return (data || []).map(h => ({
            id: h.hostel_id,
            name: h.hostel_name,
            role: h.role
        }));
    },

    /**
     * Fetch attendance sheet for a specific hostel and date.
     * Leave detection is 100% server-side (RPC), never a client query.
     */
    getAttendanceSheet: async (hostelId, targetDate, limit = null, offset = 0) => {
        const { data, error } = await supabase.rpc('rpc_get_attendance_sheet', {
            p_hostel_id: hostelId,
            p_target_date: targetDate,
            p_limit: limit,
            p_offset: offset
        });

        if (error) {
            if (error.code === '42P01') {
                console.warn('Database table "attendance_logs" does not exist yet!');
                return { students: [], attendanceMap: new Map() };
            }
            throw error;
        }
        if (data && !data.success) throw new Error(data.error);

        return buildAttendanceMap(data);
    },

    /**
     * Submit attendance for a specific hostel and date (admin OR warden).
     * Server validates hostel ownership/assignment, student membership,
     * future dates, and the leave guard - this layer only sanitizes input.
     */
    submitAttendance: async (hostelId, targetDate, attendanceDataArray) => {
        const sanitized = sanitizeAttendanceData(attendanceDataArray);
        if (sanitized.length === 0) {
            return { success: true, marked: 0, forced_leave: 0, skipped: 0 };
        }

        const { data, error } = await supabase.rpc('rpc_submit_attendance', {
            p_hostel_id: hostelId,
            p_target_date: targetDate,
            p_attendance_data: sanitized
        });

        if (error) throw error;
        if (!data.success) throw new Error(data.error);

        return data;
    },

    /** Warden-only: currently assignable hostels with temporal assignment info. */
    wardenGetAttendanceHostels: async () => {
        const { data, error } = await supabase.rpc('rpc_warden_get_attendance_hostels');
        if (error) throw error;
        return (data || []).map(h => ({
            id: h.hostel_id,
            name: h.hostel_name,
            valid_from: h.valid_from,
            valid_until: h.valid_until,
            grant_past_access: h.grant_past_access
        }));
    },

    /** Warden-only attendance sheet (3-part temporal guard enforced in RPC). */
    wardenGetAttendanceSheet: async (hostelId, targetDate, limit = null, offset = 0) => {
        const { data, error } = await supabase.rpc('rpc_warden_get_attendance_sheet', {
            p_hostel_id: hostelId,
            p_target_date: targetDate,
            p_limit: limit,
            p_offset: offset
        });

        if (error) {
            if (error.code === '42P01') {
                console.warn('Database table "attendance_logs" does not exist yet!');
                return { students: [], attendanceMap: new Map() };
            }
            throw error;
        }
        if (data && !data.success) throw new Error(data.error);

        return buildAttendanceMap(data);
    },

    /** Warden-only attendance submission (3-part temporal guard enforced in RPC). */
    wardenSubmitAttendance: async (hostelId, targetDate, attendanceDataArray) => {
        const sanitized = sanitizeAttendanceData(attendanceDataArray);
        if (sanitized.length === 0) {
            return { success: true, marked: 0, forced_leave: 0, skipped: 0 };
        }

        const { data, error } = await supabase.rpc('rpc_warden_submit_attendance', {
            p_hostel_id: hostelId,
            p_target_date: targetDate,
            p_attendance_data: sanitized
        });

        if (error) throw error;
        if (!data.success) throw new Error(data.error);

        return data;
    }
};
