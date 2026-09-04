import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/services/supabase';
import { searchTenantForPayment, recordCashPayment } from '@/services/financeService';

export function useCashPayment() {
    const [searchTerm, setSearchTerm] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [studentData, setStudentData] = useState(null);
    const [toast, setToast] = useState({ message: '', type: 'success' });
    const [showReceiptId, setShowReceiptId] = useState(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [selectedHostel, setSelectedHostel] = useState('all');

    const refreshData = useCallback(async (term) => {
        try {
            const data = await searchTenantForPayment(term.trim().toUpperCase(), selectedHostel);
            if (data) setStudentData(data);
        } catch (e) {
            console.error("Realtime refresh error:", e);
        }
    }, [selectedHostel]);

    useEffect(() => {
        let paymentsSub = null;
        if (studentData?.stay_id && searchTerm) {
            paymentsSub = supabase.channel(`admin_cash_payment_${studentData.stay_id}_${Date.now()}`)
                .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: 'tenant_payments',
                    filter: `stay_id=eq.${studentData.stay_id}`
                }, () => {
                    refreshData(searchTerm);
                }).subscribe();
        }
        return () => {
            if (paymentsSub) supabase.removeChannel(paymentsSub);
        }
    }, [studentData?.stay_id, searchTerm, refreshData]);

    const handleSearch = async () => {
        if (!searchTerm.trim()) return;
        setIsSearching(true);
        setStudentData(null);
        try {
            const data = await searchTenantForPayment(searchTerm.trim().toUpperCase(), selectedHostel);
            if (!data) setToast({ message: 'No active tenant found with this ID for selected hostel.', type: 'error' });
            else setStudentData(data);
        } catch (err) {
            console.error('Search error:', err);
            setToast({ message: 'An error occurred while searching.', type: 'error' });
        } finally {
            setIsSearching(false);
        }
    };

    const handleProcessPayment = async () => {
        if (!studentData?.stay_id) return;
        setIsProcessing(true);
        try {
            await recordCashPayment(studentData.stay_id);
            setToast({ message: `Payment of \u20B9${studentData?.due_data?.total_amount?.toLocaleString()} recorded successfully!`, type: 'success' });
            setIsConfirmModalOpen(false);
            await refreshData(searchTerm);
        } catch (err) {
            console.error('Payment error:', err);
            setToast({ message: err.message || 'An error occurred while processing payment.', type: 'error' });
            setIsConfirmModalOpen(false);
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        searchTerm, setSearchTerm,
        isSearching,
        studentData,
        selectedHostel, setSelectedHostel,
        toast, setToast,
        showReceiptId, setShowReceiptId,
        isConfirmModalOpen, setIsConfirmModalOpen,
        isProcessing,
        handleSearch,
        handleProcessPayment
    };
}
