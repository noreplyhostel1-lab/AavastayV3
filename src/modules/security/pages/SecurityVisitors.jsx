import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserCheck, Plus, Search, Filter, Clock, CheckCircle2, XCircle, LogOut, ArrowRightLeft, Shield, Building2, User, Phone, Car, FileText, Loader2, RefreshCw, X, AlertTriangle } from 'lucide-react';
import SecuritySidebar from '../components/SecuritySidebar';
import SecurityNavbar from '../components/SecurityNavbar';
import SecurityBottomNav from '../components/SecurityBottomNav';
import { useSecurityAuth } from '../../../context/SecurityAuthContext';
import { useSecurityVisitors } from '../hooks/useSecurityVisitors';
import { supabase } from '@/services/supabase';

export default function SecurityVisitors() {
    const { securityData } = useSecurityAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Filter & Tab states
    const [viewMode, setViewMode] = useState('active'); // 'active' | 'history'
    const [activeTab, setActiveTab] = useState('all'); // 'all' | 'student' | 'walkin' | 'expired'
    const [updatingId, setUpdatingId] = useState(null);

    // Custom Hook for Visitors Data
    const {
        hostelsList,
        selectedHostel: selectedHostelId,
        setSelectedHostel: setSelectedHostelId,
        visitorPasses,
        loading,
        searchQuery,
        setSearchQuery,
        fetchVisitors
    } = useSecurityVisitors(securityData, viewMode);

    // Modal state for Walk-In Visitor
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [submittingModal, setSubmittingModal] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // Walk-in form state
    const [form, setForm] = useState({
        hostelId: selectedHostelId || '',
        visitorName: '',
        visitorPhone: '',
        tenantName: '',
        roomNumber: '',
        purpose: 'Personal Visit',
        vehicleNumber: ''
    });

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
    };

    // Handle Check-In / Check-Out Actions
    const handleUpdateStatus = async (passType, recordId, newStatus) => {
        setUpdatingId(recordId);
        try {
            const { data, error } = await supabase.rpc('rpc_security_update_visitor_status', {
                p_pass_type: passType,
                p_record_id: recordId,
                p_new_status: newStatus
            });

            if (error) throw error;

            if (data?.success) {
                showToast(`Visitor status updated to ${newStatus}!`, "success");
                fetchVisitors();
            } else {
                showToast(data?.error || "Failed to update status", "error");
            }
        } catch (err) {
            console.error("Error updating status:", err);
            showToast(err.message || "Failed to update visitor status.", "error");
        } finally {
            setUpdatingId(null);
        }
    };

    // Handle Create Walk-In Visitor Form Submission
    const handleCreateWalkin = async (e) => {
        e.preventDefault();
        const targetHostel = form.hostelId || selectedHostelId || hostelsList[0]?.hostel_id || hostelsList[0]?.id;

        if (!targetHostel) {
            showToast("No active hostel duty assigned to your profile. Please contact Admin.", "error");
            return;
        }

        if (!form.visitorName.trim() || !form.visitorPhone.trim()) {
            showToast("Visitor name and phone number are required.", "error");
            return;
        }

        const cleanPhone = form.visitorPhone.replace(/\D/g, '');
        if (cleanPhone.length !== 10) {
            showToast("Please enter a valid 10-digit mobile number.", "error");
            return;
        }

        setSubmittingModal(true);
        try {
            const { data, error } = await supabase.rpc('rpc_security_create_walkin_visitor', {
                p_hostel_id: targetHostel,
                p_visitor_name: form.visitorName.trim(),
                p_visitor_phone: cleanPhone,
                p_tenant_name: form.tenantName.trim() || null,
                p_room_number: form.roomNumber.trim() || null,
                p_purpose: form.purpose,
                p_vehicle_number: form.vehicleNumber.trim() || null
            });

            if (error) throw error;

            if (data?.success) {
                showToast("Walk-in visitor entry logged successfully!", "success");
                setIsModalOpen(false);
                setForm({
                    hostelId: targetHostel,
                    visitorName: '',
                    visitorPhone: '',
                    tenantName: '',
                    roomNumber: '',
                    purpose: 'Personal Visit',
                    vehicleNumber: ''
                });
                fetchVisitors();
            } else {
                showToast(data?.error || "Failed to create visitor entry", "error");
            }
        } catch (err) {
            console.error("Error creating walkin:", err);
            showToast(err.message || "Failed to log visitor.", "error");
        } finally {
            setSubmittingModal(false);
        }
    };

    // Filter combined records by active tab & search query
    const combinedRecords = visitorPasses.filter(rec => {
        if (activeTab === 'student' && rec.pass_type !== 'student_requested') return false;
        if (activeTab === 'walkin' && rec.pass_type !== 'security_walkin') return false;
        if (activeTab === 'expired' && rec.status !== 'Expired') return false;

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const matchName = rec.visitor_name?.toLowerCase().includes(q);
            const matchPhone = rec.visitor_phone?.toLowerCase().includes(q);
            const matchRoom = rec.room_number?.toLowerCase().includes(q);
            const matchTenant = rec.tenant_name?.toLowerCase().includes(q);
            return matchName || matchPhone || matchRoom || matchTenant;
        }
        return true;
    });

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 font-body selection:bg-orange-100 selection:text-orange-600 flex transition-colors duration-200">
            {/* Toast Notification */}
            <AnimatePresence>
                {toast.show && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className={`fixed top-5 right-5 z-[100000] px-5 py-3 rounded-2xl shadow-xl font-extrabold text-sm flex items-center gap-2 border ${
                            toast.type === 'error' 
                                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300' 
                                : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                        }`}
                    >
                        {toast.type === 'error' ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
                        {toast.message}
                    </motion.div>
                )}
            </AnimatePresence>

            <SecuritySidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="flex-1 flex flex-col min-w-0 lg:pl-56">
                <SecurityNavbar setSidebarOpen={setSidebarOpen} />

                <main className="flex-1 overflow-y-auto pt-20 pb-32 lg:pb-12 px-4 sm:px-8">
                    <div className="max-w-7xl mx-auto space-y-6">

                        {/* Page Title Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight">
                                    Visitor & Gate  Passes 
                                </h1>
                            </div>

                            <button
                                onClick={() => setIsModalOpen(true)}
                                className="px-5 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-orange-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0"
                            >
                                <Plus size={18} /> Add New
                            </button>
                        </div>

                        {/* Control Bar: View Mode Toggles & Search */}
                        <div className="bg-white dark:bg-[#121215] rounded-3xl p-4 sm:p-5 border-2 border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                            {/* Active vs History Toggle */}
                            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#18181b] p-1.5 rounded-2xl w-full md:w-auto">
                                <button
                                    onClick={() => setViewMode('active')}
                                    className={`flex-1 md:flex-none px-4 sm:px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all cursor-pointer ${
                                        viewMode === 'active' 
                                            ? 'bg-white dark:bg-[#09090b] text-orange-600 dark:text-orange-400 shadow-sm' 
                                            : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    Active  ({visitorPasses.length})
                                </button>
                                <button
                                    onClick={() => setViewMode('history')}
                                    className={`flex-1 md:flex-none px-4 sm:px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all cursor-pointer ${
                                        viewMode === 'history' 
                                            ? 'bg-white dark:bg-[#09090b] text-orange-600 dark:text-orange-400 shadow-sm' 
                                            : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    History
                                </button>
                            </div>

                            {/* Subtab Filter */}
                            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                                <button
                                    onClick={() => setActiveTab('all')}
                                    className={`px-3 py-2 rounded-xl text-xs font-bold text-center transition-colors cursor-pointer ${
                                        activeTab === 'all' ? 'bg-slate-900 dark:bg-zinc-800 text-white' : 'bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                                    }`}
                                >
                                    All Logs
                                </button>
                                <button
                                    onClick={() => setActiveTab('student')}
                                    className={`px-3 py-2 rounded-xl text-xs font-bold text-center transition-colors cursor-pointer ${
                                        activeTab === 'student' ? 'bg-slate-900 dark:bg-zinc-800 text-white' : 'bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                                    }`}
                                >
                                    Student Applied
                                </button>
                                <button
                                    onClick={() => setActiveTab('walkin')}
                                    className={`px-3 py-2 rounded-xl text-xs font-bold text-center transition-colors cursor-pointer ${
                                        activeTab === 'walkin' ? 'bg-slate-900 dark:bg-zinc-800 text-white' : 'bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                                    }`}
                                >
                                    Security Walk-Ins
                                </button>
                                <button
                                    onClick={() => setActiveTab('expired')}
                                    className={`px-3 py-2 rounded-xl text-xs font-bold text-center transition-colors cursor-pointer ${
                                        activeTab === 'expired' ? 'bg-rose-600 text-white' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60'
                                    }`}
                                >
                                    Expired Passes
                                </button>
                            </div>

                            {/* Search Input */}
                            <div className="relative w-full md:w-64">
                                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder="Search name, phone, room..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-orange-500"
                                />
                            </div>
                        </div>

                        {/* Records Cards List */}
                        {loading ? (
                            <div className="py-16 text-center">
                                <Loader2 size={32} className="animate-spin text-orange-600 dark:text-orange-400 mx-auto mb-2" />
                                <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">Loading visitor logs...</p>
                            </div>
                        ) : combinedRecords.length === 0 ? (
                            <div className="bg-white dark:bg-[#121215] rounded-3xl p-12 border-2 border-slate-200 dark:border-[#27272a] text-center space-y-3">
                                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-[#18181b] text-slate-400 dark:text-zinc-500 flex items-center justify-center mx-auto">
                                    <UserCheck size={28} />
                                </div>
                                <h3 className="text-lg font-black text-slate-800 dark:text-zinc-200">No Visitor Records Found</h3>
                                <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
                                    {viewMode === 'active' 
                                        ? "There are currently no active or checked-in visitors for your hostel." 
                                        : "No historical exit records found."}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {combinedRecords.map((rec) => {
                                    const isStudentReq = rec.pass_type === 'student_requested';
                                    const isCheckedIn = rec.status === 'Checked-In';
                                    const isExpired = rec.status === 'Expired';

                                    return (
                                        <div
                                            key={`${rec.pass_type}_${rec.id}`}
                                            className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl p-4 sm:p-5 border-2 border-slate-200 dark:border-[#27272a] hover:border-slate-300 dark:hover:border-zinc-700 shadow-sm transition-all flex flex-col justify-between space-y-4 relative overflow-hidden"
                                        >
                                            {isExpired && (
                                                <div className="absolute top-0 right-0 left-0 bg-rose-500 text-white text-[10px] font-black uppercase text-center py-0.5 tracking-wider">
                                                    Pass Expired
                                                </div>
                                            )}

                                            <div className={`space-y-3 ${isExpired ? 'pt-2' : ''}`}>
                                                {/* Header Badges */}
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                                                        isStudentReq
                                                            ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-900/50'
                                                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/50'
                                                    }`}>
                                                        {isStudentReq ? 'Student Applied' : 'Walk-In Gate Log'}
                                                    </span>

                                                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                                                        isCheckedIn
                                                            ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                                                            : isExpired
                                                            ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50'
                                                            : rec.status === 'Checked-Out'
                                                            ? 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                                                            : 'bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300'
                                                    }`}>
                                                        {rec.status}
                                                    </span>
                                                </div>

                                                {/* Visitor Details */}
                                                <div>
                                                    <h3 className="text-base font-black text-slate-900 dark:text-zinc-100 tracking-tight">
                                                        {rec.visitor_name}
                                                    </h3>
                                                    <p className="text-xs font-mono font-bold text-slate-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
                                                        <Phone size={12} className="text-slate-400 dark:text-zinc-500" /> {rec.visitor_phone}
                                                    </p>
                                                </div>

                                                {/* Meta Information */}
                                                <div className="p-3 bg-slate-50 dark:bg-[#18181b] rounded-xl space-y-1.5 text-xs text-slate-600 dark:text-zinc-300 font-semibold border border-slate-100 dark:border-[#27272a]">
                                                    {rec.tenant_name && (
                                                        <div className="flex justify-between">
                                                            <span className="text-slate-400 dark:text-zinc-500">Meeting Student:</span>
                                                            <span className="text-slate-900 dark:text-zinc-100 font-bold">{rec.tenant_name}</span>
                                                        </div>
                                                    )}
                                                    {rec.room_number && (
                                                        <div className="flex justify-between">
                                                            <span className="text-slate-400 dark:text-zinc-500">Room:</span>
                                                            <span className="text-slate-900 dark:text-zinc-100 font-bold">{rec.room_number}</span>
                                                        </div>
                                                    )}
                                                    <div className="flex justify-between">
                                                        <span className="text-slate-400 dark:text-zinc-500">Purpose:</span>
                                                        <span className="text-slate-900 dark:text-zinc-100 font-bold">{rec.purpose}</span>
                                                    </div>
                                                    {rec.visit_date && (
                                                        <div className="flex justify-between">
                                                            <span className="text-slate-400 dark:text-zinc-500">Visit Date:</span>
                                                            <span className="text-slate-900 dark:text-zinc-100 font-bold">{rec.visit_date}</span>
                                                        </div>
                                                    )}
                                                    {rec.vehicle_number && (
                                                        <div className="flex justify-between">
                                                            <span className="text-slate-400 dark:text-zinc-500">Vehicle No:</span>
                                                            <span className="text-slate-900 dark:text-zinc-100 font-mono font-bold">{rec.vehicle_number}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Action Buttons Footer */}
                                            <div className="pt-3 border-t border-slate-100 dark:border-[#27272a] flex items-center justify-between gap-2">
                                                <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500">
                                                    {new Date(rec.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                                </span>

                                                <div className="flex items-center gap-2">
                                                    {/* Check-In Button for Student Requested Passes */}
                                                    {isStudentReq && (rec.status === 'Approved' || rec.status === 'Pending') && (
                                                        <button
                                                            onClick={() => handleUpdateStatus('student_requested', rec.id, 'Checked-In')}
                                                            disabled={updatingId === rec.id}
                                                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1"
                                                        >
                                                            {updatingId === rec.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={13} />}
                                                            Check In
                                                        </button>
                                                    )}

                                                    {/* Allow Check-In even if Expired with Security Override */}
                                                    {isStudentReq && isExpired && (
                                                        <button
                                                            onClick={() => handleUpdateStatus('student_requested', rec.id, 'Checked-In')}
                                                            disabled={updatingId === rec.id}
                                                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1"
                                                        >
                                                            {updatingId === rec.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={13} />}
                                                            Force Check-In
                                                        </button>
                                                    )}

                                                    {/* Check-Out Button for Checked-In Visitors */}
                                                    {isCheckedIn && (
                                                        <button
                                                            onClick={() => handleUpdateStatus(rec.pass_type, rec.id, 'Checked-Out')}
                                                            disabled={updatingId === rec.id}
                                                            className="px-3 py-1.5 bg-slate-900 dark:bg-zinc-800 hover:bg-black dark:hover:bg-zinc-700 text-white rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1"
                                                        >
                                                            {updatingId === rec.id ? <Loader2 size={12} className="animate-spin" /> : <LogOut size={13} />}
                                                            Mark Exit
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Modal: Log New Walk-In Visitor */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsModalOpen(false)}
                            className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm"
                        />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-lg bg-white dark:bg-[#121215] border-2 border-slate-200 dark:border-[#27272a] rounded-3xl shadow-2xl p-6 sm:p-8 overflow-hidden z-10 space-y-6 max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-4">
                                <div>
                                    <h2 className="text-xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
                                        <Plus size={20} className="text-orange-600 dark:text-orange-400" /> Log Walk-In Visitor
                                    </h2>
                                    <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-0.5">
                                        Direct gate registration for unannounced visitors
                                    </p>
                                </div>
                                <button
                                    onClick={() => setIsModalOpen(false)}
                                    className="p-2 text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-200 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={handleCreateWalkin} className="space-y-4">

                                {/* Hostel Selector */}
                                <div>
                                    <label className="block text-xs font-extrabold text-slate-700 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                                        Assigned Property / Hostel *
                                    </label>
                                    {hostelsList.length > 0 ? (
                                        <select
                                            value={form.hostelId}
                                            onChange={(e) => setForm({ ...form, hostelId: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600"
                                        >
                                            {hostelsList.map(h => (
                                                <option key={h.hostel_id || h.id} value={h.hostel_id || h.id}>
                                                    {h.hostel_name || h.name}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                                            <AlertTriangle size={16} />
                                            No active hostel assigned to your account.
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-extrabold text-slate-700 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                                        Visitor Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Rajesh Kumar"
                                        value={form.visitorName}
                                        onChange={(e) => setForm({ ...form, visitorName: e.target.value })}
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-extrabold text-slate-700 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                                        10-Digit Mobile Number *
                                    </label>
                                    <input
                                        type="tel"
                                        required
                                        maxLength={10}
                                        placeholder="e.g. 9876543210"
                                        value={form.visitorPhone}
                                        onChange={(e) => setForm({ ...form, visitorPhone: e.target.value.replace(/\D/g, '') })}
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold font-mono text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-extrabold text-slate-700 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                                            Student Name
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Siddharth"
                                            value={form.tenantName}
                                            onChange={(e) => setForm({ ...form, tenantName: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-extrabold text-slate-700 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                                            Room Number
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. 101"
                                            value={form.roomNumber}
                                            onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-extrabold text-slate-700 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                                            Purpose of Visit
                                        </label>
                                        <select
                                            value={form.purpose}
                                            onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600"
                                        >
                                            <option value="Personal Visit">Personal Visit</option>
                                            <option value="Parents / Family">Parents / Family</option>
                                            <option value="Delivery / Courier">Delivery / Courier</option>
                                            <option value="Maintenance / Repair">Maintenance / Repair</option>
                                            <option value="Official / Enquiry">Official / Enquiry</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-extrabold text-slate-700 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                                            Vehicle No (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. MP09AB1234"
                                            value={form.vehicleNumber}
                                            onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
                                            className="w-full px-4 py-3 bg-slate-50 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-xl text-xs font-bold font-mono uppercase text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-orange-600"
                                        />
                                    </div>
                                </div>

                                <div className="pt-4 flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="flex-1 py-3 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submittingModal || hostelsList.length === 0}
                                        className="flex-1 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-orange-600/25 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                                    >
                                        {submittingModal ? <Loader2 size={16} className="animate-spin" /> : 'Log Entry'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            {/* Mobile Bottom Navigation */}
            <SecurityBottomNav />
        </div>
    );
}
