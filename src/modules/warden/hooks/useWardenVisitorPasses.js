import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { mapPassesWithExpiration, filterVisitorPasses } from '../utils/wardenVisitorPassesUtils';
import { VISITOR_PASSES_PER_PAGE } from '../constants/wardenVisitorPassesConstants';

export function useWardenVisitorPasses() {
    const { user, wardenData } = useWardenAuth();

    const [passes, setPasses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // UI State
    const [viewMode, setViewMode] = useState('active'); // active | history
    const [statusFilter, setStatusFilter] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [layoutView, setLayoutView] = useState('card'); // 'card' | 'list'
    const [currentPage, setCurrentPage] = useState(1);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Modal State
    const [selectedPass, setSelectedPass] = useState(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    // Reset status filter and current page when switching modes
    useEffect(() => {
        setStatusFilter('All');
        setCurrentPage(1);
    }, [viewMode]);

    // Reset page when search query changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter]);

    const fetchPasses = useCallback(async (silent = false) => {
        if (silent !== true) setIsLoading(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_get_visitor_passes', {
                p_view_mode: viewMode
            });
            if (error) throw error;
            
            const mappedData = mapPassesWithExpiration(data || []);
            setPasses(mappedData);
        } catch (error) {
            console.error("Fetch passes error:", error);
            setToast({ show: true, message: error.message || "Failed to fetch visitor passes.", type: "error" });
        } finally {
            if (silent !== true) setIsLoading(false);
        }
    }, [viewMode]);

    useEffect(() => {
        fetchPasses();

        const channelId = `warden_passes_realtime_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'visitor_passes'
            }, () => {
                fetchPasses(true);
            }).subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchPasses(true);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        const handleFocus = () => fetchPasses(true);
        window.addEventListener('focus', handleFocus);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
        };
    }, [fetchPasses, wardenData]);

    const handleUpdateStatus = useCallback(async (status) => {
        if (!selectedPass) return;
        setIsUpdating(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_update_visitor_pass', {
                p_pass_id: selectedPass.id,
                p_status: status,
                p_admin_remarks: adminRemarks.trim() || null
            });

            if (error) throw error;
            if (data && !data.success) throw new Error(data.error);

            setToast({ show: true, message: "Status updated successfully!", type: 'success' });
            setSelectedPass(null);
            setAdminRemarks('');
            fetchPasses(true);
        } catch (err) {
            console.error("Update error:", err);
            setToast({ show: true, message: err.message || "Failed to update status", type: 'error' });
        } finally {
            setIsUpdating(false);
        }
    }, [selectedPass, adminRemarks, fetchPasses]);

    const handleScan = useCallback(async (scannedToken) => {
        setIsScannerOpen(false);
        if (!scannedToken) return;

        setToast({ show: true, message: "Verifying scanner pass...", type: 'success' });
        try {
            let finalToken = scannedToken;
            try {
                const parsed = JSON.parse(scannedToken);
                if (parsed.verify_token) {
                    finalToken = parsed.verify_token;
                }
            } catch (e) {
                console.log("Raw QR format detected.");
            }

            const { data, error } = await supabase.rpc('rpc_warden_scan_qr_pass', {
                p_token: finalToken
            });
            if (error) throw error;

            if (!data.success) {
                setToast({ show: true, message: data.error || "Failed to verify scan.", type: 'error' });
                return;
            }

            setToast({ show: true, message: data.message || `Entry granted for ${data.visitor_name}`, type: 'success' });
            fetchPasses(true);
        } catch (error) {
            console.error("Scan error:", error);
            setToast({ show: true, message: error.message || "Something went wrong while verifying QR.", type: 'error' });
        }
    }, [fetchPasses]);

    const filteredPasses = useMemo(() => {
        return filterVisitorPasses(passes, searchQuery, statusFilter);
    }, [passes, searchQuery, statusFilter]);

    const totalPages = useMemo(() => {
        return Math.ceil(filteredPasses.length / VISITOR_PASSES_PER_PAGE) || 1;
    }, [filteredPasses.length]);

    const paginatedPasses = useMemo(() => {
        const startIndex = (currentPage - 1) * VISITOR_PASSES_PER_PAGE;
        return filteredPasses.slice(startIndex, startIndex + VISITOR_PASSES_PER_PAGE);
    }, [filteredPasses, currentPage]);

    return {
        viewMode,
        setViewMode,
        statusFilter,
        setStatusFilter,
        searchQuery,
        setSearchQuery,
        layoutView,
        setLayoutView,
        currentPage,
        setCurrentPage,
        totalPages,
        toast,
        setToast,
        selectedPass,
        setSelectedPass,
        isScannerOpen,
        setIsScannerOpen,
        adminRemarks,
        setAdminRemarks,
        isUpdating,
        isLoading,
        filteredPasses,
        paginatedPasses,
        fetchPasses,
        handleUpdateStatus,
        handleScan
    };
}
