import { useState, useEffect, useCallback, useMemo } from 'react';
import { complaintsService } from '@/services/complaintsService';
import { useAdminAuth } from '@/context/AdminAuthContext';

/**
 * Admin Complaints Hook
 * Uses rpc_admin_get_complaints for server-side filtering + pagination
 */

export function useAdminComplaints(initialConfig = {}) {
  const { hostels: adminHostels, userName } = useAdminAuth();

  // State
  const [complaints, setComplaints] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0, cancelled: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI State
  const [viewMode, setViewMode] = useState(initialConfig.viewMode || 'active');
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedHostelId, setSelectedHostelId] = useState(initialConfig.hostelId || '');

  useEffect(() => {
    if (initialConfig.hostelId !== undefined) {
      setSelectedHostelId(initialConfig.hostelId);
    }
  }, [initialConfig.hostelId]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [statusUpdate, setStatusUpdate] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const ITEMS_PER_PAGE = 10;

  // Derived
  const tabsToRender = useMemo(() => 
    viewMode === 'active' ? ['All', 'Open', 'In Progress'] : ['All', 'Resolved', 'Cancelled']
  , [viewMode]);

  const fetchComplaints = useCallback(async (forceRefresh = false, showLoader = false) => {
    try {
      if (showLoader) setIsLoading(true);
      setError(null);

      // If user hasn't selected a specific hostel, pass null to show ALL hostels
      const hostelId = selectedHostelId || null;
      const apiViewMode = activeTab === 'All' ? viewMode : activeTab;

      // Fetch complaints (RPC does server-side filtering and pagination)
      const result = await complaintsService.getAdminComplaints({
        hostelId,
        viewMode: apiViewMode,
        page: currentPage,
        searchQuery,
        forceRefresh,
      });

      setComplaints(result.complaints || []);
      setTotalPages(result.totalPages || 1);
      setTotalItems(result.totalItems || 0);
    } catch (err) {
      setError(err.message);
      setToast({ message: err.message, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [selectedHostelId, viewMode, activeTab, currentPage, searchQuery, adminHostels]);

  // Fetch Stats Separately (No pagination dependency)
  const fetchStats = useCallback(async (forceRefresh = false) => {
    try {
      const hostelId = selectedHostelId || null;
      const statsData = await complaintsService.getAdminStats(hostelId, forceRefresh);
      setStats(statsData);
    } catch (err) {
      // stats error ignored in UI
    }
  }, [selectedHostelId]);

  // Realtime subscription
  useEffect(() => {
    const hostelId = selectedHostelId || null;
    const channel = complaintsService.subscribeToComplaints(
      () => {
        fetchComplaints(true, false);
        fetchStats(true);
      },
      'admin',
      hostelId
    );

    // Initial fetch
    fetchComplaints(false, true);
    fetchStats(false);

    return () => {
      complaintsService.unsubscribe(channel);
    };
  }, []); // Only on mount

  // Fetch stats when hostel selection changes
  useEffect(() => {
    fetchStats(true);
  }, [selectedHostelId, fetchStats]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [viewMode, activeTab, searchQuery, selectedHostelId]);

  // Fetch when page or filters change
  useEffect(() => {
    fetchComplaints(false, true);
  }, [fetchComplaints, viewMode, activeTab, searchQuery, currentPage, selectedHostelId]);

  // Client-side filtering is no longer needed since server handles it
  const filteredComplaints = complaints;
  const paginatedComplaints = complaints;

  // Pagination metadata for UI
  const pagination = useMemo(() => ({
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage: ITEMS_PER_PAGE,
  }), [currentPage, totalPages, totalItems]);

  // Actions
  const openUpdateModal = useCallback((complaint) => {
    setSelectedComplaint(complaint);
    setStatusUpdate(complaint.status);
    setAdminRemarks(complaint.admin_remarks || '');
  }, []);

  const handleUpdateStatus = useCallback(async (e) => {
    e?.preventDefault();
    if (!selectedComplaint || isUpdating) return;
    if (statusUpdate === selectedComplaint.status && adminRemarks === (selectedComplaint.admin_remarks || '')) return;

    setIsUpdating(true);
    setError(null);

    try {
      await complaintsService.updateComplaintStatusAdmin(
        selectedComplaint.id,
        statusUpdate,
        adminRemarks
      );
      setToast({ message: 'Status updated successfully!', type: 'success' });
      setSelectedComplaint(null);
      await fetchComplaints(true, false);
    } catch (err) {
      setError(err.message);
      setToast({ message: err.message, type: 'error' });
    } finally {
      setIsUpdating(false);
    }
  }, [selectedComplaint, statusUpdate, adminRemarks, isUpdating, fetchComplaints]);

  const refresh = useCallback(() => fetchComplaints(true), [fetchComplaints]);

  return {
    // Data
    complaints,
    filteredComplaints,
    paginatedComplaints,
    stats,
    pagination,
    
    // UI State
    isLoading,
    error,
    viewMode,
    setViewMode,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    tabsToRender,
    selectedHostelId,
    setSelectedHostelId,
    adminHostels,
    userName,
    
    // Modal
    selectedComplaint,
    setSelectedComplaint,
    statusUpdate,
    setStatusUpdate,
    adminRemarks,
    setAdminRemarks,
    isUpdating,
    openUpdateModal,
    handleUpdateStatus,
    
    // Toast
    toast,
    setToast,
    
    // Utils
    refresh,
    fetchComplaints,
  };
}