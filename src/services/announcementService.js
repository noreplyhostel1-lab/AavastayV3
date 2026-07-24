import { supabase } from './supabase';

/**
 * Fetch announcements based on view mode with pagination
 * @param {string} viewMode - 'active' or 'history'
 * @param {number} limit - max number of rows to return
 * @param {number} offset - offset for pagination
 * @returns {Promise<Array>} Array of announcements
 */
export const getAnnouncements = async (viewMode, limit = 20, offset = 0) => {
    const { data, error } = await supabase.rpc('rpc_get_announcements', { 
        p_view_mode: viewMode,
        p_limit: limit,
        p_offset: offset
    });
    if (error && error.code !== '42883') throw error; // Ignore function missing error during setup
    return data || [];
};

/**
 * Fetch announcement statistics
 * @returns {Promise<Object>} Object containing active, history, total counts
 */
export const getAnnouncementStats = async () => {
    const { data, error } = await supabase.rpc('rpc_get_announcement_stats');
    if (error) {
        if (error.code !== '42P01' && error.code !== '42883') {
            console.error('Failed stats:', error);
        }
        return null;
    }
    return data;
};

/**
 * Create or update an announcement
 * @param {Object} params - The announcement parameters
 * @returns {Promise<Object>} The response data containing success status and message
 */
export const manageAnnouncement = async (params) => {
    const { data, error } = await supabase.rpc('rpc_manage_announcement', {
        p_announcement_id: params.id || null,
        p_title: params.title,
        p_content: params.content,
        p_end_date: params.endDate,
        p_is_all_hostels: params.isAllHostels,
        p_target_hostel_ids: params.targetHostelIds
    });

    if (error) {
        if (error.code === '42P01') {
            throw new Error('Database table "announcements" does not exist yet!');
        }
        throw error;
    }

    if (!data?.success) {
        throw new Error(data?.error || 'Failed to publish announcement');
    }

    return data;
};

/**
 * Delete an announcement
 * @param {string} announcementId - The ID of the announcement to delete
 * @returns {Promise<Object>} The response data
 */
export const deleteAnnouncement = async (announcementId) => {
    const { data, error } = await supabase.rpc('rpc_delete_announcement', { p_announcement_id: announcementId });
    if (error) throw error;
    if (data && !data.success) throw new Error(data.error);
    return data;
};
