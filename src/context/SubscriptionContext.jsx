import React, { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    getMySubscription, getMySubscriptions, getSubscriptionSnapshot, getUserId,
    invalidateSubscriptionCache, planCan, planHasCapacity, getSelectedHostelId,
    setSelectedHostelId, UDAY_FALLBACK,
    isActivePaidSubscription, getPaidHostelIds,
} from '@/services/subscriptionService';
import { supabase } from '@/services/supabase';
import { useNavigate } from 'react-router-dom';
import UpgradeModal from '@/components/UpgradeModal';

const SubscriptionContext = createContext({});

// Feature -> upgrade modal copy.
const UPGRADE_COPY = {
    rent_agreement: {
        title: 'Rent Agreement System',
        message: 'Digital rent agreements are a paid feature. Upgrade your subscription to unlock the Rent Agreement System for this hostel.'
    },
    pre_booking: {
        title: 'Pre-Booking',
        message: 'The Pre-Booking module is a paid feature. Upgrade your subscription to start accepting pre-bookings for this hostel.'
    },
    qr_checkin: {
        title: 'QR Check-In System',
        message: 'QR-based attendance check-in is a paid feature. Upgrade your subscription to activate QR check-in for this hostel.'
    },
    visitor_passes: {
        title: 'Visitor Passes',
        message: 'Digital visitor passes are a paid feature. Upgrade your subscription to manage visitor passes for this hostel.'
    },
    staff_management: {
        title: 'Staff Management',
        message: 'Staff management (directory, salaries, petty cash) is a paid feature. Upgrade your subscription to add staff to this hostel.'
    },
    staff: {
        title: 'Staff Management',
        message: 'Staff management is a paid feature. Upgrade your subscription to add staff to this hostel.'
    },
    salary: {
        title: 'Staff Salary',
        message: 'Staff salary management is a paid feature. Upgrade your subscription to process salaries for this hostel.'
    },
    petty_cash: {
        title: 'Petty Cash',
        message: 'Petty cash management is a paid feature. Upgrade your subscription to manage petty cash for this hostel.'
    },
    digital_signature: {
        title: 'Digital Signature',
        message: 'Digital signature uploads are a paid feature. Upgrade your subscription to upload signatures for this hostel.'
    },
    financial_controls: {
        title: 'Financial Controls',
        message: 'Financial controls (online payments toggle) are a paid feature. Upgrade your subscription to manage them for this hostel.'
    },
    warden_payment_access: {
        title: 'Warden Payment Access',
        message: 'Warden payment access control is a paid feature. Upgrade your subscription to manage warden access for this hostel.'
    },
    student_onboarding: {
        title: 'Student Onboarding Mode',
        message: 'The student onboarding demo mode is a paid feature. Upgrade your subscription to unlock it for this hostel.'
    },
    hostels: {
        title: 'Add Another Hostel',
        message: 'The plan on this hostel allows only 1 property. Upgrade your subscription to manage multiple properties.'
    },
    students: {
        title: 'Student Limit Reached',
        message: 'The plan on this hostel allows managing up to 5 students. Upgrade your subscription to add more students.'
    },
    announcements: {
        title: 'Announcement Limit Reached',
        message: 'The plan on this hostel allows posting 1 announcement. Upgrade your subscription to post more.'
    },
    student_app: {
        title: 'Student App Access',
        message: 'Students can access the student app only on a paid plan. Upgrade the subscription of their hostel to grant them access.'
    },
    wifi: {
        title: 'Wi-Fi Configuration',
        message: 'Wi-Fi configuration is a paid feature. Upgrade your subscription to manage Wi-Fi settings for this hostel.'
    },
    mess_menu: {
        title: 'Mess Menu Management',
        message: 'Mess menu management is a paid feature. Upgrade your subscription to manage mess menus for this hostel.'
    },
};

