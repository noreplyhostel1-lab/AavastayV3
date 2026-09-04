import { useState, useMemo, useEffect } from 'react';
import { staffService } from '@/services/staffService';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useSubscription } from '@/context/SubscriptionContext';

// Current Month Helper
export const currentMonthStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// Generate months from a specific start date up to current month
const generateMonthOptions = (startDateStr) => {
    const months = [];
    const current = new Date();
    current.setDate(1); // Set to 1st to avoid end-of-month bugs
    
    let start = new Date(startDateStr);
    if (isNaN(start.getTime())) {
        start = new Date();
    }
    start.setDate(1);

    // If start is in the future, just return current month
    if (start > current) {
        start = new Date(current);
    }

    // Generate from current month down to start month
    let d = new Date(current);
    while (d >= start) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const monthName = d.toLocaleString('default', { month: 'long' });
        months.push({ value: `${year}-${month}`, label: `${monthName} ${year}` });
        
        d.setMonth(d.getMonth() - 1);
    }
    
    return months;
};

export function useStaffSalary() {
    const { hostels: contextHostels, user } = useAdminAuth();
    const { isHostelManaged } = useSubscription();

    // UI States
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
    
    // Data State
    const [staffSalaries, setStaffSalaries] = useState([]);
    const [monthOptions, setMonthOptions] = useState(generateMonthOptions(new Date().toISOString()));
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    
    // QR Code State for Admin
    const [qrCodeUrl, setQrCodeUrl] = useState(null);

    // Derived Hostels for Dropdown - only paid hostels + All Hostels sentinel (global view)
    const managedHostels = useMemo(() => (contextHostels || []).filter(h => isHostelManaged(h.id)), [contextHostels, isHostelManaged]);
    const filterHostels = useMemo(() => [{ id: 'all', name: 'All Hostels' }, ...managedHostels], [managedHostels]);

    // Filters
    const [selectedHostel, setSelectedHostel] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [monthFilter, setMonthFilter] = useState(currentMonthStr());
    
    // Modal State
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
    const [paymentReference, setPaymentReference] = useState('');
    const [isQrEnlarged, setIsQrEnlarged] = useState(false);
    const [selectedSlip, setSelectedSlip] = useState(null);

    // Fetch Signed URL when UPI is selected
    useEffect(() => {
        const fetchSignedUrl = async () => {
            if (isPaymentModalOpen && paymentMethod === 'UPI' && selectedStaff?.staff_id && user?.id) {
                const filePath = `${user.id}/${selectedStaff.staff_id}/qr_code.webp`;
                try {
                    const signedUrl = await staffService.getStaffQrCodeSignedUrl(filePath);
                    setQrCodeUrl(signedUrl);
                } catch (error) {
                    setQrCodeUrl(null);
                }
            } else {
                setQrCodeUrl(null);
            }
        };
        fetchSignedUrl();
    }, [isPaymentModalOpen, paymentMethod, selectedStaff, user]);

    // Fetch Data
    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            try {
                // Fetch earliest staff joining date to build dynamic months filter
                const earlyDate = await staffService.getEarliestStaffJoiningDate();
                    
                if (earlyDate) {
                    setMonthOptions(generateMonthOptions(earlyDate));
                }

                // Fetch Salaries for the month
                const sData = await staffService.getAdminStaffSalaries(monthFilter, selectedHostel);
                setStaffSalaries(sData?.data || []);
            } catch (err) {
                console.error("Error fetching salaries:", err);
            } finally {
                setIsLoading(false);
            }
        };

        loadData();
    }, [monthFilter, selectedHostel]);

    // Filter Logic
    const filteredStaff = useMemo(() => {
        return staffSalaries.filter(staff => {
            if (statusFilter !== 'all' && (staff.status || 'pending').toLowerCase() !== statusFilter) return false;
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                if (!(staff.staff_name || '').toLowerCase().includes(query) && !(staff.role || '').toLowerCase().includes(query)) {
                    return false;
                }
            }
            return true;
        });
    }, [staffSalaries, statusFilter, searchQuery]);

    // Calculate final payable for each staff
    const staffWithCalculations = useMemo(() => {
        return filteredStaff.map(staff => {
            // Already calculated dynamically in SQL (net_payable) but if we want to ensure UI is in sync:
            // Final calculation logic for UI mapping (in case it wasn't paid yet)
            const finalPayable = staff.status === 'Paid' 
                ? staff.net_payable 
                : staff.base_salary + (staff.previous_arrears || 0) + (staff.bonus || 0) - (staff.advance_deduction || 0);
            
            return {
                ...staff,
                finalPayable
            };
        });
    }, [filteredStaff]);

    // Summary Metrics
    const metrics = useMemo(() => {
        let totalPayable = 0;
        let totalPaid = 0;
        let totalPending = 0;

        staffWithCalculations.forEach(s => {
            totalPayable += s.finalPayable;
            if (s.status === 'Paid') {
                totalPaid += s.finalPayable;
            } else {
                totalPending += s.finalPayable;
            }
        });

        return {
            totalPayable,
            totalPaid,
            totalPending,
            staffCount: staffWithCalculations.length
        };
    }, [staffWithCalculations]);

    const handleOpenPaymentModal = (staff) => {
        setSelectedStaff(staff);
        setPaymentMethod('Bank Transfer');
        setPaymentReference('');
        setIsPaymentModalOpen(true);
    };

    const handleConfirmPayment = async () => {
        if (!selectedStaff) return;
        
        setIsProcessing(true);
        try {
            const finalPay = selectedStaff.base_salary + (selectedStaff.previous_arrears || 0) + (selectedStaff.bonus || 0) - (selectedStaff.advance_deduction || 0);
            
            const data = await staffService.processStaffSalary({
                p_staff_id: selectedStaff.staff_id,
                p_salary_month: monthFilter,
                p_previous_arrears: selectedStaff.previous_arrears || 0,
                p_bonus: selectedStaff.bonus || 0,
                p_advance_deduction: selectedStaff.advance_deduction || 0,
                p_net_payable: finalPay,
                p_payment_method: paymentMethod,
                p_payment_reference: paymentReference || null,
                p_arrears_months: selectedStaff.arrears_months || null
            });
            
            // Reload the table data
            const sData = await staffService.getAdminStaffSalaries(monthFilter, selectedHostel);
            if (sData && sData.success) {
                setStaffSalaries(sData.data || []);
            }

            setIsPaymentModalOpen(false);
            setToast({ show: true, message: `Salary successfully paid to ${selectedStaff.name || 'Staff'}.`, type: 'success' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
        } catch (err) {
            console.error("Payment failed:", err);
            setToast({ show: true, message: err.message || 'Failed to process payment. Please try again.', type: 'error' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        toast, setToast,
        monthOptions, filterHostels,
        isLoading, isProcessing,
        qrCodeUrl,
        selectedHostel, setSelectedHostel,
        statusFilter, setStatusFilter,
        searchQuery, setSearchQuery,
        monthFilter, setMonthFilter,
        selectedStaff, setSelectedStaff,
        isPaymentModalOpen, setIsPaymentModalOpen,
        paymentMethod, setPaymentMethod,
        paymentReference, setPaymentReference,
        isQrEnlarged, setIsQrEnlarged,
        selectedSlip, setSelectedSlip,
        staffWithCalculations, metrics,
        handleOpenPaymentModal, handleConfirmPayment
    };
}
