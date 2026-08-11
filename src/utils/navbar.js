import { useState, useEffect } from 'react';
import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';

export function useAuthNavbar() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userRole, setUserRole] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        const checkSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (session && mounted) {
                setIsLoggedIn(true);
                // Get role to know which dashboard to redirect to
                const { data: role } = await cachedRpc('get_my_role');
                if (mounted) {
                    setUserRole(role);
                }
            } else if (mounted) {
                setIsLoggedIn(false);
                setUserRole(null);
            }
            if (mounted) setLoading(false);
        };

        checkSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (session && mounted) {
                setIsLoggedIn(true);
                const { data: role } = await cachedRpc('get_my_role');
                if (mounted) setUserRole(role);
            } else if (mounted) {
                setIsLoggedIn(false);
                setUserRole(null);
            }
            if (mounted) setLoading(false);
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    // Helper to determine the dashboard route
    const getDashboardRoute = (role) => {
        if (!role) return '/login';
        if (role === 'admin' || role === 'master_admin') return '/admin';
        if (role === 'tenant') return '/student';
        if (role === 'warden' || role === 'security' || role === 'staff') return '/warden';
        return '/'; // Fallback
    };

    const dashboardRoute = getDashboardRoute(userRole);

    return {
        isLoggedIn,
        userRole,
        loading,
        dashboardRoute
    };
}
