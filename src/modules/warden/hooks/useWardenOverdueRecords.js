import { useState, useEffect, useCallback, useMemo } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import { filterOverdueRecords, calculateTotalTargetDeficit } from '../utils/wardenOverdueUtils';
import { fetchWardenOverdueRecordsRPC } from '../services/wardenOverdueService';

const OVERDUE_CACHE_KEY = 'aavastay_warden_overdue_cache';

export function useWardenOverdueRecords() {
    const { wardenData } = useWardenAuth();
    const assignedHostelIds = useMemo(() => {
        return wardenData?.hostels?.map(h => h.id).sort().join(',') || '';
    }, [wardenData]);

    // Initial state from SWR sessionStorage cache for instant 0ms hydration
    const cachedRecords = useMemo(() => {
        try {
            const raw = sessionStorage.getItem(OVERDUE_CACHE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return [];
    }, []);

    const [overdueRecords, setOverdueRecords] = useState(() => cachedRecords);
    const [loading, setLoading] = useState(() => cachedRecords.length === 0);

    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('card');
    const [assignedProperties, setAssignedProperties] = useState(() => wardenData?.hostels || []);
    const [selectedProperty, setSelectedProperty] = useState('');

    // Update properties when wardenData is hydrated
    useEffect(() => {
        if (wardenData?.hostels) {
            setAssignedProperties(wardenData.hostels);
            setSelectedProperty(prev => {
                const stillAssigned = wardenData.hostels.find(p => p.id === prev);
                return stillAssigned ? prev : (wardenData.hostels[0]?.name || '');
            });
        }
    }, [wardenData]);

    // Fetch live overdue records with SWR background revalidation
    const fetchLiveOverdueRecords = useCallback(async (showLoader = false) => {
        const hasCache = !!sessionStorage.getItem(OVERDUE_CACHE_KEY);
        if (!hasCache && showLoader) setLoading(true);

        try {
            const records = await fetchWardenOverdueRecordsRPC();
            setOverdueRecords(records);
            try {
                sessionStorage.setItem(OVERDUE_CACHE_KEY, JSON.stringify(records));
            } catch (e) {}
        } catch (error) {
            console.error('Error fetching overdue records:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    // Mount fetch + Dual Realtime subscriptions + Focus/Visibility listeners
    useEffect(() => {
        if (!wardenData) return;
        const hasCache = !!sessionStorage.getItem(OVERDUE_CACHE_KEY);
        fetchLiveOverdueRecords(!hasCache);

        // Real-time 1: Admin dispatches new reports
        const reportChannel = supabase
            .channel(`realtime_warden_reports_${Math.random().toString(36).substring(7)}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'warden_overdue_reports' }, () => {
                fetchLiveOverdueRecords(false);
            })
            .subscribe();

        // Real-time 2: Tenant pays rent (auto-hide functionality)
        const paymentChannel = supabase
            .channel(`realtime_warden_reports_payments_${Math.random().toString(36).substring(7)}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'tenant_payments' }, () => {
                fetchLiveOverdueRecords(false);
            })
            .subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchLiveOverdueRecords(false);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        const handleFocus = () => fetchLiveOverdueRecords(false);
        window.addEventListener('focus', handleFocus);

        return () => {
            supabase.removeChannel(reportChannel);
            supabase.removeChannel(paymentChannel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
        };
    }, [assignedHostelIds, wardenData, fetchLiveOverdueRecords]);

    // Filtered records & total deficit calculation
    const filteredRecords = useMemo(() => {
        return filterOverdueRecords(overdueRecords, selectedProperty, searchQuery);
    }, [overdueRecords, selectedProperty, searchQuery]);

    const totalDueValue = useMemo(() => {
        return calculateTotalTargetDeficit(filteredRecords);
    }, [filteredRecords]);

    return {
        loading,
        overdueRecords,
        assignedProperties,
        selectedProperty,
        setSelectedProperty,
        searchQuery,
        setSearchQuery,
        viewMode,
        setViewMode,
        filteredRecords,
        totalDueValue,
        refetch: () => fetchLiveOverdueRecords(false)
    };
}
