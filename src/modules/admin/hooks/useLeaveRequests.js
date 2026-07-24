import { useState, useEffect, useMemo, useCallback } from 'react';
import { leavesService } from '@/services/leavesService';
import { qrService } from '@/services/qrService';

export function useLeaveRequests(user, hostels, refreshBadges) {
    const [leaves, setLeaves] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // UI State
    const [activeTab, setActiveTab] = useState('live'); // 'live' | 'history'
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    
    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;
    
    // Action State
    const [processingId, setProcessingId] = useState(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [selectedTraceLeave, setSelectedTraceLeave] = useState(null);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const showToast = useCallback((message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
    }, []);

    const fetchLeaves = useCallback(async () => {
        try {
            setLoading(true);
            const fetchedLeaves = await leavesService.fetchAllLeaves();
            setLeaves(fetchedLeaves);
        } catch (error) {
            console.error('Error fetching leaves:', error);
            showToast(error.message, 'error');
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        if (user) {
            fetchLeaves();
            const channel = leavesService.subscribeToLeaveUpdates(() => {
                fetchLeaves();
            });
            return () => { leavesService.unsubscribe(channel); };
        }
    }, [user, hostels, fetchLeaves]);

    // Reset pagination on filter or tab change
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery, statusFilter]);

    const handleUpdateStatus = async (id, newStatus) => {
        const remark = newStatus === 'Rejected' ? prompt("Please enter a reason for rejection (mandatory):") : 'Approved by Admin';
        if (newStatus === 'Rejected' && !remark?.trim()) {
            return showToast("Rejection requires a valid remark.", "error");
        }

        setProcessingId(id);
        try {
            const data = await leavesService.updateLeaveStatus(id, newStatus, remark);
            if (data && !data.success) throw new Error(data.message || data.error);

            showToast(`Leave application ${newStatus.toLowerCase()} successfully!`);
            fetchLeaves();
            if (refreshBadges) refreshBadges();
        } catch (error) {
            console.error('Update status error:', error);
            showToast(error.message, 'error');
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

            const data = await qrService.verifyLeaveQr(payload.leave_id);
            if (data && !data.success) throw new Error(data.error || 'Verification failed');

            showToast(data.message || "Leave successfully verified. Attendance logs updated.", "success");
            fetchLeaves();
            if (refreshBadges) refreshBadges();
        } catch (err) {
            console.error('QR Scan error:', err);
            showToast(err.message || 'Failed to parse QR code data. Not a valid application.', 'error');
        }
    };

    // Filtered Lists
    const activeLeaves = useMemo(() => leaves.filter(l => ['Pending', 'Approved'].includes(l.status)), [leaves]);

    const historyLeaves = useMemo(() => {
        let allHistory = leaves.filter(l => !['Pending', 'Approved'].includes(l.status));
        if (statusFilter !== 'All') {
            allHistory = allHistory.filter(l => l.status === statusFilter);
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            allHistory = allHistory.filter(l =>
                l.tenant?.full_name?.toLowerCase().includes(q) ||
                l.tenant?.aava_id?.toLowerCase().includes(q) ||
                l.local_tenant_id?.toLowerCase().includes(q) ||
                l.reason?.toLowerCase().includes(q)
            );
        }
        return allHistory;
    }, [leaves, statusFilter, searchQuery]);

    // Apply Pagination
    const currentList = activeTab === 'live' ? activeLeaves : historyLeaves;
    const totalFilteredItems = currentList.length;
    const totalPages = Math.ceil(totalFilteredItems / itemsPerPage);
    
    const paginatedLeaves = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return currentList.slice(startIndex, startIndex + itemsPerPage);
    }, [currentList, currentPage, itemsPerPage]);

    return {
        loading,
        activeTab, setActiveTab,
        searchQuery, setSearchQuery,
        statusFilter, setStatusFilter,
        currentPage, setCurrentPage,
        itemsPerPage, totalFilteredItems, totalPages,
        paginatedLeaves,
        activeLeavesCount: activeLeaves.length,
        processingId,
        isScannerOpen, setIsScannerOpen,
        selectedTraceLeave, setSelectedTraceLeave,
        toast, setToast,
        handleUpdateStatus,
        handleQRScan
    };
}
