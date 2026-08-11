import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { getMySubscription, getSubscriptionSnapshot, getUserId, invalidateSubscriptionCache, planCan, planHasCapacity } from '@/services/subscriptionService';
import { supabase } from '@/services/supabase';
import UpgradeSubscriptionModal from '@/components/UpgradeSubscriptionModal';

const SubscriptionContext = createContext({});

// Feature -> upgrade modal copy.
const UPGRADE_COPY = {
    rent_agreement: {
        title: 'Rent Agreement System',
        message: 'Digital rent agreements are a paid feature. Upgrade your subscription to unlock the Rent Agreement System for your hostels.'
    },
    pre_booking: {
        title: 'Pre-Booking',
        message: 'The Pre-Booking module is a paid feature. Upgrade your subscription to start accepting pre-bookings.'
    },
    qr_checkin: {
        title: 'QR Check-In System',
        message: 'QR-based attendance check-in is a paid feature. Upgrade your subscription to activate QR check-in.'
    },
    visitor_passes: {
        title: 'Visitor Passes',
        message: 'Digital visitor passes are a paid feature. Upgrade your subscription to manage visitor passes.'
    },
    staff_management: {
        title: 'Staff Management',
        message: 'Staff management (directory, salaries, petty cash) is a paid feature. Upgrade your subscription to add staff.'
    },
    staff: {
        title: 'Staff Management',
        message: 'Staff management is a paid feature. Upgrade your subscription to add staff to your hostel.'
    },
    salary: {
        title: 'Staff Salary',
        message: 'Staff salary management is a paid feature. Upgrade your subscription to process salaries.'
    },
    petty_cash: {
        title: 'Petty Cash',
        message: 'Petty cash management is a paid feature. Upgrade your subscription to manage petty cash.'
    },
    digital_signature: {
        title: 'Digital Signature',
        message: 'Digital signature uploads are a paid feature. Upgrade your subscription to upload signatures.'
    },
    financial_controls: {
        title: 'Financial Controls',
        message: 'Financial controls (online payments toggle) are a paid feature. Upgrade your subscription to manage them.'
    },
    warden_payment_access: {
        title: 'Warden Payment Access',
        message: 'Warden payment access control is a paid feature. Upgrade your subscription to manage warden access.'
    },
    student_onboarding: {
        title: 'Student Onboarding Mode',
        message: 'The student onboarding demo mode is a paid feature. Upgrade your subscription to unlock it.'
    },
    hostels: {
        title: 'Add Another Hostel',
        message: 'Your current plan allows only 1 hostel. Upgrade your subscription to manage multiple properties.'
    },
    students: {
        title: 'Student Limit Reached',
        message: 'Your current plan allows managing up to 5 students. Upgrade your subscription to add more students.'
    },
    announcements: {
        title: 'Announcement Limit Reached',
        message: 'Your current plan allows posting 1 announcement. Upgrade your subscription to post more.'
    },
    student_app: {
        title: 'Student App Access',
        message: 'Your students can access the student app only on a paid plan. Upgrade your subscription to grant them access.'
    }
};

export const SubscriptionProvider = ({ children }) => {
    const [subscription, setSubscription] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [upgradeRequest, setUpgradeRequest] = useState(null);
    const loadRef = useRef(null);

    const refresh = useCallback(async (opts = {}) => {
        if (!opts.force && loadRef.current) return loadRef.current;
        loadRef.current = (async () => {
            try {
                const data = await getMySubscription({ force: !!opts.force });
                setSubscription(data);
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
        // INSTANT RENDER: the sidebar lock icons and route gates must appear
        // immediately, not after the network round trip. If the last-known
        // plan exists (per admin, in localStorage), apply it at once...
        let cancelled = false;
        (async () => {
            const snap = await getSubscriptionSnapshot();
            if (cancelled || !snap) return;
            setSubscription(snap);
            setLoading(false);
        })();

        // ...then fetch the fresh plan from Redis / DB in the background. The
        // UI updates the moment it arrives (single-flight dedupes this with
        // any read already in progress).
        refresh();

        return () => { cancelled = true; };
    }, [refresh]);

    // REALTIME: the moment the admin's subscription row changes (upgrade via
    // the payment flow, manual grant by the master admin, auto-assign on
    // registration), postgres_changes delivers an event and we force a fresh
    // read from Redis/DB. Every UI that reads `useSubscription()` (navbar
    // chip, sidebar locks, route gates, profile tab) updates live - even in
    // other open browser tabs/devices.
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
                    { event: '*', schema: 'public', table: 'admin_subscriptions', filter: `admin_id=eq.${uid}` },
                    () => {
                        console.log('%c[REALTIME] subscription row changed - refreshing plan', 'color:#7c3aed;font-weight:bold;');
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

    const invalidate = useCallback(() => {
        invalidateSubscriptionCache().finally(() => refresh({ force: true }));
    }, [refresh]);

    const can = useCallback((feature) => planCan(subscription, feature), [subscription]);

    const hasCapacity = useCallback((resource, usedCount = 0) => {
        if (usedCount == null) usedCount = Number(subscription?.usage?.[resource] ?? 0);
        return planHasCapacity(subscription, resource, usedCount);
    }, [subscription]);

    const requestUpgrade = useCallback((feature, overrides = {}) => {
        const copy = UPGRADE_COPY[feature] || {};
        setUpgradeRequest({
            feature,
            title: overrides.title || copy.title || 'Upgrade Required',
            message: overrides.message || copy.message || 'This feature requires a paid subscription. Please upgrade your plan to unlock it.'
        });
    }, []);

    const closeUpgrade = useCallback(() => setUpgradeRequest(null), []);

    return (
        <SubscriptionContext.Provider value={{
            subscription,
            loading,
            error,
            refresh,
            invalidate,
            can,
            hasCapacity,
            requestUpgrade,
            closeUpgrade
        }}>
            {children}
            <UpgradeSubscriptionModal request={upgradeRequest} onClose={closeUpgrade} />
        </SubscriptionContext.Provider>
    );
};

export const useSubscription = () => useContext(SubscriptionContext);
