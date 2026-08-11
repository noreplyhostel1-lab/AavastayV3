// Aavastay Subscription Cache API
// -----------------------------------------------------------------------------
// Stateless Express API that serves subscription data backed by Upstash Redis
// (5-minute TTL, per-admin keys). Deployed on Render alongside the MQTT worker.
//
// Flow:  Frontend (60s memory cache) -> GET /api/v1/subscription/me
//        -> JWT verified (jose + Supabase JWKS) -> Redis GET subscription:<uid>
//        -> miss -> Supabase rpc_server_get_subscription(uid) -> Redis SETEX 300
//
// Invalidation: DB triggers (09_subscription_architecture.sql section 9) POST
// to /api/v1/subscription/cache/invalidate (x-invalidate-secret header) when
// admin_subscriptions / subscription_plans change - including direct SQL edits.
//
// MULTI-TENANCY & SECURITY:
//  * The user id used for every cache key comes ONLY from the verified JWT
//    (payload.sub) - never from query params or the body.
//  * The webhook endpoint accepts ONLY admin_id/plan_id (never subscription
//    contents) and is protected by a shared secret checked with a constant-
//    time compare.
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
    CACHE_TTL_SECONDS = 300,
    CACHE_INVALIDATE_SECRET = '',
    RATE_LIMIT_PER_MIN = 60,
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

