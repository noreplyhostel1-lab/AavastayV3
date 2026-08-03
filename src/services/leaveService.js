import { supabase } from '@/services/supabase';

/**
 * CENTRALIZED LEAVE SERVICE LAYER
 * -----------------------------------------------------------------------------
 * Single source of truth for ALL leave-domain operations across the three
 * portals (Student / Warden / Admin). Changes here apply everywhere.
 *
 * Data-access strategy (per requirements):
 *   - Student : direct RLS-secured table query (single table, own rows only)
 *   - Admin   : RPC (multi-table display joins + cross-table search + COUNT)
 *   - Warden  : RPC (multi-table join + 3-part temporal guard + COUNT)
 * Mutations always go through SECURITY DEFINER RPCs that enforce multitenancy
 * guards server-side; RLS remains the defense-in-depth backstop.
 */

export const LEAVE_STATUSES = {
    PENDING: 'Pending',
    APPROVED: 'Approved',
    VERIFIED: 'Verified',
    REJECTED: 'Rejected',
    EXPIRED: 'Expired'
};

const SIGNED_URL_EXPIRY = 60 * 60 * 12; // 12 hours

const withSignedPhotoUrls = async (rows) => {
    const photoPaths = [...new Set(rows.map(l => l?.tenant?.profile_photo_url).filter(Boolean))];
    if (photoPaths.length === 0) return rows;

    const { data: urlsData, error: urlError } = await supabase.storage
        .from('tenant_public')
        .createSignedUrls(photoPaths, SIGNED_URL_EXPIRY);

    if (urlError || !urlsData) return rows;

    const urlMap = urlsData.reduce((acc, curr) => {
        if (!curr.error) acc[curr.path] = curr.signedUrl;
        return acc;
    }, {});

    return rows.map(l => {
        const path = l?.tenant?.profile_photo_url;
        if (path && urlMap[path]) {
            return { ...l, tenant: { ...l.tenant, _signed_photo_url: urlMap[path] } };
        }
        return l;
    });
};

