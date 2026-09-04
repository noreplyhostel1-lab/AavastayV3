import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2, User, Building2, MapPin, CreditCard, AlertCircle, CheckCircle2, IndianRupee, ShieldCheck } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import PaymentReceipt from '../../../components/PaymentReceipt';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useCashPayment } from '../hooks/useCashPayment';
import HostelSelect from '../components/HostelSelect';

export default function CashPayment() {
    const { userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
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
    } = useCashPayment();

    const renderDetailCard = (label, icon, value, subtext = null) => (
        <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                {icon} {label}
            </div>
            <div className="font-[1000] text-slate-900 text-base truncate">
                {value} {subtext && <span className="text-slate-400 font-normal ml-1">({subtext})</span>}
            </div>
        </div>
    );

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden font-body selection:bg-orange-100 selection:text-orange-600">
            {toast.message && <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />}
            <AdminSidebar isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} onLogout={logout} />

            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw] overflow-hidden">
                <AdminNavbar onToggleSidebar={() => setIsMobileSidebarOpen(true)} userName={userName} userRole="admin" />

                <main className="flex-1 p-4 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden pt-20">
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full space-y-8 pb-32">
                        
                        {/* Header */}
                        <div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Cash Payment</h1>
                            <p className="text-slate-600 mt-2 font-medium">Accept and record manual cash or offline payments directly into the tenant's ledger.</p>
                        </div>

                        {/* Hostel Filter */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                            <HostelSelect value={selectedHostel} onChange={setSelectedHostel} allowAll={true} allowAllLabel="All Hostels" label="Filter by Hostel" excludeFree={false} />
                        </div>

                        {/* Search Section */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><Search size={20} className="text-orange-500" /> Student Lookup</h2>
                            <div className="flex flex-col sm:flex-row gap-4">
                                <div className="flex-1">
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Tenant ID</label>
                                    <input
                                        type="text" value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value.toUpperCase())}
                                        onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                                        placeholder="e.g., T-123456"
                                        className="w-full px-5 py-3.5 bg-slate-50 border-2 border-slate-200 text-slate-900 rounded-xl focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all font-mono font-bold text-lg placeholder:font-normal placeholder:text-slate-400"
                                    />
                                </div>
                                <div className="flex items-end">
                                    <button
                                        onClick={handleSearch} disabled={isSearching || !searchTerm.trim()}
                                        className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white px-10 h-[56px] rounded-xl font-bold text-lg flex items-center justify-center gap-3 shadow-lg shadow-orange-500/20 transition-colors"
                                    >
                                        {isSearching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
                                        {isSearching ? 'Searching...' : 'Search'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Results & Actions */}
                        {studentData && (
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid md:grid-cols-2 gap-6">
                                
                                {/* Left Col - Details */}
                                <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                                        <User size={16} className="text-orange-500" /> Tenant Details
                                    </h3>
                                    <div>
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</div>
                                        <div className="font-[1000] text-slate-900 text-2xl">{studentData.full_name}</div>
                                        <div className="text-base text-slate-500 font-mono font-semibold mt-1">{studentData.aava_id || studentData.local_tenant_id}</div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 mt-6">
                                        {renderDetailCard('Hostel', <Building2 size={14} />, studentData.hostel_name)}
                                        {renderDetailCard('Room', <MapPin size={14} />, studentData.room_number || 'N/A', `${studentData.capacity} STR`)}
                                        {renderDetailCard('Floor', null, studentData.floor_name || 'N/A')}
                                        {renderDetailCard('Room Type', null, studentData.room_type === 'NON_AC' ? 'Non-AC' : (studentData.room_type || 'N/A'))}

                                        {studentData.due_data && (
                                            <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 col-span-2 flex justify-between items-center">
                                                <div>
                                                    <div className="text-xs font-bold text-slate-400 mb-1 flex items-center gap-1.5 uppercase tracking-wider">Monthly Rent</div>
                                                    <div className="font-[1000] text-slate-900 text-xl">₹{studentData.monthly_rent?.toLocaleString()}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[11px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider justify-end">Current Status</div>
                                                    {!studentData.due_data.payment_required ? (
                                                        <span className="bg-emerald-100/50 text-emerald-700 font-bold px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 border border-emerald-200"><CheckCircle2 size={16} /> Paid</span>
                                                    ) : (
                                                        <span className="bg-red-100/50 text-red-700 font-bold px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 border border-red-200"><AlertCircle size={16} /> Due Now</span>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Right Col - Payment Form & History */}
                                <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col h-full">
                                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-3 mb-4 flex items-center gap-2 shrink-0">
                                        <CreditCard size={16} className="text-emerald-500" /> Payment Actions
                                    </h3>

                                    <div className="mb-8">
                                        {studentData.due_data?.payment_required ? (
                                            <>
                                                <div className="bg-emerald-50 border-2 border-emerald-100 p-4 rounded-2xl mb-4">
                                                    <div className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider mb-2 flex justify-between">
                                                        <span>Live Due Amount</span>
                                                        <span>{studentData.due_data?.is_first_payment ? 'First Payment' : 'Rent Cycle'}</span>
                                                    </div>
                                                    <div className="text-4xl font-[1000] text-emerald-950 mb-3">₹{studentData.due_data?.total_amount?.toLocaleString() || 0}</div>
                                                    {studentData.due_data?.line_items?.length > 0 && (
                                                        <div className="space-y-2 border-t border-emerald-200/50 pt-3">
                                                            {studentData.due_data.line_items.map((item, i) => (
                                                                <div key={i} className="flex justify-between items-center text-[13px]">
                                                                    <span className="text-emerald-800 font-medium">{item.label}</span>
                                                                    <span className="text-emerald-950 font-bold">₹{item.amount?.toLocaleString()}</span>
                                                                </div>
                                                            ))}
                                                            {(studentData.due_data.prebooking_deduction && studentData.due_data.prebooking_deduction > 0) ? (
                                                                <div className="flex justify-between items-center text-[13px] text-emerald-700 mt-2">
                                                                    <span className="font-bold flex items-center gap-1"><ShieldCheck size={14} /> Prebooking Advance Applied</span>
                                                                    <span className="font-black">- ₹{studentData.due_data.prebooking_deduction.toLocaleString()}</span>
                                                                </div>
                                                            ) : null}
                                                        </div>
                                                    )}
                                                </div>
                                                <button
                                                    onClick={() => setIsConfirmModalOpen(true)} disabled={isProcessing}
                                                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-colors shadow-xl shadow-emerald-600/20"
                                                >
                                                    {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <IndianRupee size={20} />}
                                                    {isProcessing ? 'Processing' : (studentData.due_data?.total_amount === 0 ? 'Clear Dues with Prebooking' : `Pay ₹${studentData.due_data?.total_amount?.toLocaleString()} Cash`)}
                                                </button>
                                                <p className="text-center text-xs text-slate-400 font-medium mt-3">Record this exact due amount directly into the tenant's ledger.</p>
                                            </>
                                        ) : (
                                            <div className="bg-slate-50 border-2 border-slate-100 p-6 rounded-2xl text-center">
                                                <CheckCircle2 size={32} className="mx-auto text-emerald-500 mb-2" />
                                                <h4 className="text-lg font-[1000] text-slate-900 mb-1">No Dues</h4>
                                                <p className="text-sm text-slate-500 font-medium">{studentData.due_data?.message || 'Rent for the current month is already paid.'}</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Payment History */}
                                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-3 mb-4 flex items-center gap-2 shrink-0">Receipts & History</h3>
                                    <div className="flex-1 overflow-y-auto pr-2 space-y-3 pb-4">
                                        {studentData.payment_history?.length > 0 ? (
                                            studentData.payment_history.map((payment) => (
                                                <div key={payment.payment_id} className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex items-center justify-between group">
                                                    <div>
                                                        <div className="text-lg font-[1000] text-slate-900 mb-0.5">₹{payment.amount}</div>
                                                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                            {new Date(payment.created_at).toLocaleDateString('default', { month: 'short', year: 'numeric' })}
                                                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                                            <span className={payment.payment_method === 'cash' ? 'text-orange-600' : 'text-blue-600'}>{payment.payment_method?.toUpperCase()}</span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => setShowReceiptId(payment.payment_id)}
                                                        className="h-10 px-4 rounded-xl font-bold text-sm bg-white border-2 border-slate-200 text-slate-700 flex items-center gap-2 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                                    >
                                                        View Bill
                                                    </button>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-center p-6 text-sm font-medium text-slate-400">No previous payment history found.</div>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </motion.div>
                </main>
            </div>

            {/* Modals */}
            {showReceiptId && <PaymentReceipt paymentId={showReceiptId} onClose={() => setShowReceiptId(null)} />}
            <ConfirmationModal
                isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)}
                onConfirm={handleProcessPayment}
                title={studentData?.due_data?.total_amount === 0 ? 'Clear Dues with Prebooking' : 'Record Cash Payment'}
                message={studentData?.due_data?.total_amount === 0
                    ? `Are you sure you want to clear the dues for ${studentData?.full_name} using their prebooking balance?`
                    : `Are you sure you want to record a cash payment of ₹${studentData?.due_data?.total_amount?.toLocaleString() || 0} for ${studentData?.full_name}?`}
                confirmText={studentData?.due_data?.total_amount === 0 ? 'Clear Dues' : 'Record Payment'}
                isLoading={isProcessing} isDestructive={false}
            />
        </div>
    );
}
