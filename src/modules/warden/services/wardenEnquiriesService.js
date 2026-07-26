import { supabase } from '@/services/supabase';

/**
 * Fetches warden enquiries list via RPC
 */
export async function fetchWardenEnquiriesRecords() {
    const { data, error } = await supabase.rpc('rpc_warden_get_enquiries');
    if (error) throw error;
    if (data && data.success) {
        return data.data || [];
    }
    throw new Error(data?.error || 'Failed to fetch enquiries');
}

/**
 * Updates an enquiry's status via RPC
 */
export async function updateEnquiryStatusRPC(enquiryId, newStatus) {
    const { data, error } = await supabase.rpc('rpc_update_enquiry_status', {
        p_enquiry_id: enquiryId,
        p_status: newStatus
    });
    if (error || !data?.success) {
        throw new Error(data?.error || 'Failed to update status');
    }
    return data;
}
