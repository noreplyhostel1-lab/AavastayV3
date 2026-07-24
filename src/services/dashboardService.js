import { supabase } from '@/services/supabase';

// =============================================================================
// DASHBOARD SERVICE
// Centralized data layer for the Admin Dashboard.
// All RPCs enforce multitenancy via auth.uid() inside the database.
// =============================================================================

/**
 * Fetch cached dashboard metrics (KPIs + Charts).
 * Uses lazy caching: if cache is fresh (< 5 min), returns instantly.
 * Otherwise recalculates, caches, and returns.
 */
export const getDashboardMetrics = async (forceRefresh = false) => {
    const { data, error } = await supabase.rpc('rpc_get_admin_dashboard_metrics', { p_force_refresh: forceRefresh });
    if (error) throw error;
    return data;
};

/**
 * Fetch the live activity feed (always fresh, non-cached).
 * Returns the latest payments, complaints, leave requests etc.
 */
export const getLiveFeed = async (limit = 10) => {
    const { data, error } = await supabase.rpc('rpc_get_admin_live_feed', { p_limit: limit });
    if (error) throw error;
    return data || [];
};

/**
 * Fetch prioritized action items (pending leaves, open tickets, etc).
 */
export const getActionItems = async () => {
    const { data, error } = await supabase.rpc('rpc_get_admin_action_items');
    if (error) throw error;
    return data || [];
};

/**
 * Subscribe to real-time dashboard events via Supabase Channels.
 * Listens for new payments and complaints scoped to admin's hostels.
 * 
 * @param {string[]} adminHostelIds - Array of hostel UUIDs owned by this admin
 * @param {Function} onNewEvent - Callback: (type: string, payload: object) => void
 * @returns {Function} Cleanup function to unsubscribe
 */
export const subscribeToLiveUpdates = (adminHostelIds, onNewEvent) => {
    if (!adminHostelIds || adminHostelIds.length === 0) {
        return () => {}; // No hostels, nothing to subscribe to
    }

    // Use a unique channel name to prevent "already subscribed" errors during React StrictMode/Hot Reloads
    const channelName = `admin-dashboard-live-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const channel = supabase
        .channel(channelName)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'tenant_payments',
            },
            (payload) => {
                // Client-side filter: only process events for this admin's hostels
                if (adminHostelIds.includes(payload.new.hostel_id)) {
                    onNewEvent('payment', payload.new);
                }
            }
        )
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'student_complaints',
            },
            (payload) => {
                if (adminHostelIds.includes(payload.new.hostel_id)) {
                    onNewEvent('complaint', payload.new);
                }
            }
        )
        .subscribe();

    // Return cleanup function
    return () => {
        supabase.removeChannel(channel);
    };
};

export const dashboardService = {
    getDashboardMetrics,
    getLiveFeed,
    getActionItems,
    subscribeToLiveUpdates,
};