export const leaveService = {
    // ─────────────────────────── STUDENT ───────────────────────────
    /**
     * Submit a new leave application (secure RPC handles overlap + validation).
     */
    applyForLeave: async ({
        fromDate,
        toDate,
        type,
        destination,
        reason,
        guardianName,
        guardianContact
    }) => {
        const { data, error } = await supabase.rpc('rpc_apply_for_leave', {
            p_from_date: fromDate,
            p_to_date: toDate,
            p_type: type,
            p_destination: destination,
            p_reason: reason,
            p_guardian_name: guardianName || null,
            p_guardian_contact: guardianContact || null
        });
        if (error) throw error;
        if (data && data.success === false) throw new Error(data.error);
        return data;
    },

    /**
     * Fetch the student's own leave history (RLS-secured direct query, paginated).
     * @returns {{ rows: Array, totalCount: number }}
     */
    fetchStudentLeaves: async ({ tenantId, page = 1, pageSize = 5 }) => {
        if (!tenantId) return { rows: [], totalCount: 0 };

        // Silently auto-expire past-dated leaves before reading
        await supabase.rpc('rpc_refresh_leave_statuses');

        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;

        const { data, count, error } = await supabase
            .from('leave_requests')
            .select('*', { count: 'exact' })
            .eq('tenant_id', tenantId)
            .order('submitted_at', { ascending: false })
            .range(from, to);

        if (error) throw error;
        return { rows: data || [], totalCount: count || 0 };
    },

    // ─────────────────────────── ADMIN ───────────────────────────
    /**
     * Paginated + searchable admin leave board (RPC enforces own-hostel isolation).
     * @param {object} params
     * @param {'live'|'history'} params.viewMode
     * @param {number} params.page - 1-indexed
     * @param {number} params.pageSize
     * @param {string} params.statusFilter - 'All' or a specific status
     * @param {string} params.searchQuery
     * @returns {{ rows: Array, totalCount: number }}
     */
    fetchAdminLeaves: async ({
        viewMode = 'live',
        page = 1,
        pageSize = 8,
        statusFilter = 'All',
        searchQuery = ''
    }) => {
        const { data, error } = await supabase.rpc('rpc_admin_get_leave_requests_page', {
            p_view_mode: viewMode,
            p_limit: pageSize,
            p_offset: (page - 1) * pageSize,
            p_status_filter: statusFilter || 'All',
            p_search: searchQuery || null
        });

        if (error) throw error;
        if (data && !data.success) throw new Error(data.error || 'Failed to fetch leaves.');

        const rows = await withSignedPhotoUrls(data?.data || []);
        return { rows, totalCount: data?.total_count || 0 };
    },

    /**
     * Lightweight live-tab badge counts (RLS-scoped to own hostels).
     * @returns {{ active: number, history: number }}
     */
    fetchAdminLeaveCounts: async () => {
        const { count: active, error: activeErr } = await supabase
            .from('leave_requests')
            .select('id', { count: 'exact', head: true })
            .in('status', [LEAVE_STATUSES.PENDING, LEAVE_STATUSES.APPROVED]);

        const { count: history, error: historyErr } = await supabase
            .from('leave_requests')
            .select('id', { count: 'exact', head: true })
            .not('status', 'in', `("${LEAVE_STATUSES.PENDING}","${LEAVE_STATUSES.APPROVED}")`);

        if (activeErr) throw activeErr;
        if (historyErr) throw historyErr;
        return { active: active || 0, history: history || 0 };
    },

    /**
     * Admin approves/rejects a leave (RPC guards hostel ownership + generates LVTRK token).
     */
    updateAdminLeaveStatus: async (leaveId, newStatus, remark) => {
        const { data, error } = await supabase.rpc('rpc_update_leave_status', {
            p_leave_id: leaveId,
            p_new_status: newStatus,
            p_reviewer_remark: remark || null
        });
        if (error) throw error;
        return data; // { success, message, error }
    },

    // ─────────────────────────── WARDEN ───────────────────────────
    /**
     * Paginated + searchable warden leave board (RPC enforces 3-part temporal guard).
     * @returns {{ rows: Array, totalCount: number }}
     */
    fetchWardenLeaves: async ({
        viewMode = 'active',
        page = 1,
        pageSize = 10,
        searchQuery = ''
    }) => {
        const { data, error } = await supabase.rpc('rpc_warden_get_leave_requests_page', {
            p_view_mode: viewMode,
            p_limit: pageSize,
            p_offset: (page - 1) * pageSize,
            p_search: searchQuery || null
        });

        if (error) throw error;
        if (data && !data.success) throw new Error(data.error || 'Failed to fetch leaves.');

        return { rows: data?.data || [], totalCount: data?.total_count || 0 };
    },

    /**
     * Warden approves/rejects a leave (RPC enforces assignment guard).
     */
    updateWardenLeaveStatus: async (leaveId, newStatus, remark) => {
        const { data, error } = await supabase.rpc('rpc_warden_update_leave_request', {
            p_leave_id: leaveId,
            p_status: newStatus,
            p_reviewer_remark: remark || null
        });
        if (error) throw error;
        if (data && !data.success) throw new Error(data.error);
        return data;
    },

    // ─────────────────────── QR / SHARED ───────────────────────
    /**
     * Admin verifies a leave QR by leave_id (RPC enforces own-hostel guard).
     */
    verifyLeaveQr: async (leaveId) => {
        const { data, error } = await supabase.rpc('rpc_verify_leave_qr', {
            p_leave_id: leaveId
        });
        if (error) throw error;
        return data;
    },

    /**
     * Warden scans a raw LVTRK-* token at the gate (RPC enforces assignment guard).
     */
    scanLeaveToken: async (token) => {
        const { data, error } = await supabase.rpc('rpc_warden_scan_leave_qr', {
            p_token: token
        });
        if (error) throw error;
        return data;
    },

    /**
     * Auto-expire past-dated Pending/Approved leaves.
     */
    refreshLeaveStatuses: async () => {
        const { error } = await supabase.rpc('rpc_refresh_leave_statuses');
        if (error) throw error;
    },

    /**
     * Resolve reviewer identities for audit traces (RPC bypasses RLS on purpose).
     */
    getReviewerDetails: async (userIds) => {
        const uniqueIds = [...new Set(userIds.filter(Boolean))];
        if (uniqueIds.length === 0) return [];
        const { data, error } = await supabase.rpc('rpc_get_reviewer_details', {
            p_user_ids: uniqueIds
        });
        if (error) throw error;
        return data || [];
    },

    // ───────────────────────── REALTIME ─────────────────────────
    /**
     * Subscribe to any leave_requests change (scoped client-side by RLS filters).
     */
    subscribeToLeaveUpdates: (callback) => {
        return supabase
            .channel(`leave_updates_${Date.now()}_${Math.random().toString(36).substring(7)}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'leave_requests' },
                callback
            )
            .subscribe();
    },

    unsubscribe: (channel) => {
        if (channel) supabase.removeChannel(channel);
    }
};
