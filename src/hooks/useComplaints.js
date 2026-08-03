import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { complaintsService } from '@/services/complaintsService';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useAuth } from '@/context/AuthContext';

/**
 * Unified Complaints Hook
 * 
 * Single hook that works for Admin, Student, and Warden portals
 * with role-specific behavior and caching.
 * 
 * @param {Object} options
 * @param {'admin'|'student'|'warden'} options.role - Portal role
 * @param {Object} options.roleConfig - Role-specific config
 *   - Admin: { hostelId, viewMode }
 *   - Warden: { hostelId, viewMode }
 *   - Student: { tenantId }
 */

export function useComplaints(options = {}) {
  const { role = 'admin', roleConfig = {} } = options;
  const { hostels: adminHostels, userName } = useAdminAuth();
  const { user: studentUser, profile: studentProfile } = useAuth();

  // ---------------------------------------------------------------------------
  // STATE
  // ---------------------------------------------------------------------------
  
  const [complaints, setComplaints] = useState([]);
  const [allComplaints, setAllComplaints] = useState([]); // For stats (admin)
  const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0, cancelled: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // UI State
  const [viewMode, setViewMode] = useState(roleConfig.viewMode || 'all');
  const [activeTab, setActiveTab] = useState(roleConfig.activeTab || 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [statusUpdate, setStatusUpdate] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  
  // Hostel selection (Admin only)
  const [selectedHostelId, setSelectedHostelId] = useState(roleConfig.hostelId || '');

  // Refs for cleanup
  const realtimeChannelRef = useRef(null);
  const isMountedRef = useRef(true);
  const fetchInProgressRef = useRef(false);

  // ---------------------------------------------------------------------------
  // DERIVED STATE
  // ---------------------------------------------------------------------------

  const tabsToRender = useMemo(() => {
    if (role === 'student') {
      return ['All', 'Open', 'In Progress', 'Resolved'];
    }
    return viewMode === 'active' 
      ? ['All', 'Open', 'In Progress']
      : ['All', 'Resolved', 'Cancelled'];
  }, [role, viewMode]);

  const pagination = useMemo(() => ({
    currentPage,
    totalPages: Math.ceil((allComplaints.length || complaints.length) / 10),
    totalItems: allComplaints.length || complaints.length,
    itemsPerPage: 10,
  }), [currentPage, allComplaints.length, complaints.length]);

  // ---------------------------------------------------------------------------
  // FETCH FUNCTIONS
  // ---------------------------------------------------------------------------

  const fetchComplaints = useCallback(async (forceRefresh = false) => {
    if (fetchInProgressRef.current) return;
    fetchInProgressRef.current = true;

    try {
      setIsLoading(true);
      setError(null);

      let result;
      let statsData;

      if (role === 'admin') {
        const hostelId = selectedHostelId || (adminHostels?.[0]?.id || null);
        
        result = await complaintsService.getAdminComplaints({
          hostelId,
          viewMode,
          page: currentPage,
          searchQuery,
          forceRefresh,
        });
        
        statsData = await complaintsService.getAdminStats(hostelId, forceRefresh);
        
        if (isMountedRef.current) {
          setComplaints(result.complaints);
          setAllComplaints(result.allComplaints || result.complaints);
        }
      } else if (role === 'warden') {
        const hostelId = roleConfig.hostelId || null;
        
        result = await complaintsService.getWardenComplaints({
          hostelId,
          viewMode,
          forceRefresh,
        });
        
        statsData = await complaintsService.getWardenStats(hostelId, forceRefresh);
        
        if (isMountedRef.current) {
          setComplaints(result);
        }
      } else if (role === 'student') {
        const tenantId = roleConfig.tenantId || studentProfile?.id || studentUser?.id;
        if (!tenantId) throw new Error('No tenant ID available');
        
        result = await complaintsService.getStudentComplaints(tenantId, forceRefresh);
        statsData = await complaintsService.getStudentStats(tenantId, forceRefresh);
        
        if (isMountedRef.current) {
          setComplaints(result);
        }
      }

      if (isMountedRef.current && statsData) {
        setStats(statsData);
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.message);
        setToast({ message: err.message, type: 'error' });
      }
    } finally {
      fetchInProgressRef.current = false;
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [role, roleConfig, viewMode, currentPage, searchQuery, selectedHostelId, adminHostels, studentProfile, studentUser]);

  // ---------------------------------------------------------------------------
  // FILTERED COMPLAINTS (Client-side for Admin since RPC returns all)
  // ---------------------------------------------------------------------------

  const filteredComplaints = useMemo(() => {
    let filtered = complaints;

    // Status filter (tab)
    if (activeTab !== 'All') {
      filtered = filtered.filter(c => c.status === activeTab);
    }

    // Search filter (Warden/Student - Admin does server-side search)
    if (searchQuery.trim() && role !== 'admin') {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(c => 
        (c.title?.toLowerCase().includes(query)) ||
        (c.complaint_uid?.toLowerCase().includes(query)) ||
        (c.tenant_name?.toLowerCase().includes(query)) ||
        (c.room_number?.toLowerCase().includes(query)) ||
        (c.hostel_name?.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [complaints, activeTab, searchQuery, role]);

  // Paginated complaints (for Warden/Student - Admin already paginated from RPC)
  const paginatedComplaints = useMemo(() => {
    if (role === 'admin') return filteredComplaints;
    
    const itemsPerPage = 10;
    const start = (currentPage - 1) * itemsPerPage;
    return filteredComplaints.slice(start, start + itemsPerPage);
  }, [filteredComplaints, currentPage, role]);

  // ---------------------------------------------------------------------------
  // EFFECTS
  // ---------------------------------------------------------------------------

  // Initial fetch
  useEffect(() => {
    isMountedRef.current = true;
    fetchComplaints();
    
    // Setup realtime subscription
    const hostelId = role === 'admin' ? selectedHostelId : roleConfig.hostelId;
    realtimeChannelRef.current = complaintsService.subscribeToComplaints(
      (payload) => {
        console.log('[useComplaints] Realtime update:', payload);
        fetchComplaints(true); // Force refresh
      },
      role,
      hostelId
    );

    return () => {
      isMountedRef.current = false;
      if (realtimeChannelRef.current) {
        complaintsService.unsubscribe(realtimeChannelRef.current);
      }
    };
  }, []); // Only run once on mount

  // Refetch when key params change (but not on every search keystroke)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        fetchComplaints(true);
      }
    }, role === 'admin' ? 0 : 300); // Debounce for non-admin
    
    return () => clearTimeout(timer);
  }, [viewMode, selectedHostelId, roleConfig.hostelId]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [viewMode, activeTab, searchQuery, selectedHostelId, roleConfig.hostelId]);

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
    if (statusUpdate === selectedComplaint.status && adminRemarks === (selectedComplaint.admin_remarks || '')) {
      return; // No changes
    }

    setIsUpdating(true);
    setError(null);

    try {
      const rpcName = role === 'warden' 
        ? 'rpc_warden_update_complaint_status' 
        : 'rpc_update_complaint_status';

      await complaintsService[rpcName === 'rpc_warden_update_complaint_status' 
        ? 'updateComplaintStatusWarden' 
        : 'updateComplaintStatusAdmin'](
        selectedComplaint.id,
        statusUpdate,
        adminRemarks
      );

      setToast({ message: 'Status updated successfully!', type: 'success' });
      setSelectedComplaint(null);
      // fetchComplaints will be triggered by realtime subscription
    } catch (err) {
      setError(err.message);
      setToast({ message: err.message, type: 'error' });
    } finally {
      setIsUpdating(false);
    }
  }, [selectedComplaint, statusUpdate, adminRemarks, isUpdating, role]);

  const handleSubmitComplaint = useCallback(async (complaintData) => {
    setError(null);
    
    try {
      await complaintsService.submitComplaint(complaintData);
      setToast({ message: 'Complaint submitted successfully!', type: 'success' });
      return true;
    } catch (err) {
      setError(err.message);
      setToast({ message: err.message, type: 'error' });
      return false;
    }
  }, []);

  const refresh = useCallback(() => {
    fetchComplaints(true);
  }, [fetchComplaints]);

  // ---------------------------------------------------------------------------
  // CLEANUP
  // ---------------------------------------------------------------------------

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ---------------------------------------------------------------------------
  // RETURN
  // ---------------------------------------------------------------------------

  return {
    // Data
    complaints,
    allComplaints,
    filteredComplaints,
    paginatedComplaints,
    stats,
    
    // State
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
    pagination,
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
    
    // Student form
    handleSubmitComplaint,
    
    // Toast
    toast,
    setToast,
    
    // Utilities
    refresh,
    fetchComplaints,
  };
}

// Role-specific hook wrappers for cleaner imports
export function useAdminComplaints(config = {}) {
  return useComplaints({ role: 'admin', roleConfig: config });
}

export function useStudentComplaints(config = {}) {
  return useComplaints({ role: 'student', roleConfig: config });
}

export function useWardenComplaints(config = {}) {
  return useComplaints({ role: 'warden', roleConfig: config });
}