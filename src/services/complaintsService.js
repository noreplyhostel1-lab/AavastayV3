import { supabase } from '@/services/supabase';

export const complaintsService = {
    /**
     * Fetch complaints based on hostel and view mode
     */
    getComplaints: async (hostelId, viewMode) => {
        const { data, error } = await supabase.rpc('rpc_admin_get_complaints', {
            p_hostel_id: hostelId || null,
            p_view_mode: viewMode
        });
        if (error) throw error;
        return data || [];
    },

    /**
     * Update the status of a complaint
     */
    updateComplaintStatus: async (complaintId, status, adminRemarks) => {
        const { error } = await supabase.rpc('rpc_update_complaint_status', {
            p_complaint_id: complaintId,
            p_status: status,
            p_admin_remarks: adminRemarks || null
        });
        if (error) throw error;
    },

    /**
     * Subscribe to real-time complaint updates
     */
    subscribeToComplaints: (callback) => {
        return supabase.channel('admin_complaints_realtime')
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'student_complaints'
            }, callback)
            .subscribe();
    },

    /**
     * Unsubscribe from a channel
     */
    unsubscribe: (channel) => {
        return supabase.removeChannel(channel);
    }
};
