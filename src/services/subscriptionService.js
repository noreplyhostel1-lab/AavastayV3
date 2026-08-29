import { supabase } from '@/services/supabase';

// Subscription reads (PER-HOSTEL) - every read goes through exactly one of
// these sources (visible in the console):
//   1. Upstash Redis (backend API, 5-min safety TTL) - green banner
//   2. Supabase database (backend RPC, or direct RPC fallback) - blue/orange
//   3. Anonymous visitors get a local Uday fallback so the rate-limited RPC
//      is never fired by public marketing pages.
//
// INSTANT-RENDER SNAPSHOT: the last successful read is mirrored to
// localStorage (per admin + hostel, 10-minute TTL) so sidebar locks and
// route gates render immediately on reload, refreshed in the background.
//
// The backend verifies the JWT itself and keys its Redis cache by hostel id,
// so two admins (or two hostels) always receive their own data.
const LOG_STYLES = {
    REDIS: { label: 'REDIS CACHE HIT', bg: '#059669', desc: 'Served from Upstash Redis - NO database query happened' },
    'RPC-DB': { label: 'RPC -> DATABASE', bg: '#2563eb', desc: 'Fresh read from the database via the backend RPC - result is now cached in Redis' },
    RPC: { label: 'RPC DIRECT FALLBACK', bg: '#d97706', desc: 'API unavailable - read straight from Supabase database' },
    SNAPSHOT: { label: 'INSTANT SNAPSHOT', bg: '#7c3aed', desc: 'Last-known plan from localStorage - rendered instantly, fresh data loading in background' },
};

const logSubscriptionSource = (source, userId, data, note = '') => {
    const s = LOG_STYLES[source] ?? { label: source, bg: '#334155', desc: '' };
    const plan = data?.plan?.code ?? 'no-plan';
    const limits = data?.plan?.limits;
    const limitsText = limits
        ? `hostels: ${limits.max_hostels} | students/hostel: ${limits.max_students_per_hostel ?? 'n/a'} | announcements: ${limits.max_announcements} | staff: ${limits.max_staff}`
        : 'unlimited (master admin) / no plan limits';
    console.groupCollapsed(`%c[${s.label}] plan=${plan} admin=${userId} hostel=${data?.hostel_id ?? 'n/a'}`, `background:${s.bg};color:#fff;font-weight:bold;padding:2px 10px;border-radius:3px;`);
    console.log(`%c${s.label}`, `color:${s.bg};font-weight:bold;`);
    console.log('Admin ID  :', userId);
    console.log('Hostel ID :', data?.hostel_id ?? 'n/a');
    console.log('Plan      :', plan);
    console.log('Expires   :', data?.plan?.expires_at ?? 'never (no expiry)');
    console.log('Limits    :', limitsText);
    console.log('Detail    :', s.desc, note);
    console.groupEnd();
};

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
let forceBackendRefresh = false;

