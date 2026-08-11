import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { unregisterPushSubscription } from '@/hooks/usePushNotifications';

const WardenAuthContext = createContext({});

export const WardenAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [wardenData, setWardenData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [appAccessBlocked, setAppAccessBlocked] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    const isWardenRoute = location.pathname === '/warden' || location.pathname.startsWith('/warden/');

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

                // 2. Fetch Warden Specific Data from staff_records using RPC
                if (isWardenRoute) {
                    // FAST PATH: ONE bootstrap RPC returns role + plan gate +
                    // staff profile + hostels in a single round trip. Falls
                    // back to the legacy sequential calls if not deployed yet.
                    const { data: boot, error: bootErr } = await supabase.rpc('rpc_staff_login_bootstrap');
                    let role = boot?.role;
                    let accessRes = boot?.access;
                    let rpcData = boot?.staff ?? null;
                    let rpcError = bootErr || !boot?.ok ? { message: 'bootstrap unavailable' } : null;

                    if (bootErr || !boot?.ok) {
                        const { data: roleData } = await cachedRpc('get_my_role');
                        role = roleData;
                        const { data: access } = await supabase.rpc('rpc_check_staff_app_access');
                        accessRes = access;
                        const { data, error } = await supabase.rpc('get_my_staff_profile');
                        rpcData = data;
                        rpcError = error;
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

                    // Staff app plan gate: wardens of admins whose plan lacks
                    // the staff_management feature are blocked from the app.
                    if (accessRes && accessRes.allowed === false && accessRes.reason !== 'no_staff_profile') {
                        if (mounted) setAppAccessBlocked(true);
                        if (mounted) setLoading(false);
                        return;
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
                    setAppAccessBlocked(false);
                }
                if (isWardenRoute) navigate('/login', { replace: true });
            } else if (event === 'SIGNED_IN' && session) {
                if (isWardenRoute) {
                    if (mounted) setAppAccessBlocked(false);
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

    const logout = async () => {
        await unregisterPushSubscription();
        await supabase.auth.signOut();
        navigate('/login', { replace: true });
    };

    // Calculate if warden has cash access systematically across ANY of their hostels
    const hasCashAccess = wardenData?.hostels?.some(h => h.can_collect_payments === true) || false;

    // App-access gate: the staff member's admin is on a plan that does not
    // include staff access. Surface the "ask your property owner" message.
    if (appAccessBlocked) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center ring-8 ring-orange-50">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h1 className="text-xl font-bold text-slate-900 mb-2 tracking-tight">Staff App Not Activated</h1>
                    <p className="text-sm text-slate-500 leading-relaxed mb-6">
                        We are unable to grant you access to the staff app right now.
                        Please contact your property owner and ask them to upgrade to a paid plan
                        (Vistaar or Vikas) to activate staff access.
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

    if (loading && isWardenRoute && !wardenData) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-orange-600" />
            </div>
        );
    }

    return (
        <WardenAuthContext.Provider value={{ user, wardenData, hasCashAccess, loading, logout }}>
            {children}
        </WardenAuthContext.Provider>
    );
};

export const useWardenAuth = () => useContext(WardenAuthContext);
