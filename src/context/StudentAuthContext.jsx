import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const StudentAuthContext = createContext({});

export const StudentAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [tenantData, setTenantData] = useState(null);
    const [activeStay, setActiveStay] = useState(null);
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();
    const location = useLocation();

    const isStudentRoute = location.pathname === '/student' || location.pathname.startsWith('/student/');

    useEffect(() => {
        let mounted = true;
        let subscription;

        const initializeAuth = async () => {
            try {
                // 1. INSTANT RENDER (Cache First) safely
                const cachedProfile = localStorage.getItem('tenantProfile');
                const cachedStay = localStorage.getItem('activeStay');

                try {
                    if (cachedProfile && cachedProfile !== 'undefined') {
                        setTenantData(JSON.parse(cachedProfile));
                    }
                    if (cachedStay && cachedStay !== 'undefined') {
                        setActiveStay(JSON.parse(cachedStay));
                    }
                    if (cachedProfile && mounted) {
                        setLoading(false);
                    }
                } catch (e) {
                    console.error("Cache parsing error, clearing cache", e);
                    localStorage.removeItem('tenantProfile');
                    localStorage.removeItem('activeStay');
                }

                // 2. Auth Session Check
                const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                if (sessionError) {
                    console.error("Session Error:", sessionError);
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
                    const { data: role } = await supabase.rpc('get_my_role');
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

                    const [profileRes, stayRes] = await Promise.all([
                        supabase.from('tenants').select('*').eq('id', session.user.id).single(),
                        supabase.rpc('get_my_active_stay')
                    ]);

                    if (!profileRes.error && mounted) {
                        setTenantData(profileRes.data);
                        if (profileRes.data) {
                            localStorage.setItem('tenantProfile', JSON.stringify(profileRes.data));
                        }
                    }

                    const freshStay = (!stayRes.error && stayRes.data) ? stayRes.data : null;
                    if (mounted) setActiveStay(freshStay);

                    if (freshStay) {
                        localStorage.setItem('activeStay', JSON.stringify(freshStay));
                    } else {
                        localStorage.removeItem('activeStay');
                    }

                    // 4. REALTIME LISTENER FOR ACTIVE STAY
                    // Use a unique channel name string to avoid React StrictMode conflicts
                    const channelName = `tenant_stays_${session.user.id}_${Date.now()}`;
                    subscription = supabase
                        .channel(channelName)
                        .on(
                            'postgres_changes',
                            { event: '*', schema: 'public', table: 'tenant_stays', filter: `tenant_id=eq.${session.user.id}` },
                            async (payload) => {
                                console.log("Realtime Stay Update:", payload);
                                const { data: updatedStay, error: rpErr } = await supabase.rpc('get_my_active_stay');
                                if (rpErr) return;

                                const stayData = updatedStay || null;
                                if (mounted) setActiveStay(stayData);

                                if (stayData) {
                                    localStorage.setItem('activeStay', JSON.stringify(stayData));
                                } else {
                                    localStorage.removeItem('activeStay');
                                }
                            }
                        )
                        .subscribe();
                }

            } catch (error) {
                console.error("[Student Auth Guard] Unexpected Error:", error);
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

    return (
        <StudentAuthContext.Provider value={{ user, tenantData, activeStay, isAssigned, loading, logout }}>
            {children}
        </StudentAuthContext.Provider>
    );
};

export const useStudentAuth = () => useContext(StudentAuthContext);
