import { supabase } from './supabase';

/**
 * Fetch visitor passes for the admin.
 * @param {string} hostelId - Optional hostel ID.
 * @param {string} viewMode - 'active' or 'history'.
 * @returns {Promise<Array>} Array of passes.
 */
export const getAdminVisitorPasses = async (hostelId, viewMode) => {
    const { data, error } = await supabase.rpc('rpc_admin_get_visitor_passes', {
        p_hostel_id: hostelId || null,
        p_view_mode: viewMode
    });
    if (error) throw error;
    return data || [];
};

/**
 * Validate or update the status of a visitor pass.
 * @param {string} passId - The visitor pass ID.
 * @param {string} status - 'Approved' or 'Rejected'.
 * @param {string} adminRemarks - Optional admin remarks.
 * @returns {Promise<void>}
 */
export const validateVisitorPass = async (passId, status, adminRemarks) => {
    const { error } = await supabase.rpc('rpc_admin_validate_visitor_pass', {
        p_pass_id: passId,
        p_status: status,
        p_admin_remarks: adminRemarks || null
    });
    if (error) throw error;
};

/**
 * Verify a visitor pass QR code.
 * @param {string} passId - The visitor pass UID.
 * @param {string} verifyToken - The verification token.
 * @returns {Promise<Object>} Verification result.
 */
export const verifyVisitorPassQR = async (passId, verifyToken) => {
    const { data, error } = await supabase.rpc('rpc_verify_visitor_pass_qr', {
        p_pass_uid: passId,
        p_verify_token: verifyToken
    });
    if (error) throw error;
    return data;
};

/**
 * Verify a leave QR code.
 * @param {string} leaveId - The leave ID.
 * @returns {Promise<Object>} Verification result.
 */
export const verifyLeaveQR = async (leaveId) => {
    const { data, error } = await supabase.rpc('rpc_verify_leave_qr', {
        p_leave_id: leaveId
    });
    if (error) throw error;
    return data;
};

/**
 * Subscribe to realtime updates for visitor passes.
 * @param {Function} callback - Function to call on update.
 * @returns {Object} The Supabase realtime channel.
 */
export const subscribeToVisitorPasses = (callback) => {
    const channel = supabase.channel('admin_passes_realtime')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'visitor_passes'
        }, () => {
            callback();
        })
        .subscribe();
    return channel;
};

/**
 * Unsubscribe from a realtime channel.
 * @param {Object} channel - The channel to unsubscribe from.
 */
export const unsubscribeFromVisitorPasses = (channel) => {
    if (channel) {
        supabase.removeChannel(channel);
    }
};
