import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from '@/services/supabase';
import { useAdminAuth } from '@/context/AdminAuthContext';
import {
    getAdminNotifications,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    deleteAdminNotification,
    getAdminBadgeCounts,
    markAdminModuleRead
} from '@/services/adminNotificationService';

const AdminNotificationContext = createContext(null);

// =============================================
// Centralized Map: Module Name -> Notification Types
// Add new modules here when expanding the notification system.
// =============================================
export const ADMIN_MODULE_EVENT_MAP = {
    enquiries: ['enquiries_pending'],
    prebookings: ['prebooking_created', 'prebooking_updated'],
    leaves: ['leave_applied'],
    announcements: ['announcement_new'],
    complaints: ['complaint_new', 'complaint_update'],
    penalties: ['penalty_new', 'penalty_update'],
    visitors: ['visitor_new'],
    overdue: ['overdue_report'],
    // payments: ['payment_captured'],
};

export const AdminNotificationProvider = ({ children, limit = 20 }) => {
    const { user } = useAdminAuth();
    const adminId = user?.id;

    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [hasMore, setHasMore] = useState(false);
    const [badgeCountsByType, setBadgeCountsByType] = useState({});

    // Use ref for debouncing to prevent excessive API calls
    const fetchTimerRef = useRef(null);

    // Calculate aggregated module badge counts (mirrors warden's moduleBadges)
    const moduleBadges = useMemo(() => {
        const counts = {};
        for (const [module, types] of Object.entries(ADMIN_MODULE_EVENT_MAP)) {
            counts[module] = types.reduce((sum, type) => sum + (badgeCountsByType[type] || 0), 0);
        }
        return counts;
    }, [badgeCountsByType]);

    const fetchBadgeCounts = useCallback(async () => {
        if (!adminId) return;
        try {
            const data = await getAdminBadgeCounts();
            setBadgeCountsByType(data);
        } catch (err) {
            console.error('Error fetching admin badge counts:', err);
        }
    }, [adminId]);

    const fetchNotifications = useCallback(async (offset = 0, isLoadMore = false) => {
        if (!adminId) return;
        
        try {
            !isLoadMore && setLoading(true);
            const data = await getAdminNotifications(limit, offset, false);
            
            if (isLoadMore) {
                setNotifications(prev => [...prev, ...data.notifications]);
            } else {
                setNotifications(data.notifications);
            }
            
            setUnreadCount(data.unread_count);
            setTotalCount(data.total_count);
            setHasMore(data.total_count > offset + data.notifications.length);
            setError(null);

            // Also refresh badge counts silently
            fetchBadgeCounts();
        } catch (err) {
            console.error('Error fetching admin notifications:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [adminId, limit, fetchBadgeCounts]);

    // Initial fetch
    const hasFetchedRef = useRef(false);
    useEffect(() => {
        if (!adminId || hasFetchedRef.current) return;
        hasFetchedRef.current = true;
        fetchNotifications();
    }, [adminId]); // eslint-disable-line react-hooks/exhaustive-deps

    // Stable refs for callbacks used inside realtime subscription
    const fetchBadgeCountsRef = useRef(fetchBadgeCounts);
    const fetchNotificationsRef = useRef(fetchNotifications);
    useEffect(() => { fetchBadgeCountsRef.current = fetchBadgeCounts; }, [fetchBadgeCounts]);
    useEffect(() => { fetchNotificationsRef.current = fetchNotifications; }, [fetchNotifications]);

    // Set up Supabase Realtime subscription
    useEffect(() => {
        if (!adminId) return;

        const suffix = Date.now().toString();
        const channel = supabase
            .channel(`admin_notifications_${adminId}_${suffix}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'admin_notifications',
                    filter: `admin_id=eq.${adminId}`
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
            )
            // Listen to enquiries table changes for live badge refresh
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'enquiries' },
                () => fetchBadgeCountsRef.current()
            )
            // Listen to leave_requests for live badge refresh
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'leave_requests' },
                () => fetchBadgeCountsRef.current()
            )
            // Listen to announcements for live badge refresh
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'announcements' },
                () => fetchBadgeCountsRef.current()
            )
            // Listen to complaints for live badge refresh
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'student_complaints' },
                () => fetchBadgeCountsRef.current()
            )
            // Listen to pre_bookings for live badge refresh
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'pre_bookings' },
                () => fetchBadgeCountsRef.current()
            )
            // Listen to tenant_penalties for live badge refresh
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'tenant_penalties' },
                () => fetchBadgeCountsRef.current()
            )
            // Listen to tenant_payments for live overdue badge refresh
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'tenant_payments' },
                () => fetchBadgeCountsRef.current()
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
            if (fetchTimerRef.current) clearTimeout(fetchTimerRef.current);
        };
    }, [adminId]); // eslint-disable-line react-hooks/exhaustive-deps

    const markAsRead = useCallback(async (id) => {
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
            await markAdminNotificationRead(id);
        } catch (err) {
            console.error('Failed to mark read:', err);
            fetchNotificationsRef.current(); // rollback
        }
    }, [notifications]);

    const markAllAsRead = useCallback(async () => {
        // Optimistic update
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
        setBadgeCountsByType({});

        try {
            await markAllAdminNotificationsRead();
        } catch (err) {
            console.error('Failed to mark all read:', err);
            fetchNotificationsRef.current(); // rollback
        }
    }, []);

    const markModuleAsRead = useCallback(async (moduleName) => {
        const types = ADMIN_MODULE_EVENT_MAP[moduleName];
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
            await markAdminModuleRead(types);
        } catch {
            fetchBadgeCountsRef.current(); // rollback
        }
    }, []);

    const removeNotification = useCallback(async (id) => {
        const target = notifications.find(n => n.id === id);
        setNotifications(prev => prev.filter(n => n.id !== id));
        setTotalCount(prev => Math.max(0, prev - 1));
        if (target && !target.is_read) {
            setUnreadCount(prev => Math.max(0, prev - 1));
            setBadgeCountsByType(prev => ({
                ...prev,
                [target.type]: Math.max(0, (prev[target.type] || 0) - 1)
            }));
        }
        try {
            await deleteAdminNotification(id);
        } catch (err) {
            console.error('Failed to delete:', err);
            fetchNotificationsRef.current(); // rollback
        }
    }, [notifications]);

    const loadMore = useCallback(() => {
        if (!loading && hasMore) {
            fetchNotifications(notifications.length, true);
        }
    }, [loading, hasMore, notifications.length, fetchNotifications]);

    const refresh = useCallback(() => fetchNotifications(0, false), [fetchNotifications]);

    return (
        <AdminNotificationContext.Provider value={{
            notifications,
            unreadCount,
            totalCount,
            loading,
            error,
            hasMore,
            loadMore,
            moduleBadges,
            markAsRead,
            markAllAsRead,
            markModuleAsRead,
            removeNotification,
            refresh
        }}>
            {children}
        </AdminNotificationContext.Provider>
    );
};

export const useAdminNotifications = () => {
    const context = useContext(AdminNotificationContext);
    if (!context) {
        throw new Error("useAdminNotifications must be used within an AdminNotificationProvider");
    }
    return context;
};
