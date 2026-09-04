import { useState, useEffect, useCallback, useMemo } from 'react';
import { adminRegisterTenant, getHostelDetails } from '@/services/onboardingService';
import { TENANT_ONBOARDING_STEPS } from '../constants/tenantConstants';
import { validateTenantStep, sanitizeTenantInput } from '../utils/tenantUtils';
import { supabase } from '@/services/supabase';
import { useSubscription } from '@/context/SubscriptionContext';

export function useAddTenantForm(hostels) {
    const { isHostelManaged } = useSubscription();
    // Defensive: when caller passes managedHostels, honour it; when caller
    // passes raw hostels (all), filter to managed so unpaid never leaks.
    const managedHostels = useMemo(() => {
        if (!Array.isArray(hostels)) return hostels;
        return hostels.filter((h) => isHostelManaged(h?.id));
    }, [hostels, isHostelManaged]);
    void managedHostels; // defensive filter retained; page now passes managedHostels directly
    const [currentStep, setCurrentStep] = useState(0);
    const [showAavaModal, setShowAavaModal] = useState(true);
    const [enlargedImage, setEnlargedImage] = useState(null);
    const [formData, setFormData] = useState({});
    const [selectedHostelId, setSelectedHostelId] = useState('');
    const [hostelDetails, setHostelDetails] = useState(null);
    const [isFetchingHostel, setIsFetchingHostel] = useState(false);
    const [selectedFloorId, setSelectedFloorId] = useState('');
    const [selectedRoomId, setSelectedRoomId] = useState('');
    const [calculatedRent, setCalculatedRent] = useState('');
    const [shiftingDate, setShiftingDate] = useState('');
    const [requiresShiftingDateFocus, setRequiresShiftingDateFocus] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [submitSuccess, setSubmitSuccess] = useState('');
    // Plan capacity pre-check (Uday allows up to 5 active students/hostel).
    const [capacityInfo, setCapacityInfo] = useState(null); // { students, limit }

    useEffect(() => {
        if (!selectedHostelId) {
            setCapacityInfo(null);
            return;
        }
        // Defensive: block capacity check for unpaid hostels
        if (!isHostelManaged(selectedHostelId)) {
            setCapacityInfo(null);
            return;
        }
        let cancelled = false;
        (async () => {
            const { data, error } = await supabase.rpc('rpc_get_hostel_usage', { p_hostel_id: selectedHostelId });
            if (cancelled || error || !data?.ok) return;
            setCapacityInfo({
                students: Number(data.students ?? 0),
                limit: Number(data.student_limit ?? -1)
            });
        })();
        return () => { cancelled = true; };
    }, [selectedHostelId, isHostelManaged]);

    const capacityReached = !!capacityInfo
        && capacityInfo.limit >= 0
        && capacityInfo.students >= capacityInfo.limit;

    const updateField = useCallback((key, value) => {
        const sanitizedValue = sanitizeTenantInput(key, value);
        setFormData(prev => ({ ...prev, [key]: sanitizedValue }));
    }, []);

    const handleAavaSuccess = useCallback((data) => {
        setFormData(data || {});
        setShowAavaModal(false);
    }, []);

    const handleSkipAava = useCallback(() => {
        setFormData({});
        setShowAavaModal(false);
    }, []);

    useEffect(() => {
        if (!selectedHostelId) {
            setHostelDetails(null);
            setSelectedFloorId('');
            setSelectedRoomId('');
            return;
        }
        // Defensive: never fetch deep details for unpaid hostel
        if (!isHostelManaged(selectedHostelId)) {
            setHostelDetails(null);
            setSelectedFloorId('');
            setSelectedRoomId('');
            return;
        }

        const abortController = new AbortController();

        const fetchDeepHostel = async () => {
            setIsFetchingHostel(true);
            try {
                // Pass abort signal to service if it supports it, otherwise it just helps prevent setting state on unmount
                const data = await getHostelDetails(selectedHostelId);
                if (!abortController.signal.aborted) {
                    setHostelDetails(data);
                }
            } catch (err) {
                if (!abortController.signal.aborted) {
                    console.error("Failed fetching hostel deeply", err);
                }
            } finally {
                if (!abortController.signal.aborted) {
                    setIsFetchingHostel(false);
                }
            }
        };

        fetchDeepHostel();

        return () => {
            abortController.abort();
        };
    }, [selectedHostelId, isHostelManaged]);

    useEffect(() => {
        if (selectedRoomId && hostelDetails) {
            let selectedRoom = null;
            for (const f of (hostelDetails.floors || [])) {
                for (const r of (f.rooms || [])) {
                    if (r.id === selectedRoomId) {
                        selectedRoom = r;
                        break;
                    }
                }
                if (selectedRoom) break;
            }

            if (selectedRoom) {
                const matchingRent = (hostelDetails.rent_structures || []).find(
                    rt => rt.room_type === selectedRoom.room_type && rt.capacity === selectedRoom.capacity
                );
                if (matchingRent) {
                    setCalculatedRent(matchingRent.monthly_rent);
                } else {
                    setCalculatedRent('N/A (Rent Not Set)');
                }
            }
        }
    }, [selectedRoomId, hostelDetails]);

    const handleNext = useCallback(() => {
        const additionalData = {
            selectedHostelId,
            selectedFloorId,
            selectedRoomId,
            shiftingDate
        };
        const error = validateTenantStep(currentStep, formData, additionalData);
        if (error) {
            setSubmitError(error);
            // Hide the error after 3 seconds for better UX, or we can use toast.
            setTimeout(() => setSubmitError(''), 3000);
            return;
        }

        setCurrentStep(prev => Math.min(prev + 1, TENANT_ONBOARDING_STEPS.length - 1));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [currentStep, formData, selectedHostelId, selectedFloorId, selectedRoomId, shiftingDate]);

    const handleBack = useCallback(() => {
        setCurrentStep(prev => Math.max(prev - 1, 0));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    const handleFinalSubmit = useCallback(async () => {
        if (selectedHostelId && !isHostelManaged(selectedHostelId)) {
            setSubmitError('This property requires an active paid plan. Please upgrade to add students to this hostel.');
            return;
        }
        if (capacityReached) {
            setSubmitError('Student limit reached: your current plan allows up to ' + (capacityInfo?.limit ?? 5) + ' active students per hostel. Please upgrade to add more.');
            return;
        }
        setIsSubmitting(true);
        setSubmitError('');
        try {
            if (!selectedHostelId || !selectedRoomId || !calculatedRent || !shiftingDate) {
                throw new Error("Ensure all property assignment fields including shifting date are filled.");
            }
            if (!formData.id) {
                throw new Error("Missing Tenant User Profile. Ensure an AAVA ID was successfully verified.");
            }

            const data = await adminRegisterTenant({
                formData,
                hostelId: selectedHostelId,
                roomId: selectedRoomId,
                rentAmount: calculatedRent,
                shiftingDate
            });

            setSubmitSuccess(`Registration Complete! Official Stay ID: ${data.stay?.local_tenant_id}`);
            setTimeout(() => {
                window.location.href = '/admin';
            }, 4000);
        } catch (err) {
            setSubmitError(err.message || 'An unknown error occurred during registration.');
        } finally {
            setIsSubmitting(false);
        }
    }, [formData, selectedHostelId, selectedRoomId, calculatedRent, shiftingDate, capacityReached, capacityInfo, isHostelManaged]);

    return {
        currentStep,
        showAavaModal,
        enlargedImage,
        setEnlargedImage,
        formData,
        selectedHostelId,
        setSelectedHostelId,
        selectedFloorId,
        setSelectedFloorId,
        selectedRoomId,
        setSelectedRoomId,
        calculatedRent,
        setCalculatedRent,
        shiftingDate,
        setShiftingDate,
        requiresShiftingDateFocus,
        setRequiresShiftingDateFocus,
        hostelDetails,
        isFetchingHostel,
        isSubmitting,
        submitError,
        submitSuccess,
        capacityInfo,
        capacityReached,
        updateField,
        handleAavaSuccess,
        handleSkipAava,
        handleNext,
        handleBack,
        handleFinalSubmit
    };
}
