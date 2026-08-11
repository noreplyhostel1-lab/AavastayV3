import { supabase } from '@/services/supabase';

// Client-side cache for the current user's subscription plan + usage.
// - Scoped per user id (multi-tenant: one user can never see another's plan).
// - 60s TTL bounds staleness; invalidateSubscriptionCache() forces a refetch
//   right after any usage-changing action (student added, hostel added,
//   announcement posted, staff added, ...).
// - Cleared automatically on auth state changes.
// - Reads go through rpc_get_my_subscription() (rate-limited, SECURITY
//   DEFINER, returns only the caller's own plan) - the cache keeps those
//   calls rare.

const CACHE_TTL_MS = 60_000;

// Optional backend API (backend/api-server.js, Upstash Redis-backed). When
// VITE_API_BASE_URL is set, subscription reads go: memory cache -> backend
// API (5-min shared Redis cache, instant DB-trigger invalidation) -> direct
// RPC fallback if the API is unreachable (the app never breaks).
const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
let forceBackendRefresh = false;

// Mirrors the fail-closed response the RPC returns for signed-in users
// without a subscription row. Used locally for anonymous visitors so the
// rate-limited RPC is never fired by public marketing pages.
const UDAY_FALLBACK = {
    is_authenticated: false,
    is_master: false,
    unlimited: false,
    plan: {
        id: null,
        name: 'Uday',
        limits: {
            max_hostels: 1,
            max_students: 5,
            max_announcements: 1,
            max_staff: 0,
            features: {}
        }
    },
    usage: {
        hostels: 0,
        students: 0,
        announcements: 0,
        staff: 0,
        rent_agreements: 0,
        pre_bookings: 0,
        visitor_passes: 0,
        qr_checkins: 0
    }
};

let cache = null;
let cacheUserId = null;
let cacheExpiresAt = 0;

const getUserId = async () => {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.user?.id ?? 'anon';
    } catch {
        return 'anon';
    }
};

export const getMySubscription = async ({ force = false } = {}) => {
    const userId = await getUserId();

    if (!force && cache && cacheUserId === userId && cacheExpiresAt > Date.now()) {
        return cache;
    }

    if (userId === 'anon') {
        cache = UDAY_FALLBACK;
        cacheUserId = userId;
        cacheExpiresAt = Date.now() + CACHE_TTL_MS;
        return cache;
    }

    // Backend API first (shared Redis cache across devices/instances). The
    // user id in the cache key comes from the verified JWT server-side - the
    // client never tells the backend who to look up.
    try {
        const backendSub = await fetchBackendSubscription(userId, force || forceBackendRefresh);
        cache = backendSub;
        cacheUserId = userId;
        cacheExpiresAt = Date.now() + CACHE_TTL_MS;
        forceBackendRefresh = false;
        return backendSub;
    } catch (backendErr) {
        if (API_BASE) console.warn('Subscription API unavailable, using direct RPC:', backendErr?.message);
        // Fall through to the direct RPC (unchanged behavior).
    }

    const { data, error } = await supabase.rpc('rpc_get_my_subscription');
    if (error) throw error;

    cache = data;
    cacheUserId = userId;
    cacheExpiresAt = Date.now() + CACHE_TTL_MS;
    return data;
};

// Calls the backend API. `refresh` (=1) skips its Redis read so usage counts
// are accurate right after usage-changing actions.
const fetchBackendSubscription = async (userId, refresh) => {
    if (!API_BASE) throw new Error('Backend API not configured');
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) throw new Error('Not authenticated');

    const url = `${API_BASE}/api/v1/subscription/me${refresh ? '?refresh=1' : ''}`;
    const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` },
    });
    if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error || `API error ${res.status}`);
    }
    return res.json();
};

export const invalidateSubscriptionCache = () => {
    cache = null;
    cacheExpiresAt = 0;
    forceBackendRefresh = true; // next read also bypasses the backend's Redis
};

// Drop the cache whenever the identity changes.
supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        invalidateSubscriptionCache();
    }
});

// True when the given feature is unlocked by the caller's plan.
export const planCan = (subscription, feature) => {
    if (!subscription) return false;
    if (subscription.is_master || subscription.unlimited) return true;
    const limits = subscription?.plan?.limits;
    if (!limits) return false;
    return limits.features?.[feature] === true;
};

// Resource key (frontend, matches trigger error contract) -> limit key in
// the plan's limits JSONB (max_<resource>).
const RESOURCE_LIMIT_KEYS = {
    hostels: 'max_hostels',
    students: 'max_students',
    announcements: 'max_announcements',
    staff: 'max_staff'
};

// True when the resource is still below its plan limit.
export const planHasCapacity = (subscription, resource, usedCount = 0) => {
    if (!subscription) return false;
    if (subscription.is_master || subscription.unlimited) return true;
    const limits = subscription?.plan?.limits;
    if (!limits) return false;
    const max = Number(limits[RESOURCE_LIMIT_KEYS[resource] ?? resource]);
    if (!Number.isFinite(max)) return false;
    return usedCount < max;
};

// Parse a backend 'PLAN_LIMIT:<resource>:<limit>' exception into a resource
// key (or null when the error is unrelated).
export const parsePlanLimitError = (message) => {
    if (typeof message !== 'string') return null;
    const match = message.match(/^PLAN_LIMIT:(\w+):(\d+)/);
    if (!match) return null;
    return { resource: match[1], limit: Number(match[2]) };
};

// Shared catch-block helper: when the thrown error is a backend plan-limit
// exception, open the upgrade modal for that resource and return true.
// Returns false when the error is unrelated (caller keeps its own handling).
export const handlePlanLimitError = (err, requestUpgrade) => {
    const parsed = parsePlanLimitError(err?.message ?? err?.error);
    if (!parsed) return false;
    requestUpgrade(parsed.resource);
    return true;
};
