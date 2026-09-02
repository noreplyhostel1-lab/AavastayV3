import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import { INITIAL_DASHBOARD_DATA } from '../constants/wardenDashboardConstants';
import { fetchWardenDashboardMetrics, fetchWardenRecentPenalties } from '../services/wardenDashboardService';

const CACHE_KEY_PREFIX = 'aavastay_warden_dash_cache_';
const PENALTIES_CACHE_PREFIX = 'aavastay_warden_penalties_cache_';

export function useWardenDashboard() {
    const { wardenData, authLoading } = useWardenAuth();

    const assignedHostels = useMemo(() => wardenData?.hostels || [], [wardenData]);
    const assignedHostelIds = useMemo(() => assignedHostels.map(h => h.id).sort().join(','), [assignedHostels]);

    // Try instant hydration from sessionStorage cache for instant render
    const cachedData = useMemo(() => {
        if (!assignedHostelIds) return null;
        try {
            const raw = sessionStorage.getItem(CACHE_KEY_PREFIX + assignedHostelIds);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return null;
    }, [assignedHostelIds]);

    const cachedPenalties = useMemo(() => {
        if (!assignedHostelIds) return [];
        try {
            const raw = sessionStorage.getItem(PENALTIES_CACHE_PREFIX + assignedHostelIds);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return [];
    }, [assignedHostelIds]);

    const [loadingStats, setLoadingStats] = useState(() => !cachedData);
    const [dashData, setDashData] = useState(() => cachedData?.dashData || INITIAL_DASHBOARD_DATA);
    const [todayFollowups, setTodayFollowups] = useState(() => cachedData?.todayFollowups || []);
    const [recentPenalties, setRecentPenalties] = useState(() => cachedPenalties);
    const [loadingPenalties, setLoadingPenalties] = useState(false);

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

    // Primary metrics fetch with background cache sync
    const fetchDashboardData = useCallback(async (showLoader = false) => {
        if (!assignedHostels || assignedHostels.length === 0) {
            setDashData(prev => ({ ...prev, totalStudents: 0, pendingLeaves: 0, activeComplaints: 0, overdueStudentCount: 0 }));
            setLoadingStats(false);
            return;
        }

        if (showLoader) setLoadingStats(true);
        try {
            const result = await fetchWardenDashboardMetrics(assignedHostels);
            const followups = Array.isArray(result?.todayFollowups)
                ? result.todayFollowups
                : (Array.isArray(result?.dashData?.todayFollowups) ? result.dashData.todayFollowups : []);
            setDashData(result.dashData || INITIAL_DASHBOARD_DATA);
            setTodayFollowups(followups);

            // Persist to session cache for instant future loads
            if (assignedHostelIds) {
                try {
                    sessionStorage.setItem(
                        CACHE_KEY_PREFIX + assignedHostelIds,
                        JSON.stringify({ dashData: result.dashData, todayFollowups: followups })
                    );
                } catch (e) {}
            }
        } catch (err) {
            console.error('Dashboard fetch error:', err);
        } finally {
            setLoadingStats(false);
        }
    }, [assignedHostels, assignedHostelIds]);

    // Penalties fetch with background cache sync
    const fetchRecentPenalties = useCallback(async () => {
        if (!assignedHostels || assignedHostels.length === 0) {
            return;
        }
        setLoadingPenalties(true);
        try {
            const data = await fetchWardenRecentPenalties(assignedHostels);
            setRecentPenalties(data);

            if (assignedHostelIds) {
                try {
                    sessionStorage.setItem(PENALTIES_CACHE_PREFIX + assignedHostelIds, JSON.stringify(data));
                } catch (e) {}
            }
        } catch (err) {
            console.error('Error loading recent penalties:', err);
        } finally {
            setLoadingPenalties(false);
        }
    }, [assignedHostels, assignedHostelIds]);

    // Debounced refetch for realtime changes
    const debouncedRefetch = useCallback(() => {
        if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
        refetchTimerRef.current = setTimeout(() => {
            fetchDashboardData(false);
            fetchRecentPenalties();
        }, 1500);
    }, [fetchDashboardData, fetchRecentPenalties]);

    // Fast Mount & Hostel change fetch (Parallelized SWR)
    useEffect(() => {
        if (!wardenData) return;

        // If no cache, show loader; if cache exists, render instantly and revalidate silently
        const hasCache = !!sessionStorage.getItem(CACHE_KEY_PREFIX + assignedHostelIds);
        
        Promise.all([
            fetchDashboardData(!hasCache),
            fetchRecentPenalties()
        ]);
    }, [assignedHostelIds, fetchDashboardData, fetchRecentPenalties, wardenData]);

    // Optimized Single Realtime Channel
    useEffect(() => {
        if (!wardenData) return;

        const channel = supabase
            .channel(`dash_rt_combined_${assignedHostelIds || 'all'}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' }, debouncedRefetch)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'visitor_passes' }, debouncedRefetch)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'student_complaints' }, debouncedRefetch)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'pre_bookings' }, debouncedRefetch)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'tenant_penalties' }, debouncedRefetch)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'enquiries' }, debouncedRefetch)
            .subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                fetchDashboardData(false);
                fetchRecentPenalties();
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleVisibility);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleVisibility);
            if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
        };
    }, [wardenData, assignedHostelIds, debouncedRefetch, fetchDashboardData, fetchRecentPenalties]);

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

