import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { Building, Layers, DoorClosed, User, Phone, CheckCircle2, UserPlus, CreditCard, Banknote, Loader2, Mail, Calendar, CalendarDays, FileText, Hash, Plus, List, Clock, XCircle, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import PrebookingBill from '../../../components/PrebookingBill';
import Pagination from '../../../components/Pagination';
import Toast from '../components/Toast';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { usePreBooking } from '../hooks/usePreBooking';
import { useSubscription } from '@/context/SubscriptionContext';

export default function PreBooking() {
    const navigate = useNavigate();

    // Centralized context
    const { userName, hostels, logout } = useAdminAuth();
    const { isHostelManaged } = useSubscription();

    // Paid module: only hostels with a paid+active plan are manageable.
    const managedHostels = hostels?.filter((h) => isHostelManaged(h.id)) || [];

    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const PREBOOKINGS_PER_PAGE = 10;

    const {
        floors,
        rooms,
        selectedHostel, setSelectedHostel,
        selectedFloor, setSelectedFloor,
        selectedRoom, setSelectedRoom,
        formData,
        isSubmitting,
        submitSuccess,
        toastConfig, setToastConfig,
        activeTab, setActiveTab,
        prebookingsList,
        loadingRecords,
        selectedBill, setSelectedBill,
        viewLoadingId,
        filteredRooms,
        handleChange,
        handleSubmit,
        handleViewBill
    } = usePreBooking();

    const handleLogout = () => {
        logout();
    };

    const totalPages = Math.max(1, Math.ceil(prebookingsList.length / PREBOOKINGS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedList = prebookingsList.slice((safePage - 1) * PREBOOKINGS_PER_PAGE, safePage * PREBOOKINGS_PER_PAGE);

    return (
        <div className="flex h-screen bg-[#F8FAFC] font-body selection:bg-orange-100 selection:text-orange-600 overflow-hidden">
            <AdminSidebar
                onLogout={handleLogout}
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
            />

            <div className="flex-1 flex flex-col min-w-0 lg:pl-[211px] transition-all duration-300">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 overflow-y-auto p-4 sm:p-8">
                    <div className="max-w-7xl mx-auto">
                        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                            <div>
                                <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Pre-Booking Management</h1>
                                <p className="text-slate-500 mt-1 font-medium">Manage and reserve spaces for upcoming tenants.</p>
                            </div>
                            <div className="flex items-center gap-2 bg-slate-200/50 p-1.5 rounded-2xl w-fit">
                                <button
                                    onClick={() => setActiveTab('new')}
                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all duration-300 ${activeTab === 'new' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <Plus size={18} />
                                    New Registration
                                </button>
                                <button
                                    onClick={() => { setActiveTab('records'); setCurrentPage(1); }}
                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all duration-300 ${activeTab === 'records' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <List size={18} />
                                    View Records
                                </button>
                            </div>
                        </div>

                        <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative min-h-[500px]">
                            {activeTab === 'new' ? (
                                <>
                                    <AnimatePresence>
                                        {submitSuccess && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0 }}
                                                className="mb-8 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-2xl flex items-center gap-3 font-semibold shadow-sm"
                                            >
                                                <CheckCircle2 size={20} className="text-green-500" />
                                                Pre-booking completely recorded successfully!
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    <form onSubmit={handleSubmit} className="space-y-8">
                                        {/* Property Selection */}
                                        <div className="space-y-6">
                                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-100 pb-2">Property Details</h3>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Select Hostel <span className="text-red-500">*</span></label>
                                                    <div className="relative group">
                                                        <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                                        <select
                                                            value={selectedHostel}
                                                            onChange={e => setSelectedHostel(e.target.value)}
                                                            required
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 appearance-none transition-all"
                                                        >
                                                            <option value="">Choose Hostel...</option>
                                                            {managedHostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Select Floor <span className="text-red-500">*</span></label>
                                                    <div className="relative group">
                                                        <Layers className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                                        <select
                                                            value={selectedFloor}
                                                            onChange={e => setSelectedFloor(e.target.value)}
                                                            required
                                                            disabled={!selectedHostel}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 appearance-none disabled:opacity-50 transition-all"
                                                        >
                                                            <option value="">Choose Floor...</option>
                                                            {floors.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Select Room <span className="text-red-500">*</span></label>
                                                    <div className="relative group">
                                                        <DoorClosed className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                                        <select
                                                            value={selectedRoom}
                                                            onChange={e => setSelectedRoom(e.target.value)}
                                                            required
                                                            disabled={!selectedFloor}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 appearance-none disabled:opacity-50 transition-all font-semibold"
                                                        >
                                                            <option value="" disabled>Choose Room...</option>
                                                            {filteredRooms.map(r => {
                                                                const roomTypeFormat = r.room_type === 'NON_AC' ? 'Non-AC' : r.room_type === 'AC' ? 'AC' : r.room_type;
                                                                // RPC naturally processes live active tenants & active pre-bookings
                                                                const vacant = r.available_seats !== undefined ? r.available_seats : (r.capacity - (r.occupied_seats || 0));
                                                                const occupied = r.capacity - vacant;
                                                                const isFull = vacant <= 0;

                                                                return (
                                                                    <option key={r.id} value={r.id} disabled={isFull} className={isFull ? "text-slate-300 italic" : "text-slate-900"}>
                                                                        {r.room_number} ({roomTypeFormat}) - {isFull ? 'FULLY OCCUPIED' : `${occupied}/${r.capacity} Booked`}
                                                                    </option>
                                                                );
                                                            })}
                                                        </select>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Personal & Booking Details */}
                                        <div className="space-y-6">
                                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-100 pb-2">Booking & Contact Info</h3>

                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Pre-booker Name <span className="text-red-500">*</span></label>
                                                    <div className="relative">
                                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="text"
                                                            name="prebookerName"
                                                            required
                                                            value={formData.prebookerName}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                            placeholder="e.g. Ramesh Singh"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Pre-booker Mobile <span className="text-red-500">*</span></label>
                                                    <div className="relative">
                                                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="tel"
                                                            name="prebookerMobile"
                                                            required
                                                            maxLength={10}
                                                            pattern="[0-9]{10}"
                                                            value={formData.prebookerMobile}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                            placeholder="9999999999"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tenant Email Address <span className="text-red-500">*</span></label>
                                                    <div className="relative">
                                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="email"
                                                            name="email"
                                                            required
                                                            value={formData.email}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                            placeholder="e.g. name@example.com"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tenant Name <span className="text-red-500">*</span></label>
                                                    <div className="relative">
                                                        <UserPlus className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="text"
                                                            name="tenantName"
                                                            required
                                                            value={formData.tenantName}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                            placeholder="Actual student arriving"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tenant Mobile <span className="text-red-500">*</span></label>
                                                    <div className="relative">
                                                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="tel"
                                                            name="tenantMobile"
                                                            required
                                                            maxLength={10}
                                                            pattern="[0-9]{10}"
                                                            value={formData.tenantMobile}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                            placeholder="Student mobile"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Visit Date <span className="text-red-500">*</span></label>
                                                    <div className="relative">
                                                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="date"
                                                            name="visitDate"
                                                            required
                                                            value={formData.visitDate}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Expected Shift Date <span className="text-red-500">*</span></label>
                                                    <div className="relative">
                                                        <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="date"
                                                            name="shiftDate"
                                                            required
                                                            value={formData.shiftDate}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Pre-booking Amount (₹) <span className="text-red-500">*</span></label>
                                                    <div className="relative">
                                                        <Banknote className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="number"
                                                            name="amount"
                                                            required
                                                            min="1"
                                                            value={formData.amount}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                            placeholder="e.g. 5000"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Payment Method <span className="text-red-500">*</span></label>
                                                    <div className="relative group">
                                                        <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                                        <select
                                                            name="paymentType"
                                                            value={formData.paymentType}
                                                            onChange={handleChange}
                                                            required
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 appearance-none transition-all"
                                                        >
                                                            <option value="upi">UPI</option>
                                                            <option value="cash">Cash</option>
                                                            <option value="bank_transfer">Bank Transfer</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Payment Reference / UTR No. (Optional)</label>
                                                    <div className="relative">
                                                        <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="text"
                                                            name="paymentReference"
                                                            value={formData.paymentReference}
                                                            onChange={handleChange}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                                                            placeholder="e.g. UTR123456789"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5 lg:col-span-2">
                                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Additional Notes (Optional)</label>
                                                    <div className="relative">
                                                        <FileText className="absolute left-4 top-3 text-slate-400" size={18} />
                                                        <textarea
                                                            name="notes"
                                                            value={formData.notes}
                                                            onChange={handleChange}
                                                            rows="3"
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 pl-12 pr-4 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none"
                                                            placeholder="Any special requests or remarks..."
                                                        ></textarea>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pt-4 border-t border-slate-100 flex justify-end">
                                            <button
                                                type="submit"
                                                disabled={isSubmitting}
                                                className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-8 rounded-2xl shadow-lg shadow-orange-600/20 transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center min-w-[200px]"
                                            >
                                                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Confirm Pre-Booking"}
                                            </button>
                                        </div>
                                    </form>
                                </>
                            ) : (
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                        <h3 className="text-lg font-bold text-slate-900">Pre-Booking Records</h3>
                                    </div>

                                    {loadingRecords ? (
                                        <div className="flex justify-center p-12">
                                            <Loader2 size={32} className="animate-spin text-orange-600" />
                                        </div>
                                    ) : prebookingsList.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                                            <FileText size={48} className="mb-4 opacity-50" />
                                            <p className="text-lg font-medium">No pre-bookings found</p>
                                        </div>
                                    ) : (
                                        <>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left">
                                                <thead>
                                                    <tr className="border-b border-slate-100 text-slate-500 text-sm">
                                                        <th className="pb-4 font-semibold px-4">Ref ID</th>
                                                        <th className="pb-4 font-semibold px-4">Tenant</th>
                                                        <th className="pb-4 font-semibold px-4">Hostel & Room</th>
                                                        <th className="pb-4 font-semibold px-4">Shift Date</th>
                                                        <th className="pb-4 font-semibold px-4">Amount</th>
                                                        <th className="pb-4 font-semibold px-4 text-right">Status</th>
                                                        <th className="pb-4 font-semibold px-4 text-center">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {paginatedList.map((record) => (
                                                        <tr key={record.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                                            <td className="py-4 px-4">
                                                                <span className="font-bold text-slate-900">{record.reference_id || '–'}</span>
                                                                <div className="text-xs text-slate-400 mt-1 mb-1">{new Date(record.created_at).toLocaleDateString()}</div>
                                                                <div className="text-[10px] text-orange-600 font-bold bg-orange-50 border border-orange-100 px-2 py-0.5 rounded-full inline-block truncate max-w-[120px]" title={record.created_by_name || 'Admin'}>
                                                                    By: {record.created_by_name || 'Admin'}
                                                                </div>
                                                            </td>
                                                            <td className="py-4 px-4">
                                                                <div className="font-semibold text-slate-800">{record.tenant_name}</div>
                                                                <div className="text-xs text-slate-500 mt-0.5">{record.tenant_mobile}</div>
                                                            </td>
                                                            <td className="py-4 px-4">
                                                                <div className="font-medium text-slate-700">{record.hostels?.name}</div>
                                                                <div className="text-xs text-slate-500 mt-0.5">
                                                                    {record.rooms?.room_number ? `Room ${record.rooms.room_number}` : ''}
                                                                    {record.floors?.name ? ` • ${record.floors.name}` : ''}
                                                                </div>
                                                            </td>
                                                            <td className="py-4 px-4">
                                                                <div className="text-sm font-medium text-slate-700">{record.shift_date}</div>
                                                            </td>
                                                            <td className="py-4 px-4">
                                                                <div className="font-bold text-slate-900">₹{record.amount}</div>
                                                                <div className="text-xs text-slate-500 mt-0.5 uppercase">{record.payment_method}</div>
                                                            </td>
                                                            <td className="py-4 px-4 text-right">
                                                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${record.status === 'Prebooked'
                                                                    ? 'bg-orange-100 text-orange-700'
                                                                    : record.status === 'Shifted'
                                                                        ? 'bg-green-100 text-green-700'
                                                                        : 'bg-red-100 text-red-700'
                                                                    }`}>
                                                                    {record.status}
                                                                </span>
                                                            </td>
                                                            <td className="py-4 px-4 text-center">
                                                                <button
                                                                    onClick={() => handleViewBill(record.id)}
                                                                    disabled={viewLoadingId === record.id}
                                                                    className="text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 py-1.5 px-3 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 disabled:opacity-50"
                                                                >
                                                                    {viewLoadingId === record.id ? (
                                                                        <Loader2 size={14} className="animate-spin" />
                                                                    ) : (
                                                                        <Eye size={14} />
                                                                    )}
                                                                    View
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        <Pagination
                                            currentPage={safePage}
                                            totalPages={totalPages}
                                            onPageChange={setCurrentPage}
                                            itemsPerPage={PREBOOKINGS_PER_PAGE}
                                            totalItems={prebookingsList.length}
                                        />
                                    </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </main>
            </div>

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

