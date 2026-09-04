import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { leaveService } from '@/services/leaveService';

export function useLeaveRequests(user, hostels, refreshBadges) {
    const [leaves, setLeaves] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(true);

    // UI State
    const [activeTab, setActiveTab] = useState('live'); // 'live' | 'history'
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [selectedHostel, setSelectedHostel] = useState('all');

    // Pagination State (server-side)
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    // Action State
    const [processingId, setProcessingId] = useState(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [selectedTraceLeave, setSelectedTraceLeave] = useState(null);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
    const [activeLeavesCount, setActiveLeavesCount] = useState(0);

    const showToast = useCallback((message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
    }, []);

    // Fetch badge counts (lightweight, scoped by RLS to selected hostel via Redis)
    const fetchCounts = useCallback(async () => {
        try {
            const counts = await leaveService.fetchAdminLeaveCounts(selectedHostel);
            setActiveLeavesCount(counts.active);
        } catch (error) {
            console.error('Error fetching leave counts:', error);
        }
    }, [selectedHostel]);

    // Fetch the current page (server-side LIMIT/OFFSET + hostel filter via Redis)
    const fetchLeaves = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const { rows, totalCount } = await leaveService.fetchAdminLeaves({
                viewMode: activeTab,
                page: currentPage,
                pageSize: itemsPerPage,
                statusFilter,
                searchQuery,
                hostelId: selectedHostel
            });
            setLeaves(rows);
            setTotalCount(totalCount);
        } catch (error) {
            console.error('Error fetching leaves:', error);
            showToast(error.message, 'error');
        } finally {
            if (!silent) setLoading(false);
        }
    }, [activeTab, currentPage, statusFilter, searchQuery, selectedHostel, showToast]);

    // Coalesce realtime bursts (e.g. a mass status update = 100k events) into one refetch.
    const reloadTimerRef = useRef(null);
    const debouncedReload = useCallback(() => {
        if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
        reloadTimerRef.current = setTimeout(() => {
            fetchLeaves(true);
            fetchCounts();
        }, 500);
    }, [fetchLeaves, fetchCounts]);

    // Initial fetch + realtime subscription
    useEffect(() => {
        if (!user) return;
        fetchLeaves();
        fetchCounts();
        const channel = leaveService.subscribeToLeaveUpdates(debouncedReload);
        return () => {
            leaveService.unsubscribe(channel);
            if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
        };
    }, [user, hostels, fetchLeaves, fetchCounts, debouncedReload]);

    // Reset pagination on filter or tab change
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery, statusFilter, selectedHostel]);

    const totalPages = useMemo(() => Math.max(1, Math.ceil(totalCount / itemsPerPage)), [totalCount, itemsPerPage]);

    const handleUpdateStatus = async (id, newStatus, customRemark) => {
        const remark = customRemark !== undefined ? customRemark : (newStatus === 'Rejected' ? prompt("Please enter a reason for rejection (mandatory):") : 'Approved by Admin');
        if (newStatus === 'Rejected' && !remark?.trim()) {
            showToast("Rejection requires a valid remark.", "error");
            return false;
        }

        setProcessingId(id);
        try {
            const data = await leaveService.updateAdminLeaveStatus(id, newStatus, remark?.trim() || null);
            if (data && !data.success) throw new Error(data.message || data.error);

            showToast(`Leave application ${newStatus.toLowerCase()} successfully!`);
            fetchLeaves(true);
            fetchCounts();
            if (refreshBadges) refreshBadges();
            return true;
        } catch (error) {
            console.error('Update status error:', error);
            showToast(error.message, 'error');
            return false;
        } finally {
            setProcessingId(null);
        }
    };

    const handleQRScan = async (scannedString) => {
        setIsScannerOpen(false);
        try {
            const payload = JSON.parse(scannedString);
            if (!payload.leave_id) {
                throw new Error("Invalid QR Code: Missing leave identifier.");
            }

            const data = await leaveService.verifyLeaveQr(payload.leave_id);
            if (data && !data.success) throw new Error(data.error || 'Verification failed');

            showToast(data.message || "Leave successfully verified. Attendance logs updated.", "success");
            fetchLeaves(true);
            fetchCounts();
            if (refreshBadges) refreshBadges();
        } catch (err) {
            console.error('QR Scan error:', err);
            showToast(err.message || 'Failed to parse QR code data. Not a valid application.', 'error');
        }
    };

    return {
        loading,
        activeTab, setActiveTab,
        searchQuery, setSearchQuery,
        statusFilter, setStatusFilter,
        selectedHostel, setSelectedHostel,
        currentPage, setCurrentPage,
        itemsPerPage, totalFilteredItems: totalCount, totalPages,
        paginatedLeaves: leaves,
        activeLeavesCount,
        processingId,
        isScannerOpen, setIsScannerOpen,
        selectedTraceLeave, setSelectedTraceLeave,
        toast, setToast,
        handleUpdateStatus,
        handleQRScan
    };
}
