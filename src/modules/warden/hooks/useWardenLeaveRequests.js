import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { filterLeaveRequests } from '../utils/wardenLeaveRequestsUtils';
import { LEAVE_REQUESTS_PER_PAGE } from '../constants/wardenLeaveRequestsConstants';

export function useWardenLeaveRequests() {
    const { wardenData } = useWardenAuth();
    const { refreshBadgeCounts } = useNotifications();

    const [viewMode, setViewMode] = useState('active');
    const [layoutView, setLayoutView] = useState('card');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [leaves, setLeaves] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const [selectedLeave, setSelectedLeave] = useState(null);
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    // Reset pagination when mode or search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [viewMode, searchQuery]);

    const fetchLeaves = useCallback(async (silent = false) => {
        if (!silent) setIsLoading(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_get_leave_requests', {
                p_view_mode: viewMode
            });
            if (error) throw error;
            setLeaves(data || []);
        } catch (error) {
            console.error('Fetch leaves error:', error);
            setToast({ show: true, message: error.message || 'Failed to fetch leave requests.', type: 'error' });
        } finally {
            if (!silent) setIsLoading(false);
        }
    }, [viewMode]);

    useEffect(() => {
        fetchLeaves();

        const channelId = `warden_leaves_rt_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' }, () => {
                fetchLeaves(true);
            }).subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchLeaves(true);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', handleVisibility);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleVisibility);
        };
    }, [fetchLeaves, wardenData]);

    const handleUpdateStatus = useCallback(async (status) => {
        if (!selectedLeave) return;
        setIsUpdating(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_update_leave_request', {
                p_leave_id: selectedLeave.id,
                p_status: status,
                p_reviewer_remark: adminRemarks.trim() || null
            });

            if (error) throw error;
            if (data && !data.success) throw new Error(data.error);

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

    const filteredLeaves = useMemo(() => {
        return filterLeaveRequests(leaves, searchQuery);
    }, [leaves, searchQuery]);

    const totalPages = useMemo(() => {
        return Math.ceil(filteredLeaves.length / LEAVE_REQUESTS_PER_PAGE) || 1;
    }, [filteredLeaves.length]);

    const paginatedLeaves = useMemo(() => {
        const startIndex = (currentPage - 1) * LEAVE_REQUESTS_PER_PAGE;
        return filteredLeaves.slice(startIndex, startIndex + LEAVE_REQUESTS_PER_PAGE);
    }, [filteredLeaves, currentPage]);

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
