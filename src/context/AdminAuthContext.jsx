import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';
import { authService } from '@/services/authService';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { unregisterPushSubscription } from '@/hooks/usePushNotifications';
import AdminAccountHoldModal from '@/components/adminaccounthold';

const AdminAuthContext = createContext({});

export const AdminAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userName, setUserName] = useState('');
    const [hostels, setHostels] = useState([]);
    const [isOnboardingMode, setIsOnboardingMode] = useState(false);
    const [globalLateFeeEnabled, setGlobalLateFeeEnabled] = useState(false);
    const [globalLateFeeAmount, setGlobalLateFeeAmount] = useState(0);
    const [globalGracePeriodDays, setGlobalGracePeriodDays] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isHold, setIsHold] = useState(false);
    const [holdReason, setHoldReason] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();
    const loggingOutRef = useRef(false);

    const checkBlock = useCallback(async ({ force = false } = {}) => {
        try {
            const { getMyBlockStatus } = await import('@/services/blockService');
            const res = await getMyBlockStatus({ force });
            if (res?.blocked) {
                setHoldReason(res.reason || null);
                setIsHold(true);
                return true;
            } else {
                setIsHold(false);
                setHoldReason(null);
                return false;
            }
        } catch { return false; }
    }, []);

    const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/');

    useEffect(() => {
        let mounted = true;

        const initializeAuth = async () => {
            try {
                // Wait briefly for supabase client initialization if needed, but getSession is fast
                const session = await authService.getSession();

                if (!session) {
                    if (isAdminRoute) navigate('/login', { replace: true });
                    if (mounted) setLoading(false);
                    return;
                }

                if (mounted) setUser(session.user);

                // Global hold check — blocked admin cannot proceed even with valid JWT
                const blocked = await checkBlock();
                if (blocked) {
                    if (mounted) setLoading(false);
                    return;
                }

                // If on Admin routes, aggressively fetch the central profile & hostels list Securely
                if (isAdminRoute) {
                    // Fire all read-only RPCs in parallel (role check,
                    // central settings) to cut serial round trips on every
                    // admin page load.
                    const [roleRes, settingsRes] = await Promise.allSettled([
                        cachedRpc('get_my_role'),
                        authService.getAdminSettingsData(),
                    ]);

                    const role = roleRes.status === 'fulfilled' ? roleRes.value?.data : null;
                    if (role && role.toLowerCase() !== 'admin' && role.toLowerCase() !== 'master_admin') {
                        const r = role.toLowerCase();
                        if (r === 'security') {
                            navigate('/security', { replace: true });
                        } else if (r === 'tenant') {
                            navigate('/student', { replace: true });
                        } else if (['warden', 'staff'].includes(r)) {
                            navigate('/warden', { replace: true });
                        } else {
                            navigate('/login', { replace: true });
                        }
                        if (mounted) setLoading(false);
                        return;
                    }

                    try {
                        const settingsData = settingsRes.status === 'fulfilled' ? settingsRes.value : null;
                        if (mounted && settingsData) {
                            setUserName(settingsData?.userName || 'Admin');
                            setHostels(settingsData?.hostels || []);
                            setIsOnboardingMode(settingsData?.isOnboardingModeEnabled || false);
                            setGlobalLateFeeEnabled(settingsData?.globalLateFeeEnabled || false);
                            setGlobalLateFeeAmount(settingsData?.globalLateFeeAmount || 0);
                            setGlobalGracePeriodDays(settingsData?.globalGracePeriodDays || 0);
                        }
                    } catch (rpcError) {
                        // Optional fallback or logout if severe RLS failure
                    }
                }
            } catch (error) {
                if (isAdminRoute) navigate('/login', { replace: true });
            } finally {
                if (mounted) setLoading(false);
            }
        };

        if (isAdminRoute) {
            setLoading(true);
            initializeAuth();
        } else {
            setLoading(false);
        }

        const { data: { subscription } } = authService.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_OUT') {
                if (mounted) {
                    setUser(null);
                    setUserName('');
                    setHostels([]);
                    setIsOnboardingMode(false);
                    setGlobalLateFeeEnabled(false);
                    setGlobalLateFeeAmount(0);
                    setGlobalGracePeriodDays(0);
                }
                if (isAdminRoute) navigate('/login', { replace: true });
            } else if (event === 'SIGNED_IN' && session) {
                loggingOutRef.current = false;
                if (isAdminRoute) initializeAuth();
            }
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, [isAdminRoute, navigate, location.pathname]);

    const refreshAdminData = async () => {
        try {
            const settingsData = await authService.getAdminSettingsData();
            if (settingsData) {
                setUserName(settingsData.userName || 'Admin');
                setHostels(settingsData.hostels || []);
                setIsOnboardingMode(settingsData.isOnboardingModeEnabled || false);
                setGlobalLateFeeEnabled(settingsData.globalLateFeeEnabled || false);
                setGlobalLateFeeAmount(settingsData.globalLateFeeAmount || 0);
                setGlobalGracePeriodDays(settingsData.globalGracePeriodDays || 0);
            }
        } catch (error) {
            // Ignore refresh error
        }
    };

    const logout = useCallback(async () => {
        if (loggingOutRef.current) return;
        loggingOutRef.current = true;
        try {
            try {
                await unregisterPushSubscription();
            } catch (e) {
                // push unregister fallback
            }
            try {
                await authService.signOut();
            } catch (e) {
                // supabase signOut fallback
            }
        } finally {
            try {
                // Completely flush all storage, tokens, snapshots & active sessions
                localStorage.clear();
                sessionStorage.clear();
            } catch (e) {
                localStorage.removeItem('admin_session_id');
            }
            navigate('/login', { replace: true });
        }
    }, [navigate]);

    // REAL-TIME SESSION GUARD: if THIS device's admin_sessions row is deleted
    // from another device (Logout Device / Logout All), force a logout here.
    useEffect(() => {
        if (!user) return;

        const channel = supabase.channel('realtime:admin_sessions_guard')
            .on(
                'postgres_changes',
                { event: 'DELETE', schema: 'public', table: 'admin_sessions', filter: `admin_id=eq.${user.id}` },
                (payload) => {
                    const deletedSessionId = payload.old?.id;
                    const storedSessionId = localStorage.getItem('admin_session_id');
                    if (deletedSessionId && storedSessionId && deletedSessionId === storedSessionId) {
                        logout();
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user, logout]);

    // REAL-TIME GLOBAL HOLD GUARD — admin/hostels blocked by master (instant)
    // Frontend snapshot is invalidated via blockService on this event as well
    useEffect(() => {
        if (!user) return;
        const ch = supabase
            .channel(`realtime:admin_hold_${user.id}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'admins', filter: `id=eq.${user.id}` }, async (payload) => {
                const row = payload.new || payload.old;
                if (row?.is_blocked) {
                    setHoldReason(row.blocked_reason || null);
                    setIsHold(true);
                    const { invalidateBlockCache } = await import('@/services/blockService');
                    await invalidateBlockCache();
                } else if (row && !row.is_blocked) {
                    setIsHold(false);
                    setHoldReason(null);
                    const { invalidateBlockCache } = await import('@/services/blockService');
                    await invalidateBlockCache();
                } else {
                    const { invalidateBlockCache } = await import('@/services/blockService');
                    await invalidateBlockCache();
                    checkBlock({ force: true });
                }
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'hostels', filter: `admin_id=eq.${user.id}` }, async () => {
                const { invalidateBlockCache } = await import('@/services/blockService');
                await invalidateBlockCache();
                await checkBlock({ force: true });
            })
            .subscribe();
        return () => {
            supabase.removeChannel(ch);
        };
    }, [user, checkBlock]);

    // Re-validate hold on visibility/focus (secure, scalable) — bypass local snapshot, hit Redis
    useEffect(() => {
        if (!isAdminRoute) return;
        const onVisible = () => { if (document.visibilityState === 'visible') checkBlock({ force: true }); };
        const onFocus = () => checkBlock({ force: true });
        window.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onFocus);
        return () => {
            window.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('focus', onFocus);
        };
    }, [isAdminRoute, checkBlock]);

    if (loading && isAdminRoute) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
            </div>
        );
    }

    if (isHold && isAdminRoute) {
        return (
            <AdminAuthContext.Provider value={{ 
                user, userName, hostels: [], isOnboardingMode: false, 
                globalLateFeeEnabled: false, globalLateFeeAmount: 0, globalGracePeriodDays: 0,
                refreshAdminData: () => {},
                logout 
            }}>
                <AdminAccountHoldModal isOpen={true} reason={holdReason} />
            </AdminAuthContext.Provider>
        );
    }

    return (
        <AdminAuthContext.Provider value={{ 
            user, userName, hostels, isOnboardingMode, 
            globalLateFeeEnabled, globalLateFeeAmount, globalGracePeriodDays,
            refreshAdminData,
            logout 
        }}>
            {children}
        </AdminAuthContext.Provider>
    );
};

export const useAdminAuth = () => useContext(AdminAuthContext);