export const SubscriptionProvider = ({ children }) => {
    const navigate = useNavigate();
    const [subscriptions, setSubscriptions] = useState([]);          // all per-hostel
    const [subscription, setSubscription] = useState(null);          // selected hostel
    const [selectedHostelId, setSelectedHostelIdState] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [upgradeRequest, setUpgradeRequest] = useState(null);
    const loadRef = useRef(null);

    const refresh = useCallback(async (opts = {}) => {
        if (!opts.force && loadRef.current) return loadRef.current;
        loadRef.current = (async () => {
            try {
                const subs = await getMySubscriptions({ force: !!opts.force });
                setSubscriptions(subs);
                const selectedId = await getSelectedHostelId();
                const match = subs.find((s) => s.hostel_id === selectedId);
                let next = match || subs[0] || null;

                // Prefer a PAID/active hostel whenever the resolved selection is
                // a free (Uday) or expired plan but a paid plan exists - so paid
                // modules (sidebar locks etc.) unlock immediately for the admin.
                if (next && !isActivePaidSubscription(next)) {
                    const paid = subs.find((s) => isActivePaidSubscription(s));
                    if (paid) {
                        next = paid;
                        await setSelectedHostelId(paid.hostel_id);
                    }
                }

                setSubscription(next);
                setSelectedHostelIdState(next?.hostel_id ?? null);
                setError(null);
            } catch (err) {
                setError(err?.message || 'Failed to load your subscription.');
            } finally {
                setLoading(false);
                loadRef.current = null;
            }
        })();
        return loadRef.current;
    }, []);

    useEffect(() => {
        // INSTANT RENDER: apply the last-known snapshot of the selected
        // hostel immediately (sidebar locks / route gates never wait).
        let cancelled = false;
        (async () => {
            const snap = await getSubscriptionSnapshot();
            if (cancelled || !snap) return;
            setSubscription(snap);
            setSelectedHostelIdState(snap.hostel_id ?? null);
            setLoading(false);
        })();

        // ...then fetch the fresh per-hostel plans in the background.
        refresh();

        return () => { cancelled = true; };
    }, [refresh]);

    // REALTIME: the moment one of this admin's subscription rows changes
    // (upgrade, master-admin grant, auto-assign), force a fresh read.
    // postgres_changes is RLS-scoped: only rows the user can SELECT (their
    // own hostels, or all hostels for the master admin) are delivered.
    useEffect(() => {
        let channel = null;
        let cancelled = false;
        (async () => {
            const uid = await getUserId();
            if (cancelled || !uid || uid === 'anon') return;
            channel = supabase
                .channel('realtime:subscription')
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'hostel_subscriptions' },
                    () => {
                        console.log('%c[REALTIME] subscription row changed - refreshing plans', 'color:#7c3aed;font-weight:bold;');
                        refresh({ force: true });
                    },
                )
                .subscribe();
        })();
        return () => {
            cancelled = true;
            if (channel) supabase.removeChannel(channel);
        };
    }, [refresh]);

    // Cross-tab + visibility edge cases:
    // 1) Other tab paid / cleared snapshot -> storage event 2) Tab was hidden
    // during expiry -> on visible, snapshot may be stale Vistaar even within
    // 3-min TTL (we now also check expires_at in snapshot). Force refresh.
    useEffect(() => {
        let bc = null;
        try {
            const setup = async () => {
                const uid = await getUserId();
                if (!uid || uid === 'anon') return;
                bc = new BroadcastChannel(`aavastay-sub-${uid}`);
                bc.onmessage = (e) => {
                    if (e.data?.type === 'invalidate') refresh({ force: true });
                };
            };
            setup();
        } catch {}
        const onStorage = (e) => {
            if (e.key && e.key.startsWith('aavastay:subscription:invalidate:')) refresh({ force: true });
        };
        const onVisible = () => {
            if (document.visibilityState === 'visible') refresh({ force: true });
        };
        window.addEventListener('storage', onStorage);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.removeEventListener('storage', onStorage);
            document.removeEventListener('visibilitychange', onVisible);
            try { bc && bc.close(); } catch {}
        };
    }, [refresh]);

    const invalidate = useCallback(() => {
        invalidateSubscriptionCache().finally(() => refresh({ force: true }));
    }, [refresh]);

    const selectHostel = useCallback(async (hostelId) => {
        await setSelectedHostelId(hostelId);
        const subs = await getMySubscriptions();
        const match = subs.find((s) => s.hostel_id === hostelId);
        if (match) {
            setSubscription(match);
            setSelectedHostelIdState(hostelId);
        }
    }, []);

    const subscriptionForHostel = useCallback((hostelId) => {
        if (!hostelId) return subscription;
        return subscriptions.find((s) => s.hostel_id === hostelId) || null;
    }, [subscriptions, subscription]);

    const can = useCallback((feature) => planCan(subscription, feature), [subscription]);

    // Hostels with a PAID + ACTIVE plan. Used to hide non-paid (free/expired)
    // hostels from paid modules. When the admin has NO paid hostel at all,
    // every hostel is treated as visible so free-only admins keep working.
    const paidHostelIds = useMemo(() => getPaidHostelIds(subscriptions), [subscriptions]);

    const isHostelManaged = useCallback((hostelId) => {
        if (!hostelId) return true;
        if (paidHostelIds.length === 0) return true; // free-only admin: show all
        return paidHostelIds.includes(hostelId);
    }, [paidHostelIds]);

    const canForHostel = useCallback((hostelId, feature) => {
        if (!hostelId) return can(feature);
        return planCan(subscriptionForHostel(hostelId), feature);
    }, [can, subscriptionForHostel]);

    const hasCapacity = useCallback((resource, usedCount = 0) => {
        if (usedCount == null) usedCount = Number(subscription?.usage?.[resource] ?? 0);
        return planHasCapacity(subscription, resource, usedCount);
    }, [subscription]);

    const hasCapacityForHostel = useCallback((hostelId, resource, usedCount = 0) => {
        return planHasCapacity(subscriptionForHostel(hostelId), resource, usedCount);
    }, [subscriptionForHostel]);

    const requestUpgrade = useCallback((feature, overrides = {}) => {
        const copy = UPGRADE_COPY[feature] || {};
        setUpgradeRequest({
            feature,
            title: overrides.title || copy.title || 'Upgrade Required',
            message: overrides.message || copy.message || 'This feature requires a paid subscription. Please upgrade your plan to unlock it.'
        });
    }, []);

    const closeUpgrade = useCallback(() => setUpgradeRequest(null), []);

    const value = useMemo(() => ({
        subscription,
        subscriptions,
        paidHostelIds,
        isHostelManaged,
        selectedHostelId,
        loading,
        error,
        refresh,
        invalidate,
        selectHostel,
        can,
        canForHostel,
        hasCapacity,
        hasCapacityForHostel,
        subscriptionForHostel,
        requestUpgrade,
        closeUpgrade
    }), [subscription, subscriptions, paidHostelIds, isHostelManaged, selectedHostelId, loading, error, refresh, invalidate, selectHostel, can, canForHostel, hasCapacity, hasCapacityForHostel, subscriptionForHostel, requestUpgrade, closeUpgrade]);

    return (
        <SubscriptionContext.Provider value={value}>
            {children}
            <UpgradeModal 
                isOpen={!!upgradeRequest}
                onClose={closeUpgrade}
                title={upgradeRequest?.title}
                description={upgradeRequest?.message}
                onUpgrade={() => {
                    closeUpgrade();
                    navigate('/admin/profile?tab=subscription');
                }}
            />
        </SubscriptionContext.Provider>
    );
};

export const useSubscription = () => useContext(SubscriptionContext);