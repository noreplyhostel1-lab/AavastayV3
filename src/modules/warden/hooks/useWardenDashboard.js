import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import { INITIAL_DASHBOARD_DATA } from '../constants/wardenDashboardConstants';
import { fetchWardenDashboardMetrics, fetchWardenRecentPenalties } from '../services/wardenDashboardService';

export function useWardenDashboard() {
    const { wardenData, authLoading } = useWardenAuth();

    const assignedHostels = useMemo(() => wardenData?.hostels || [], [wardenData]);
    const assignedHostelIds = useMemo(() => assignedHostels.map(h => h.id).sort().join(','), [assignedHostels]);

    const [loadingStats, setLoadingStats] = useState(true);
    const [dashData, setDashData] = useState(INITIAL_DASHBOARD_DATA);
    const [recentPenalties, setRecentPenalties] = useState([]);
    const [loadingPenalties, setLoadingPenalties] = useState(false);
    const [todayFollowups, setTodayFollowups] = useState([]);

    const [isFollowupsCollapsed, setIsFollowupsCollapsed] = useState(() => {
        try {
            return localStorage.getItem('warden_followups_collapsed') === 'true';
        } catch (e) {
            return false;
        }
    });

    const refetchTimerRef = useRef(null);

    const toggleFollowupsCollapsed = useCallback(() => {
        setIsFollowupsCollapsed(prev => {
            const next = !prev;
            try {
                localStorage.setItem('warden_followups_collapsed', String(next));
            } catch (e) {}
            return next;
        });
    }, []);

    // Primary metrics fetch
    const fetchDashboardData = useCallback(async (showLoader = true) => {
        if (!assignedHostels || assignedHostels.length === 0) {
            setDashData(prev => ({ ...prev, totalStudents: 0, pendingLeaves: 0, activeComplaints: 0, overdueStudentCount: 0 }));
            setLoadingStats(false);
            return;
        }

        if (showLoader) setLoadingStats(true);
        try {
            const result = await fetchWardenDashboardMetrics(assignedHostels);
            setDashData(result.dashData);
            setTodayFollowups(result.todayFollowups);
        } catch (err) {
            console.error('Dashboard fetch error:', err);
        } finally {
            setLoadingStats(false);
        }
    }, [assignedHostels]);

    // Penalties fetch
    const fetchRecentPenalties = useCallback(async () => {
        if (!assignedHostels || assignedHostels.length === 0) return;
        setLoadingPenalties(true);
        try {
            const data = await fetchWardenRecentPenalties(assignedHostels);
            setRecentPenalties(data);
        } catch (err) {
            console.error('Error loading recent penalties:', err);
        } finally {
            setLoadingPenalties(false);
        }
    }, [assignedHostels]);

    // Debounced refetch for realtime changes
    const debouncedRefetch = useCallback(() => {
        if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
        refetchTimerRef.current = setTimeout(() => {
            fetchDashboardData(false);
            fetchRecentPenalties();
        }, 2000);
    }, [fetchDashboardData, fetchRecentPenalties]);

    // Mount / Hostel change fetch
    useEffect(() => {
        if (!wardenData) return;
        fetchDashboardData(true);
        fetchRecentPenalties();
    }, [assignedHostelIds, fetchDashboardData, fetchRecentPenalties]);

    // Realtime Subscriptions & Visibility Listeners
    useEffect(() => {
        if (!wardenData) return;

        const tables = [
            'leave_requests',
            'visitor_passes',
            'student_complaints',
            'pre_bookings',
            'tenant_payments',
            'tenant_penalties',
            'staff_assignments',
            'enquiries',
        ];

        const channels = tables.map((table) =>
            supabase
                .channel(`dash_rt_${table}_${Math.random().toString(36).substring(7)}`)
                .on('postgres_changes', { event: '*', schema: 'public', table }, debouncedRefetch)
                .subscribe()
        );

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                fetchDashboardData(false);
                fetchRecentPenalties();
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleVisibility);

        return () => {
            channels.forEach(ch => supabase.removeChannel(ch));
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleVisibility);
            if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
        };
    }, [wardenData, debouncedRefetch, fetchDashboardData, fetchRecentPenalties]);

    return {
        wardenData,
        assignedHostels,
        authLoading,
        loadingStats,
        dashData,
        recentPenalties,
        setRecentPenalties,
        loadingPenalties,
        todayFollowups,
        isFollowupsCollapsed,
        toggleFollowupsCollapsed,
        fetchDashboardData,
        fetchRecentPenalties,
        debouncedRefetch,
    };
}