// Fail-closed local fallback for anonymous visitors (marketing pages).
// Mirrors the per-hostel subscription shape returned by the RPCs.
export const UDAY_FALLBACK = {
    is_authenticated: false,
    is_master: false,
    unlimited: false,
    hostel_id: null,
    hostel_name: 'Demo Hostel',
    plan: {
        id: null,
        code: 'uday',
        name: 'Uday',
        price_inr: 0,
        billing_period_days: null,
        expires_at: null,
        limits: {
            max_hostels: 1,
            max_students: 5,
            max_students_per_hostel: 5,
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

// --- Selected-hostel storage (per-admin) -------------------------------------
// The subscription UI gates against ONE hostel at a time (the "selected"
// hostel). Pages with their own hostel selectors use canForHostel() instead.
const selectedHostelKey = (userId) => `aavastay:selectedHostel:${userId}`;

export const getSelectedHostelId = async () => {
    const userId = await getUserId();
    if (userId === 'anon') return null;
    try {
        return localStorage.getItem(selectedHostelKey(userId)) || null;
    } catch {
        return null;
    }
};

export const setSelectedHostelId = async (hostelId) => {
    const userId = await getUserId();
    if (userId === 'anon' || !hostelId) return;
    try {
        localStorage.setItem(selectedHostelKey(userId), hostelId);
    } catch {
        // ignore
    }
};

// --- Instant-render snapshot (localStorage, per admin+hostel, 3 min TTL) -----
// Reduced from 10 min: after expiry/downgrade the snapshot showed stale Vistaar
// for up to 10 min before background refresh. 3 min keeps instant-render fast
// while guaranteeing fresh limits quickly. Backend safety TTL is 5 min.
const SNAPSHOT_TTL_MS = 3 * 60_000;
const snapshotKey = (userId, hostelId) => `aavastay:subscription:${userId}:${hostelId}`;

export const getSubscriptionSnapshot = async (hostelId = null) => {
    const userId = await getUserId();
    if (userId === 'anon') return null;
    const hid = hostelId || (await getSelectedHostelId()) || 'default';
    try {
        const raw = localStorage.getItem(snapshotKey(userId, hid));
        if (!raw) return null;
        const { data, at } = JSON.parse(raw);
        if (!data || Date.now() - at > SNAPSHOT_TTL_MS) return null;
        // Edge case: subscription expired while snapshot still within TTL.
        // If the cached plan has an expires_at that is already past, discard snapshot
        // so the fresh Uday plan is fetched — prevents stale Vistaar for up to 3 min.
        const expiresAt = data?.plan?.expires_at;
        if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) return null;
        logSubscriptionSource('SNAPSHOT', userId, data);
        return data;
    } catch {
        return null;
    }
};

const writeSnapshot = (userId, data) => {
    if (!data?.hostel_id) return;
    try {
        localStorage.setItem(snapshotKey(userId, data.hostel_id), JSON.stringify({ data, at: Date.now() }));
    } catch {
        // Private mode / storage full - the snapshot is optional.
    }
};

const clearSnapshots = async () => {
    const userId = await getUserId();
    if (userId === 'anon') return;
    try {
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(`aavastay:subscription:${userId}:`)) keysToRemove.push(key);
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
        // Cross-tab instant invalidation: notify other tabs via storage event
        try { localStorage.setItem(`aavastay:subscription:invalidate:${userId}`, String(Date.now())); } catch {}
        // BroadcastChannel for instant same-origin tabs (faster than storage event)
        try { new BroadcastChannel(`aavastay-sub-${userId}`).postMessage({ type: 'invalidate' }); } catch {}
    } catch {
        // ignore
    }
};

// Listen for cross-tab invalidation (other tab paid / expired)
try {
    window.addEventListener('storage', (e) => {
        if (e.key && e.key.startsWith('aavastay:subscription:invalidate:')) {
            // Another tab cleared snapshots — force this tab to re-fetch
            forceBackendRefresh = true;
        }
    });
} catch {}
try {
    const bcUserId = '_init';
    // Lazy per-user channel: SubscriptionContext will trigger refresh on message
    window.__aavastaySubBC = window.__aavastaySubBC || new Map();
} catch {}

export const getUserId = async () => {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.user?.id ?? 'anon';
    } catch {
        return 'anon';
    }
};

// --- Reads -------------------------------------------------------------------
let inflight = null; // single-flight: one network read at a time

