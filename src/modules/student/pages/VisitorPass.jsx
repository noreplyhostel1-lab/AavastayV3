import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import {
    UserCheck, Calendar, Clock, CheckCircle2, XCircle, AlertCircle,
    ShieldAlert, Eye, CalendarDays, Trash2, Search,
    Phone, ClipboardList, QrCode, IdCard, Users,
    ShieldCheck, Send, Loader2
} from 'lucide-react';
import QRCode from 'qrcode';
import Toast from '../../../components/Toast';
import Pagination from '../../../components/Pagination';
import { supabase } from '@/services/supabase';

export default function VisitorPass() {
    const { tenantData: tenant, activeStay, isAssigned } = useOutletContext();

    // Form inputs state
    const [visitorName, setVisitorName] = useState('');
    const [visitorPhone, setVisitorPhone] = useState('');
    const [relation, setRelation] = useState('Friend');
    const [visitDate, setVisitDate] = useState('');
    const [checkInTime, setCheckInTime] = useState('');
    const [checkOutTime, setCheckOutTime] = useState('');
    const [docType, setDocType] = useState('Aadhaar Card');
    const [docNumber, setDocNumber] = useState('');
    const [purpose, setPurpose] = useState('');

    // List & UI State
    const [passes, setPasses] = useState([]);
    const [activeTab, setActiveTab] = useState('all'); // all, pending, approved, history
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedPass, setSelectedPass] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingText, setIsLoadingText] = useState(true);
    const [toastState, setToastState] = useState({ isOpen: false, message: '', type: 'success' });
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    const showToast = (message, type = 'success') => {
        setToastState({ isOpen: true, message, type });
    };

    const closeToast = () => setToastState(prev => ({ ...prev, isOpen: false }));

    // Load passes from Supabase
    // silent = true skips the loading spinner (background refreshes / realtime)
    const fetchPasses = async (silent = false) => {
        if (!tenant?.id) return;
        if (!silent) setIsLoadingText(true);
        try {
            // RLS automatically filters to auth.uid() passes
            const { data, error } = await supabase
                .from('visitor_passes')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Map table snake_case to frontend camelCase expectations
            const mappedData = (data || []).map(p => {
                let currentStatus = p.status;
                if (currentStatus === 'Pending' || currentStatus === 'Approved') {
                    const endDateTime = new Date(`${p.visit_date}T${p.check_out_time}`);
                    if (endDateTime < new Date()) {
                        currentStatus = 'Expired';
                    }
                }

                return {
                    id: p.pass_uid, // UI relies on id as the visible Pass UID
                    rawId: p.id,    // UUID for DB operations
                    visitorName: p.visitor_name,
                    visitorPhone: p.visitor_phone,
                    relation: p.relation,
                    visitDate: p.visit_date,
                    checkInTime: p.check_in_time.substring(0, 5),
                    checkOutTime: p.check_out_time.substring(0, 5),
                    docType: p.doc_type,
                    docNumber: p.doc_number,
                    purpose: p.purpose,
                    status: currentStatus,
                    verifyToken: p.verify_token,
                    createdAt: p.created_at,
                };
            });
            setPasses(mappedData);
        } catch (error) {
            console.error("Error fetching passes:", error);
            if (!silent) showToast('Failed to load visitor passes.', 'error');
        } finally {
            if (!silent) setIsLoadingText(false);
        }
    };

    useEffect(() => {
        fetchPasses();

        if (tenant?.id) {
            const channel = supabase.channel('visitor_passes_realtime_student')
                .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: 'visitor_passes'
                }, () => {
                    fetchPasses(true);
                }).subscribe();

            // Realtime fallback: silent background poll so data stays live
            // even if a realtime event is ever missed.
            const pollId = setInterval(() => {
                if (document.visibilityState === 'visible') fetchPasses(true);
            }, 30000);

            const handleVisibility = () => {
                if (document.visibilityState === 'visible') fetchPasses(true);
            };
            const handleFocus = () => fetchPasses(true);
            document.addEventListener('visibilitychange', handleVisibility);
            window.addEventListener('focus', handleFocus);

            return () => {
                supabase.removeChannel(channel);
                clearInterval(pollId);
                document.removeEventListener('visibilitychange', handleVisibility);
                window.removeEventListener('focus', handleFocus);
            };
        }
    }, [tenant]);

    // Handle Document Number input based on doc type
    const handleDocNumberChange = (e) => {
        let val = e.target.value;
        if (docType === 'Aadhaar Card') {
            val = val.replace(/\D/g, ''); // Numbers only
            if (val.length > 12) val = val.substring(0, 12);
        } else if (docType === 'PAN Card') {
            val = val.toUpperCase().replace(/[^A-Z0-9]/g, ''); // Alphanumeric uppercase
            if (val.length > 10) val = val.substring(0, 10);
        } else {
            val = val.toUpperCase(); // For DL and Voter ID
            if (val.length > 20) val = val.substring(0, 20);
        }
        setDocNumber(val);
    };

    // Form Submission connecting to backend RPC
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (!isAssigned) {
                showToast('You must have an active stay to apply for a visitor pass.', 'error');
                return;
            }

            // Strict Validations
            if (docType === 'Aadhaar Card') {
                if (docNumber.length !== 12) {
                    showToast('Aadhaar Card must be exactly 12 digits.', 'error');
                    return;
                }
            } else if (docType === 'PAN Card') {
                const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
                if (!panRegex.test(docNumber)) {
                    showToast('Invalid PAN outline. Format: ABCDE1234F', 'error');
                    return;
                }
            } else if (docNumber.trim().length < 5) {
                showToast(`Please enter a valid ${docType} number.`, 'error');
                return;
            }

            setIsSubmitting(true);

            // API Call: Using RPC to insert Visitor Pass
            const { data, error } = await supabase.rpc('rpc_submit_visitor_pass', {
                p_visitor_name: visitorName,
                p_visitor_phone: visitorPhone,
                p_relation: relation,
                p_doc_type: docType,
                p_doc_number: docNumber,
                p_visit_date: visitDate,
                p_check_in_time: checkInTime,
                p_check_out_time: checkOutTime,
                p_purpose: purpose
            });

            if (error) {
                // Formatting backend exception string
                if (error.message.includes('check-out time')) {
                    showToast('Invalid Timings: Check-out must be strictly after Check-in.', 'error');
                } else if (error.message.includes('exists for this visitor')) {
                    showToast('Spam Protection: Active pass already exists for this visitor today.', 'error');
                } else {
                    showToast(error.message, 'error');
                }
                setIsSubmitting(false);
                return;
            }

            showToast(`Visitor pass ${data?.pass_uid || ''} submitted successfully! Pending approval.`, 'success');

            // Reset Form fields
            setVisitorName('');
            setVisitorPhone('');
            setRelation('Friend');
            setVisitDate('');
            setCheckInTime('');
            setCheckOutTime('');
            setDocType('Aadhaar Card');
            setDocNumber('');
            setPurpose('');

            // Refetch data to sync
            setCurrentPage(1);
            await fetchPasses();

        } catch (err) {
            console.error('Submission processing error:', err);
            showToast('Unable to submit the pass. Try again.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete/Cancel a pending pass from Backend
    const handleDelete = async (passObj) => {
        try {
            const { error } = await supabase
                .from('visitor_passes')
                .delete()
                .eq('id', passObj.rawId)
                .eq('status', 'Pending'); // Extra safety measure

            if (error) throw error;

            showToast('Pass request cancelled successfully.', 'success');

            // Sync local array instead of refetching immediately
            setPasses(passes.filter(p => p.rawId !== passObj.rawId));

            if (selectedPass?.rawId === passObj.rawId) {
                setSelectedPass(null);
            }
        } catch (err) {
            console.error("Cancellation error:", err);
            showToast('Failed to cancel the pass.', 'error');
        }
    };

    // Filter passes based on tab & search query
    const filteredPasses = passes.filter((p) => {
        if (activeTab === 'pending' && p.status !== 'Pending') return false;
        if (activeTab === 'approved' && p.status !== 'Approved') return false;
        if (activeTab === 'history' && p.status !== 'Expired' && p.status !== 'Rejected') return false;

        if (searchQuery.trim() === '') return true;
        const term = searchQuery.toLowerCase();
        return (
            p.visitorName.toLowerCase().includes(term) ||
            p.id.toLowerCase().includes(term) ||
            p.relation.toLowerCase().includes(term)
        );
    });

    // Pagination
    const totalCount = filteredPasses.length;
    const totalPages = Math.ceil(totalCount / itemsPerPage);
    const paginatedPasses = filteredPasses.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // QR Code Component
    const VisitorQR = ({ payloadData }) => {
        const [qrUrl, setQrUrl] = useState('');
        useEffect(() => {
            QRCode.toDataURL(JSON.stringify(payloadData), {
                margin: 1,
                color: { dark: '#1e293b', light: '#ffffff' },
                width: 160
            }).then(url => setQrUrl(url)).catch(err => console.error(err));
        }, [payloadData]);

        return qrUrl ? (
            <img src={qrUrl} alt="Verify Pass QR" className="w-40 h-40 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm object-contain bg-white" />
        ) : (
            <div className="w-40 h-40 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl flex items-center justify-center">
                <QrCode className="text-slate-300 dark:text-slate-600" size={32} />
            </div>
        );
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'Approved': return { color: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10', border: 'border-emerald-200 dark:border-emerald-500/20', icon: CheckCircle2, accent: 'bg-emerald-500' };
            case 'Rejected': return { color: 'text-rose-700 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-500/10', border: 'border-rose-200 dark:border-rose-500/20', icon: XCircle, accent: 'bg-rose-500' };
            case 'Expired': return { color: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-slate-800', border: 'border-slate-200 dark:border-slate-700', icon: Clock, accent: 'bg-slate-400' };
            default: return { color: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/10', border: 'border-amber-200 dark:border-amber-500/20', icon: Clock, accent: 'bg-amber-400' }; // Pending
        }
    };

    // Dashboard Stats Data
    const totalPassesCount = passes.length;
    const pendingCount = passes.filter(p => p.status === 'Pending').length;
    const approvedCount = passes.filter(p => p.status === 'Approved').length;

    return (
        <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 pb-12">

            {/* Header section (Clean & Bright Redesign) */}
            <div>
                <h1 className="text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight">Visitor Pass</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium text-base">Request and manage visitor entries easily through the portal.</p>
            </div>

            {!isAssigned ? (
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center flex flex-col items-center max-w-2xl mx-auto shadow-sm">
                    <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 dark:text-slate-500 mb-4">
                        <ShieldAlert size={28} />
                    </div>
                    <h3 className="text-xl font-extrabold text-slate-800 dark:text-white mb-2">No Active Room Assignment</h3>
                    <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                        To request or manage visitor passes, you must have an active stay assigned to you. Once your administrator sets up your booking, you can generate visitor passes here.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">

                    {/* LEFT COLUMN - Request Form */}
                    <div className="lg:col-span-5">
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 p-6 md:p-8 shadow-sm flex flex-col gap-6"
                        >
                            <div className="flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                                <div className="bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 p-2.5 rounded-xl">
                                    <UserCheck size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">New Request</h2>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Fill details for a new visitor.</p>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                {/* Visitor Full Name */}
                                <div className="space-y-1.5">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">Visitor Name</label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            required
                                            placeholder="Enter full name"
                                            value={visitorName}
                                            onChange={(e) => setVisitorName(e.target.value)}
                                            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                        />
                                    </div>
                                </div>

                                {/* Relation & Visitor Mobile */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">Relation</label>
                                        <select
                                            value={relation}
                                            onChange={(e) => setRelation(e.target.value)}
                                            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="Friend">Friend</option>
                                            <option value="Parent">Parent</option>
                                            <option value="Sibling">Sibling</option>
                                            <option value="Relative">Relative</option>
                                            <option value="Delivery">Delivery / Services</option>
                                        </select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">Mobile Number</label>
                                        <div className="relative">
                                            <input
                                                type="tel"
                                                required
                                                maxLength="10"
                                                pattern="[0-9]{10}"
                                                placeholder="10 digit number"
                                                value={visitorPhone}
                                                onChange={(e) => {
                                                    let val = e.target.value.replace(/\D/g, '');
                                                    if (val.length > 10) val = val.substring(0, 10);
                                                    setVisitorPhone(val);
                                                }}
                                                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* ID Verification (Doc Type & Doc Number) */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">Document Type</label>
                                        <select
                                            value={docType}
                                            onChange={(e) => {
                                                setDocType(e.target.value);
                                                setDocNumber('');
                                            }}
                                            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="Aadhaar Card">Aadhaar Card</option>
                                            <option value="PAN Card">PAN Card</option>
                                            <option value="Driving License">Driving License</option>
                                            <option value="Voter ID">Voter ID</option>
                                        </select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">
                                            {docType === 'Aadhaar Card' ? 'Aadhaar (12 Digits)' :
                                                docType === 'PAN Card' ? 'PAN (Format)' : 'Document No'}
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                required
                                                placeholder={docType === 'Aadhaar Card' ? '12-Digits' : 'Enter doc code'}
                                                value={docNumber}
                                                onChange={handleDocNumberChange}
                                                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                            />
                                        </div>
                                        {/* Feedback tag */}
                                        {docType === 'Aadhaar Card' && (
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 ml-1 font-medium">Entered: {docNumber.length}/12 digits</p>
                                        )}
                                        {docType === 'PAN Card' && docNumber.length > 0 && (
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 ml-1 font-medium uppercase">{docNumber}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Visit Date */}
                                <div className="space-y-1.5">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">Visit Date</label>
                                    <div className="relative">
                                        <input
                                            type="date"
                                            required
                                            min={new Date().toISOString().split('T')[0]}
                                            value={visitDate}
                                            onChange={(e) => setVisitDate(e.target.value)}
                                            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 pl-10 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                        />
                                        <Calendar size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>

                                {/* Check-In & Check-Out Time */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">Expected Check-in</label>
                                        <div className="relative">
                                            <input
                                                type="time"
                                                required
                                                value={checkInTime}
                                                onChange={(e) => setCheckInTime(e.target.value)}
                                                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 pl-10 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                            />
                                            <Clock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">Expected Check-out</label>
                                        <div className="relative">
                                            <input
                                                type="time"
                                                required
                                                value={checkOutTime}
                                                onChange={(e) => setCheckOutTime(e.target.value)}
                                                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 pl-10 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                            />
                                            <Clock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                        </div>
                                    </div>
                                </div>

                                {/* Purpose of Visit */}
                                <div className="space-y-1.5 pt-1">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">Purpose of Visit</label>
                                    <textarea
                                        required
                                        rows={2}
                                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                        placeholder="Brief reason for the visit..."
                                        value={purpose}
                                        onChange={(e) => setPurpose(e.target.value)}
                                    />
                                </div>

                                <div className="pt-2">
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="bg-orange-600 hover:bg-orange-700 disabled:opacity-75 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-xl shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] w-full flex items-center justify-center gap-2"
                                    >
                                        {isSubmitting ? (
                                            <span className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin"></span>
                                        ) : (
                                            <Send size={18} />
                                        )}
                                        {isSubmitting ? "Submitting..." : "Submit Pass"}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>

                    {/* RIGHT COLUMN - Stats & History */}
                    <div className="lg:col-span-7 flex flex-col gap-6">

                        {/* List Section */}
                        <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex-1 flex flex-col min-h-[500px]">
                            {/* Tab Filters (Horizontally scrollable on small screens) */}
                            <div className="mb-6 overflow-x-auto custom-scrollbar pb-2 -mx-2 px-2 sm:mx-0 sm:px-0">
                                <div className="flex w-max space-x-2 bg-slate-50 dark:bg-slate-800/50 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                                    {['all', 'pending', 'approved', 'history'].map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => {
                                                setActiveTab(tab);
                                                setCurrentPage(1);
                                            }}
                                            className={`px-5 py-2 rounded-lg text-sm font-bold capitalize transition-all select-none whitespace-nowrap shrink-0 ${activeTab === tab
                                                ? 'bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 shadow-sm border border-slate-200/60 dark:border-slate-700'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                                }`}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Pass cards list */}
                            <div className="flex-1 flex flex-col gap-4 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
                                {paginatedPasses.length === 0 ? (
                                    <div className="py-16 text-center opacity-60 flex flex-col items-center justify-center">
                                        <ClipboardList size={40} className="mb-3 text-slate-300 dark:text-slate-600" strokeWidth={1.5} />
                                        <p className="text-sm font-bold text-slate-400 dark:text-slate-500">No visitor records found.</p>
                                    </div>
                                ) : (
                                    <AnimatePresence mode="popLayout">
                                        {paginatedPasses.map((p) => {
                                            const statusConfig = getStatusStyle(p.status);
                                            const StatusIcon = statusConfig.icon;

                                            return (
                                                <motion.div
                                                    key={p.id}
                                                    layoutId={`pass-card-${p.id}`}
                                                    initial={{ opacity: 0, y: 5 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, scale: 0.98 }}
                                                    className="p-4 sm:p-5 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md rounded-[1.5rem] bg-white dark:bg-slate-800/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 relative shadow-sm group"
                                                >
                                                    {/* Primary Info */}
                                                    <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full min-w-0">
                                                        <div className="flex justify-between items-start w-full sm:w-auto sm:min-w-[220px]">
                                                            <div className="flex flex-col min-w-0">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <span className="bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 px-1.5 py-0.5 rounded-md border border-orange-100 dark:border-orange-500/20 text-[10px] font-bold uppercase tracking-wider shrink-0">{p.id}</span>
                                                                    <div className={`flex px-2 py-0.5 items-center gap-1 rounded-md text-[9px] font-bold uppercase tracking-wider ${statusConfig.bg} ${statusConfig.color} border ${statusConfig.border} shrink-0`}>
                                                                        <StatusIcon size={10} strokeWidth={2.5} />
                                                                        <span>{p.status}</span>
                                                                    </div>
                                                                </div>
                                                                <h3 className="font-extrabold text-slate-900 dark:text-white text-lg group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors truncate mt-0.5">
                                                                    {p.visitorName}
                                                                </h3>
                                                                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase mt-1 truncate">
                                                                    <span>{p.relation}</span>
                                                                    <span className="mx-0.5 text-slate-300 dark:text-slate-600">•</span>
                                                                    <Phone size={12} className="shrink-0" /> <span className="truncate">{p.visitorPhone}</span>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Date & Timings */}
                                                        <div className="flex flex-row items-center gap-4 sm:gap-6 bg-slate-50 dark:bg-slate-800/60 sm:bg-transparent sm:dark:bg-transparent p-3 sm:p-0 rounded-xl border border-slate-100 dark:border-slate-700 sm:border-0 grow max-w-md">
                                                            <div className="flex-1 min-w-0">
                                                                <span className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider flex items-center gap-1 mb-0.5"><CalendarDays size={12} className="text-orange-400" /> Date</span>
                                                                <p className="font-bold text-slate-900 dark:text-white text-sm truncate">
                                                                    {new Date(p.visitDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                </p>
                                                            </div>
                                                            <div className="w-px h-8 bg-slate-200 dark:bg-slate-700 hidden sm:block shrink-0"></div>
                                                            <div className="flex-[1.2] min-w-0 border-l border-slate-200 dark:border-slate-700 sm:border-none pl-4 sm:pl-0">
                                                                <span className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider flex items-center gap-1 mb-0.5"><Clock size={12} className="text-orange-400" /> Timings</span>
                                                                <p className="font-bold text-slate-900 dark:text-white text-sm truncate">
                                                                    {p.checkInTime.substring(0, 5)} - {p.checkOutTime ? p.checkOutTime.substring(0, 5) : 'Out'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Actions */}
                                                    <div className="flex items-center justify-end gap-2 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-800 shrink-0">
                                                        <button
                                                            onClick={() => setSelectedPass(p)}
                                                            className="flex-1 sm:flex-none text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 py-2.5 px-4 rounded-xl text-sm font-bold shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center gap-1.5 transition-all focus:ring-2 focus:ring-slate-200 dark:focus:ring-slate-700 outline-none hover:border-slate-300 dark:hover:border-slate-600"
                                                        >
                                                            <Eye size={16} className="text-slate-500 dark:text-slate-400" /> View Details
                                                        </button>

                                                        {p.status === 'Pending' && (
                                                            <button
                                                                onClick={() => handleDelete(p)}
                                                                className="text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 p-2.5 rounded-xl border border-rose-100 dark:border-rose-500/20 transition-colors shrink-0 focus:ring-2 focus:ring-rose-200 dark:focus:ring-rose-800 outline-none"
                                                                title="Cancel Request"
                                                            >
                                                                <Trash2 size={18} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            );
                                        })}
                                    </AnimatePresence>
                                )}
                            </div>

                            {/* Pagination component */}
                            {totalPages > 1 && (
                                <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5">
                                    <Pagination
                                        currentPage={currentPage}
                                        totalPages={totalPages}
                                        onPageChange={setCurrentPage}
                                        itemsPerPage={itemsPerPage}
                                        totalItems={totalCount}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Custom Toast Notification Component Overlap */}
            <Toast
                isOpen={toastState.isOpen}
                message={toastState.message}
                type={toastState.type}
                onClose={closeToast}
            />
            {/* Modal Detail view */}
            {createPortal(
                <AnimatePresence>
                    {selectedPass && (
                        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
                                onClick={() => setSelectedPass(null)}
                            />

                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                                className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 w-full max-w-[95vw] sm:max-w-xl shadow-2xl relative z-10 flex flex-col max-h-[90vh] overflow-hidden"
                            >
                                {/* Header */}
                                <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                                    <div>
                                        <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-0.5">Visitor Pass</span>
                                        <h3 className="text-xl font-extrabold text-slate-900 dark:text-white leading-none">{selectedPass.id}</h3>
                                    </div>
                                    <button
                                        onClick={() => setSelectedPass(null)}
                                        className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
                                    >
                                        <XCircle size={22} />
                                    </button>
                                </div>

                                {/* Scrollable content inside the modal */}
                                <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar flex-1 space-y-5">

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="bg-slate-50/70 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.01)]">
                                            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1"><UserCheck size={12} /> Visitor</p>
                                            <p className="font-bold text-slate-900 dark:text-white text-lg">{selectedPass.visitorName}</p>
                                            <p className="font-semibold text-slate-600 dark:text-slate-300 text-sm mt-0.5 flex items-center gap-1.5"><Phone size={14} className="text-slate-400 dark:text-slate-500" /> {selectedPass.visitorPhone}</p>
                                            <span className="inline-block px-2 py-0.5 bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 text-[10px] font-black uppercase tracking-wider rounded-md mt-2">{selectedPass.relation}</span>
                                        </div>

                                        <div className="bg-blue-50/50 dark:bg-blue-500/10 p-4 rounded-2xl border border-blue-100/50 dark:border-blue-500/20 flex flex-col justify-center">
                                            <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1.5 flex items-center gap-1"><CalendarDays size={12} className="text-blue-500" /> Schedule</p>
                                            <p className="font-bold text-slate-900 dark:text-white text-sm">
                                                {new Date(selectedPass.visitDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                                            </p>
                                            <p className="text-xs font-bold text-blue-600 dark:text-blue-400 mt-0.5 flex items-center gap-1">
                                                <Clock size={12} /> {selectedPass.checkInTime} — {selectedPass.checkOutTime || 'Out'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-4 bg-orange-50/50 dark:bg-orange-500/10 p-4 rounded-2xl border border-orange-100/50 dark:border-orange-500/20 items-start sm:items-center justify-between">
                                        <div>
                                            <p className="text-[10px] font-bold text-orange-400 uppercase tracking-widest flex items-center gap-1 mb-0.5"><IdCard size={12} /> Document Type</p>
                                            <p className="font-bold text-orange-900 dark:text-orange-300 text-sm">{selectedPass.docType}</p>
                                        </div>
                                        <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-orange-100/60 dark:border-orange-500/30 pt-3 sm:pt-0 sm:pl-4 w-full sm:w-auto">
                                            <p className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-0.5">ID Value</p>
                                            <p className="font-black text-slate-800 dark:text-white text-base">{selectedPass.docNumber}</p>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/60 p-4 rounded-2xl">
                                        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Purpose</p>
                                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">{selectedPass.purpose}</p>
                                    </div>

                                    {/* Action/Status/QR Box without Token */}
                                    {selectedPass.status === 'Approved' ? (
                                        <div className="bg-white dark:bg-slate-900 border-2 border-emerald-50 dark:border-emerald-500/20 rounded-[1.5rem] p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-start justify-center sm:justify-start gap-4 sm:gap-5 shadow-sm relative overflow-hidden">
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-100 dark:bg-emerald-500/10 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                                            <div className="bg-white dark:bg-slate-800 p-1.5 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm shrink-0">
                                                <VisitorQR payloadData={{
                                                    pass_id: selectedPass.id,
                                                    visitor: selectedPass.visitorName,
                                                    phone: selectedPass.visitorPhone,
                                                    verify_token: selectedPass.verifyToken
                                                }} />
                                            </div>
                                            <div className="flex flex-col items-center sm:items-start justify-center flex-1 z-10 w-full sm:w-auto mt-1 sm:mt-0">
                                                <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider rounded-lg mb-2.5">
                                                    <CheckCircle2 size={14} /> Approved Pass
                                                </div>
                                                <p className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5 mb-1.5">
                                                    <QrCode size={16} className="text-emerald-600 dark:text-emerald-400" />
                                                    Pass Access QR
                                                </p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium text-center sm:text-left leading-tight">Show this QR code to the gate administration upon arrival.</p>
                                            </div>
                                        </div>
                                    ) : selectedPass.status === 'Pending' ? (
                                        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-[1.5rem] p-4 sm:p-5 flex items-start gap-3">
                                            <AlertCircle className="text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" size={20} />
                                            <div>
                                                <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300">Awaiting Admin Approval</h4>
                                                <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mt-1.5 leading-relaxed">
                                                    Your request is currently pending. The QR pass will be generated automatically once the administration approves it.
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-[1.5rem] p-4 sm:p-5 flex items-start gap-3">
                                            <ShieldAlert className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={20} />
                                            <div>
                                                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">Pass Inactive</h4>
                                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                                                    This pass is {selectedPass.status.toLowerCase()} and can no longer be used.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>,
                document.body
            )}

        </div>
    );
}
