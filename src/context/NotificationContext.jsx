import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from '@/services/supabase'; // Ensure this path is correct

const NotificationContext = createContext(null);

export function useNotifications() {
    return useContext(NotificationContext);
}

// 1. Centralized Map for Modules to Event Types
export const MODULE_EVENT_MAP = {
    prebookings: ['prebooking_created', 'prebooking_updated'],
    complaints: ['complaint_new', 'complaint_cancelled', 'complaint_update'],
    leaves: ['leave_applied', 'leave_approved', 'leave_rejected', 'leave_verified'],
    visitors: ['visitor_new', 'visitor_approved', 'visitor_rejected'],
    overdue: ['overdue_report'],
    announcements: ['announcement_new'],
    system: ['system_alert', 'assignment_update', 'student_assigned', 'room_transfer', 'marked_as_left'],
    payments: ['payment_captured', 'payment_disabled', 'payment_enabled'],
    enquiries: ['enquiries_pending'],
    penalties: ['penalty_update']
};

export function NotificationProvider({ children, tenantId, isStaff = false }) {
    const [unreadCount, setUnreadCount] = useState(0);
    const [badgeCountsByType, setBadgeCountsByType] = useState({});
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const channelRef = useRef(null);

    const getRpcName = (base) => isStaff ? base.replace('notification', 'staff_notification').replace('module', 'staff_module') : base;
    const getTableName = () => isStaff ? 'staff_notifications' : 'tenant_notifications';
    const getIdField = () => isStaff ? 'staff_id' : 'tenant_id';

    // Calculate aggregated module badge counts
    const moduleBadges = useMemo(() => {
        const counts = {};
        for (const [module, types] of Object.entries(MODULE_EVENT_MAP)) {
            counts[module] = types.reduce((sum, type) => sum + (badgeCountsByType[type] || 0), 0);
        }
        return counts;
    }, [badgeCountsByType]);

    const fetchBadgeCounts = useCallback(async () => {
        try {
            const rpcName = isStaff ? 'rpc_get_staff_unread_badge_counts' : 'rpc_get_unread_badge_counts';
            const { data, error } = await supabase.rpc(rpcName);
            if (!error && data) {
                setBadgeCountsByType(data);
                // Total unread count is the sum of all types
                const total = Object.values(data).reduce((a, b) => a + b, 0);
                setUnreadCount(total);
            }
        } catch (error) {
            console.error('Error fetching badge counts:', error);
        }
    }, [isStaff]);

    const fetchNotifications = useCallback(async ({
        limit = 10, offset = 0, unreadOnly = false, append = false
    } = {}) => {
        setLoading(true);
        try {
            const { data, error } = await supabase.rpc(getRpcName('rpc_get_notifications'), {
                p_limit: limit,
                p_offset: offset,
                p_unread_only: unreadOnly
            });
            if (error) throw error;
            const fetched = data?.notifications ?? [];
            setNotifications(prev => append ? [...prev, ...fetched] : fetched);
            
            // Also refresh badge counts silently
            fetchBadgeCounts();
            return data;
        } catch (error) {
            console.error('Error fetching notifications:', error);
            return null;
        } finally {
            setLoading(false);
        }
    }, [isStaff, fetchBadgeCounts]);

    const markRead = useCallback(async (id) => {
        const target = notifications.find(n => n.id === id);
        if (!target || target.is_read) return;

        // Optimistic update
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
        setBadgeCountsByType(prev => ({
            ...prev,
            [target.type]: Math.max(0, (prev[target.type] || 0) - 1)
        }));

        try {
            await supabase.rpc(getRpcName('rpc_mark_notification_read'), { p_notification_id: id });
        } catch {
            fetchNotifications(); // rollback on failure
        }
    }, [notifications, fetchNotifications, isStaff]);

    const markModuleAsRead = useCallback(async (moduleName) => {
        const types = MODULE_EVENT_MAP[moduleName];
        if (!types) return;

        // Optimistic update
        setNotifications(prev => prev.map(n => types.includes(n.type) ? { ...n, is_read: true } : n));
        
        let reducedBy = 0;
        setBadgeCountsByType(prev => {
            const next = { ...prev };
            types.forEach(t => {
                if (next[t]) {
                    reducedBy += next[t];
                    next[t] = 0;
                }
            });
            return next;
        });
        setUnreadCount(prev => Math.max(0, prev - reducedBy));

        try {
            await supabase.rpc(getRpcName('rpc_mark_module_read'), { p_types: types });
        } catch {
            fetchBadgeCounts(); // rollback
        }
    }, [fetchBadgeCounts, isStaff]);

    const markAllRead = useCallback(async () => {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
        setBadgeCountsByType({});
        try {
            await supabase.rpc(getRpcName('rpc_mark_all_notifications_read'));
        } catch {
            fetchNotifications(); // rollback
        }
    }, [fetchNotifications, isStaff]);

    const deleteNotification = useCallback(async (id) => {
        const target = notifications.find(n => n.id === id);
        setNotifications(prev => prev.filter(n => n.id !== id));
        if (target && !target.is_read) {
            setUnreadCount(prev => Math.max(0, prev - 1));
            setBadgeCountsByType(prev => ({
                ...prev,
                [target.type]: Math.max(0, (prev[target.type] || 0) - 1)
            }));
        }
        try {
            await supabase.rpc(getRpcName('rpc_delete_notification'), { p_notification_id: id });
        } catch {
            fetchNotifications(); // rollback
        }
    }, [notifications, fetchNotifications, isStaff]);

    // Stable refs for callbacks used inside realtime subscription
    const fetchBadgeCountsRef = useRef(fetchBadgeCounts);
    const fetchNotificationsRef = useRef(fetchNotifications);
    useEffect(() => { fetchBadgeCountsRef.current = fetchBadgeCounts; }, [fetchBadgeCounts]);
    useEffect(() => { fetchNotificationsRef.current = fetchNotifications; }, [fetchNotifications]);

    // Initial data fetch — runs ONCE when tenantId is available
    const hasFetchedRef = useRef(false);
    useEffect(() => {
        if (!tenantId || hasFetchedRef.current) return;
        hasFetchedRef.current = true;
        fetchNotifications({ limit: 10 });
    }, [tenantId]); // eslint-disable-line react-hooks/exhaustive-deps

    // Realtime subscription — stable, does NOT depend on callback refs
    useEffect(() => {
        if (!tenantId) return;

        const suffix = Date.now().toString();
        let channel = supabase.channel(`notifications-${tenantId}-${suffix}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: getTableName(),
                    filter: `${getIdField()}=eq.${tenantId}`
                },
                (payload) => {
                    const newNotif = payload.new;
                    setNotifications(prev => [newNotif, ...prev]);
                    setUnreadCount(prev => prev + 1);
                    setBadgeCountsByType(prev => ({
                        ...prev,
                        [newNotif.type]: (prev[newNotif.type] || 0) + 1
                    }));
                }
            );

        if (isStaff) {
            // Debounced to avoid burst (bulk status update = many events)
            let debounceTimer = null;
            const debounced = () => { if (debounceTimer) clearTimeout(debounceTimer); debounceTimer = setTimeout(() => fetchBadgeCountsRef.current(), 300); };
            // Additional listeners for backend-calculated dynamic badges
            channel = channel
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'student_complaints' },
                    () => debounced()
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'visitor_passes' },
                    () => debounced()
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'warden_overdue_reports' },
                    () => debounced()
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'tenant_payments' },
                    () => debounced()
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'pre_bookings' },
                    () => debounced()
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'enquiries' },
                    () => debounced()
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'leave_requests' },
                    () => debounced()
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'announcements' },
                    () => debounced()
                );
        }

        channelRef.current = channel.subscribe((status) => {
            if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                setTimeout(() => fetchBadgeCountsRef.current(), 2000);
            }
        });

        // Polling + visibility fallback (30s) — ensures midnight expiry & reconnect
        const onVisible = () => { if (document.visibilityState === 'visible') fetchBadgeCountsRef.current(); };
        const interval = setInterval(() => { if (document.visibilityState === 'visible') fetchBadgeCountsRef.current(); }, 30000);
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onVisible);

        return () => {
            if (channelRef.current) supabase.removeChannel(channelRef.current);
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('focus', onVisible);
            if (debounceTimer) clearTimeout(debounceTimer);
        };
    }, [tenantId, isStaff]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <NotificationContext.Provider value={{
            unreadCount, 
            notifications, 
            loading,
            moduleBadges,
            fetchNotifications, 
            markRead, 
            markAllRead, 
            deleteNotification,
            markModuleAsRead,
            refreshBadgeCounts: fetchBadgeCounts
        }}>
            {children}
        </NotificationContext.Provider>
    );
}

