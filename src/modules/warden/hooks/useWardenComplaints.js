import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { COMPLAINTS_PER_PAGE } from '../constants/wardenComplaintsConstants';
import { filterComplaints, calculateComplaintStats } from '../utils/wardenComplaintsUtils';

export function useWardenComplaints() {
    const { wardenData } = useWardenAuth();

    const [viewMode, setViewMode] = useState('active'); // 'active' | 'history'
    const [activeTab, setActiveTab] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedComplaint, setSelectedComplaint] = useState(null);

    const [complaints, setComplaints] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [statusUpdate, setStatusUpdate] = useState('');
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const fetchComplaints = useCallback(async () => {
        try {
            setIsLoading(true);
            const { data, error } = await supabase.rpc('rpc_warden_get_complaints', {
                p_view_mode: viewMode
            });
            if (error) throw error;
            setComplaints(data || []);
        } catch (error) {
            console.error("Fetch complaints error:", error);
            setToast({ show: true, message: "Failed to load complaints.", type: "error" });
        } finally {
            setIsLoading(false);
        }
    }, [viewMode]);

    useEffect(() => {
        fetchComplaints();

        const channelName = `warden_complaints_realtime_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelName)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'student_complaints'
            }, () => {
                fetchComplaints();
            }).subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchComplaints();
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', fetchComplaints);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', fetchComplaints);
        };
    }, [viewMode, wardenData, fetchComplaints]);

    useEffect(() => {
        setActiveTab('All');
        setCurrentPage(1);
    }, [viewMode]);

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery]);

    const filteredComplaints = useMemo(() => {
        return filterComplaints(complaints, activeTab, searchQuery);
    }, [complaints, activeTab, searchQuery]);

    const stats = useMemo(() => {
        return calculateComplaintStats(complaints);
    }, [complaints]);

    const totalPages = Math.ceil(filteredComplaints.length / COMPLAINTS_PER_PAGE) || 1;

    const paginatedComplaints = useMemo(() => {
        const startIndex = (currentPage - 1) * COMPLAINTS_PER_PAGE;
        return filteredComplaints.slice(startIndex, startIndex + COMPLAINTS_PER_PAGE);
    }, [filteredComplaints, currentPage]);

    const handleUpdateStatus = useCallback(async (e) => {
        if (e) e.preventDefault();
        if (!selectedComplaint) return;

        setIsUpdating(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_update_complaint_status', {
                p_complaint_id: selectedComplaint.id,
                p_status: statusUpdate,
                p_admin_remarks: adminRemarks.trim() || null
            });

            if (error) throw error;
            if (!data.success) throw new Error(data.error);

            setToast({ show: true, message: "Ticket updated & tenant notified successfully!", type: "success" });
            setSelectedComplaint(null);
            fetchComplaints();
        } catch (error) {
            console.error(error);
            setToast({ show: true, message: error.message || "Action blocked: Unauthorized or Expired.", type: "error" });
        } finally {
            setIsUpdating(false);
        }
    }, [selectedComplaint, statusUpdate, adminRemarks, fetchComplaints]);

    const openUpdateModal = useCallback((complaint) => {
        setSelectedComplaint(complaint);
        setStatusUpdate(complaint.status);
        setAdminRemarks(complaint.admin_remarks || '');
    }, []);

    return {
        viewMode,
        setViewMode,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        currentPage,
        setCurrentPage,
        totalPages,
        selectedComplaint,
        setSelectedComplaint,
        complaints,
        filteredComplaints,
        paginatedComplaints,
        stats,
        isLoading,
        statusUpdate,
        setStatusUpdate,
        adminRemarks,
        setAdminRemarks,
        isUpdating,
        toast,
        setToast,
        handleUpdateStatus,
        openUpdateModal,
        fetchComplaints
    };
}
