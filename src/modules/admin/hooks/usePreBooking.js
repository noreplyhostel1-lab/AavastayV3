import { useState, useEffect } from 'react';
import { supabase } from '@/services/supabase';
import { bookingService } from '@/services/bookingService';
import { hostelService } from '@/services/hostelService';

export const usePreBooking = () => {
    // Data states
    const [floors, setFloors] = useState([]);
    const [rooms, setRooms] = useState([]);

    // Form states
    const [selectedHostel, setSelectedHostel] = useState('');
    const [selectedFloor, setSelectedFloor] = useState('');
    const [selectedRoom, setSelectedRoom] = useState('');

    const [formData, setFormData] = useState({
        prebookerName: '',
        prebookerMobile: '',
        email: '',
        tenantName: '',
        tenantMobile: '',
        visitDate: '',
        shiftDate: '',
        notes: '',
        amount: '',
        paymentType: 'upi',
        paymentReference: ''
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [toastConfig, setToastConfig] = useState({ message: '', type: 'success' });

    // New tabs & records states
    const [activeTab, setActiveTab] = useState('new'); // 'new' | 'records'
    const [prebookingsList, setPrebookingsList] = useState([]);
    const [loadingRecords, setLoadingRecords] = useState(false);
    const [selectedBill, setSelectedBill] = useState(null);
    const [viewLoadingId, setViewLoadingId] = useState(null);

    const fetchPrebookings = async () => {
        setLoadingRecords(true);
        try {
            const data = await bookingService.getPrebookings();
            setPrebookingsList(data);
        } catch (error) {
            console.error("Error fetching records:", error.message);
        } finally {
            setLoadingRecords(false);
        }
    };

    // Fetch records & Realtime listener
    useEffect(() => {
        if (activeTab === 'records') {
            fetchPrebookings();

            const subscription = supabase.channel('schema-db-changes')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'pre_bookings' }, (payload) => {
                    console.log('Realtime change detected:', payload);
                    fetchPrebookings();
                })
                .subscribe();

            return () => {
                supabase.removeChannel(subscription);
            };
        }
    }, [activeTab]);

    const handleViewBill = async (bookingId) => {
        try {
            setViewLoadingId(bookingId);
            const data = await bookingService.getPrebookingBillDetails(bookingId);
            if (data) setSelectedBill(data);
        } catch (err) {
            console.error("RPC Error:", err);
            setToastConfig({ message: "Failed to load secure bill details.", type: "error" });
        } finally {
            setViewLoadingId(null);
        }
    };

    // Fetch Floors & Live Rooms Map via RPC
    useEffect(() => {
        setSelectedFloor('');
        setSelectedRoom('');
        if (selectedHostel) {
            const getHostelStructure = async () => {
                try {
                    const data = await hostelService.getHostelDetails(selectedHostel);

                    if (data && data.floors) {
                        setFloors(data.floors.map(f => ({ id: f.id, name: f.name })));

                        let allRooms = [];
                        data.floors.forEach(f => {
                            if (f.rooms) {
                                f.rooms.forEach(r => {
                                    allRooms.push({ ...r, floor_id: f.id });
                                });
                            }
                        });
                        setRooms(allRooms);
                    }
                } catch (err) {
                    console.error("Error fetching infrastructure:", err);
                }
            };
            getHostelStructure();
        } else {
            setFloors([]);
            setRooms([]);
        }
    }, [selectedHostel]);

    // Floor filter helper for Room Selection
    const filteredRooms = rooms.filter(r => r.floor_id === selectedFloor);

    const handleChange = (e) => {
        let { name, value } = e.target;

        // Strict input sanitization 
        if (name === 'prebookerMobile' || name === 'tenantMobile') {
            value = value.replace(/\D/g, '').slice(0, 10); // allow only digits, max 10
        } else if (name === 'prebookerName' || name === 'tenantName') {
            value = value.replace(/[^a-zA-Z\s]/g, ''); // allow only letters and spaces
        } else if (name === 'amount') {
            if (Number(value) < 0) value = '0';
        }

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation Layer
        if (!selectedHostel || !selectedFloor || !selectedRoom) {
            setToastConfig({ message: "Please select a specific hostel, floor, and room.", type: "error" });
            return;
        }
        if (formData.prebookerMobile.length !== 10) {
            setToastConfig({ message: "Pre-booker mobile number must be exactly 10 digits.", type: "error" });
            return;
        }
        if (formData.tenantMobile.length !== 10) {
            setToastConfig({ message: "Tenant mobile number must be exactly 10 digits.", type: "error" });
            return;
        }
        if (Number(formData.amount) <= 0) {
            setToastConfig({ message: "Pre-booking amount must be greater than 0.", type: "error" });
            return;
        }
        if (new Date(formData.shiftDate) < new Date(formData.visitDate)) {
            setToastConfig({ message: "Shift date cannot be earlier than the visit date.", type: "error" });
            return;
        }

        setIsSubmitting(true);
        try {
            // 1. FAST DUPLICACY CHECK VIA RPC (blocks if student has ANY active prebooking anywhere)
            const hasDuplicate = await bookingService.checkDuplicacy(formData.email, formData.tenantMobile);

            if (hasDuplicate) {
                setToastConfig({ message: "Duplicate booking prevented: This student already has an active pre-booking in process.", type: "error" });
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

            await bookingService.submitPrebooking(payload);

            setSubmitSuccess(true);
            setToastConfig({ message: "Pre-booking completely recorded successfully!", type: "success" });
            setFormData({
                prebookerName: '',
                prebookerMobile: '',
                email: '',
                tenantName: '',
                tenantMobile: '',
                visitDate: '',
                shiftDate: '',
                notes: '',
                amount: '',
                paymentType: 'upi',
                paymentReference: ''
            });
            setSelectedHostel('');

            setTimeout(() => setSubmitSuccess(false), 5000);

        } catch (error) {
            console.error("Error submitting prebooking:", error);
            setToastConfig({ message: "Error: " + error.message, type: "error" });
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        floors,
        rooms,
        selectedHostel, setSelectedHostel,
        selectedFloor, setSelectedFloor,
        selectedRoom, setSelectedRoom,
        formData, setFormData,
        isSubmitting,
        submitSuccess,
        toastConfig, setToastConfig,
        activeTab, setActiveTab,
        prebookingsList,
        loadingRecords,
        selectedBill, setSelectedBill,
        viewLoadingId, setViewLoadingId,
        filteredRooms,
        handleChange,
        handleSubmit,
        handleViewBill
    };
};
