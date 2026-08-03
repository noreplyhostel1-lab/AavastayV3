import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { leaveService } from '@/services/leaveService';
import { LEAVE_REQUESTS_PER_PAGE } from '../constants/wardenLeaveRequestsConstants';

export function useWardenLeaveRequests() {
    const { wardenData } = useWardenAuth();
    const { refreshBadgeCounts } = useNotifications();

    const [viewMode, setViewMode] = useState('active');
    const [layoutView, setLayoutView] = useState('card');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [leaves, setLeaves] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const [selectedLeave, setSelectedLeave] = useState(null);
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    // Reset pagination when mode or search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [viewMode, searchQuery]);

    // Server-side paginated + searchable fetch (RPC enforces 3-part temporal guard)
    const fetchLeaves = useCallback(async (silent = false) => {
        if (!silent) setIsLoading(true);
        try {
            const { rows, totalCount: count } = await leaveService.fetchWardenLeaves({
                viewMode,
                page: currentPage,
                pageSize: LEAVE_REQUESTS_PER_PAGE,
                searchQuery
            });
            setLeaves(rows);
            setTotalCount(count);
        } catch (error) {
            console.error('Fetch leaves error:', error);
            setToast({ show: true, message: error.message || 'Failed to fetch leave requests.', type: 'error' });
        } finally {
            if (!silent) setIsLoading(false);
        }
    }, [viewMode, currentPage, searchQuery]);

    // Coalesce realtime bursts (e.g. a mass status update = 100k events) into one refetch.
    const reloadTimerRef = useRef(null);
    const debouncedReload = useCallback(() => {
        if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
        reloadTimerRef.current = setTimeout(() => fetchLeaves(true), 500);
    }, [fetchLeaves]);

    useEffect(() => {
        fetchLeaves();

        const channel = leaveService.subscribeToLeaveUpdates(debouncedReload);

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') debouncedReload();
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleVisibility);

        return () => {
            leaveService.unsubscribe(channel);
            if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleVisibility);
        };
    }, [fetchLeaves, debouncedReload, wardenData]);

    const handleUpdateStatus = useCallback(async (status, remarks) => {
        if (!selectedLeave) return;
        setIsUpdating(true);
        const remarkText = remarks !== undefined ? remarks : adminRemarks;
        try {
            await leaveService.updateWardenLeaveStatus(selectedLeave.id, status, remarkText);

            setToast({ show: true, message: `Application ${status.toLowerCase()} successfully!`, type: 'success' });
            setSelectedLeave(null);
            setAdminRemarks('');
            fetchLeaves(true);
            if (refreshBadgeCounts) refreshBadgeCounts();
        } catch (err) {
            console.error('Update error:', err);
            setToast({ show: true, message: err.message || 'Failed to update status', type: 'error' });
        } finally {
            setIsUpdating(false);
        }
    }, [selectedLeave, adminRemarks, fetchLeaves, refreshBadgeCounts]);

    // Server-side already filters + slices; keep these aliases for the page.
    const filteredLeaves = useMemo(() => leaves, [leaves]);

    const totalPages = useMemo(() => Math.max(1, Math.ceil(totalCount / LEAVE_REQUESTS_PER_PAGE)), [totalCount]);

    const paginatedLeaves = useMemo(() => leaves, [leaves]);

    return {
        viewMode,
        setViewMode,
        layoutView,
        setLayoutView,
        searchQuery,
        setSearchQuery,
        currentPage,
        setCurrentPage,
        totalPages,
        totalCount,
        leaves,
        isLoading,
        toast,
        setToast,
        selectedLeave,
        setSelectedLeave,
        adminRemarks,
        setAdminRemarks,
        isUpdating,
        filteredLeaves,
        paginatedLeaves,
        fetchLeaves,
        handleUpdateStatus
    };
}
