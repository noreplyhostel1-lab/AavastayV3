import { supabase } from '../../../lib/supabase'

// ── Short-lived cache to avoid redundant checks during route transitions ────
// When AdminLogin navigates to /admin/dashboard, both RequireAdmin and
// AdminDashboard.checkAuth call requireAdmin(). This cache deduplicates
// the auth+role check within a 5-second window.
let _cache = { result: null, expiresAt: 0 }
const CACHE_TTL = 5_000 // 5 seconds

export const requireAdmin = async () => {
  try {
    const now = Date.now()
    if (_cache.result !== null && now < _cache.expiresAt) return _cache.result

    const { data: { session } } = await supabase.auth.getSession()
    const user = session?.user
    if (!user?.id) {
      _cache = { result: false, expiresAt: now + CACHE_TTL }
      return false
    }

    // Fast path: metadata role set during sign-up
    if (user.user_metadata?.role === 'admin') {
      _cache = { result: true, expiresAt: now + CACHE_TTL }
      return true
    }

    const { data: roleRow } = await supabase
      .from('roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle()

    const ok = !!roleRow
    _cache = { result: ok, expiresAt: now + CACHE_TTL }
    return ok
  } catch (_) {
    return false
  }
}

// Clear cache on sign-out to prevent stale auth
export const clearAdminCache = () => {
  _cache = { result: null, expiresAt: 0 }
}
