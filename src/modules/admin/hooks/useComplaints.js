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
    const itemsPerPage = 6; // Fixed batch size for visual clarity

    const [selectedComplaint, setSelectedComplaint] = useState(null);
    const [statusUpdate, setStatusUpdate] = useState('');
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const fetchComplaints = useCallback(async () => {
        try {
            setIsLoading(true);
            const data = await complaintsService.getComplaints(selectedHostelId, viewMode);
            setComplaints(data);
        } catch (error) {
            console.error("Fetch complaints error:", error);
            setToast({ message: "Failed to load complaints.", type: "error" });
        } finally {
            setIsLoading(false);
        }
    }, [selectedHostelId, viewMode]);

    useEffect(() => {
        fetchComplaints();
        const channel = complaintsService.subscribeToComplaints(() => {
            fetchComplaints();
        });
        return () => { complaintsService.unsubscribe(channel); };
    }, [fetchComplaints]);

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
            await complaintsService.updateComplaintStatus(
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

    const filteredComplaints = useMemo(() => {
        return complaints.filter(c => {
            const matchesTab = activeTab === 'All' || c.status === activeTab;
            const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.tenant_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (c.room_number || '').toLowerCase().includes(searchQuery.toLowerCase());
            return matchesTab && matchesSearch;
        });
    }, [complaints, activeTab, searchQuery]);

    const stats = useMemo(() => ({
        total: complaints.length,
        open: complaints.filter(c => c.status === 'Open').length,
        inProgress: complaints.filter(c => c.status === 'In Progress').length,
        resolved: complaints.filter(c => c.status === 'Resolved').length,
        cancelled: complaints.filter(c => c.status === 'Cancelled').length,
    }), [complaints]);

    // Client-side pagination logic
    const totalFilteredItems = filteredComplaints.length;
    const totalPages = Math.ceil(totalFilteredItems / itemsPerPage);
    
    const paginatedComplaints = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredComplaints.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredComplaints, currentPage, itemsPerPage]);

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
