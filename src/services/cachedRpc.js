import { supabase } from '@/services/supabase';

// Client-side cache for high-frequency, read-only RPCs (get_my_role,
// wifi settings, ...). Cuts the 13K+15K calls seen in pg_stat_statements
// down to ~1 per user per TTL window.
//
// - Keyed by <userId>::<rpcName>::<args> so a different signed-in user never
//   borrows another user's cached row.
// - In-flight dedupe: simultaneous callers share one request (Promise).
// - Errors are never cached (failed RPCs retry on the next call).
// - The whole map is dropped on SIGNED_OUT / SIGNED_IN / USER_UPDATED so
//   realtime-driven re-checks (payments, blocks) always get fresh data
//   after an identity change.

const cache = new Map();
const DEFAULT_TTL_MS = 60_000;

const getUserId = async () => {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.user?.id ?? 'anon';
    } catch {
        return 'anon';
    }
};

export const cachedRpc = async (rpcName, args = {}, { ttlMs = DEFAULT_TTL_MS } = {}) => {
    const userId = await getUserId();
    const key = `${userId}::${rpcName}::${JSON.stringify(args)}`;
    const now = Date.now();

    const hit = cache.get(key);
    if (hit && hit.expiresAt > now) return hit.promise;

    const promise = supabase
        .rpc(rpcName, args)
        .then((res) => {
            if (res?.error) cache.delete(key);
            return res;
        })
        .catch((err) => {
            cache.delete(key);
            throw err;
        });

    cache.set(key, { promise, expiresAt: now + ttlMs });
    return promise;
};

export const invalidateCachedRpc = (rpcName) => {
    for (const key of cache.keys()) {
        if (key.includes(`::${rpcName}::`)) cache.delete(key);
    }
};

export const clearCachedRpcs = () => cache.clear();

supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        cache.clear();
    }
});