// Cached remote JWKS (Supabase rotates keys automatically; jose re-fetches on
// cache miss). No JWT secret needed - signature/issuer/audience/expiry all
// verified statelessly.
const jwks = createRemoteJWKSet(new URL(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`));

// --- Key helpers (single place for all Redis key shapes) ---------------------
// Multi-tenant: every key embeds the resolved admin/user id.
const keySubscription = (uid) => `subscription:${uid}`;
const keyPlanMembers = (planId) => `subs:plan:${planId}`;
const keyRateLimit = (uid) => `rl:sub:${uid}`;

// --- Middleware --------------------------------------------------------------
const app = express();
app.use(cors({
    origin: CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean).length
        ? CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
        : false,
    methods: ['GET', 'POST'],
    // Without this, browsers hide custom response headers from fetch - the
    // frontend could never see X-Cache and would misreport Redis hits.
    exposedHeaders: ['X-Cache', 'X-Admin-Id'],
    // Authorization triggers a CORS preflight; caching it for 24h means the
    // browser skips the OPTIONS round trip on every subsequent request
    // (otherwise every fetch pays a double network hop).
    maxAge: 86400,
}));
app.use(express.json());

// Verify Supabase access token (RS256 via JWKS). Attaches payload.sub as the
// only trusted identity; every downstream key is derived from it.
const requireAuth = async (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Missing bearer token.' });

    try {
        const { payload } = await jwtVerify(token, jwks, {
            issuer: `${SUPABASE_URL}/auth/v1`,
            audience: 'authenticated',
        });
        // Defensive: every Redis key is derived from payload.sub, so refuse
        // anything that is not a well-formed UUID (defense in depth - the
        // signature check should already guarantee this).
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
// instances, so it is safe no matter how many Render replicas run). Applied
// only on cache MISSES (the DB path) - Redis hits are cheap and read-only,
// so the hot path skips this extra Upstash round trip.
const enforceRateLimit = async (uid) => {
    const count = await redis.incr(keyRateLimit(uid));
    if (count === 1) await redis.expire(keyRateLimit(uid), 60);
    if (count > Number(RATE_LIMIT_PER_MIN)) {
        throw Object.assign(new Error('Too many requests. Please try again in a minute.'), { status: 429 });
    }
};

// Constant-time compare for the webhook secret (never leaks via timing).
const safeEqual = (a, b) => {
    const ba = Buffer.from(String(a));
    const bb = Buffer.from(String(b));
    if (ba.length !== bb.length) return false;
    return crypto.timingSafeEqual(ba, bb);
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

// Subscription for the authenticated admin. ?refresh=1 skips the Redis read
// and rewrites the cache (used by the frontend right after usage-changing
// actions so counts are never stale for long).
app.get('/api/v1/subscription/me', requireAuth, async (req, res) => {
    const uid = req.uid;
    const refresh = req.query.refresh === '1';
    const cacheKey = keySubscription(uid);

    try {
        if (!refresh) {
            const cached = await redis.get(cacheKey);
            if (cached) {
                // @upstash/redis auto-deserializes JSON, so `cached` is
                // already a JS object (not a string). Handle both cases
                // defensively in case behaviour ever changes.
                const parsed = typeof cached === 'string' ? JSON.parse(cached) : cached;
                if (parsed && typeof parsed === 'object') {
                    res.set('X-Cache', 'HIT');
                    res.set('X-Admin-Id', uid);
                    res.set('Cache-Control', 'private, no-store');
                    console.log(`[API] GET /me uid=${uid} cache=HIT (Redis, TTL ${CACHE_TTL_SECONDS}s)`);
                    return res.json(parsed);
                }
                // Corrupted payload - fall through and refetch from the DB.
            }
        }

        // Only the DB path is rate limited (Redis hits are cheap + read-only).
        try {
            await enforceRateLimit(uid);
        } catch (err) {
            if (err.status === 429) {
                return res.status(429).json({ error: err.message });
            }
            throw err;
        }

        const { data, error } = await supabase.rpc('rpc_server_get_subscription', {
            p_admin_id: uid,
        });
        if (error) throw new Error(error.message);
        if (!data?.ok) throw new Error(data?.error || 'Subscription lookup failed.');

        // @upstash/redis accepts objects directly (serialises internally).
        // Storing the object (not a pre-stringified string) keeps the read
        // path consistent - redis.get() returns the same object shape.
        await redis.setex(cacheKey, Number(CACHE_TTL_SECONDS), data);

        // Track which admin ids are on which plan, so a plan change can
        // invalidate every affected admin in one shot. TTL-bounded (1 day) so
        // the set can never grow unbounded.
        if (data.plan?.id) {
            await redis.sadd(keyPlanMembers(data.plan.id), uid);
            await redis.expire(keyPlanMembers(data.plan.id), 86400);
        }

        res.set('X-Cache', 'MISS');
        res.set('X-Admin-Id', uid);
        res.set('Cache-Control', 'private, no-store');
        console.log(`[API] GET /me uid=${uid} cache=MISS (RPC -> Supabase DB, cached ${CACHE_TTL_SECONDS}s)`);
        res.json(data);
    } catch (err) {
        res.status(502).json({ error: `Upstream failure: ${err.message}` });
    }
});

// Webhook fired by the DB triggers (pg_net). Deletes ONLY the affected
// admin's key(s) - and, for plan changes, every admin on that plan.
app.post('/api/v1/subscription/cache/invalidate', (req, res) => {
    if (!CACHE_INVALIDATE_SECRET || !safeEqual(req.headers['x-invalidate-secret'], CACHE_INVALIDATE_SECRET)) {
        return res.status(401).json({ error: 'Invalid webhook secret.' });
    }

    const { admin_id: adminId, plan_id: planId } = req.body || {};
    const deleted = [];

    if (adminId) deleted.push(keySubscription(adminId));

    if (planId) {
        redis.smembers(keyPlanMembers(planId)).then(async (members) => {
            const ids = Array.isArray(members) ? members : [];
            for (const id of ids) {
                deleted.push(keySubscription(id));
            }
            deleted.push(keyPlanMembers(planId));
            const result = await redis.del(...deleted.filter(Boolean));
            console.log(`[INV] plan_id=${planId} admins_affected=${ids.length} keys_deleted=${result}`);
            res.json({ ok: true, deleted: result });
        }).catch((err) => {
            res.status(502).json({ error: err.message });
        });
        return;
    }

    if (deleted.length === 0) return res.status(400).json({ error: 'admin_id or plan_id required.' });

    redis.del(...deleted).then((result) => {
        console.log(`[INV] admin_id=${adminId} keys_deleted=${result}`);
        res.json({ ok: true, deleted: result });
    }).catch((err) => {
        res.status(502).json({ error: err.message });
    });
});

// --- Error handling ----------------------------------------------------------
app.use((err, _req, res, _next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
    console.log(`[SYS] Subscription cache API listening on port ${PORT}`);
    console.log(`[SYS] Redis: ${UPSTASH_REDIS_REST_URL}`);
});
