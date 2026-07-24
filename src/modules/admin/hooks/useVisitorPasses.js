import { useState, useEffect } from 'react';
import { getAdminVisitorPasses, validateVisitorPass, verifyVisitorPassQR, verifyLeaveQR, subscribeToVisitorPasses, unsubscribeFromVisitorPasses } from '@/services/visitorPassService';
import { useAdminAuth } from '../../../context/AdminAuthContext';

export function useVisitorPasses() {
    const { hostels: contextHostels } = useAdminAuth();

    // Layout states
    const [selectedHostelId, setSelectedHostelId] = useState('');

    const [passes, setPasses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // UI State
    const [viewMode, setViewMode] = useState('active'); // active | history
    const [statusFilter, setStatusFilter] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [layoutView, setLayoutView] = useState('card'); // 'card' | 'list'
    const [toast, setToast] = useState({ message: '', type: 'success' });

    // Reset status filter when switching modes
    useEffect(() => {
        setStatusFilter('All');
    }, [viewMode]);

    // Modal State
    const [selectedPass, setSelectedPass] = useState(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [adminRemarks, setAdminRemarks] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const fetchPasses = async () => {
        try {
            setIsLoading(true);
            const data = await getAdminVisitorPasses(selectedHostelId, viewMode);
            const mappedData = (data || []).map(p => {
                let currentStatus = p.status;
                if (currentStatus === 'Pending' || currentStatus === 'Approved') {
                    const endDateTime = new Date(`${p.visit_date}T${p.check_out_time}`);
                    if (endDateTime < new Date()) {
                        currentStatus = 'Expired';
                    }
                }
                return { ...p, status: currentStatus };
            });
            setPasses(mappedData);
        } catch (error) {
            console.error("Fetch passes error:", error);
            setToast({ message: "Failed to load visitor passes.", type: "error" });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchPasses();

        // Setup real-time updates for admin
        const channel = subscribeToVisitorPasses(() => {
            fetchPasses();
        });

        return () => {
            unsubscribeFromVisitorPasses(channel);
        };
    }, [selectedHostelId, viewMode]);

    const handleUpdateStatus = async (status) => {
        if (!selectedPass) return;
        setIsUpdating(true);
        try {
            await validateVisitorPass(selectedPass.id, status, adminRemarks.trim());

            setToast({ message: `Pass ${status} successfully`, type: 'success' });
            setSelectedPass(null);
            setAdminRemarks('');
            fetchPasses();
        } catch (err) {
            console.error("Update error:", err);
            setToast({ message: "Failed to update status", type: 'error' });
        } finally {
            setIsUpdating(false);
        }
    };

    const handleScan = async (data) => {
        setIsScannerOpen(false);
        try {
            const payload = JSON.parse(data);

            // ── VISITOR PASS QR ──
            if (payload.pass_id && payload.verify_token) {
                const result = await verifyVisitorPassQR(payload.pass_id, payload.verify_token);
                if (result && !result.success) {
                    setToast({ message: result.error, type: 'error' });
                } else {
                    setToast({ message: result?.message || 'Visitor pass verified!', type: 'success' });
                    fetchPasses();
                }
                return;
            }

            // ── LEAVE PASS QR ──
            if (payload.leave_id) {
                const result = await verifyLeaveQR(payload.leave_id);
                if (result && !result.success) {
                    setToast({ message: result.error, type: 'error' });
                } else {
                    setToast({ message: result?.message || 'Leave verified!', type: 'success' });
                }
                return;
            }

            setToast({ message: 'Unrecognized QR code format.', type: 'error' });
        } catch (error) {
            setToast({ message: error.message || 'Error reading QR Code.', type: 'error' });
            console.error("Scan error:", error);
        }
    };

    const filteredPasses = passes.filter(p => {
        let matchesSearch = true;
        let matchesStatus = true;

        if (searchQuery.trim() !== '') {
            const term = searchQuery.toLowerCase();
            matchesSearch = (
                (p.pass_uid || '').toLowerCase().includes(term) ||
                (p.visitor_name || '').toLowerCase().includes(term) ||
                (p.tenant_name || '').toLowerCase().includes(term) ||
                (p.room_number || '').toLowerCase().includes(term)
            );
        }

        if (statusFilter !== 'All') {
            matchesStatus = p.status === statusFilter;
        }

        return matchesSearch && matchesStatus;
    });

    return {
        contextHostels,
        selectedHostelId, setSelectedHostelId,
        passes,
        isLoading,
        viewMode, setViewMode,
        statusFilter, setStatusFilter,
        searchQuery, setSearchQuery,
        layoutView, setLayoutView,
        toast, setToast,
        selectedPass, setSelectedPass,
        isScannerOpen, setIsScannerOpen,
        adminRemarks, setAdminRemarks,
        isUpdating,
        handleUpdateStatus,
        handleScan,
        filteredPasses
    };
}
