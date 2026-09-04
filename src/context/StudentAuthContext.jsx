import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { unregisterPushSubscription } from '@/hooks/usePushNotifications';
import PlanAccessBlocked from '@/components/PlanAccessBlocked';
import GlobalHoldModal from '@/components/GlobalHoldModal';
import HostelHoldModal from '@/components/HostelHoldModal';

const StudentAuthContext = createContext({});

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

const setTTLCache = (key, value) => {
    try {
        const item = { value, timestamp: Date.now() };
        localStorage.setItem(key, JSON.stringify(item));
    } catch (e) {}
};

const getTTLCache = (key) => {
    try {
        const itemStr = localStorage.getItem(key);
        if (!itemStr || itemStr === 'undefined') return null;
        const item = JSON.parse(itemStr);
        if (!item || typeof item !== 'object' || !item.timestamp) {
            return item; // Fallback for unwrapped legacy cache
        }
        if (Date.now() - item.timestamp > CACHE_TTL_MS) {
            localStorage.removeItem(key);
            return null;
        }
        return item.value;
    } catch (e) {
        localStorage.removeItem(key);
        return null;
    }
};

export const StudentAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [tenantData, setTenantData] = useState(null);
    const [activeStay, setActiveStay] = useState(null);
    const [loading, setLoading] = useState(true);
    const [blockedReason, setBlockedReason] = useState(null);
    const [isHold, setIsHold] = useState(false);
    const [holdInfo, setHoldInfo] = useState(null);

    const navigate = useNavigate();
    const location = useLocation();

    const isStudentRoute = location.pathname === '/student' || location.pathname.startsWith('/student/');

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
        let subscription;

        const initializeAuth = async () => {
            try {
                // 1. INSTANT RENDER (Cache First with TTL) safely
                const cachedProfile = getTTLCache('tenantProfile');
                const cachedStay = getTTLCache('activeStay');

                try {
                    if (cachedProfile) {
                        setTenantData(cachedProfile);
                    }
                    if (cachedStay) {
                        setActiveStay(cachedStay);
                    }
                    if (cachedProfile && mounted) {
                        setLoading(false);
                    }
                } catch (e) {
                    localStorage.removeItem('tenantProfile');
                    localStorage.removeItem('activeStay');
                }

                // 2. Auth Session Check
                const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                if (sessionError) {
                    if (isStudentRoute) navigate('/login', { replace: true });
                    if (mounted) setLoading(false);
                    return;
                }

                if (!session) {
                    if (isStudentRoute) navigate('/login', { replace: true });
                    if (mounted) setLoading(false);
                    return;
                }

                if (mounted) setUser(session.user);

                const holdBlocked = await checkHold();
                if (holdBlocked) { if (mounted) setLoading(false); return; }

                // 3. PARALLEL BACKGROUND FETCH (Only if on student routes)
                if (isStudentRoute) {
                    // FAST PATH: ONE bootstrap RPC returns role +
                    // profile + active stay in a single round trip (kills ~3
                    // sequential HTTPS trips on mobile). Falls back to the
                    // legacy sequential calls if the RPC is not deployed yet.
                    const { data: boot, error: bootErr } = await supabase.rpc('rpc_student_login_bootstrap');
                    let role = boot?.role;
                    let profileRes = { data: boot?.profile ?? null };
                    let stayRes = { data: boot?.stay ?? null };

                    // PLAN GATE: student app is a paid feature - block with an
                    // in-app screen + all cached data cleared for this session.
                    if (!bootErr && boot?.ok && boot?.access && boot.access.allowed === false) {
                        if (mounted) {
                            setBlockedReason(boot.access.reason || 'plan');
                            setTenantData(null);
                            setActiveStay(null);
                        }
                        localStorage.removeItem('tenantProfile');
                        localStorage.removeItem('activeStay');
                        if (mounted) setLoading(false);
                        return;
                    }

                    if (bootErr || !boot?.ok) {
                        const { data: roleData } = await cachedRpc('get_my_role');
                        role = roleData;
                        [profileRes, stayRes] = await Promise.all([
                            supabase.from('tenants').select('*').eq('id', session.user.id).single(),
                            supabase.rpc('get_my_active_stay')
                        ]);
                    }

                    if (role && role.toLowerCase() !== 'tenant') {
                        const r = role.toLowerCase();
                        if (r === 'security') {
                            navigate('/security', { replace: true });
                        } else if (r === 'admin' || r === 'master_admin') {
                            navigate('/admin', { replace: true });
                        } else if (['warden', 'staff'].includes(r)) {
                            navigate('/warden', { replace: true });
                        } else {
                            navigate('/login', { replace: true });
                        }
                        if (mounted) setLoading(false);
                        return;
                    }

                    if (!profileRes.error && mounted) {
                        setTenantData(profileRes.data);
                        if (profileRes.data) {
                            setTTLCache('tenantProfile', profileRes.data);
                        }
                    }

                    const freshStay = (stayRes && !stayRes.error && stayRes.data) ? stayRes.data : null;
                    if (mounted) setActiveStay(freshStay);

                    if (freshStay) {
                        setTTLCache('activeStay', freshStay);
                    } else {
                        localStorage.removeItem('activeStay');
                    }

                    // 4. REALTIME LISTENER FOR ACTIVE STAY
                    const channelName = `tenant_stays_${session.user.id}_${Date.now()}`;
                    subscription = supabase
                        .channel(channelName)
                        .on(
                            'postgres_changes',
                            { event: '*', schema: 'public', table: 'tenant_stays', filter: `tenant_id=eq.${session.user.id}` },
                            async (payload) => {
                                const { data: updatedStay, error: rpErr } = await supabase.rpc('get_my_active_stay');
                                if (rpErr) return;

                                const stayData = updatedStay || null;
                                if (mounted) setActiveStay(stayData);

                                if (stayData) {
                                    setTTLCache('activeStay', stayData);
                                } else {
                                    localStorage.removeItem('activeStay');
                                }
                            }
                        )
                        .subscribe();
                }

            } catch (error) {
                // Do NOT redirect to login here to prevent infinite loops if DB fails.
                // The session still exists, we just failed to fetch data.
            } finally {
                if (mounted) setLoading(false);
            }
        };

        if (isStudentRoute) {
            setLoading(true);
            initializeAuth();
        } else {
            setLoading(false);
        }

        // Handle sign out globally
        const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_OUT') {
                if (mounted) {
                    setUser(null);
                    setTenantData(null);
                    setActiveStay(null);
                    localStorage.removeItem('tenantProfile');
                    localStorage.removeItem('activeStay');
                }
                if (isStudentRoute) navigate('/login', { replace: true });
            } else if (event === 'SIGNED_IN' && session) {
                if (isStudentRoute) initializeAuth();
            } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_OUT') {
                if (mounted) setBlockedReason(null);
            }
        });

        return () => {
            mounted = false;
            authSub.unsubscribe();
            if (subscription) {
                supabase.removeChannel(subscription);
            }
        };
    }, [isStudentRoute, navigate]);

    useEffect(() => {
        if (!user) return;
        const ch = supabase.channel(`realtime:student_hold_${user.id}`)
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
        if (!isStudentRoute) return;
        const onVisible = () => { if (document.visibilityState === 'visible') checkHold({ force: true }); };
        const onFocus = () => checkHold({ force: true });
        window.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onFocus);
        return () => { window.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', onFocus); };
    }, [isStudentRoute, checkHold]);

    const logout = async () => {
        await unregisterPushSubscription();
        localStorage.removeItem('tenantProfile');
        localStorage.removeItem('activeStay');
        await supabase.auth.signOut();
        navigate('/login', { replace: true });
    };

    const isAssigned = !!activeStay;

    // Show blocker ONLY if we are actively deep in student routes and still loading absolutely zero cache
    if (loading && isStudentRoute && !tenantData) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-orange-600" />
            </div>
        );
    }

    if (isHold && isStudentRoute) {
        if (holdInfo?.type === 'hostel') {
            return <HostelHoldModal isOpen={true} hostelName={holdInfo.hostel_name} reason={holdInfo.reason} />;
        }
        return <GlobalHoldModal isOpen={true} />;
    }

    // PLAN / ACCESS GATE: blocked with an in-app upgrade-required screen.
    if (blockedReason && isStudentRoute) {
        return (
            <PlanAccessBlocked role="student" reason={blockedReason} onLogout={logout} />
        );
    }

    return (
        <StudentAuthContext.Provider value={{ user, tenantData, activeStay, isAssigned, loading, logout }}>
            {children}
            {isHold && isStudentRoute && (
                holdInfo?.type === 'hostel' ? <HostelHoldModal isOpen={true} hostelName={holdInfo.hostel_name} reason={holdInfo.reason} /> : <GlobalHoldModal isOpen={true} />
            )}
        </StudentAuthContext.Provider>
    );
};

export const useStudentAuth = () => useContext(StudentAuthContext);
