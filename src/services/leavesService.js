import { supabase } from '@/services/supabase';

export const leavesService = {
    /**
     * Refresh statuses (e.g. mark expired if past date)
     * and fetch all leave requests with tenant details
     */
    fetchAllLeaves: async () => {
        // 1. Refresh statuses
        const { error: refreshError } = await supabase.rpc('rpc_refresh_leave_statuses');
        if (refreshError) console.warn('Refresh error:', refreshError);

        // 2. Fetch leaves
        const { data, error } = await supabase
            .from('leave_requests')
            .select(`
                *,
                tenant:tenants(full_name, aava_id, profile_photo_url),
                stay:tenant_stays(status)
            `)
            .order('submitted_at', { ascending: false });

        if (error) throw error;
        let fetchedLeaves = data || [];

        // 3. Fetch signed URLs for photos
        const photoPaths = [...new Set(fetchedLeaves.map(l => l.tenant?.profile_photo_url).filter(Boolean))];

        if (photoPaths.length > 0) {
            const { data: urlsData, error: urlError } = await supabase.storage
                .from('tenant_public')
                .createSignedUrls(photoPaths, 60 * 60 * 12); // 12 hours expiry

            if (!urlError && urlsData) {
                const urlMap = urlsData.reduce((acc, curr) => {
                    if (!curr.error) acc[curr.path] = curr.signedUrl;
                    return acc;
                }, {});

                fetchedLeaves = fetchedLeaves.map(l => {
                    if (l.tenant?.profile_photo_url && urlMap[l.tenant.profile_photo_url]) {
                        return {
                            ...l,
                            tenant: {
                                ...l.tenant,
                                _signed_photo_url: urlMap[l.tenant.profile_photo_url]
                            }
                        };
                    }
                    return l;
                });
            }
        }
        return fetchedLeaves;
    },

    /**
     * Update the status of a leave request
     */
    updateLeaveStatus: async (leaveId, newStatus, remark) => {
        const { data, error } = await supabase.rpc('rpc_update_leave_status', {
            p_leave_id: leaveId,
            p_new_status: newStatus,
            p_remark: remark
        });
        if (error) throw error;
        return data; // { success, message, error }
    },

    /**
     * Listen for real-time leave request updates
     */
    subscribeToLeaveUpdates: (callback) => {
        return supabase
            .channel('admin_leaves')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'leave_requests' },
                callback
            )
            .subscribe();
    },

    /**
     * Remove real-time subscription
     */
    unsubscribe: (channel) => {
        return supabase.removeChannel(channel);
    }
};
