import { useState, useEffect, useCallback } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import { sanitizeTenantIdInput, formatINR } from '../utils/wardenCashCollectionUtils';
import { searchTenantForPaymentRPC, processWardenCashPaymentRPC } from '../services/wardenCashCollectionService';
import { INITIAL_TOAST_STATE } from '../constants/wardenCashCollectionConstants';

export function useWardenCashCollection() {
    const { wardenData, hasCashAccess } = useWardenAuth();

    const [searchTerm, setSearchTerm] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [studentData, setStudentData] = useState(null);

    const [toast, setToast] = useState(INITIAL_TOAST_STATE);
    const [showReceiptId, setShowReceiptId] = useState(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // Silent background refresh
    const refreshData = useCallback(async (term) => {
        try {
            const sanitized = sanitizeTenantIdInput(term);
            if (!sanitized) return;
            const data = await searchTenantForPaymentRPC(sanitized);
            if (data) setStudentData(data);
        } catch (e) {
            console.error("Realtime refresh error:", e);
        }
    }, []);

    // Realtime subscription for active searched tenant
    useEffect(() => {
        let paymentsSub = null;
        if (studentData?.stay_id && searchTerm) {
            paymentsSub = supabase.channel(`warden_cash_payment_${studentData.stay_id}_${Date.now()}`)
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
        };
    }, [studentData?.stay_id, searchTerm, refreshData]);

    // Handle Tenant Search
    const handleSearch = useCallback(async () => {
        const term = sanitizeTenantIdInput(searchTerm);
        if (!term) return;

        setIsSearching(true);
        setStudentData(null);

        try {
            const data = await searchTenantForPaymentRPC(term);
            if (!data) {
                setToast({ message: 'No active tenant found with this ID.', type: 'error' });
            } else {
                setStudentData(data);
            }
        } catch (err) {
            console.error('Search error:', err);
            setToast({ message: err.message || 'An error occurred while searching.', type: 'error' });
        } finally {
            setIsSearching(false);
        }
    }, [searchTerm]);

    // Handle Cash Payment Execution
    const handleProcessPayment = useCallback(async () => {
        if (!studentData?.stay_id) return;
        setIsProcessing(true);

        const due = studentData.due_data || {};
        const arrears = Array.isArray(due.arrears) && due.arrears.length > 0 ? due.arrears : [];
        const gross = arrears.length ? arrears.reduce((sum, m) => sum + (Number(m.amount) || 0), 0) : 0;
        const prebookingDeduction = due.prebooking_deduction || 0;
        const collectableTotal = arrears.length ? Math.max(0, gross - prebookingDeduction) : (due.total_amount || 0);
        // Multi-month only when there is an actual collectible amount; zero-rupee
        // prebooking checkouts keep the legacy single-row flow
        const billingMonths = arrears.length && collectableTotal > 0 ? arrears : null;

        try {
            await processWardenCashPaymentRPC({
                tenantId: studentData.tenant_id,
                totalAmount: collectableTotal,
                paymentType: due.payment_type || 'monthly_rent',
                billingMonth: due.billing_month,
                billingYear: due.billing_year,
                lateFeeAmount: due.late_fee_amount || 0,
                penaltyAmount: due.penalty_amount || 0,
                prebookingDeduction,
                rentAmount: due.rent_amount || 0,
                securityDepositAmount: due.security_deposit_amount || 0,
                billingMonths
            });

            setToast({ message: `Payment of ₹${formatINR(collectableTotal)} recorded successfully!`, type: 'success' });
            setIsConfirmModalOpen(false);
            await refreshData(searchTerm);
        } catch (err) {
            console.error('Payment error:', err);
            setToast({ message: err.message || 'An error occurred while processing payment.', type: 'error' });
            setIsConfirmModalOpen(false);
        } finally {
            setIsProcessing(false);
        }
    }, [studentData, searchTerm, refreshData]);

    const due = studentData?.due_data || {};
    const dueMonths = Array.isArray(due.arrears) && due.arrears.length > 0 ? due.arrears : [];
    const dueMonthsGross = dueMonths.length ? dueMonths.reduce((sum, m) => sum + (Number(m.amount) || 0), 0) : 0;
    const prebookingDeduction = due.prebooking_deduction || 0;
    const collectableTotal = dueMonths.length ? Math.max(0, dueMonthsGross - prebookingDeduction) : (due.total_amount || 0);
    const hasDues = !!due.payment_required || dueMonths.length > 0;

    return {
        wardenData,
        hasCashAccess,
        searchTerm,
        setSearchTerm: (val) => setSearchTerm(sanitizeTenantIdInput(val)),
        isSearching,
        studentData,
        toast,
        setToast,
        showReceiptId,
        setShowReceiptId,
        isConfirmModalOpen,
        setIsConfirmModalOpen,
        isProcessing,
        handleSearch,
        handleProcessPayment,
        dueMonths,
        prebookingDeduction,
        collectableTotal,
        hasDues
    };
}