// Shape a per-hostel subscription from the backend RPC response.
// Preserves both monthly_price/price_inr and valid_until/expires_at aliases so
// SubscriptionTab counters + badge never see `Free forever` for a paid plan.
const normalizeHostelSubscription = (sub, uid) => {
    const plan = sub?.plan ?? {};
    const validUntil = sub?.valid_until ?? plan?.expires_at ?? plan?.valid_until ?? null;
    const monthlyPrice = plan?.monthly_price ?? plan?.price_inr ?? 0;
    const normalized = {
        is_authenticated: true,
        is_master: !!sub?.is_master,
        unlimited: !!sub?.unlimited,
        hostel_id: sub?.hostel_id ?? null,
        hostel_name: sub?.hostel_name ?? 'Hostel',
        valid_until: validUntil,
        plan: {
            id: plan?.id ?? null,
            code: plan?.code ?? 'uday',
            name: plan?.name ?? 'Uday',
            monthly_price: Number(monthlyPrice) || 0,
            price_inr: Number(plan?.price_inr ?? monthlyPrice) || 0,
            billing_period_days: plan?.billing_period_days ?? null,
            expires_at: plan?.expires_at ?? validUntil,
            valid_until: validUntil,
            limits: plan?.limits ?? sub?.plan_limits ?? UDAY_FALLBACK.plan.limits,
        },
        usage: sub?.usage ?? {},
    };
    return normalized;
};

// All per-hostel subscriptions for the signed-in admin.
export const getMySubscriptions = async ({ force = false } = {}) => {
    const userId = await getUserId();
    if (userId === 'anon') return [UDAY_FALLBACK];

    if (inflight && inflight.userId === userId && !force) {
        return inflight.promise;
    }

    const read = (async () => {
        try {
            const { subs, redisHit } = await fetchBackendSubscriptions(userId, force || forceBackendRefresh);
            forceBackendRefresh = false;
            subs.forEach((s) => writeSnapshot(userId, s));
            subs.forEach((s) => logSubscriptionSource(redisHit ? 'REDIS' : 'RPC-DB', userId, s));
            return subs;
        } catch (backendErr) {
            if (API_BASE) console.warn('Subscription API unavailable, using direct RPC:', backendErr?.message);
        }

        const { data, error } = await supabase.rpc('rpc_get_my_hostel_subscriptions');
        if (error) throw error;
        const subs = (data?.subscriptions || []).map((s) => normalizeHostelSubscription(s, userId));
        subs.forEach((s) => { writeSnapshot(userId, s); logSubscriptionSource('RPC', userId, s); });
        return subs;
    })();

    inflight = { userId, promise: read };
    try {
        return await read;
    } finally {
        if (inflight?.promise === read) inflight = null;
    }
};

// The subscription of the SELECTED hostel (fallback: first hostel).
export const getMySubscription = async ({ force = false } = {}) => {
    const userId = await getUserId();
    if (userId === 'anon') return UDAY_FALLBACK;

    // Instant render from the snapshot of the selected hostel.
    const snap = await getSubscriptionSnapshot();
    if (snap && !force) return snap;

    const subs = await getMySubscriptions({ force });
    const selectedId = await getSelectedHostelId();
    return subs.find((s) => s.hostel_id === selectedId) || subs[0] || null;
};

const fetchBackendSubscriptions = async (userId, refresh) => {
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
    const data = await res.json();
    if (!data?.ok || !Array.isArray(data.subscriptions)) {
        throw new Error(data?.error || 'Invalid subscription response.');
    }
    const subs = data.subscriptions.map((s) => normalizeHostelSubscription(s, userId));
    return { subs, redisHit: res.headers.get('x-cache') === 'HIT' };
};

export const invalidateSubscriptionCache = async () => {
    await clearSnapshots();
    forceBackendRefresh = true;
};

// Reset the forced-refresh flag whenever the identity changes.
supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        forceBackendRefresh = false;
    }
});

// --- Per-hostel payment history (for My Subscription per-property expansion) ---
export const getHostelPaymentHistory = async (hostelId) => {
    if (!hostelId) return [];
    const { data, error } = await supabase.rpc('rpc_get_hostel_payment_history', { p_hostel_id: hostelId });
    if (error) throw error;
    return data?.history || [];
};

export const getMySubscriptionHistory = async () => {
    const { data, error } = await supabase.rpc('rpc_get_my_subscription_history');
    if (error) throw error;
    return data?.history || [];
};

