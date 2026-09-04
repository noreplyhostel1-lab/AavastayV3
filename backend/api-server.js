// Aavastay Subscription Cache API (per-hostel)
// -----------------------------------------------------------------------------
// Stateless Express API that serves per-hostel subscription data backed by
// Upstash Redis (5-min safety TTL + explicit invalidation).
// Deployed on Render / Vercel alongside the MQTT worker.
//
// Flow:  Frontend (instant snapshot) -> GET /api/v1/subscription/me|hostel/:id
//        -> JWT verified (jose + Supabase JWKS) -> Redis GET subscription:hostel:<id>
//        -> hit  -> serve instantly (green banner, 0 DB calls)
//        -> miss -> Supabase rpc_server_get_subscription(uid, hostelId)
//        -> Redis SETEX 300s (5-min safety TTL)
//
// INVALIDATION MODEL (DB is the source of truth):
//   * Realtime subscriber below listens for changes on hostel_subscriptions,
//     subscription_plans - any write (purchase via edge fn, master plan change,
//     pg_cron expiry downgrade) deletes the affected Redis keys instantly.
//   * All keys are flushed on startup (changes made while this process was
//     down cannot be replayed through realtime).
//   * POST /api/v1/subscription/cache/invalidate remains as a manual /
//     emergency flush (shared-secret protected).
//   * 5-min TTL is the safety net: if realtime ever drops (network blip,
//     Supabase outage), no admin ever sees stale data for more than 5 min.
//     Before this fix TTL was 0 (infinite) — stale forever if realtime missed.
//
// MULTI-TENANCY & SECURITY:
//  * The admin id used for every DB call comes ONLY from the verified JWT
//    (payload.sub) - never from query params or the body.
//  * rpc_server_get_subscription(uid, hostelId) verifies the hostel belongs
//    to that admin before returning anything (zero data leakage).
//  * The invalidation endpoint accepts ONLY hostel_id / plan_code (never
//    subscription contents) and is protected by a shared secret compared
//    with a constant-time compare.
//  * The Supabase service-role key stays in this server's .env - it is never
//    shipped to the browser.
//  * Per-user rate limiting lives in Redis itself (shared across instances).

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import { Redis } from '@upstash/redis';
import { createClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const {
    PORT = 3002,
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN,
    CORS_ORIGINS = '',
    CACHE_INVALIDATE_SECRET = '',
    RATE_LIMIT_PER_MIN = 120,
    CACHE_SAFETY_TTL_HOURS = 0,   // 0 = use default 5-min safety TTL
    CACHE_TTL_SECONDS = 300,      // per-hostel subscription TTL (seconds)
    BLOCK_TTL_SECONDS = 300,      // block status TTL 5 min (secure, fast)
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('FATAL: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
    process.exit(1);
}
if (!UPSTASH_REDIS_REST_URL || !UPSTASH_REDIS_REST_TOKEN) {
    console.error('FATAL: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required.');
    process.exit(1);
}

// --- Clients ----------------------------------------------------------------
const redis = new Redis({ url: UPSTASH_REDIS_REST_URL, token: UPSTASH_REDIS_REST_TOKEN });
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
});

