import { useState, useEffect, useMemo, useCallback } from 'react';
import { complaintsService } from '@/services/complaintsService';

export function useComplaints(selectedHostelId) {
    const [complaints, setComplaints] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const [viewMode, setViewMode] = useState('active'); // 'active' | 'history'
    const [activeTab, setActiveTab] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [toast, setToast] = useState({ message: '', type: 'success' });
    
    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const itemsPerPage = 10; // Service uses 10 items per page

    const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0, cancelled: 0 });

    const [selectedComplaint, setSelectedComplaint] = useState(null);
    const [statusUpdate, setStatusUpdate] = useState('');
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const fetchComplaints = useCallback(async (forceRefresh = false) => {
        try {
            setIsLoading(true);
            const apiViewMode = activeTab === 'All' ? viewMode : activeTab;
            
            const [complaintsData, statsData] = await Promise.all([
                complaintsService.getAdminComplaints({ 
                    hostelId: selectedHostelId, 
                    viewMode: apiViewMode, 
                    page: currentPage, 
                    searchQuery, 
                    forceRefresh 
                }),
                complaintsService.getAdminStats(selectedHostelId, forceRefresh),
            ]);
            
            setComplaints(complaintsData.complaints || []);
            setTotalPages(complaintsData.totalPages || 1);
            setStats(statsData);
        } catch (error) {
            console.error("Fetch complaints error:", error);
            setToast({ message: "Failed to load complaints.", type: "error" });
        } finally {
            setIsLoading(false);
        }
    }, [selectedHostelId, viewMode, activeTab, currentPage, searchQuery]);

    useEffect(() => {
        fetchComplaints();
        const channel = complaintsService.subscribeToComplaints(() => {
            fetchComplaints(true);
        }, 'admin', selectedHostelId);
        return () => { complaintsService.unsubscribe(channel); };
    }, [fetchComplaints, selectedHostelId]);

    // Reset page and tab when view mode or filters change
    useEffect(() => {
        setActiveTab('All');
        setCurrentPage(1);
    }, [viewMode]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, activeTab]);

    const handleUpdateStatus = async (e) => {
        e.preventDefault();
        if (!selectedComplaint) return;

        setIsUpdating(true);
        try {
            await complaintsService.updateComplaintStatusAdmin(
                selectedComplaint.id,
                statusUpdate,
                adminRemarks.trim()
            );

            setToast({ message: "Status updated successfully!", type: "success" });
            setSelectedComplaint(null);
            fetchComplaints();
        } catch (error) {
            console.error(error);
            setToast({ message: error.message || "Failed to update complaint", type: "error" });
        } finally {
            setIsUpdating(false);
        }
    };

    const openUpdateModal = (complaint) => {
        setSelectedComplaint(complaint);
        setStatusUpdate(complaint.status);
        setAdminRemarks(complaint.admin_remarks || '');
    };

    const filteredComplaints = complaints; // Filtered by server
    const paginatedComplaints = complaints; // Paginated by server
    const totalFilteredItems = stats.total; // Approximate, but pagination doesn't strictly need this

    return {
        isLoading,
        viewMode, setViewMode,
        activeTab, setActiveTab,
        searchQuery, setSearchQuery,
        toast, setToast,
        
        currentPage, setCurrentPage,
        totalPages, totalFilteredItems, itemsPerPage,
        paginatedComplaints,
        
        selectedComplaint, setSelectedComplaint,
        statusUpdate, setStatusUpdate,
        adminRemarks, setAdminRemarks,
        isUpdating,
        
        handleUpdateStatus,
        openUpdateModal,
        stats
    };
}