// --- Plans catalog (public, realtime-live) -----------------------------------
// TTL 30s + explicit invalidate: master price/discount edits push via
// supabase_realtime (SubscriptionTab/MasterPlanManagement), so we clear cache
// on any postgres_changes event. Previously 60s stale window hid price edits.
let plansCache = null;
let plansCacheAt = 0;
const PLANS_CACHE_MS = 30_000;

export const invalidatePlansCache = () => {
    plansCache = null;
    plansCacheAt = 0;
};

export const getAvailablePlans = async ({ force = false } = {}) => {
    if (!force && plansCache && Date.now() - plansCacheAt < PLANS_CACHE_MS) return plansCache;
    const { data, error } = await supabase.rpc('rpc_get_subscription_plans');
    if (error) throw error;
    const plans = Array.isArray(data) ? data : (data?.plans || []);
    plansCache = plans;
    plansCacheAt = Date.now();
    return plans;
};

// Auto-invalidate plans catalog on any plan change (pricing/discount)
try {
    supabase
        .channel('realtime:plans-cache')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'subscription_plans' }, () => {
            invalidatePlansCache();
        })
        .subscribe();
} catch {
    // Realtime optional — TTL still handles it
}

// --- Permissions --------------------------------------------------------------
// True when the given feature is unlocked by the caller's plan.
export const planCan = (subscription, feature) => {
    if (!subscription) return false;
    if (subscription.is_master || subscription.unlimited) return true;
    const limits = subscription?.plan?.limits;
    if (!limits) return false;
    return limits.features?.[feature] === true;
};

// True when a per-hostel subscription is a PAID + ACTIVE plan (i.e. a hostel
// that should be treated as "managed" by the admin). Master admins are always
// managed; a free (Uday) plan or an expired paid plan is NOT managed and gets
// hidden from paid modules.
export const isActivePaidSubscription = (subscription) => {
    if (!subscription) return false;
    if (subscription.is_master || subscription.unlimited) return true;
    const price = Number(subscription?.plan?.price_inr ?? subscription?.plan?.monthly_price ?? 0);
    if (!(price > 0)) return false;
    const expiresAt = subscription?.valid_until ?? subscription?.plan?.expires_at ?? subscription?.plan?.valid_until;
    if (!expiresAt) return true;
    return new Date(expiresAt).getTime() > Date.now();
};

// Hostel ids that carry a paid + active plan for the given per-hostel
// subscription list (used to hide non-paid hostels from paid modules).
export const getPaidHostelIds = (subscriptions = []) =>
    (subscriptions || [])
        .filter(isActivePaidSubscription)
        .map((s) => s.hostel_id)
        .filter(Boolean);

// Resource key (frontend, matches trigger error contract) -> limit key in
// the plan's limits JSONB (max_<resource>). Students are capped PER HOSTEL
// (max_students_per_hostel) - use planHasCapacity('students_per_hostel', n)
// with a per-hostel count.
const RESOURCE_LIMIT_KEYS = {
    hostels: 'max_hostels',
    students: 'max_students',
    students_per_hostel: 'max_students_per_hostel',
    announcements: 'max_announcements',
    staff: 'max_staff'
};

// Per-hostel student usage from the DB (rpc_get_hostel_usage, multi-tenant:
// only the owning admin / master admin can read a hostel). Returns
// { students, limit, softLimit } or null on error. The DB trigger enforces
// the hard cap; this is the UI check + soft-limit warning source.
export const getHostelStudentUsage = async (hostelId) => {
    if (!hostelId) return null;
    try {
        const { data, error } = await supabase.rpc('rpc_get_hostel_usage', { p_hostel_id: hostelId });
        if (error || !data?.ok) return null;
        return {
            students: Number(data.students ?? 0),
            limit: Number(data.limit ?? 0),
            softLimit: Number(data.soft_limit ?? 0)
        };
    } catch {
        return null;
    }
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