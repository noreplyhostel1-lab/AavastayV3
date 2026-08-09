import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/services/supabase';
import { setGlobalBlocked } from './subscriptionBlockStore';

// Persistent "this browser is blocked" marker. Once a block is detected, it is
// stored so a URL change / page reload can NEVER silently clear the lock -
// the app boots straight into the blocked modal and the server re-confirms.
const BLOCK_KEY = 'subscription_blocked';

const getMarker = () => {
    try { return localStorage.getItem(BLOCK_KEY); } catch { return null; }
};
const setMarker = () => {
    try { localStorage.setItem(BLOCK_KEY, '1'); } catch { }
};
const clearMarker = () => {
    try { localStorage.removeItem(BLOCK_KEY); } catch { }
};

// Guards a logged-in tenant/staff against hostel blocks:
// 1. IMMEDIATE backend-validated check on mount (login moment) via the
//    check_subscription_status RPC - the server is the source of truth.
// 2. INSTANT realtime lock/unlock: listens for UPDATEs on the user's hostel
//    row(s). When the master admin blocks a hostel, every device of that
//    hostel's tenants/staff locks the app with the modal.
// 3. RESILIENCE fallbacks: periodic re-validation (60s) + re-check on tab
//    focus/visibility change (mobile browsers kill WebSockets in background).
// 4. PERSISTENT lock: a localStorage marker survives reloads, so changing the
//    URL can't bypass the block; only an OK click (logout) or the admin
//    unblocking the hostel clears it.
export const useSubscriptionGuard = ({ hostelIds = [] }) => {
    const [blocked, setBlocked] = useState(false);
    const blockedRef = useRef(false);

    useEffect(() => {
        let active = true;

        // Optimistic restore: if this browser was blocked before a reload,
        // lock the app IMMEDIATELY on boot - the server re-confirms below.
        if (getMarker()) {
            blockedRef.current = true;
            setGlobalBlocked(true);
            if (active) setBlocked(true);
        }

        const triggerBlock = () => {
            if (blockedRef.current) return;
            blockedRef.current = true;
            setMarker();
            setGlobalBlocked(true);
            if (active) setBlocked(true);
        };

        const clearBlock = () => {
            if (!blockedRef.current && !getMarker()) return;
            blockedRef.current = false;
            clearMarker();
            setGlobalBlocked(false);
            if (active) setBlocked(false);
        };

        // Backend-validated check: server is the source of truth. Only an
        // explicit "not blocked" verdict may clear the lock - a missing
        // session or a failed call leaves the current state untouched.
        // NOTE: "admin_full_block" is EXCLUDED - a fully-blocked admin is
        // handled by AdminAuthContext (dashboard + profile only, no modal).
        // This guard only locks TENANTS and STAFF.
        const verify = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) return;
                const { data, error } = await supabase.rpc('check_subscription_status');
                if (error || !data) return;
                if (data.blocked && data.type !== 'admin_full_block' && data.type !== 'admin_account_hold') {
                    triggerBlock();
                } else {
                    clearBlock();
                }
            } catch (err) {
                // Never crash on a failed check - retry on the next tick
            }
        };

        // 1. Immediate backend-validated check the moment the guard mounts
        verify();

        // 2. Realtime instant lock/unlock on hostel block changes
        let channel = null;
        const ids = [...new Set(hostelIds)].filter(Boolean);
        if (ids.length > 0) {
            const base = (payload) => {
                if (payload.new) {
                    if (payload.new.is_blocked) triggerBlock();
                    else if (blockedRef.current) clearBlock();
                }
            };
            channel = supabase
                .channel(`subscription_guard_${Date.now()}`)
                .on(
                    'postgres_changes',
                    { event: 'UPDATE', schema: 'public', table: 'hostels', filter: `id=in.(${ids.join(',')})` },
                    base
                )
                // Also react to coverage changes (renewal / expiry) on the
                // admin_subscriptions table so the guard re-evaluates when a
                // hostel is renewed or the cron lapses, even with no hostel row
                // UPDATE.
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'admin_subscriptions', filter: `hostel_id=in.(${ids.join(',')})` },
                    () => verify()
                )
                .subscribe();
        }

        // 3. Fallbacks: periodic re-validation + focus/visibility re-check
        const interval = setInterval(verify, 60000);

        const onVisibility = () => {
            if (document.visibilityState === 'visible') verify();
        };
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('focus', verify);

        // 4. Auth lifecycle. On a reload the session restores via
        // INITIAL_SESSION (NOT SIGNED_IN) - re-verify in both cases so a
        // refreshed page gets re-locked fast. Sign-out clears the lock so the
        // modal always hides after OK.
        const authSub = supabase.auth.onAuthStateChange((event) => {
            if (event === 'SIGNED_OUT') {
                blockedRef.current = false;
                clearMarker();
                setGlobalBlocked(false);
                if (active) setBlocked(false);
            } else if (event === 'SIGNED_IN') {
                blockedRef.current = false;
                clearMarker();
                setGlobalBlocked(false);
                if (active) setBlocked(false);
                verify();
            } else if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
                verify();
            }
        });

        return () => {
            active = false;
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('focus', verify);
            const authSubscription = authSub?.data?.subscription ?? authSub?.data;
            authSubscription?.unsubscribe?.();
            if (channel) supabase.removeChannel(channel);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hostelIds.join(',')]);

    return blocked;
};
