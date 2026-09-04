import { supabase } from '@/services/supabase';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const BLOCK_SNAPSHOT_TTL = 60 * 1000; // 60s local instant paint, backend Redis is 5 min source of truth
const snapshotKey = (userId) => `aavastay:block:${userId}`;

export const getUserId = async () => {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.user?.id ?? 'anon';
    } catch { return 'anon'; }
};

export const getBlockSnapshot = async () => {
    const userId = await getUserId();
    if (userId === 'anon') return null;
    try {
        const raw = localStorage.getItem(snapshotKey(userId));
        if (!raw) return null;
        const { data, at } = JSON.parse(raw);
        if (!data || Date.now() - at > BLOCK_SNAPSHOT_TTL) return null;
        return data;
    } catch { return null; }
};

const writeSnapshot = (userId, data) => {
    try { localStorage.setItem(snapshotKey(userId), JSON.stringify({ data, at: Date.now() })); } catch {}
};

const clearSnapshot = async () => {
    const userId = await getUserId();
    if (userId === 'anon') return;
    try {
        localStorage.removeItem(snapshotKey(userId));
        try { localStorage.setItem(`aavastay:block:invalidate:${userId}`, String(Date.now())); } catch {}
        try { new BroadcastChannel(`aavastay-block-${userId}`).postMessage({ type: 'invalidate' }); } catch {}
    } catch {}
};

let inflight = null;
let forceRefresh = false;

try {
    window.addEventListener('storage', (e) => {
        if (e.key && e.key.startsWith('aavastay:block:invalidate:')) forceRefresh = true;
    });
} catch {}

export const fetchBlockViaApi = async (refresh = false) => {
    if (!API_BASE) throw new Error('API not configured');
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) throw new Error('Not authenticated');
    const url = `${API_BASE}/api/v1/block/me${refresh ? '?refresh=1' : ''}`;
    const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
    if (!res.ok) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.error || `Block API ${res.status}`);
    }
    const data = await res.json();
    if (!data?.ok) throw new Error(data?.error || 'Invalid block response');
    return { blocked: !!data.blocked, reason: data.reason || null, type: data.type || null, scope: data.scope || null, hostel_id: data.hostel_id || null, hostel_name: data.hostel_name || null, fromCache: res.headers.get('x-cache') === 'HIT' };
};

export const getMyBlockStatus = async ({ force = false } = {}) => {
    const userId = await getUserId();
    if (userId === 'anon') return { blocked: false };

    if (inflight && inflight.userId === userId && !force) return inflight.promise;

    const read = (async () => {
        // Instant snapshot first (no network)
        if (!force && !forceRefresh) {
            const snap = await getBlockSnapshot();
            if (snap) return snap;
        }
        // Try backend Redis
        try {
            const apiData = await fetchBlockViaApi(force || forceRefresh);
            forceRefresh = false;
            const result = { blocked: apiData.blocked, reason: apiData.reason || null, type: apiData.type || null, scope: apiData.scope || null, hostel_id: apiData.hostel_id || null, hostel_name: apiData.hostel_name || null };
            writeSnapshot(userId, result);
            return result;
        } catch (e) {
            if (API_BASE) console.warn('Block API miss, fallback to RPC', e.message);
        }
        // Fallback direct RPC
        const { data, error } = await supabase.rpc('rpc_check_block_status');
        if (error) throw error;
        const result = { blocked: !!data?.blocked, reason: data?.reason || null, type: data?.type || null, scope: data?.scope || null, hostel_id: data?.hostel_id || null, hostel_name: data?.hostel_name || null };
        writeSnapshot(userId, result);
        forceRefresh = false;
        return result;
    })();

    inflight = { userId, promise: read };
    try { return await read; } finally { if (inflight?.promise === read) inflight = null; }
};

export const invalidateBlockCache = async () => {
    await clearSnapshot();
    forceRefresh = true;
};

supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') forceRefresh = false;
});

// Listen for cross-tab block invalidation
try {
    window.addEventListener('storage', (e) => {
        if (e.key && e.key.startsWith('aavastay:block:invalidate:')) {
            // Another tab cleared, next read will force refresh
        }
    });
} catch {}
