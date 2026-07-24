import { supabase } from '@/services/supabase';

export const getAdminNotifications = async (limit = 10, offset = 0, unreadOnly = false) => {
    const { data, error } = await supabase.rpc('rpc_get_admin_notifications', {
        p_limit: limit,
        p_offset: offset,
        p_unread_only: unreadOnly
    });
    if (error) throw error;
    return data; // { notifications, unread_count, total_count }
};

export const markAdminNotificationRead = async (notificationId) => {
    const { error } = await supabase.rpc('rpc_mark_admin_notification_read', { p_notification_id: notificationId });
    if (error) throw error;
};

export const markAllAdminNotificationsRead = async () => {
    const { data, error } = await supabase.rpc('rpc_mark_all_admin_notifications_read');
    if (error) throw error;
    return data;
};

export const deleteAdminNotification = async (notificationId) => {
    const { error } = await supabase.rpc('rpc_delete_admin_notification', { p_notification_id: notificationId });
    if (error) throw error;
};

export const saveAdminPushSubscription = async (subscription, userAgent = navigator.userAgent) => {
    const endpoint = subscription.endpoint;
    const { error } = await supabase.rpc('rpc_save_admin_push_subscription', {
        p_subscription: subscription,
        p_endpoint: endpoint,
        p_user_agent: userAgent
    });
    if (error) throw error;
};

// =============================================
// Badge System RPCs (mirrors warden's NotificationContext)
// =============================================

export const getAdminBadgeCounts = async () => {
    const { data, error } = await supabase.rpc('rpc_get_admin_unread_badge_counts');
    if (error) throw error;
    return data || {};
};

export const markAdminModuleRead = async (types) => {
    const { data, error } = await supabase.rpc('rpc_mark_admin_module_read', { p_types: types });
    if (error) throw error;
    return data;
};