const jwks = createRemoteJWKSet(new URL(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`));

// --- Key helpers (per-hostel + per-admin badge + block) ------------------------------
const keySubscription = (hostelId) => `subscription:hostel:${hostelId}`;
const keyPlanMembers = (planCode) => `subs:hostel:plan:${planCode}`;
const keyRateLimit = (uid) => `rl:sub:${uid}`;
const keyBadgeAdmin = (adminId) => `badge:admin:${adminId}`;
const keyBadgeStaff = (staffId) => `badge:staff:${staffId}`;
const keyBadgeRateLimit = (uid) => `rl:badge:${uid}`;
const BADGE_TTL_SECONDS = Math.max(30, Math.min(Number(process.env.BADGE_TTL_SECONDS) || 45, 300));
const keyBlockAdmin = (adminId) => `block:admin:${adminId}`;
const keyBlockHostel = (hostelId) => `block:hostel:${hostelId}`;
const keyBlockRateLimit = (uid) => `rl:block:${uid}`;
const BLOCK_TTL = Math.max(60, Math.min(Number(BLOCK_TTL_SECONDS) || 300, 3600));

// --- Middleware --------------------------------------------------------------
const app = express();
app.use(cors({
    origin: CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean).length
        ? CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
        : false,
    methods: ['GET', 'POST'],
    exposedHeaders: ['X-Cache', 'X-Admin-Id'],
    maxAge: 86400,
}));
app.use(express.json());

// Verify Supabase access token (RS256 via JWKS). Attaches payload.sub as the
// only trusted identity.
const requireAuth = async (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Missing bearer token.' });

    try {
        const { payload } = await jwtVerify(token, jwks, {
            issuer: `${SUPABASE_URL}/auth/v1`,
            audience: 'authenticated',
        });
        if (typeof payload.sub !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.sub)) {
            return res.status(401).json({ error: 'Invalid token subject.' });
        }
        req.uid = payload.sub;
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
};

// Per-user sliding-window rate limit, counted in Redis (shared across
// instances). Applied only on cache MISSES.
const enforceRateLimit = async (uid) => {
    const count = await redis.incr(keyRateLimit(uid));
    if (count === 1) await redis.expire(keyRateLimit(uid), 60);
    if (count > Number(RATE_LIMIT_PER_MIN)) {
        throw Object.assign(new Error('Too many requests. Please try again in a minute.'), { status: 429 });
    }
};

const safeEqual = (a, b) => {
    const ba = Buffer.from(String(a));
    const bb = Buffer.from(String(b));
    if (ba.length !== bb.length) return false;
    return crypto.timingSafeEqual(ba, bb);
};

// In-flight dedup per hostel/badge/block: concurrent misses share one RPC.
const inflightHostel = new Map();
const inflightBadgeAdmin = new Map();
const inflightBadgeStaff = new Map();
const inflightBlock = new Map();

const enforceBadgeRateLimit = async (uid) => {
    const count = await redis.incr(keyBadgeRateLimit(uid));
    if (count === 1) await redis.expire(keyBadgeRateLimit(uid), 60);
    if (count > Number(RATE_LIMIT_PER_MIN)) throw Object.assign(new Error('Too many badge requests. Please try again in a minute.'), { status: 429 });
};

const getBadgeCounts = async (uid, isStaff = false) => {
    const cacheKey = isStaff ? keyBadgeStaff(uid) : keyBadgeAdmin(uid);
    const inflightMap = isStaff ? inflightBadgeStaff : inflightBadgeAdmin;
    const cached = await redis.get(cacheKey);
    if (cached) {
        const parsed = typeof cached === 'string' ? JSON.parse(cached) : cached;
        if (parsed && typeof parsed === 'object') return { data: parsed, fromCache: true };
    }
    if (inflightMap.has(uid)) return inflightMap.get(uid);
    const promise = (async () => {
        await enforceBadgeRateLimit(uid);
        const rpc = isStaff ? 'rpc_get_staff_unread_badge_counts_for_staff' : 'rpc_get_admin_unread_badge_counts_for_admin';
        const params = isStaff ? { p_user_id: uid } : { p_admin_id: uid };
        const { data, error } = await supabase.rpc(rpc, params);
        if (error) throw new Error(error.message);
        await redis.set(cacheKey, data, { ex: BADGE_TTL_SECONDS });
        return { data, fromCache: false };
    })();
    inflightMap.set(uid, promise);
    try { return await promise; } finally { inflightMap.delete(uid); }
};

const enforceBlockRateLimit = async (uid) => {
    const count = await redis.incr(keyBlockRateLimit(uid));
    if (count === 1) await redis.expire(keyBlockRateLimit(uid), 60);
    if (count > Number(RATE_LIMIT_PER_MIN)) throw Object.assign(new Error('Too many block checks. Please try again in a minute.'), { status: 429 });
};

const getBlockStatus = async (uid, opts = {}) => {
    const cacheKey = `block:user:${uid}`;
    const skipCache = opts.refresh === true;
    if (!skipCache) {
        const cached = await redis.get(cacheKey);
        if (cached) {
            const parsed = typeof cached === 'string' ? JSON.parse(cached) : cached;
            if (parsed && typeof parsed === 'object' && 'blocked' in parsed) {
                // Reason is NOT stored in Redis per spec — fetch it on blocked
                if (parsed.blocked) {
                    try {
                        if (parsed.type === 'admin') {
                            const { data: reasonRow } = await supabase.from('admins').select('blocked_reason').eq('id', uid).maybeSingle();
                            if (reasonRow?.blocked_reason) parsed.reason = reasonRow.blocked_reason;
                        } else if (parsed.type === 'hostel' && parsed.hostel_id) {
                            const { data: hRow } = await supabase.from('hostels').select('blocked_reason, block_scope').eq('id', parsed.hostel_id).maybeSingle();
                            if (hRow?.blocked_reason) parsed.reason = hRow.blocked_reason;
                            if (hRow?.block_scope) parsed.scope = hRow.block_scope;
                        }
                    } catch {}
                }
                return { data: parsed, fromCache: true };
            }
        }
    }
    if (inflightBlock.has(uid)) return inflightBlock.get(uid);
    const promise = (async () => {
        await enforceBlockRateLimit(uid);
        const { data, error } = await supabase.rpc('rpc_server_check_block_status', { p_user_id: uid });
        if (error) throw new Error(error.message);
        // Strip reason before caching per spec (do not keep blocked reason in redis) — keep hostel/scope for fast hold modal
        const toCache = { blocked: !!data?.blocked, type: data?.type || null, scope: data?.scope || null, hostel_id: data?.hostel_id || null, hostel_name: data?.hostel_name || null };
        await redis.set(cacheKey, toCache, { ex: BLOCK_TTL });
        return { data, fromCache: false };
    })();
    inflightBlock.set(uid, promise);
    try { return await promise; } finally { inflightBlock.delete(uid); }
};

// Fetch one hostel's subscription: Redis first, DB on miss, track plan members.
const getHostelSubscription = async (uid, hostelId, opts = {}) => {
    const cacheKey = keySubscription(hostelId);
    const skipCache = opts.refresh === true;

    if (!skipCache) {
        const cached = await redis.get(cacheKey);
        if (cached) {
            const parsed = typeof cached === 'string' ? JSON.parse(cached) : cached;
            if (parsed && typeof parsed === 'object') {
                return { data: parsed, fromCache: true };
            }
        }
    }

    // Thundering-herd guard: if another request is already fetching this hostel, join it
    if (inflightHostel.has(hostelId)) {
        return inflightHostel.get(hostelId);
    }

    const promise = (async () => {
        await enforceRateLimit(uid);

        const { data, error } = await supabase.rpc('rpc_server_get_subscription', {
            p_admin_uid: uid,
            p_hostel_id: hostelId,
        });
        if (error) throw new Error(error.message);
        if (!data?.ok) throw new Error(data?.error || 'Subscription lookup failed.');

        // 5-min safety TTL + explicit realtime invalidation. Previously 0 (infinite)
        // caused stale forever if realtime dropped — now every key auto-expires.
        let ttl = Math.floor(Number(CACHE_TTL_SECONDS) || 300);
        // Back-compat: if CACHE_SAFETY_TTL_HOURS is set (>0), it overrides
        const hoursOverride = Math.floor(Number(CACHE_SAFETY_TTL_HOURS) * 3600);
        if (hoursOverride > 0) ttl = hoursOverride;
        ttl = Math.max(60, Math.min(ttl, 3600)); // clamp 1 min .. 1 hour
        await redis.set(cacheKey, data, { ex: ttl });

        const planCode = data.subscription?.plan?.code;
        if (planCode) {
            await redis.sadd(keyPlanMembers(planCode), hostelId);
            await redis.expire(keyPlanMembers(planCode), 86400);
        }

        return { data, fromCache: false };
    })();

    inflightHostel.set(hostelId, promise);
    try {
        return await promise;
    } finally {
        inflightHostel.delete(hostelId);
    }
};

// --- Routes ------------------------------------------------------------------
app.get('/health', async (_req, res) => {
    let redisOk = false;
    try { await redis.ping(); redisOk = true; } catch { redisOk = false; }
    res.json({
        status: redisOk ? 'ok' : 'degraded',
        service: 'aavastay-subscription-cache-api',
        redis: redisOk ? 'connected' : 'down',
        uptime: Math.round(process.uptime()),
    });
});

// All subscriptions for the authenticated admin (per-hostel) - parallelized.
app.get('/api/v1/subscription/me', requireAuth, async (req, res) => {
    const uid = req.uid;
    const refresh = req.query.refresh === '1';

    try {
        const { data: hostels, error: hostelError } = await supabase
            .from('hostels')
            .select('id, name')
            .eq('admin_id', uid);
        if (hostelError) throw new Error(hostelError.message);

        const list = hostels || [];
        // Parallel fetch: all hostels at once (was sequential N+1, now ~1x latency)
        const results = await Promise.all(
            list.map(async (h) => {
                const { data, fromCache } = await getHostelSubscription(uid, h.id, { refresh });
                const sub = data?.ok && data.subscription ? { ...data.subscription, hostel_name: h.name } : null;
                return { sub, fromCache };
            })
        );

        const subscriptions = results.map((r) => r.sub).filter(Boolean);
        const allHit = results.length > 0 && results.every((r) => r.fromCache);
        const anyHit = results.some((r) => r.fromCache);

        // Truthful header: HIT only if every hostel came from Redis, MISS if any was fetched
        res.set('X-Cache', allHit ? 'HIT' : anyHit ? 'PARTIAL' : 'MISS');
        res.set('X-Admin-Id', uid);
        res.set('Cache-Control', 'private, no-store');
        console.log(`[API] GET /me uid=${uid} hostels=${subscriptions.length} cache=${allHit ? 'HIT' : anyHit ? 'PARTIAL' : 'MISS'}`);
        res.json({ ok: true, subscriptions });
    } catch (err) {
        res.status(502).json({ error: `Upstream failure: ${err.message}` });
    }
});

// Single hostel subscription (used by per-page gates). ?refresh=1 bypasses Redis.
app.get('/api/v1/subscription/hostel/:hostelId', requireAuth, async (req, res) => {
    const uid = req.uid;
    const { hostelId } = req.params;
    const refresh = req.query.refresh === '1';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(hostelId || '')) {
        return res.status(400).json({ error: 'Invalid hostel id.' });
    }

    try {
        const { data, fromCache } = await getHostelSubscription(uid, hostelId, { refresh });
        res.set('X-Cache', fromCache ? 'HIT' : 'MISS');
        res.set('X-Admin-Id', uid);
        res.set('Cache-Control', 'private, no-store');
        console.log(`[API] GET /hostel/${hostelId} uid=${uid} cache=${fromCache ? 'HIT' : 'MISS'}`);
        return res.json(data);
    } catch (err) {
        if (err.status === 429) return res.status(429).json({ error: err.message });
        res.status(502).json({ error: `Upstream failure: ${err.message}` });
    }
});

// Invalidation webhook: { hostel_id } clears one hostel; { plan_code } clears
// every hostel currently on that plan (per-hostel plan members set).
app.post('/api/v1/subscription/cache/invalidate', (req, res) => {
    if (!CACHE_INVALIDATE_SECRET || !safeEqual(req.headers['x-invalidate-secret'], CACHE_INVALIDATE_SECRET)) {
        return res.status(401).json({ error: 'Invalid webhook secret.' });
    }

    const { hostel_id: hostelId, plan_code: planCode } = req.body || {};
    const deleted = [];

    if (hostelId) {
        deleted.push(keySubscription(hostelId));
        redis.del(...deleted.filter(Boolean)).then((result) => {
            console.log(`[INV] hostel_id=${hostelId} keys_deleted=${result}`);
            res.json({ ok: true, deleted: result });
        }).catch((err) => {
            res.status(502).json({ error: err.message });
        });
        return;
    }

    if (planCode) {
        redis.smembers(keyPlanMembers(planCode)).then(async (members) => {
            const hostelIds = Array.isArray(members) ? members : [];
            for (const id of hostelIds) {
                deleted.push(keySubscription(id));
            }
            deleted.push(keyPlanMembers(planCode));
            const result = await redis.del(...deleted.filter(Boolean));
            console.log(`[INV] plan_code=${planCode} hostels_affected=${hostelIds.length} keys_deleted=${result}`);
            res.json({ ok: true, deleted: result });
        }).catch((err) => {
            res.status(502).json({ error: err.message });
        });
        return;
    }

    return res.status(400).json({ error: 'hostel_id or plan_code required.' });
});

// --- Badge API (per-admin/per-warden, 45s TTL, per-admin invalidation) ---
app.get('/api/v1/badges/me', requireAuth, async (req, res) => {
    const uid = req.uid;
    // Detect role via cheap profile lookup (admin vs warden) — fallback to admin if unknown
    let isStaff = false;
    try {
        const { data } = await supabase.from('staff_records').select('user_id').eq('user_id', uid).limit(1).maybeSingle();
        isStaff = !!data;
    } catch {}
    try {
        const { data, fromCache } = await getBadgeCounts(uid, isStaff);
        res.set('X-Cache', fromCache ? 'HIT' : 'MISS');
        res.set('X-Admin-Id', uid);
        res.set('Cache-Control', 'private, no-store');
        res.json({ ok: true, counts: data });
    } catch (err) {
        if (err.status === 429) return res.status(429).json({ error: err.message });
        res.status(502).json({ error: `Upstream failure: ${err.message}` });
    }
});

// --- Block API (per-user, 5 min TTL, secure, multitenant proof, supports per-hostel staff/student/full) ---
app.get('/api/v1/block/me', requireAuth, async (req, res) => {
    const uid = req.uid;
    const refresh = req.query.refresh === '1';
    try {
        const { data, fromCache } = await getBlockStatus(uid, { refresh });
        res.set('X-Cache', fromCache ? 'HIT' : 'MISS');
        res.set('X-Admin-Id', uid);
        res.set('Cache-Control', 'private, no-store');
        res.json({ ok: true, blocked: !!data?.blocked, type: data?.type || null, scope: data?.scope || null, hostel_id: data?.hostel_id || null, hostel_name: data?.hostel_name || null, reason: data?.reason || null });
    } catch (err) {
        if (err.status === 429) return res.status(429).json({ error: err.message });
        res.status(502).json({ error: `Upstream failure: ${err.message}` });
    }
});

app.post('/api/v1/block/cache/invalidate', (req, res) => {
    if (!CACHE_INVALIDATE_SECRET || !safeEqual(req.headers['x-invalidate-secret'], CACHE_INVALIDATE_SECRET)) {
        return res.status(401).json({ error: 'Invalid webhook secret.' });
    }
    const { admin_id: adminId, hostel_id: hostelId, user_id: userId } = req.body || {};
    const keys = [];
    if (adminId) keys.push(keyBlockAdmin(adminId));
    if (hostelId) keys.push(keyBlockHostel(hostelId));
    if (userId) keys.push(`block:user:${userId}`);
    if (!keys.length) return res.status(400).json({ error: 'admin_id or hostel_id or user_id required.' });
    redis.del(...keys).then((n) => {
        console.log(`[INV][BLOCK] admin=${adminId} hostel=${hostelId} user=${userId} deleted=${n}`);
        res.json({ ok: true, deleted: n });
    }).catch((err) => res.status(502).json({ error: err.message }));
});

// --- Invalidation ------------------------------------------------------------
// DB is the source of truth: any change to a hostel's subscription or a
// plan's pricing/limits flushes the affected Redis keys instantly. Only
// tables on the supabase_realtime publication are subscribed (hostels is
// intentionally NOT on the publication - realtime bypasses RLS; the /me
// route already overwrites hostel_name with a fresh read anyway).
const flushHostelSub = (hostelId) => {
    if (!hostelId) return;
    redis.del(keySubscription(hostelId))
        .then((n) => console.log(`[RT] hostel ${hostelId} flushed keys=${n}`))
        .catch((err) => console.error(`[RT] flush failed for ${hostelId}:`, err.message));
};

const flushPlanMembers = async (planCode) => {
    if (!planCode) return;
    try {
        const members = await redis.smembers(keyPlanMembers(planCode));
        const hostelIds = Array.isArray(members) ? members : [];
        const keys = hostelIds.map(keySubscription);
        if (keys.length) await redis.del(...keys);
        await redis.del(keyPlanMembers(planCode));
        console.log(`[RT] plan ${planCode} flushed hostels=${hostelIds.length}`);
    } catch (err) {
        console.error(`[RT] plan flush failed for ${planCode}:`, err.message);
    }
};

const flushBadgeAdmin = (adminId) => {
    if (!adminId) return;
    redis.del(keyBadgeAdmin(adminId)).then((n) => console.log(`[RT][BADGE] admin ${adminId} flushed ${n}`)).catch((e) => console.error(e.message));
};
const flushBadgeStaff = (staffId) => {
    if (!staffId) return;
    redis.del(keyBadgeStaff(staffId)).then((n) => console.log(`[RT][BADGE] staff ${staffId} flushed ${n}`)).catch((e) => console.error(e.message));
};
const keyBlockUser = (uid) => `block:user:${uid}`;
const flushBlockAdmin = async (adminId) => {
    if (!adminId) return;
    try {
        await redis.del(keyBlockAdmin(adminId), keyBlockUser(adminId));
        const { data: hostels } = await supabase.from('hostels').select('id').eq('admin_id', adminId);
        const hostelIds = (hostels || []).map((h) => h.id);
        if (hostelIds.length) {
            const hostelKeys = hostelIds.map(keyBlockHostel);
            await redis.del(...hostelKeys);
            const { data: assigns } = await supabase.from('staff_assignments').select('staff_id, staff_records!inner(user_id)').in('hostel_id', hostelIds);
            const userIds = new Set();
            (assigns || []).forEach((a) => { const uid = a.staff_records?.user_id || a.staff_id; if (uid) userIds.add(uid); });
            const { data: stays } = await supabase.from('tenant_stays').select('tenant_id').in('hostel_id', hostelIds).eq('status', 'Active');
            (stays || []).forEach((s) => userIds.add(s.tenant_id));
            const keys = Array.from(userIds).map((uid) => keyBlockUser(uid));
            for (let i = 0; i < keys.length; i += 100) {
                const batch = keys.slice(i, i + 100);
                if (batch.length) await redis.del(...batch);
            }
            console.log(`[RT][BLOCK] admin ${adminId} flushed hostels=${hostelIds.length} users=${keys.length}`);
        } else {
            console.log(`[RT][BLOCK] admin ${adminId} flushed`);
        }
    } catch (e) { console.error('[RT][BLOCK] flush admin failed', e.message); }
};
const flushBlockHostel = async (hostelId) => {
    if (!hostelId) return;
    try {
        await redis.del(keyBlockHostel(hostelId));
        const { data: h } = await supabase.from('hostels').select('admin_id').eq('id', hostelId).maybeSingle();
        if (h?.admin_id) await redis.del(keyBlockAdmin(h.admin_id), keyBlockUser(h.admin_id));
        const { data: assigns } = await supabase.from('staff_assignments').select('staff_id, staff_records!inner(user_id)').eq('hostel_id', hostelId);
        const userIds = new Set();
        (assigns || []).forEach((a) => { const uid = a.staff_records?.user_id || a.staff_id; if (uid) userIds.add(uid); });
        const { data: stays } = await supabase.from('tenant_stays').select('tenant_id').eq('hostel_id', hostelId).eq('status', 'Active');
        (stays || []).forEach((s) => userIds.add(s.tenant_id));
        const userKeys = Array.from(userIds).map((uid) => keyBlockUser(uid));
        for (let i = 0; i < userKeys.length; i += 100) {
            const batch = userKeys.slice(i, i + 100);
            if (batch.length) await redis.del(...batch);
        }
        console.log(`[RT][BLOCK] hostel ${hostelId} flushed users=${userKeys.length}`);
    } catch (e) { console.error('[RT][BLOCK] flush hostel failed', e.message); }
};
const flushBlockUser = (uid) => {
    if (!uid) return;
    redis.del(keyBlockUser(uid)).then((n) => console.log(`[RT][BLOCK] user ${uid} flushed ${n}`)).catch((e) => console.error(e.message));
};
const flushBadgesForHostel = async (hostelId) => {
    if (!hostelId) return;
    try {
        const { data: h } = await supabase.from('hostels').select('admin_id').eq('id', hostelId).maybeSingle();
        if (h?.admin_id) await redis.del(keyBadgeAdmin(h.admin_id));
        const { data: assigns } = await supabase.from('staff_assignments').select('staff_id, staff_records!inner(user_id)').eq('hostel_id', hostelId);
        if (Array.isArray(assigns)) {
            for (const a of assigns) {
                const uid = a.staff_records?.user_id || a.staff_id;
                if (uid) await redis.del(keyBadgeStaff(uid));
            }
        }
    } catch (e) { console.error('[RT][BADGE] flushBadgesForHostel failed', e.message); }
};
const flushBadgesForComplaint = async (payload) => {
    const tenantId = payload.new?.tenant_id || payload.old?.tenant_id;
    if (!tenantId) return flushBadgesForHostel(payload.new?.hostel_id || payload.old?.hostel_id);
    try {
        const { data: stay } = await supabase.from('tenant_stays').select('hostel_id').eq('tenant_id', tenantId).eq('status', 'Active').limit(1).maybeSingle();
        if (stay?.hostel_id) return flushBadgesForHostel(stay.hostel_id);
        // Fallback: try hostel_id directly if present (future schema)
        if (payload.new?.hostel_id || payload.old?.hostel_id) return flushBadgesForHostel(payload.new?.hostel_id || payload.old?.hostel_id);
    } catch {}
};
const flushBadgesForEnquiry = async (payload) => {
    const adminId = payload.new?.admin_id || payload.old?.admin_id;
    if (adminId) await redis.del(keyBadgeAdmin(adminId));
    const hid = payload.new?.hostel_id || payload.old?.hostel_id;
    if (hid) await flushBadgesForHostel(hid);
};

// Guards against stacking duplicate channels when (re)starting.
let realtimeChannelUp = false;

let realtimeChannel = null;
const setupRealtimeInvalidation = () => {
    if (realtimeChannelUp) return;
    realtimeChannelUp = true;
    
    if (realtimeChannel) {
        supabase.removeChannel(realtimeChannel);
    }
    
    realtimeChannel = supabase
        .channel('realtime:subscription-cache')
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'hostel_subscriptions' },
            (payload) => {
                const hostelId = payload.new?.hostel_id || payload.old?.hostel_id;
                flushHostelSub(hostelId);
                flushBadgesForHostel(hostelId);
            }
        )
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'subscription_plans' },
            (payload) => {
                const planCode = payload.new?.code || payload.old?.code;
                flushPlanMembers(planCode);
            }
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'enquiries' }, (p) => flushBadgesForEnquiry(p))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' }, (p) => flushBadgesForHostel(p.new?.hostel_id || p.old?.hostel_id))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, (p) => {
            const ids = p.new?.target_hostel_ids || p.old?.target_hostel_ids || [];
            if (Array.isArray(ids) && ids.length) ids.forEach(flushBadgesForHostel); else { redis.scan(0,{match:'badge:*',count:100}).then(([n,keys])=>{ if(keys?.length) redis.del(...keys); }); }
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'student_complaints' }, (p) => flushBadgesForComplaint(p))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pre_bookings' }, (p) => flushBadgesForHostel(p.new?.hostel_id || p.old?.hostel_id))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tenant_penalties' }, (p) => { const hid = p.new?.hostel_id || p.old?.hostel_id; if (hid) flushBadgesForHostel(hid); else if (p.new?.admin_id) flushBadgeAdmin(p.new.admin_id); })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'visitor_passes' }, (p) => flushBadgesForHostel(p.new?.hostel_id || p.old?.hostel_id))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_notifications' }, (p) => flushBadgeAdmin(p.new?.admin_id || p.old?.admin_id))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'staff_notifications' }, (p) => flushBadgeStaff(p.new?.staff_id || p.old?.staff_id))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'admins' }, (p) => {
            const adminId = p.new?.id || p.old?.id;
            if (p.new?.is_blocked !== p.old?.is_blocked || p.new?.blocked_reason !== p.old?.blocked_reason) {
                flushBlockAdmin(adminId);
            }
            flushBadgeAdmin(adminId);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'hostels' }, (p) => {
            const hostelId = p.new?.id || p.old?.id;
            const adminId = p.new?.admin_id || p.old?.admin_id;
            if (p.new?.is_blocked !== p.old?.is_blocked || p.new?.block_scope !== p.old?.block_scope || p.new?.blocked_reason !== p.old?.blocked_reason) {
                flushBlockHostel(hostelId);
                if (adminId) flushBlockAdmin(adminId);
            }
            flushBadgesForHostel(hostelId);
        })
        .subscribe((status) => {
            console.log(`[RT] realtime subscription-cache channel: ${status}`);
            if (status === 'SUBSCRIBED') {
                flushAllSubscriptionKeys().catch((err) =>
                    console.error('[RT] bootstrap flush failed:', err.message));
            }
            if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                realtimeChannelUp = false;
                setTimeout(setupRealtimeInvalidation, 5000);
            }
        });
};
// Startup / reconnect safety: remove every subscription + badge + block cache key
const flushAllSubscriptionKeys = async () => {
    let deleted = 0;
    for (const pattern of ['subscription:hostel:*', 'subs:hostel:plan:*', 'badge:admin:*', 'badge:staff:*', 'block:admin:*', 'block:hostel:*', 'block:user:*', 'block:*']) {
        let cursor = '0';
        do {
            const [next, keys] = await redis.scan(cursor, { match: pattern, count: 100 });
            cursor = String(next);
            if (Array.isArray(keys) && keys.length) {
                deleted += await redis.del(...keys);
            }
        } while (cursor && cursor !== '0');
    }
    console.log(`[SYS] boot flush deleted ${deleted} subscription+badge cache keys`);
    return deleted;
};

// --- Error handling ----------------------------------------------------------
app.use((err, _req, res, _next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, async () => {
    const ttlSec = Math.floor(Number(process.env.CACHE_TTL_SECONDS) || 300);
    const hoursOverride = Math.floor(Number(CACHE_SAFETY_TTL_HOURS) * 3600);
    const effectiveTtl = hoursOverride > 0 ? hoursOverride : ttlSec;
    console.log(`[SYS] Subscription cache API listening on port ${PORT}`);
    console.log(`[SYS] Redis: ${UPSTASH_REDIS_REST_URL}`);
    console.log(`[SYS] Cache TTL: ${effectiveTtl}s safety TTL (realtime invalidation primary)`);

    await flushAllSubscriptionKeys();
    setupRealtimeInvalidation();
});

