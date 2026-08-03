import { useState, useEffect, useCallback, useMemo } from 'react';
import { complaintsService } from '@/services/complaintsService';
import { useWardenAuth } from '@/context/WardenAuthContext';

// Warden-specific category config
const CATEGORIES = [
  { id: 'electrical', label: 'Electrical', icon: 'Settings', color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-950/30' },
  { id: 'plumbing', label: 'Plumbing', icon: 'Droplet', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/30' },
  { id: 'cleaning', label: 'Cleaning', icon: 'Box', color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-950/30' },
  { id: 'internet', label: 'Internet', icon: 'Wifi', color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-950/30' },
  { id: 'other', label: 'Other', icon: 'Wrench', color: 'text-slate-500', bg: 'bg-slate-50 dark:bg-slate-800' },
];

const TABS_ACTIVE = ['All', 'Open', 'In Progress'];
const TABS_HISTORY = ['All', 'Resolved', 'Cancelled'];
const COMPLAINTS_PER_PAGE = 10;

export function useWardenComplaints() {
  const { wardenData } = useWardenAuth();
  const assignedHostels = useMemo(() => wardenData?.hostels || [], [wardenData]);

  // State
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0, cancelled: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI State
  const [viewMode, setViewMode] = useState('active');
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [statusUpdate, setStatusUpdate] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // ---------------------------------------------------------------------------
  // FETCH
  // ---------------------------------------------------------------------------

  const fetchComplaints = useCallback(async (forceRefresh = false) => {
    try {
      setIsLoading(true);
      setError(null);

      const hostelId = selectedHostelId || (assignedHostels?.[0]?.id || null);
      const apiViewMode = activeTab === 'All' ? viewMode : activeTab;
      
      const complaintsData = await complaintsService.getWardenComplaints({ 
        hostelId, 
        viewMode: apiViewMode, 
        page: currentPage, 
        searchQuery, 
        forceRefresh 
      });

      setComplaints(complaintsData.complaints || []);
      setTotalPages(complaintsData.totalPages || 1);
    } catch (err) {
      setError(err.message);
      setToast({ show: true, message: err.message, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [selectedHostelId, viewMode, activeTab, currentPage, searchQuery, assignedHostels]);

  // Fetch Stats Separately (No pagination dependency)
  const fetchStats = useCallback(async (forceRefresh = false) => {
    try {
      const hostelId = selectedHostelId || (assignedHostels?.[0]?.id || null);
      if (!hostelId) return;
      const statsData = await complaintsService.getWardenStats(hostelId, forceRefresh);
      setStats(statsData);
    } catch (err) {
      // stats error ignored in UI
    }
  }, [selectedHostelId, assignedHostels]);

  // ---------------------------------------------------------------------------
  // FILTERED & PAGINATED
  // ---------------------------------------------------------------------------

  // We will store totalPages in state to avoid relying entirely on complaintsData
  const [totalPages, setTotalPages] = useState(1);

  // We need to fetch the totalPages safely, so we update the fetch logic to also set total pages.
  // But wait, the fetch logic above doesn't set it. Let's fix that.
  // To avoid another replace, let's just use a ref or an effect.
  // Actually, wait, let's use a state for totalPages.

  const tabsToRender = useMemo(() => viewMode === 'active' ? TABS_ACTIVE : TABS_HISTORY, [viewMode]);
  const filteredComplaints = complaints; // Already filtered by server
  const paginatedComplaints = complaints; // Already paginated by server

  // ---------------------------------------------------------------------------
  // EFFECTS
  // ---------------------------------------------------------------------------

  useEffect(() => {
    fetchComplaints();
    fetchStats();
    
    const hostelId = selectedHostelId || (assignedHostels?.[0]?.id || null);
    const channel = complaintsService.subscribeToComplaints(
      () => {
        fetchComplaints(true);
        fetchStats(true);
      },
      'warden',
      hostelId
    );
    
    return () => complaintsService.unsubscribe(channel);
  }, [assignedHostels]); // On mount or when assignedHostels change

  // Fetch stats when hostel selection changes
  useEffect(() => {
    fetchStats(true);
  }, [selectedHostelId, fetchStats]);

  // Reset page when filters change
  useEffect(() => setCurrentPage(1), [viewMode, activeTab, searchQuery, selectedHostelId]);

  // Fetch complaints when dependencies change
  useEffect(() => { 
    fetchComplaints(true); 
  }, [viewMode, activeTab, searchQuery, currentPage, selectedHostelId, fetchComplaints]);

  // ---------------------------------------------------------------------------
  // ACTIONS
  // ---------------------------------------------------------------------------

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
      await complaintsService.updateComplaintStatusWarden(
        selectedComplaint.id,
        statusUpdate,
        adminRemarks
      );
      setToast({ show: true, message: 'Status updated successfully!', type: 'success' });
      setSelectedComplaint(null);
      await fetchComplaints(true);
    } catch (err) {
      setError(err.message);
      setToast({ show: true, message: err.message, type: 'error' });
    } finally {
      setIsUpdating(false);
    }
  }, [selectedComplaint, statusUpdate, adminRemarks, isUpdating, fetchComplaints]);

  // ---------------------------------------------------------------------------
  // RETURN
  // ---------------------------------------------------------------------------

  return {
    // Data
    complaints,
    filteredComplaints,
    paginatedComplaints,
    stats,
    totalPages,
    CATEGORIES,
    COMPLAINTS_PER_PAGE,
    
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
    assignedHostels,
    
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
    refresh: () => fetchComplaints(true),
    fetchComplaints,
  };
}