import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { unregisterPushSubscription } from '@/hooks/usePushNotifications';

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
    const [appAccessBlocked, setAppAccessBlocked] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    const isStudentRoute = location.pathname === '/student' || location.pathname.startsWith('/student/');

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

                // 3. PARALLEL BACKGROUND FETCH (Only if on student routes)
                if (isStudentRoute) {
                    // FAST PATH: ONE bootstrap RPC returns role + plan gate +
                    // profile + active stay in a single round trip (kills ~3
                    // sequential HTTPS trips on mobile). Falls back to the
                    // legacy sequential calls if the RPC is not deployed yet.
                    const { data: boot, error: bootErr } = await supabase.rpc('rpc_student_login_bootstrap');
                    let role = boot?.role;
                    let accessRes = boot?.access;
                    let profileRes = { data: boot?.profile ?? null };
                    let stayRes = { data: boot?.stay ?? null };

                    if (bootErr || !boot?.ok) {
                        const { data: roleData } = await cachedRpc('get_my_role');
                        role = roleData;
                        const { data: access } = await supabase.rpc('rpc_check_student_app_access');
                        accessRes = access;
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

                    // Student App plan gate: tenants of admins whose plan
                    // lacks the student_app feature are blocked from the app.
                    if (accessRes && accessRes.allowed === false && accessRes.reason !== 'no_active_stay') {
                        if (mounted) setAppAccessBlocked(true);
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
                    setAppAccessBlocked(false);
                    localStorage.removeItem('tenantProfile');
                    localStorage.removeItem('activeStay');
                }
                if (isStudentRoute) navigate('/login', { replace: true });
            } else if (event === 'SIGNED_IN' && session) {
                if (isStudentRoute) initializeAuth();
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

    const logout = async () => {
        await unregisterPushSubscription();
        localStorage.removeItem('tenantProfile');
        localStorage.removeItem('activeStay');
        await supabase.auth.signOut();
        navigate('/login', { replace: true });
    };

    const isAssigned = !!activeStay;

    // App-access gate: the tenant's hostel admin is on a plan that does not
    // include the student app. Surface the "ask your property owner" message.
    if (appAccessBlocked) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center ring-8 ring-orange-50">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h1 className="text-xl font-bold text-slate-900 mb-2 tracking-tight">Student App Not Activated</h1>
                    <p className="text-sm text-slate-500 leading-relaxed mb-6">
                        We are unable to grant you access to the student app right now.
                        Please contact your property owner and ask them to activate student access for your hostel.
                    </p>
                    <button
                        type="button"
                        onClick={logout}
                        className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-slate-900 hover:bg-slate-800 shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        );
    }

    // Show blocker ONLY if we are actively deep in student routes and still loading absolutely zero cache
    if (loading && isStudentRoute && !tenantData) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-orange-600" />
            </div>
        );
    }

    return (
        <StudentAuthContext.Provider value={{ user, tenantData, activeStay, isAssigned, loading, logout }}>
            {children}
        </StudentAuthContext.Provider>
    );
};

export const useStudentAuth = () => useContext(StudentAuthContext);
