import React, { useState, useEffect } from 'react';
import { Building, Layers, DoorClosed, User, Phone, CheckCircle2, UserPlus, CreditCard, Banknote, Loader2, Mail, Calendar, CalendarDays, FileText, Hash, Plus, List, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Toast from '../../admin/components/Toast';
import PrebookingBill from '../../../components/PrebookingBill';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { supabase } from '@/services/supabase';


export default function WardenPreBooking() {
    // 1. Context & State
    const { wardenData } = useWardenAuth();
    const { markModuleAsRead } = useNotifications();
    const hostels = wardenData?.hostels || [];

    // UI Layout states
    const [activeTab, setActiveTab] = useState('new'); // 'new' | 'records'

    // UI Form states
    const [floors, setFloors] = useState([]);
    const [rooms, setRooms] = useState([]);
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

    // Database Data states
    const [prebookingsList, setPrebookingsList] = useState([]);
    const [loadingRecords, setLoadingRecords] = useState(false);
    const [selectedBill, setSelectedBill] = useState(null);

    const fetchPrebookings = async () => {
        setLoadingRecords(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_get_pre_bookings');

            if (error) throw error;
            if (data && data.success) {
                setPrebookingsList(data.data || []);
            } else {
                throw new Error(data?.error || 'Failed to fetch prebookings');
            }
        } catch (error) {
            console.error("Error fetching records:", error.message);
        } finally {
            setLoadingRecords(false);
        }
    };

    // 2. Fetch records & Realtime listener
    useEffect(() => {
        if (activeTab === 'records') {
            fetchPrebookings();

            const subscription = supabase.channel('schema-db-changes')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'pre_bookings' }, (payload) => {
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
            const { data, error } = await supabase.rpc('get_prebooking_bill_details', {
                p_booking_id: bookingId
            });
            if (error) throw error;
            if (data) setSelectedBill(data);
        } catch (err) {
            console.error("RPC Error:", err);
            setToastConfig({ message: "Failed to load secure bill details.", type: "error" });
        }
    };

    // 3. Fetch Real Floors & Rooms via RPC
    useEffect(() => {
        setSelectedFloor('');
        setSelectedRoom('');
        if (selectedHostel) {
            const getHostelStructure = async () => {
                try {
                    const { data, error } = await supabase.rpc('rpc_get_hostel_details', { p_hostel_id: selectedHostel });
                    if (error) throw error;

                    if (data && data.floors) {
                        setFloors(data.floors.map(f => ({ id: f.id, name: f.name })));

                        // Flat map all rooms and attach floor_id for easy filtering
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

    // Floor filter helper
    const filteredRooms = rooms.filter(r => r.floor_id === selectedFloor);

    const handleChange = (e) => {
        let { name, value } = e.target;
        if (name === 'prebookerMobile' || name === 'tenantMobile') {
            value = value.replace(/\D/g, '').slice(0, 10);
        } else if (name === 'prebookerName' || name === 'tenantName') {
            value = value.replace(/[^a-zA-Z\s]/g, '');
        } else if (name === 'amount') {
            if (Number(value) < 0) value = '0';
        }
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // 4. Live Submit logic to Edge Function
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
            const { data: { session } } = await supabase.auth.getSession();

            // FAST DUPLICACY CHECK VIA RPC
            const { data: hasDuplicate, error: duplicateCheckError } = await supabase
                .rpc('check_prebooking_duplicacy', {
                    p_tenant_email: formData.email,
                    p_tenant_mobile: formData.tenantMobile
                });

            if (duplicateCheckError) throw duplicateCheckError;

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

            const response = await fetch(
                `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/handle-prebooking`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${session.access_token}`
                    },
                    body: JSON.stringify(payload)
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.error || 'Failed to create pre-booking');
            }

            setSubmitSuccess(true);
            setToastConfig({ message: "Pre-booking completely recorded successfully!", type: "success" });
            setFormData({
                prebookerName: '', prebookerMobile: '', email: '', tenantName: '', tenantMobile: '',
                visitDate: '', shiftDate: '', notes: '', amount: '', paymentType: 'upi', paymentReference: ''
            });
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
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] pb-24 md:pb-12 text-slate-800 dark:text-zinc-100 transition-colors duration-200">
            <main className="w-full">

                {/* Header Area */}
                <div className="relative bg-white dark:bg-[#121215] border-b border-slate-200 dark:border-[#27272a] w-full mb-8 overflow-hidden shadow-sm">
                    <div className="absolute top-0 right-0 w-[400px] h-64 bg-gradient-to-br from-orange-400/10 dark:from-orange-500/5 to-transparent rounded-bl-[150px] pointer-events-none" />

                    <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 pt-8 pb-10">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10 w-full">
                            <div>
                                <h1 className="text-3xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight leading-none mb-2">
                                    Pre-Booking Center
                                </h1>
                            </div>

                            <div className="grid grid-cols-2 gap-2 bg-slate-100/70 dark:bg-[#18181b] p-1.5 rounded-2xl w-full sm:w-fit border border-slate-200 dark:border-[#27272a]">
                                <button
                                    onClick={() => setActiveTab('new')}
                                    className={`flex flex-row items-center justify-center gap-2 px-2 py-2.5 rounded-xl font-bold transition-all duration-300 text-sm md:text-base ${activeTab === 'new' ? 'bg-white dark:bg-[#27272a] text-orange-600 dark:text-orange-400 shadow-sm border border-slate-200/50 dark:border-zinc-700' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-200/50 dark:hover:bg-zinc-800/50'}`}
                                >
                                    <Plus size={18} />
                                    <span>New Booking</span>
                                </button>
                                <button
                                    onClick={() => setActiveTab('records')}
                                    className={`flex flex-row items-center justify-center gap-2 px-2 py-2.5 rounded-xl font-bold transition-all duration-300 text-sm md:text-base ${activeTab === 'records' ? 'bg-white dark:bg-[#27272a] text-orange-600 dark:text-orange-400 shadow-sm border border-slate-200/50 dark:border-zinc-700' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-200/50 dark:hover:bg-zinc-800/50'}`}
                                >
                                    <List size={18} />
                                    <span>View Records</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Form / Records Body */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 relative z-10">
                    <div className="bg-white dark:bg-[#121215] rounded-[2rem] border-2 border-slate-100 dark:border-[#27272a] p-6 sm:p-10 shadow-sm relative min-h-[500px]">

                        {activeTab === 'new' ? (
                            <>
                                <AnimatePresence>
                                    {submitSuccess && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0 }}
                                            className="mb-8 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-100 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 px-5 py-4 rounded-2xl flex items-center gap-3 font-bold shadow-sm"
                                        >
                                            <CheckCircle2 size={22} className="text-emerald-500 dark:text-emerald-400" />
                                            Pre-booking recorded successfully!
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                <form onSubmit={handleSubmit} className="space-y-10">
                                    {/* 1. Property Details */}
                                    <div className="space-y-6">
                                        <h3 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-widest border-b-2 border-slate-100 dark:border-[#27272a] pb-3 flex items-center gap-2">
                                            <span className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">1</span>
                                            Property Details
                                        </h3>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Assigned Property <span className="text-red-500">*</span></label>
                                                <div className="relative group">
                                                    <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" size={18} />
                                                    <select
                                                        value={selectedHostel}
                                                        onChange={e => setSelectedHostel(e.target.value)}
                                                        required
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 appearance-none transition-all shadow-inner"
                                                    >
                                                        <option value="" disabled className="bg-white dark:bg-[#18181b] text-slate-400 dark:text-zinc-500">Select assigned property...</option>
                                                        {hostels.map(h => <option key={h.id} value={h.id} className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">{h.name}</option>)}
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Select Floor <span className="text-red-500">*</span></label>
                                                <div className="relative group">
                                                    <Layers className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" size={18} />
                                                    <select
                                                        value={selectedFloor}
                                                        onChange={e => setSelectedFloor(e.target.value)}
                                                        required
                                                        disabled={!selectedHostel}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 appearance-none disabled:opacity-50 transition-all shadow-inner"
                                                    >
                                                        <option value="" disabled className="bg-white dark:bg-[#18181b] text-slate-400 dark:text-zinc-500">Select active floor...</option>
                                                        {floors.map(f => <option key={f.id} value={f.id} className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">{f.name}</option>)}
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Select Room <span className="text-red-500">*</span></label>
                                                <div className="relative group">
                                                    <DoorClosed className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" size={18} />
                                                    <select
                                                        value={selectedRoom}
                                                        onChange={e => setSelectedRoom(e.target.value)}
                                                        required
                                                        disabled={!selectedFloor}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 appearance-none disabled:opacity-50 transition-all shadow-inner"
                                                    >
                                                        <option value="" disabled className="bg-white dark:bg-[#18181b] text-slate-400 dark:text-zinc-500">Select designated room...</option>
                                                        {filteredRooms.map(r => {
                                                            const roomTypeFormat = r.room_type === 'NON_AC' ? 'Non-AC' : r.room_type === 'AC' ? 'AC' : r.room_type;
                                                            const vacant = r.available_seats !== undefined ? r.available_seats : (r.capacity - (r.occupied_seats || 0));
                                                            const occupied = r.capacity - vacant;
                                                            const isFull = vacant <= 0;
                                                            return (
                                                                <option key={r.id} value={r.id} disabled={isFull} className={isFull ? "bg-white dark:bg-[#18181b] text-slate-400 dark:text-zinc-600 italic" : "bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100"}>
                                                                    Room {r.room_number} ({roomTypeFormat}) - {isFull ? 'FULLY OCCUPIED' : `${occupied}/${r.capacity} Booked`}
                                                                </option>
                                                            );
                                                        })}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 2. Customer Info */}
                                    <div className="space-y-6">
                                        <h3 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-widest border-b-2 border-slate-100 dark:border-[#27272a] pb-3 flex items-center gap-2">
                                            <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">2</span>
                                            Booking Details
                                        </h3>

                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Guarantor/Booker Name <span className="text-red-500">*</span></label>
                                                <div className="relative">
                                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="text"
                                                        name="prebookerName"
                                                        required
                                                        value={formData.prebookerName}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                                                        placeholder="e.g. Ramesh Singh"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Guarantor Mobile <span className="text-red-500">*</span></label>
                                                <div className="relative">
                                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="tel"
                                                        name="prebookerMobile"
                                                        required
                                                        maxLength={10}
                                                        value={formData.prebookerMobile}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                                                        placeholder="9999999999"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Tenant Real Name <span className="text-red-500">*</span></label>
                                                <div className="relative">
                                                    <UserPlus className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="text"
                                                        name="tenantName"
                                                        required
                                                        value={formData.tenantName}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                                                        placeholder="Person moving in"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Tenant Email <span className="text-red-500">*</span></label>
                                                <div className="relative">
                                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="email"
                                                        name="email"
                                                        required
                                                        value={formData.email}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                                                        placeholder="e.g. email@example.com"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Tenant Mobile <span className="text-red-500">*</span></label>
                                                <div className="relative">
                                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="tel"
                                                        name="tenantMobile"
                                                        required
                                                        maxLength={10}
                                                        value={formData.tenantMobile}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                                                        placeholder="Student phone number"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Visit Date <span className="text-red-500">*</span></label>
                                                <div className="relative">
                                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="date"
                                                        name="visitDate"
                                                        required
                                                        value={formData.visitDate}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 dark:[color-scheme:dark] font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Planned Move-in Date <span className="text-red-500">*</span></label>
                                                <div className="relative">
                                                    <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="date"
                                                        name="shiftDate"
                                                        required
                                                        value={formData.shiftDate}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 dark:[color-scheme:dark] font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3. Payment details */}
                                    <div className="space-y-6">
                                        <h3 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-widest border-b-2 border-slate-100 dark:border-[#27272a] pb-3 flex items-center gap-2">
                                            <span className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">3</span>
                                            Payment Processing
                                        </h3>

                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Secure Amount (₹) <span className="text-red-500">*</span></label>
                                                <div className="relative">
                                                    <Banknote className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="number"
                                                        name="amount"
                                                        required
                                                        min="1"
                                                        value={formData.amount}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all text-xl placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                                                        placeholder="e.g. 5000"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Payment Method <span className="text-red-500">*</span></label>
                                                <div className="relative group">
                                                    <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" size={18} />
                                                    <select
                                                        name="paymentType"
                                                        value={formData.paymentType}
                                                        onChange={handleChange}
                                                        required
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 appearance-none transition-all shadow-inner"
                                                    >
                                                        <option value="upi" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">UPI</option>
                                                        <option value="cash" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Cash</option>
                                                        <option value="bank_transfer" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Bank Transfer</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Reference / UTR ID</label>
                                                <div className="relative">
                                                    <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <input
                                                        type="text"
                                                        name="paymentReference"
                                                        value={formData.paymentReference}
                                                        onChange={handleChange}
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-medium focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all font-mono text-sm placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                                                        placeholder="e.g. UTR123456789"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2 lg:col-span-3">
                                                <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest ml-1">Additional Notes (Optional)</label>
                                                <div className="relative">
                                                    <FileText className="absolute left-4 top-3.5 text-slate-400 dark:text-zinc-500" size={18} />
                                                    <textarea
                                                        name="notes"
                                                        value={formData.notes}
                                                        onChange={handleChange}
                                                        rows="3"
                                                        className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-zinc-100 font-medium focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all resize-none shadow-inner placeholder:text-slate-400 dark:placeholder:text-zinc-600"
                                                        placeholder="Any special requests or remarks..."
                                                    ></textarea>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-8 border-t-2 border-slate-100 dark:border-[#27272a] flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="bg-orange-600 hover:bg-orange-700 text-white font-black py-4 px-10 rounded-2xl shadow-lg shadow-orange-600/20 transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center min-w-[250px] text-lg uppercase tracking-wide"
                                        >
                                            {isSubmitting ? (
                                                <><Loader2 className="w-3 h-3 animate-spin mr-2" /> Processing...</>
                                            ) : (
                                                "Submit"
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </>
                        ) : (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between border-b-2 border-slate-100 dark:border-[#27272a] pb-4">
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                                        <div className="w-2 h-6 bg-orange-500 rounded-full"></div>
                                        Booking History
                                    </h3>
                                </div>

                                {loadingRecords ? (
                                    <div className="flex justify-center p-12">
                                        <Loader2 size={40} className="animate-spin text-orange-600" />
                                    </div>
                                ) : prebookingsList.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center p-16 text-slate-400 dark:text-zinc-400 bg-slate-50 dark:bg-[#18181b]/50 rounded-3xl border-2 border-slate-100 dark:border-[#27272a] border-dashed">
                                        <FileText size={56} className="mb-4 text-slate-300 dark:text-zinc-600" />
                                        <p className="text-xl font-bold text-slate-600 dark:text-zinc-300">No Pre-bookings initiated</p>
                                        <p className="text-sm mt-1 text-slate-500 dark:text-zinc-400">Records will appear here once bookings are created.</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="border-b-2 border-slate-100 dark:border-[#27272a] text-slate-500 dark:text-zinc-400 text-xs uppercase tracking-widest">
                                                    <th className="pb-4 font-black px-4">Ref ID</th>
                                                    <th className="pb-4 font-black px-4">Visitor/Tenant</th>
                                                    <th className="pb-4 font-black px-4">Placement</th>
                                                    <th className="pb-4 font-black px-4">Expected Move-in</th>
                                                    <th className="pb-4 font-black px-4">Deposit</th>
                                                    <th className="pb-4 font-black px-4 text-right">Status</th>
                                                    <th className="pb-4 font-black px-4 text-center">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {prebookingsList.map((record) => (
                                                    <tr key={record.id} className="border-b border-slate-100/70 dark:border-[#27272a] hover:bg-orange-50/30 dark:hover:bg-orange-950/10 transition-colors">
                                                        <td className="py-4 px-4">
                                                            <span className="font-bold text-slate-900 dark:text-zinc-100 font-mono text-sm">{record.reference_id || '–'}</span>
                                                            <div className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium mt-1 mb-1">{new Date(record.created_at).toLocaleDateString()}</div>
                                                            <div className="text-[10px] text-orange-600 dark:text-orange-400 font-bold bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900/50 px-2 py-0.5 rounded-full inline-block truncate max-w-[120px]" title={record.created_by_name || 'Admin'}>
                                                                By: {record.created_by_name || 'Admin'}
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-4">
                                                            <div className="font-bold text-slate-800 dark:text-zinc-100">{record.tenant_name}</div>
                                                            <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 mt-0.5">{record.tenant_mobile}</div>
                                                        </td>
                                                        <td className="py-4 px-4">
                                                            <div className="font-bold text-slate-700 dark:text-zinc-200">{record.hostels?.name}</div>
                                                            <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 mt-0.5">
                                                                {record.rooms?.room_number ? `Room ${record.rooms.room_number}` : ''}
                                                                {record.floors?.name ? ` • ${record.floors.name}` : ''}
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-4">
                                                            <div className="text-sm font-bold text-slate-700 dark:text-zinc-200">{record.shift_date}</div>
                                                        </td>
                                                        <td className="py-4 px-4">
                                                            <div className="font-black text-slate-900 dark:text-zinc-100">₹{record.amount}</div>
                                                            <div className="text-[10px] font-black tracking-widest text-slate-400 dark:text-zinc-500 mt-0.5 uppercase">{record.payment_method}</div>
                                                        </td>
                                                        <td className="py-4 px-4 text-right">
                                                            <span className={`inline-flex px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-wider font-black shadow-inner ${record.status === 'Prebooked'
                                                                ? 'bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-900/50'
                                                                : record.status === 'Shifted'
                                                                    ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                                                                    : 'bg-red-100 dark:bg-rose-950/40 text-red-700 dark:text-rose-300 border border-red-200 dark:border-rose-900/50'
                                                                }`}>
                                                                {record.status}
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-4 text-center">
                                                            <button
                                                                onClick={() => handleViewBill(record.id)}
                                                                className="text-orange-600 dark:text-orange-400 hover:text-white dark:hover:text-white hover:bg-orange-600 dark:hover:bg-orange-600 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50 py-1.5 px-3 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-sm"
                                                            >
                                                                <Eye size={14} />
                                                                Bill
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* Simulated Bill Modal */}
            <PrebookingBill
                isOpen={!!selectedBill}
                onClose={() => setSelectedBill(null)}
                data={selectedBill}
            />

            <Toast
                message={toastConfig.message}
                type={toastConfig.type}
                onClose={() => setToastConfig({ message: '', type: 'success' })}
            />
        </div>
    );
}


