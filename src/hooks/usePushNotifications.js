import { useEffect, useRef } from 'react';
import { supabase } from '@/services/supabase';
import { useNavigate } from 'react-router-dom';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
}

/**
 * Unsubscribes active ServiceWorker PushSubscription and unbinds user endpoint in Supabase.
 * Call this function on LOGOUT across all Auth Contexts (Student, Warden, Admin).
 */
export async function unregisterPushSubscription() {
    try {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
        
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (subscription) {
            const endpoint = subscription.endpoint;
            // 1. Remove database subscription mapping for current user
            await supabase.rpc('rpc_remove_user_push_subscription', { p_endpoint: endpoint }).catch(() => {});

            // 2. Unsubscribe browser PushManager to invalidate device push token
            await subscription.unsubscribe();
        } else {
            await supabase.rpc('rpc_remove_user_push_subscription', {}).catch(() => {});
        }
    } catch (err) {
        console.warn('[Push] Unregister push subscription cleanup error:', err.message || err);
    }
}

export function usePushNotifications() {
    // Only attempt registration once per mount to avoid unhandled loops
    const hasAttempted = useRef(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!hasAttempted.current) {
            hasAttempted.current = true;
            registerPush();
        }
        
        // Handle seamless deep linking from Service Worker push notifications
        const handleMessage = (event) => {
            if (event.data && event.data.type === 'PUSH_NOTIFICATION_CLICK') {
                if (event.data.url) {
                    navigate(event.data.url);
                }
            }
        };
        navigator.serviceWorker?.addEventListener('message', handleMessage);
        return () => navigator.serviceWorker?.removeEventListener('message', handleMessage);
    }, [navigate]);

    async function registerPush() {
        try {
            if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
                console.warn('[Push] Service Worker or PushManager not supported on this browser.');
                return;
            }
            if (!VAPID_PUBLIC_KEY) {
                console.warn('[Push] VAPID_PUBLIC_KEY is missing from environment.');
                return;
            }

            // Register SW and wait until it's fully active (critical for mobile)
            await navigator.serviceWorker.register('/sw.js');
            const registration = await navigator.serviceWorker.ready;

            let subscription = await registration.pushManager.getSubscription();

            if (!subscription) {
                // Return silently if permission denied earlier to avoid pestering the user
                if (Notification.permission === 'denied') return;

                const permission = await Notification.requestPermission();
                if (permission !== 'granted') return;

                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
                });
            }

            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            // STEP 1: Save via exclusive RPC mapping to dissociate any previous user (e.g. Student -> Warden)
            const { error: rpcErr } = await supabase.rpc('rpc_save_user_push_subscription', {
                p_endpoint: subscription.endpoint,
                p_subscription_json: subscription.toJSON(),
                p_user_agent: navigator.userAgent
            });

            // Fallback to Edge function if RPC is unavailable
            if (rpcErr) {
                await supabase.functions.invoke('save-push-subscription', {
                    body: { subscription: subscription.toJSON(), userAgent: navigator.userAgent }
                }).catch(() => {});
            }

        } catch (err) {
            console.warn('Push registration failed (non-fatal):', err.message || err);
        }
    }
}
