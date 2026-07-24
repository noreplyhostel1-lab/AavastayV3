import { supabase } from '@/services/supabase';

export const staffService = {
    /**
     * Fetch all staff members by status ('Active' or 'Left')
     */
    getStaffList: async (status) => {
        const { data, error } = await supabase
            .from('staff_records')
            .select(`
                *,
                staff_documents ( 
                    profile_photo_url, aadhar_number, pan_number,
                    aadhar_front_url, aadhar_back_url, pan_url, police_verification_url
                )
            `)
            .eq('status', status)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    },

    /**
     * Upload a single staff document and return its public URL
     */
    uploadDocument: async (file, path) => {
        if (!file) return null;
        const fileExt = file.name.split('.').pop();
        const fileName = `${path}_${Date.now()}.${fileExt}`;
        const { error } = await supabase.storage.from('staff_documents').upload(fileName, file);
        if (error) throw error;
        const { data: { publicUrl } } = supabase.storage.from('staff_documents').getPublicUrl(fileName);
        return publicUrl;
    },

    /**
     * Register a new staff member via edge function
     */
    registerStaff: async (payload) => {
        const { data, error } = await supabase.functions.invoke('admin-register-staff', {
            body: payload
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        return data;
    },

    /**
     * Fetch full profile of a single staff member
     */
    getStaffProfile: async (staffId) => {
        const { data, error } = await supabase.rpc('rpc_get_staff_profile', {
            p_staff_id: staffId
        });
        if (error) throw error;
        if (!data.success) throw new Error(data.error);
        return data.data;
    },

    getStaffTransactions: async (staffId) => {
        const { data, error } = await supabase.rpc('rpc_get_staff_transactions', { p_staff_id: staffId });
        if (error) throw error;
        return data;
    },

    getEarliestStaffJoiningDate: async () => {
        const { data, error } = await supabase
            .from('staff_records')
            .select('date_of_joining')
            .order('date_of_joining', { ascending: true })
            .limit(1);
        if (error) throw error;
        return data?.[0]?.date_of_joining || null;
    },

    getStaffQrCodeSignedUrl: async (filePath) => {
        const { data, error } = await supabase.storage
            .from('staff_payment_data')
            .createSignedUrl(filePath, 60 * 60); // 1 hour expiry
        if (error) throw error;
        return data?.signedUrl || null;
    },

    /**
     * Update staff status (e.g. Left -> Active or Active -> Left)
     */
    updateStaffStatus: async (staffId, status, role = null, salary = null) => {
        const { data, error } = await supabase.rpc('rpc_update_staff_status', {
            p_staff_id: staffId,
            p_status: status,
            p_role: role,
            p_salary: salary
        });
        if (error) throw error;
        if (!data.success) throw new Error(data.error);
        return data;
    },

    /**
     * Update employment details for active staff
     */
    updateStaffEmployment: async (staffId, role, salary) => {
        const { data, error } = await supabase.rpc('rpc_update_staff_employment', {
            p_staff_id: staffId,
            p_role: role,
            p_salary: salary
        });
        if (error) throw error;
        if (!data.success) throw new Error(data.error);
        return data;
    },

    // ==========================================
    // STAFF FLOW & MAPPINGS
    // ==========================================

    /**
     * Get hostels formatted for the staff flow mapping UI
     */
    getFlowHostels: async () => {
        const { data, error } = await supabase.rpc('rpc_get_flow_hostels');
        if (error) throw error;
        if (!data.success) throw new Error(data.error);
        return data;
    },

    /**
     * Get staff formatted for the staff flow mapping UI
     */
    getFlowStaff: async () => {
        const { data, error } = await supabase.rpc('rpc_get_flow_staff');
        if (error) throw error;
        if (!data.success) throw new Error(data.error);
        return data;
    },

    /**
     * Allocate staff to a specific hostel
     */
    allocateStaffToHostel: async (payload) => {
        const { data, error } = await supabase.rpc('rpc_allocate_staff_to_hostel', payload);
        if (error) throw error;
        if (!data.success) throw new Error(data.error);
        return data;
    },

    /**
     * Unassign staff from a specific hostel
     */
    unassignStaffFromHostel: async (staffId, hostelId) => {
        const { data, error } = await supabase.rpc('rpc_unassign_staff_from_hostel', {
            p_staff_id: staffId,
            p_hostel_id: hostelId
        });
        if (error) throw error;
        if (!data.success) throw new Error(data.error);
        return data;
    },

    // ==========================================
    // STAFF SALARIES
    // ==========================================

    /**
     * Fetch staff salaries for a specific month and optional hostel
     */
    getAdminStaffSalaries: async (month, hostelId) => {
        const { data, error } = await supabase.rpc('rpc_get_admin_staff_salaries', {
            p_salary_month: month,
            p_hostel_id: hostelId === 'all' ? null : hostelId
        });
        if (error) throw error;
        if (data && !data.success) throw new Error(data.error);
        return data;
    },

    /**
     * Process a staff member's salary payment
     */
    processStaffSalary: async (payload) => {
        const { data, error } = await supabase.rpc('rpc_process_staff_salary', payload);
        if (error) throw error;
        if (data && data.success === false) throw new Error(data.error);
        return data;
    }
};
