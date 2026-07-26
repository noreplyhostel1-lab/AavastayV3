import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { authService } from '@/services/authService';
import { useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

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
    const navigate = useNavigate();
    const location = useLocation();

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
                    const { data: role } = await supabase.rpc('get_my_role');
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
                        const settingsData = await authService.getAdminSettingsData();
                        if (mounted) {
                            setUserName(settingsData?.userName || 'Admin');
                            setHostels(settingsData?.hostels || []);
                        setIsOnboardingMode(settingsData?.isOnboardingModeEnabled || false);
                        setGlobalLateFeeEnabled(settingsData?.globalLateFeeEnabled || false);
                        setGlobalLateFeeAmount(settingsData?.globalLateFeeAmount || 0);
                            setGlobalGracePeriodDays(settingsData?.globalGracePeriodDays || 0);
                        }
                    } catch (rpcError) {
                        console.error("[Admin Auth Guard] RPC Error:", rpcError);
                        // Optional fallback or logout if severe RLS failure
                    }
                }
            } catch (error) {
                console.error("[Admin Auth Guard] Initialization Error:", error);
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
                if (isAdminRoute) initializeAuth();
            }
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, [isAdminRoute, navigate]);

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
            console.error("Failed to refresh admin data", error);
        }
    };

    const logout = async () => {
        await authService.signOut();
        navigate('/login', { replace: true });
    };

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
            setHostels, refreshAdminData, logout 
        }}>
            {children}
        </AdminAuthContext.Provider>
    );
};

export const useAdminAuth = () => useContext(AdminAuthContext);
