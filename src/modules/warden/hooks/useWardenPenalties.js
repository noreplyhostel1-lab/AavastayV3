import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/services/supabase';
import { getWardenPenalties } from '@/services/financeService';
import { PENALTY_ITEMS_PER_PAGE } from '../constants/wardenPenaltiesConstants';
import { filterPenalties, calculatePenaltyStats } from '../utils/wardenPenaltiesUtils';

export function useWardenPenalties(user, selectedHostelId) {
    const [penalties, setPenalties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const showToast = useCallback((message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
    }, []);

    const fetchPenalties = useCallback(async () => {
        if (!user?.id) return;
        
        setLoading(true);
        try {
            const data = await getWardenPenalties(selectedHostelId || null);
            const resolvedList = Array.isArray(data) ? data : (data?.data || data?.penalties || []);
            setPenalties(resolvedList);
        } catch (err) {
            console.error('[useWardenPenalties] Error fetching penalties:', err);
            showToast('Failed to fetch penalties.', 'error');
        } finally {
            setLoading(false);
        }
    }, [user?.id, selectedHostelId, showToast]);

    useEffect(() => {
        if (!user?.id) return;
        
        fetchPenalties();
        
        const subscription = supabase
            .channel('public:tenant_penalties')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'tenant_penalties' }, () => {
                fetchPenalties();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [user, selectedHostelId, fetchPenalties]);

    // Reset pagination when filter criteria change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter, selectedHostelId]);

    // Filtered list
    const filteredPenalties = useMemo(() => {
        return filterPenalties(penalties, searchQuery, statusFilter);
    }, [penalties, searchQuery, statusFilter]);

    // Summary stats
    const stats = useMemo(() => {
        return calculatePenaltyStats(penalties);
    }, [penalties]);

    // Paginated subset
    const totalPages = Math.ceil(filteredPenalties.length / PENALTY_ITEMS_PER_PAGE) || 1;
    const startIndex = (currentPage - 1) * PENALTY_ITEMS_PER_PAGE;
    const paginatedPenalties = useMemo(() => {
        return filteredPenalties.slice(startIndex, startIndex + PENALTY_ITEMS_PER_PAGE);
    }, [filteredPenalties, startIndex]);

    return {
        penalties,
        filteredPenalties,
        paginatedPenalties,
        loading,
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
        currentPage,
        setCurrentPage,
        totalPages,
        startIndex,
        stats,
        toast,
        setToast
    };
}
