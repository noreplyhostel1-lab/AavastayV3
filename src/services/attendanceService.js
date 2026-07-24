import { supabase } from '@/services/supabase';

export const attendanceService = {
    /**
     * Fetch attendance sheet for a specific hostel and date.
     * Also fetches approved/verified leaves for students who don't have an existing log.
     */
    getAttendanceSheet: async (hostelId, targetDate) => {
        const { data, error } = await supabase.rpc('rpc_get_attendance_sheet', {
            p_hostel_id: hostelId,
            p_target_date: targetDate
        });

        if (error) {
            // Let the caller handle the 42P01 error if needed, but we throw it up
            throw error;
        }
        
        if (data && !data.success) {
            throw new Error(data.error);
        }

        const students = data?.students || [];
        const logs = data?.logs || [];
        
        const newAttendanceMap = new Map();
        logs.forEach(log => {
            newAttendanceMap.set(log.student_id, log.status);
        });

        // Add Leave Constraints (FALLBACK ONLY): 
        // Only auto-detect leave for students who have NO existing attendance log.
        const studentsWithNoLog = students
            .map(s => s.student_id)
            .filter(id => !newAttendanceMap.has(id));

        if (studentsWithNoLog.length > 0) {
            try {
                const { data: leaves, error: leaveErr } = await supabase
                    .from('leave_requests')
                    .select('tenant_id')
                    .in('tenant_id', studentsWithNoLog)
                    .in('status', ['Approved', 'Verified'])
                    .lte('from_date', targetDate)
                    .gte('to_date', targetDate);

                if (!leaveErr && leaves) {
                    leaves.forEach(l => {
                        if (!newAttendanceMap.has(l.tenant_id)) {
                            newAttendanceMap.set(l.tenant_id, 'Leave');
                        }
                    });
                }
            } catch (e) {
                console.error("Failed to fetch concurrent leaves", e);
            }
        }

        return {
            students,
            attendanceMap: newAttendanceMap
        };
    },

    /**
     * Submit attendance data for a specific hostel and date
     */
    submitAttendance: async (hostelId, targetDate, attendanceDataArray) => {
        const { data, error } = await supabase.rpc('rpc_submit_attendance', {
            p_hostel_id: hostelId,
            p_target_date: targetDate,
            p_attendance_data: attendanceDataArray
        });

        if (error) throw error;
        if (!data.success) throw new Error(data.error);
        
        return data;
    }
};
