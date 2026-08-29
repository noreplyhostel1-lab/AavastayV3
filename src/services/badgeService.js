import { supabase } from '@/services/supabase';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
let inflightBadge = null;
let debounceTimer = null;

const getUserId = async () => {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.user?.id ?? 'anon';
    } catch { return 'anon'; }
};

const fetchBackendBadges = async (userId) => {
    if (!API_BASE) throw new Error('Backend not configured');
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) throw new Error('Not authenticated');
    const res = await fetch(`${API_BASE}/api/v1/badges/me`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `API ${res.status}`);
    const data = await res.json();
    if (!data?.ok) throw new Error(data?.error || 'Invalid badge response');
    return { counts: data.counts || {}, redisHit: res.headers.get('x-cache') === 'HIT' };
};

export const getBadgeCounts = async ({ force = false } = {}) => {
    const userId = await getUserId();
    if (userId === 'anon') return {};
    if (inflightBadge && !force) return inflightBadge;
    inflightBadge = (async () => {
        try {
            const { counts, redisHit } = await fetchBackendBadges(userId);
            // banner parity with subscriptionService
            const bg = redisHit ? '#059669' : '#2563eb';
            console.log(`%c[${redisHit ? 'REDIS HIT' : 'RPC-DB'}] badge admin=${userId}`, `background:${bg};color:#fff;padding:2px 8px;border-radius:3px`, counts);
            return counts;
        } catch (e) {
            if (API_BASE) console.warn('Badge API down, fallback RPC', e.message);
            const { data, error } = await supabase.rpc('rpc_get_admin_unread_badge_counts');
            if (error) throw error;
            return data || {};
        }
    })();
    try { return await inflightBadge; } finally { inflightBadge = null; }
};

export const debouncedGetBadgeCounts = (cb) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => { try { const c = await getBadgeCounts({ force: true }); cb(c); } catch {} }, 300);
};
