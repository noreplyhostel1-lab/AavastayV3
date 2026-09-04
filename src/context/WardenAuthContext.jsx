import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { unregisterPushSubscription } from '@/hooks/usePushNotifications';
import PlanAccessBlocked from '@/components/PlanAccessBlocked';
import GlobalHoldModal from '@/components/GlobalHoldModal';
import HostelHoldModal from '@/components/HostelHoldModal';

const WardenAuthContext = createContext({});

export const WardenAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [wardenData, setWardenData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [blockedReason, setBlockedReason] = useState(null);
    const [isHold, setIsHold] = useState(false);
    const [holdInfo, setHoldInfo] = useState(null);

    const navigate = useNavigate();
    const location = useLocation();

    const isWardenRoute = location.pathname === '/warden' || location.pathname.startsWith('/warden/');

    const checkHold = useCallback(async ({ force = false } = {}) => {
        try {
            const { getMyBlockStatus } = await import('@/services/blockService');
            const res = await getMyBlockStatus({ force });
            if (res?.blocked) { setIsHold(true); setHoldInfo(res); return true; }
            setIsHold(false); setHoldInfo(null); return false;
        } catch { return false; }
    }, []);

    useEffect(() => {
        let mounted = true;

        const initializeAuth = async () => {
            try {
                // 1. Auth Session Check
                const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                if (sessionError) {
                    if (isWardenRoute) navigate('/login', { replace: true });
                    if (mounted) setLoading(false);
                    return;
                }

                if (!session) {
                    if (isWardenRoute) navigate('/login', { replace: true });
                    if (mounted) setLoading(false);
                    return;
                }

                if (mounted) setUser(session.user);

                // Global hold check — blocked admin's staff instantly held (no badge)
                const holdBlocked = await checkHold();
                if (holdBlocked) { if (mounted) setLoading(false); return; }

                // 2. Fetch Warden Specific Data from staff_records using RPC
                if (isWardenRoute) {
                    // FAST PATH: ONE bootstrap RPC returns role +
                    // staff profile + hostels in a single round trip. Falls
                    // back to the legacy sequential calls if not deployed yet.
                    const { data: boot, error: bootErr } = await supabase.rpc('rpc_staff_login_bootstrap');
                    let role = boot?.role;
                    let rpcData = boot?.staff ?? null;
                    let rpcError = bootErr || !boot?.ok ? { message: 'bootstrap unavailable' } : null;

                    if (bootErr || !boot?.ok) {
                        const { data: roleData } = await cachedRpc('get_my_role');
                        role = roleData;
                        const { data, error } = await supabase.rpc('get_my_staff_profile');
                        rpcData = data;
                        rpcError = error;
                    }

                    // PLAN GATE: the staff app is a paid feature - wardens /
                    // staff assigned to Uday hostels are blocked in-app.
                    if (!bootErr && boot?.ok && boot?.access && boot.access.allowed === false) {
                        if (mounted) {
                            setBlockedReason(boot.access.reason || 'plan');
                            setWardenData(null);
                        }
                        if (mounted) setLoading(false);
                        return;
                    }

                    if (role) {
                        const r = role.toLowerCase();
                        if (r === 'security') {
                            navigate('/security', { replace: true });
                            if (mounted) setLoading(false);
                            return;
                        } else if (!['warden', 'staff'].includes(r)) {
                            if (r === 'admin' || r === 'master_admin') {
                                navigate('/admin', { replace: true });
                            } else if (r === 'tenant') {
                                navigate('/student', { replace: true });
                            } else {
                                navigate('/login', { replace: true });
                            }
                            if (mounted) setLoading(false);
                            return;
                        }
                    }

                    // Note: Supabase RPC returns standard POSTGREST payload, so we still check .error
                    if (!rpcError && rpcData?.success) {
                        const mergedWardenData = {
                            ...rpcData.profile,
                            hostels: rpcData.hostels || []
                        };
                        setWardenData(mergedWardenData);
                    }
                }

            } catch (error) {
                // Ignore unexpected auth errors
            } finally {
                if (mounted) setLoading(false);
            }
        };

        if (isWardenRoute) {
            if (wardenData && user) {
                // Profile already initialized in memory - do not block navigation or re-fetch
                setLoading(false);
            } else {
                setLoading(true);
                initializeAuth();
            }
        } else {
            setLoading(false);
        }

        // Handle sign out globally
        const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_OUT') {
                if (mounted) {
                    setUser(null);
                    setWardenData(null);
                    setBlockedReason(null);
                }
                if (isWardenRoute) navigate('/login', { replace: true });
            } else if (event === 'SIGNED_IN' && session) {
                if (isWardenRoute) {
                    initializeAuth();
                }
            }
        });

        return () => {
            mounted = false;
            authSub.unsubscribe();
        };
    }, [isWardenRoute, navigate]);

    // 🌟 THE CENTRALIZED REALTIME SECURITY SHIELD 🌟
    // Listens for DB updates on assignments and auto-validates Temporal limits!
    useEffect(() => {
        if (!wardenData?.id || !isWardenRoute) return;

        let active = true;

        const verifyAccess = async () => {
            const { data: rpcData } = await supabase.rpc('get_my_staff_profile');
            if (active && rpcData?.success) {
                const updatedHostels = rpcData.hostels || [];
                setWardenData(prev => ({
                    ...prev,
                    hostels: updatedHostels
                }));

                // Boot them fundamentally if all rights revoked
                if (updatedHostels.length === 0) {
                    alert("Security Alert: Your property access has been completely revoked or has expired.");
                    navigate('/login', { replace: true });
                }
            }
        };

        const channel = supabase
            .channel(`security_${wardenData.id}_${Math.random().toString(36).substring(7)}`)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'staff_assignments',
                filter: `staff_id=eq.${wardenData.id}`
            }, () => {
                // If admin dynamically updates/removes assignment, re-verify instantly.
                verifyAccess();
            })
            .subscribe();

        // 👻 The "Ghost" Timer for Temporary Dates
        const timers = [];
        if (wardenData?.hostels) {
            wardenData.hostels.forEach(h => {
                // If it has a valid_until date set by Admin
                if (h.valid_until) {
                    const timeLeft = new Date(h.valid_until).getTime() - Date.now();
                    if (timeLeft > 0 && timeLeft < 2147483647) {
                        const tId = setTimeout(() => verifyAccess(), timeLeft + 1000);
                        timers.push(tId);
                    } else if (timeLeft <= 0) {
                        // Expired while app was loaded/asleep, immediately refresh limits
                        verifyAccess();
                    }
                }
            });
        }

        // 📱 MOBILE FIX: Mobile browsers kill WebSockets when the screen goes off or app goes to background.
        // This forces an instant check the millisecond they open their phone again!
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                verifyAccess();
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', verifyAccess);

        return () => {
            active = false;
            supabase.removeChannel(channel);
            timers.forEach(tId => clearTimeout(tId));
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', verifyAccess);
        };
    }, [wardenData?.id, isWardenRoute, navigate]);

    // GLOBAL HOLD REALTIME (admin/hostels blocked) — invalidate local snapshot + force Redis
    useEffect(() => {
        if (!user) return;
        const ch = supabase
            .channel(`realtime:warden_hold_${user.id}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'admins' }, async () => {
                const { invalidateBlockCache } = await import('@/services/blockService');
                await invalidateBlockCache();
                await checkHold({ force: true });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'hostels' }, async () => {
                const { invalidateBlockCache } = await import('@/services/blockService');
                await invalidateBlockCache();
                await checkHold({ force: true });
            })
            .subscribe();
        return () => supabase.removeChannel(ch);
    }, [user, checkHold]);

    useEffect(() => {
        if (!isWardenRoute) return;
        const onVisible = () => { if (document.visibilityState === 'visible') checkHold({ force: true }); };
        const onFocus = () => checkHold({ force: true });
        window.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onFocus);
        return () => {
            window.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('focus', onFocus);
        };
    }, [isWardenRoute, checkHold]);

    const logout = async () => {
        try {
            try {
                await unregisterPushSubscription();
            } catch (e) {
                // ignore push unregister error
            }
            try {
                await supabase.auth.signOut();
            } catch (e) {
                // ignore supabase signout error
            }
        } finally {
            try {
                localStorage.clear();
                sessionStorage.clear();
            } catch (e) {
                // fallback
            }
            navigate('/login', { replace: true });
        }
    };

    // Calculate if warden has cash access systematically across ANY of their hostels
    const hasCashAccess = wardenData?.hostels?.some(h => h.can_collect_payments === true) || false;

    if (loading && isWardenRoute && !wardenData) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-orange-600" />
            </div>
        );
    }

    // GLOBAL HOLD GATE — per-hostel staff vs full admin block
    if (isHold && isWardenRoute) {
        if (holdInfo?.type === 'hostel') {
            return <HostelHoldModal isOpen={true} hostelName={holdInfo.hostel_name} reason={holdInfo.reason} />;
        }
        return <GlobalHoldModal isOpen={true} />;
    }

    // PLAN / ACCESS GATE: blocked with an in-app upgrade-required screen.
    if (blockedReason && isWardenRoute) {
        return (
            <PlanAccessBlocked role="staff" reason={blockedReason} onLogout={logout} />
        );
    }

    return (
        <WardenAuthContext.Provider value={{ user, wardenData, hasCashAccess, loading, logout }}>
            {children}
            {isHold && isWardenRoute && (
                holdInfo?.type === 'hostel' ? <HostelHoldModal isOpen={true} hostelName={holdInfo.hostel_name} reason={holdInfo.reason} /> : <GlobalHoldModal isOpen={true} />
            )}
        </WardenAuthContext.Provider>
    );
};

export const useWardenAuth = () => useContext(WardenAuthContext);
