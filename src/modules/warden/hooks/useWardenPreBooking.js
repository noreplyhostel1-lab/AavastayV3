import { useState, useEffect, useCallback, useMemo } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { supabase } from '@/services/supabase';
import { INITIAL_PREBOOKING_FORM_DATA } from '../constants/wardenPreBookingConstants';
import { sanitizePreBookingInput, validatePreBookingForm } from '../utils/wardenPreBookingUtils';
import {
    fetchPrebookingsRecords,
    fetchPrebookingBillDetails,
    checkPrebookingDuplicacy,
    fetchHostelInfrastructure,
    submitPrebookingEdgeFunction
} from '../services/wardenPreBookingService';

const RECORDS_CACHE_KEY = 'aavastay_prebookings_records_cache';
const INFRA_CACHE_PREFIX = 'aavastay_infra_cache_';

export function useWardenPreBooking() {
    const { wardenData } = useWardenAuth();
    const { markModuleAsRead } = useNotifications();
    const hostels = useMemo(() => wardenData?.hostels || [], [wardenData]);

    const [activeTab, setActiveTab] = useState('new');

    const [floors, setFloors] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [selectedHostel, setSelectedHostel] = useState('');
    const [selectedFloor, setSelectedFloor] = useState('');
    const [selectedRoom, setSelectedRoom] = useState('');

    const [formData, setFormData] = useState(INITIAL_PREBOOKING_FORM_DATA);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [toastConfig, setToastConfig] = useState({ message: '', type: 'success' });

    // Prebookings Records SWR Caching
    const cachedRecords = useMemo(() => {
        try {
            const raw = sessionStorage.getItem(RECORDS_CACHE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return [];
    }, []);

    const [prebookingsList, setPrebookingsList] = useState(() => cachedRecords);
    const [loadingRecords, setLoadingRecords] = useState(false);
    const [selectedBill, setSelectedBill] = useState(null);
    const [viewLoadingId, setViewLoadingId] = useState(null);

    // Fetch Prebookings Records with SWR Cache update
    const fetchPrebookings = useCallback(async (showLoader = false) => {
        const hasCache = !!sessionStorage.getItem(RECORDS_CACHE_KEY);
        if (!hasCache && showLoader) setLoadingRecords(true);

        try {
            const data = await fetchPrebookingsRecords();
            setPrebookingsList(data);
            try {
                sessionStorage.setItem(RECORDS_CACHE_KEY, JSON.stringify(data));
            } catch (e) {}
        } catch (error) {
            console.error("Error fetching records:", error.message);
        } finally {
            setLoadingRecords(false);
        }
    }, []);

    // Tab & Realtime Subscriptions
    useEffect(() => {
        if (activeTab === 'records') {
            const hasCache = !!sessionStorage.getItem(RECORDS_CACHE_KEY);
            fetchPrebookings(!hasCache);

            const channel = supabase.channel(`prebook_rt_${Math.random().toString(36).substring(7)}`)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'pre_bookings' }, () => {
                    fetchPrebookings(false);
                })
                .subscribe();

            return () => {
                supabase.removeChannel(channel);
            };
        }
    }, [activeTab, fetchPrebookings]);

    // Infrastructure Fetch with SWR Cache
    useEffect(() => {
        setSelectedFloor('');
        setSelectedRoom('');
        if (!selectedHostel) {
            setFloors([]);
            setRooms([]);
            return;
        }

        const cacheKey = INFRA_CACHE_PREFIX + selectedHostel;
        try {
            const raw = sessionStorage.getItem(cacheKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                setFloors(parsed.floors || []);
                setRooms(parsed.rooms || []);
            }
        } catch (e) {}

        const loadInfra = async () => {
            try {
                const result = await fetchHostelInfrastructure(selectedHostel);
                setFloors(result.floors);
                setRooms(result.rooms);
                try {
                    sessionStorage.setItem(cacheKey, JSON.stringify(result));
                } catch (e) {}
            } catch (err) {
                console.error("Error fetching infrastructure:", err);
            }
        };
        loadInfra();
    }, [selectedHostel]);

    // Room filtering by selected floor
    const filteredRooms = useMemo(() => {
        return rooms.filter(r => r.floor_id === selectedFloor);
    }, [rooms, selectedFloor]);

    // Input Change Handler
    const handleChange = useCallback((e) => {
        const { name, value } = e.target;
        const sanitized = sanitizePreBookingInput(name, value);
        setFormData(prev => ({ ...prev, [name]: sanitized }));
    }, []);

    // Bill Details View Handler
    const handleViewBill = useCallback(async (bookingId) => {
        try {
            setViewLoadingId(bookingId);
            const data = await fetchPrebookingBillDetails(bookingId);
            if (data) setSelectedBill(data);
        } catch (err) {
            console.error("RPC Error:", err);
            setToastConfig({ message: "Failed to load secure bill details.", type: "error" });
        } finally {
            setViewLoadingId(null);
        }
    }, []);

    // Form Submit Handler
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();

        const validation = validatePreBookingForm({ selectedHostel, selectedFloor, selectedRoom, formData });
        if (!validation.isValid) {
            setToastConfig({ message: validation.message, type: "error" });
            return;
        }

        setIsSubmitting(true);
        try {
            const hasDuplicate = await checkPrebookingDuplicacy(formData.email, formData.tenantMobile);
            if (hasDuplicate) {
                setToastConfig({ message: "Duplicate booking prevented: This student already has an active pre-booking.", type: "error" });
                setIsSubmitting(false);
                return;
            }

            const payload = {
                hostel_id: selectedHostel,
                floor_id: selectedFloor,
                room_id: selectedRoom,
                tenant_name: formData.tenantName,
                tenant_mobile: formData.tenantMobile,
                tenant_email: formData.email,
                prebooker_name: formData.prebookerName,
                prebooker_mobile: formData.prebookerMobile,
                visit_date: formData.visitDate,
                shift_date: formData.shiftDate,
                amount: formData.amount,
                payment_method: formData.paymentType,
                payment_reference: formData.paymentReference,
                notes: formData.notes
            };

            await submitPrebookingEdgeFunction(payload);

            setSubmitSuccess(true);
            setToastConfig({ message: "Pre-booking completely recorded successfully!", type: "success" });
            setFormData(INITIAL_PREBOOKING_FORM_DATA);
            setSelectedHostel('');
            setSelectedFloor('');
            setSelectedRoom('');

            setTimeout(() => setSubmitSuccess(false), 5000);
        } catch (error) {
            console.error("Submission error:", error);
            setToastConfig({ message: error.message || "Something went wrong.", type: "error" });
        } finally {
            setIsSubmitting(false);
        }
    }, [selectedHostel, selectedFloor, selectedRoom, formData]);

    return {
        hostels,
        activeTab,
        setActiveTab,
        floors,
        rooms,
        filteredRooms,
        selectedHostel,
        setSelectedHostel,
        selectedFloor,
        setSelectedFloor,
        selectedRoom,
        setSelectedRoom,
        formData,
        handleChange,
        isSubmitting,
        submitSuccess,
        toastConfig,
        setToastConfig,
        prebookingsList,
        loadingRecords,
        selectedBill, setSelectedBill,
        viewLoadingId, setViewLoadingId,
        handleViewBill,
        handleSubmit,
    };
}
