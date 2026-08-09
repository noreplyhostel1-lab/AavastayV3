import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/services/supabase';
import { authService } from '@/services/authService';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { unregisterPushSubscription } from '@/hooks/usePushNotifications';
import { setAdminAccountHeld } from '@/hooks/adminAccountHoldStore';

const AdminAuthContext = createContext({});

export const AdminAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userName, setUserName] = useState('');
    const [hostels, setHostels] = useState([]);
    const [isOnboardingMode, setIsOnboardingMode] = useState(false);
    const [globalLateFeeEnabled, setGlobalLateFeeEnabled] = useState(false);
    const [globalLateFeeAmount, setGlobalLateFeeAmount] = useState(0);
    const [globalGracePeriodDays, setGlobalGracePeriodDays] = useState(0);
    const [isAdminBlocked, setIsAdminBlocked] = useState(false);
    const [expiredHostels, setExpiredHostels] = useState([]); // partial-expiry warning card
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const location = useLocation();
    const loggingOutRef = useRef(false);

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

                // If on Admin routes, aggressively fetch the central profile & hostels list Securely
                if (isAdminRoute) {
                    // Fire all three read-only RPCs in parallel (role check,
                    // subscription/block status, central settings) to cut
                    // serial round trips on every admin page load.
                    const [roleRes, blockRes, settingsRes] = await Promise.allSettled([
                        supabase.rpc('get_my_role'),
                        supabase.rpc('check_subscription_status'),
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
                        // Check subscription/blocking status first using the new RPC
                        const blockStatus = blockRes.status === 'fulfilled' ? blockRes.value?.data : null;
                        const blockError = blockRes.status === 'fulfilled' ? blockRes.value?.error : null;
                        
                        if (!blockError && blockStatus) {
                            const expired = Array.isArray(blockStatus.expired_hostels)
                                ? blockStatus.expired_hostels
                                : [];
                            if (mounted) setExpiredHostels(expired);

                            // ACCOUNT ON HOLD (tree top): force logout and gate
                            // every login with the "Account On Hold" modal.
                            // Master admin account is exempt (self-lockout guard).
                            if (blockStatus.type === 'admin_account_hold' && session.user.email !== 'hostelhub312@gmail.com') {
                                if (mounted) {
                                    setAdminAccountHeld(true);
                                    setUser(null);
                                    setUserName('');
                                    setHostels([]);
                                }
                                await supabase.auth.signOut().catch(() => {});
                                navigate('/login', { replace: true });
                                return;
                            }
                            if (blockStatus.blocked && blockStatus.type === 'admin_full_block') {
                                if (mounted) {
                                    setIsAdminBlocked(true);
                                    setExpiredHostels(Array.isArray(blockStatus.expired_hostels) ? blockStatus.expired_hostels : []);
                                }
                                // Force redirect to dashboard if trying to access any other admin route
                                const allowedRoutes = ['/admin', '/admin/profile'];
                                if (!allowedRoutes.includes(location.pathname)) {
                                    navigate('/admin', { replace: true });
                                }
                            } else {
                                if (mounted) {
                                    setIsAdminBlocked(false);
                                    setAdminAccountHeld(false);
                                    setExpiredHostels(Array.isArray(blockStatus.expired_hostels) ? blockStatus.expired_hostels : []);
                                }
                            }
                        } else {
                            if (mounted) {
                                setExpiredHostels([]);
                            }
                        }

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

    // Secondary effect to continuously guard routes if admin is blocked
    useEffect(() => {
        const allowedRoutes = ['/admin', '/admin/profile'];
        if (isAdminRoute && isAdminBlocked && !allowedRoutes.includes(location.pathname)) {
            navigate('/admin', { replace: true });
        }
    }, [isAdminRoute, isAdminBlocked, location.pathname, navigate]);

    // Realtime: instantly show/hide the subscription-expired banner when the
    // master admin blocks/unblocks this admin - no page refresh needed.
    // RLS on admins lets each admin only see their own row (auth.uid() = id).
    useEffect(() => {
        let active = true;
        let channel = null;

        const setup = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session || !active) return;

            const refreshBlockStatus = async (onlyExpired) => {
                try {
                    const { data, error } = await supabase.rpc('check_subscription_status');
                    if (error || !data) return;
                    if (onlyExpired) {
                        if (active) setExpiredHostels(Array.isArray(data.expired_hostels) ? data.expired_hostels : []);
                    } else {
                        if (active) {
                            setIsAdminBlocked(data.blocked && data.type === 'admin_full_block');
                            setExpiredHostels(Array.isArray(data.expired_hostels) ? data.expired_hostels : []);
                        }
                    }
                } catch (err) {
                    // Never crash on a failed re-check
                }
            };

            channel = supabase
                .channel(`admin_block_realtime_${session.user.id}`)
                .on(
                    'postgres_changes',
                    { event: 'UPDATE', schema: 'public', table: 'admins', filter: `id=eq.${session.user.id}` },
                    (payload) => {
                        if (!payload.new || !active) return;
                        if (payload.new.is_hold === true) {
                            // Hold applied: instantly log this admin out. The
                            // "Account On Hold" modal gates every login after.
                            setAdminAccountHeld(true);
                            setIsAdminBlocked(false);
                            setUser(null);
                            setUserName('');
                            setHostels([]);
                            supabase.auth.signOut().catch(() => {});
                            navigate('/login', { replace: true });
                        } else if (payload.new.is_hold === false) {
                            setAdminAccountHeld(false);
                        }
                        setIsAdminBlocked(payload.new.is_blocked === true);
                    }
                )
                // Coverage changes (renewal / cron expiry) → re-check and refresh
                // the expired-hostels list without a page refresh.
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'admin_subscriptions', filter: `admin_id=eq.${session.user.id}` },
                    () => refreshBlockStatus(true)
                )
                .subscribe();
        };

        setup();

        return () => {
            active = false;
            if (channel) supabase.removeChannel(channel);
        };
    }, [user?.id]);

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
            await unregisterPushSubscription();
            await authService.signOut();
        } finally {
            localStorage.removeItem('admin_session_id');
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

    if (loading && isAdminRoute) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
            </div>
        );
    }

    return (
        <AdminAuthContext.Provider value={{ 
            user, userName, hostels, isOnboardingMode, 
            globalLateFeeEnabled, globalLateFeeAmount, globalGracePeriodDays,
            isAdminBlocked,
            expiredHostels,
            refreshAdminData,
            logout 
        }}>
            {children}
        </AdminAuthContext.Provider>
    );
};

export const useAdminAuth = () => useContext(AdminAuthContext);
