import { useState, useEffect, useCallback, useMemo } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import { filterStudentsList } from '../utils/wardenStudentsUtils';
import { fetchWardenStudentsRPC } from '../services/wardenStudentsService';

const STUDENTS_CACHE_KEY = 'aavastay_warden_students_cache';

export function useWardenStudents() {
    const { wardenData } = useWardenAuth();
    const assignedHostelIds = useMemo(() => {
        return wardenData?.hostels?.map(h => h.id).sort().join(',') || '';
    }, [wardenData]);

    // Initial state from SWR sessionStorage cache for instant 0ms hydration
    const cachedData = useMemo(() => {
        try {
            const raw = sessionStorage.getItem(STUDENTS_CACHE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return { students: [], properties: [] };
    }, []);

    const [studentsData, setStudentsData] = useState(() => cachedData.students);
    const [assignedProperties, setAssignedProperties] = useState(() => cachedData.properties);
    const [selectedProperty, setSelectedProperty] = useState(() => cachedData.properties[0]?.id || '');
    const [loading, setLoading] = useState(() => cachedData.students.length === 0);

    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('card');

    // Fetch dynamic students with SWR background revalidation
    const fetchDynamicStudents = useCallback(async (showLoader = false) => {
        const hasCache = !!sessionStorage.getItem(STUDENTS_CACHE_KEY);
        if (!hasCache && showLoader) setLoading(true);

        try {
            const { students, properties } = await fetchWardenStudentsRPC();
            setStudentsData(students);
            setAssignedProperties(properties);

            setSelectedProperty(prev => {
                if (properties.length > 0) {
                    const stillAssigned = properties.find(p => p.id === prev);
                    return stillAssigned ? prev : properties[0].id;
                }
                return '';
            });

            try {
                sessionStorage.setItem(STUDENTS_CACHE_KEY, JSON.stringify({ students, properties }));
            } catch (e) {}
        } catch (error) {
            console.error('Error fetching students:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial mount fetch, Realtime subscription, and focus revalidation
    useEffect(() => {
        const hasCache = !!sessionStorage.getItem(STUDENTS_CACHE_KEY);
        fetchDynamicStudents(!hasCache);

        const channel = supabase
            .channel(`realtime_warden_students_stays_${Math.random().toString(36).substring(7)}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'tenant_stays' }, () => {
                fetchDynamicStudents(false);
            })
            .subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchDynamicStudents(false);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        const handleFocus = () => fetchDynamicStudents(false);
        window.addEventListener('focus', handleFocus);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
        };
    }, [assignedHostelIds, fetchDynamicStudents]);

    // Filtered students list derivation
    const filteredStudents = useMemo(() => {
        return filterStudentsList(studentsData, selectedProperty, searchQuery);
    }, [studentsData, selectedProperty, searchQuery]);

    return {
        loading,
        studentsData,
        assignedProperties,
        selectedProperty,
        setSelectedProperty,
        searchQuery,
        setSearchQuery,
        viewMode,
        setViewMode,
        filteredStudents,
        refetch: () => fetchDynamicStudents(false)
    };
}
