import React, { useState, useMemo } from 'react';
import { 
    Search, Filter, Calendar, ChevronDown, CheckCircle2, 
    XCircle, Clock, Banknote, UserSquare2, TrendingDown,
    AlertCircle, IndianRupee, Menu, MoreVertical, Plus, FileText,
    TrendingUp, Users, Download, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import html2pdf from 'html2pdf.js';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import { useStaffSalary, currentMonthStr } from '../hooks/useStaffSalary';
import { StatusBadge } from '../utils/staffSalaryComponents';
import { useSubscription } from '../../../context/SubscriptionContext';

// Helper for formatting currency
const formatINR = (n) => {
    const num = Number(n || 0);
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(num);
};

const formatMonth = (monthStr) => {
    if (!monthStr) return '';
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

export default function StaffSalary() {
    const { logout, userName } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    
    const {
        toast, setToast,
        monthOptions, filterHostels,
        isLoading, isProcessing,
        qrCodeUrl,
        selectedHostel, setSelectedHostel,
        statusFilter, setStatusFilter,
        searchQuery, setSearchQuery,
        monthFilter, setMonthFilter,
        selectedStaff,
        isPaymentModalOpen, setIsPaymentModalOpen,
        paymentMethod, setPaymentMethod,
        paymentReference, setPaymentReference,
        isQrEnlarged, setIsQrEnlarged,
        selectedSlip, setSelectedSlip,
        staffWithCalculations, metrics,
        handleOpenPaymentModal, handleConfirmPayment
    } = useStaffSalary();

    const { isHostelManaged } = useSubscription();
    // Paid-hostel filtering: keep All Hostels sentinel for global view but hide unpaid (free/expired) hostels
    const displayHostels = useMemo(() => filterHostels.filter(h => h.id === 'all' || isHostelManaged(h.id)), [filterHostels, isHostelManaged]);

    const handlePrint = async () => {
        const element = document.getElementById('printable-payslip');
        if (!element) return;
        
        // Save current scroll position
        const originalScrollTop = element.scrollTop;
        
        // Scroll to top to ensure complete capture
        element.scrollTop = 0;
        
        const opt = {
            margin: 0.5,
            filename: `Salary_Slip_${selectedSlip?.salary_month || 'Receipt'}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { 
                scale: 2, 
                useCORS: true, 
                scrollY: 0,
                windowWidth: 1024 
            },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        
        await html2pdf().set(opt).from(element).save();
        
        // Restore scroll
        element.scrollTop = originalScrollTop;
    };

    return (
        <div className="flex h-[100dvh] bg-slate-50 font-body overflow-hidden selection:bg-orange-100 selection:text-orange-900">
            <AdminSidebar 
                onLogout={logout} 
                isOpen={isMobileSidebarOpen} 
                setIsOpen={setIsMobileSidebarOpen} 
            />
            
            <main className="flex-1 flex flex-col h-full overflow-hidden w-full relative min-w-0 lg:pl-[211px]">
                <AdminNavbar 
                    userName={userName} 
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)} 
                />

                <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <div>
                        <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Staff Salary</h1>
                        <p className="text-xs text-slate-500 font-medium hidden sm:block mt-1">Manage and disburse monthly staff salaries</p>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 pb-8 space-y-6 lg:space-y-8 scroll-smooth">
                    
                    {/* Removed Summary Widgets as requested */}

                    {/* Controls Row */}
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                        {/* Search */}
                        <div className="relative w-full sm:w-80 group">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-500 transition-colors">
                                <Search size={18} />
                            </div>
                            <input
                                type="text"
                                placeholder="Search by name or role..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full h-11 pl-10 pr-4 bg-white border border-slate-200 rounded-2xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all shadow-sm"
                            />
                        </div>

                        {/* Filters */}
                        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 hide-scrollbar">
                            <div className="relative shrink-0">
                                <select
                                    value={monthFilter}
                                    onChange={(e) => setMonthFilter(e.target.value)}
                                    className="h-11 pl-4 pr-10 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all shadow-sm"
                                >
                                    {monthOptions.map(m => (
                                        <option key={m.value} value={m.value}>{m.label}</option>
                                    ))}
                                </select>
                                <Calendar size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>

                            <div className="relative shrink-0">
                                <select
                                    value={selectedHostel}
                                    onChange={(e) => setSelectedHostel(e.target.value)}
                                    className="h-11 pl-4 pr-10 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all shadow-sm"
                                >
                                    {displayHostels.map(h => (
                                        <option key={h.id} value={h.id}>{h.name}</option>
                                    ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>

                            <div className="relative shrink-0">
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="h-11 pl-4 pr-10 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all shadow-sm"
                                >
                                    <option value="all">All Status</option>
                                    <option value="pending">Pending</option>
                                    <option value="processing">Processing</option>
                                    <option value="paid">Paid</option>
                                </select>
                                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>
                        </div>
                    </div>

                    {/* Staff List */}
                    <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[800px]">
                                <thead>
                                    <tr className="bg-slate-50/50 border-b border-slate-200">
                                        <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap">Staff Member</th>
                                        <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap text-right">Salary Payable</th>
                                        <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap text-center">Status</th>
                                        <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {isLoading ? (
                                        <tr>
                                            <td colSpan="4" className="py-12 text-center">
                                                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-50 text-orange-500 mb-3 shadow-sm border border-slate-100">
                                                    <Clock size={24} className="animate-spin" />
                                                </div>
                                                <p className="text-slate-500 font-medium animate-pulse">Loading staff salaries...</p>
                                            </td>
                                        </tr>
                                    ) : staffWithCalculations.length > 0 ? (
                                        staffWithCalculations.map((staff, i) => (
                                            <motion.tr 
                                                key={staff.staff_id} 
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: i * 0.05 }}
                                                className="hover:bg-slate-50/80 transition-colors group"
                                            >
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center gap-3">
                                                        <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(staff.staff_name)}&background=f97316&color=fff`} alt={staff.staff_name} className="w-10 h-10 rounded-full border-2 border-slate-100 shadow-sm" />
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-bold text-slate-900 text-sm">{staff.staff_name}</span>
                                                                {staff.staff_code && (
                                                                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                                                        {staff.staff_code}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-[11px] font-medium text-slate-500 mt-0.5">{staff.role} • {staff.hostel_name || 'All Hostels'}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6 text-right">
                                                    <div className="font-bold text-slate-900 text-base">{formatINR(staff.finalPayable)}</div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex justify-center">
                                                        <StatusBadge status={staff.status} />
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center justify-center gap-2">
                                                        {staff.status !== 'Paid' ? (
                                                            <button 
                                                                onClick={() => handleOpenPaymentModal(staff)}
                                                                className="px-3 py-1.5 bg-orange-50 text-orange-600 hover:bg-orange-500 hover:text-white text-xs font-bold rounded-lg transition-colors border border-orange-100 shadow-sm"
                                                            >
                                                                Pay Salary
                                                            </button>
                                                        ) : (
                                                            <button 
                                                                onClick={() => {
                                                                    // Map admin staff object to slip object format expected by the modal
                                                                    setSelectedSlip({
                                                                        ...staff,
                                                                        salary_month: monthFilter
                                                                    });
                                                                }}
                                                                className="p-1.5 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors"
                                                                title="View Salary Slip"
                                                            >
                                                                <FileText size={16} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </motion.tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="py-12 text-center">
                                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-50 text-slate-400 mb-3">
                                                    <Users size={24} />
                                                </div>
                                                <p className="text-slate-500 font-medium">No staff found matching filters.</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>

            {/* Payment Modal */}
            <AnimatePresence>
                {isPaymentModalOpen && selectedStaff && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
                            onClick={(e) => {
                                if (e.target === e.currentTarget) {
                                    setIsPaymentModalOpen(false);
                                }
                            }}
                        >
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
                            >
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                                        <Banknote size={20} className="stroke-[2.5]" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-black text-slate-900">Process Salary</h2>
                                        <p className="text-xs font-medium text-slate-500">{currentMonthStr()} Payroll</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsPaymentModalOpen(false)}
                                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    <XCircle size={20} />
                                </button>
                            </div>
                            
                            <div className="p-6 overflow-y-auto space-y-6">
                                {/* Staff Info */}
                                <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                    <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(selectedStaff.staff_name)}&background=f97316&color=fff`} alt={selectedStaff.staff_name} className="w-12 h-12 rounded-full border-2 border-slate-100 shadow-sm" />
                                    <div>
                                        <h3 className="font-bold text-slate-900">{selectedStaff.staff_name}</h3>
                                        <p className="text-xs font-medium text-slate-500 mt-0.5">{selectedStaff.role} • {selectedStaff.hostel_name || 'All Hostels'}</p>
                                    </div>
                                </div>

                                {/* Calculation Breakdown */}
                                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 space-y-3">
                                    <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Salary Breakdown</h4>
                                    
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="font-medium text-slate-600">Base Salary</span>
                                        <span className="font-bold text-slate-900">{formatINR(selectedStaff.base_salary)}</span>
                                    </div>

                                    {(selectedStaff.previous_arrears || 0) > 0 && (
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="font-medium text-slate-600">Previous Arrears</span>
                                            <span className="font-bold text-slate-900">+{formatINR(selectedStaff.previous_arrears)}</span>
                                        </div>
                                    )}
                                    
                                    {selectedStaff.bonus > 0 && (
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="font-medium text-slate-600">Bonus</span>
                                            <span className="font-bold text-emerald-600">+{formatINR(selectedStaff.bonus)}</span>
                                        </div>
                                    )}

                                    <div className="flex justify-between items-center text-sm mt-2">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-slate-600">Advance Deduction</span>
                                            <span className="text-[10px] bg-emerald-50 text-emerald-600 font-bold px-1.5 py-0.5 rounded border border-emerald-100 uppercase">Auto</span>
                                        </div>
                                        <div className="relative w-28">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                                            <input 
                                                type="number" 
                                                readOnly
                                                value={selectedStaff.advance_deduction || 0}
                                                className="w-full h-9 pl-7 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-rose-600 text-right cursor-not-allowed"
                                                title="This is automatically calculated from given advances."
                                            />
                                        </div>
                                    </div>

                                    <div className="pt-3 mt-3 border-t border-slate-200/60 flex justify-between items-center">
                                        <span className="font-bold text-slate-900">Net Payable</span>
                                        <span className="font-black text-xl text-slate-900">
                                            {formatINR(selectedStaff.base_salary + (selectedStaff.previous_arrears || 0) + (selectedStaff.bonus || 0) - (selectedStaff.advance_deduction || 0))}
                                        </span>
                                    </div>
                                </div>

                                {/* Payment Method */}
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">Payment Method</label>
                                    <div className="relative">
                                        <select 
                                            value={paymentMethod}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                            className="w-full h-12 pl-4 pr-10 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all shadow-sm"
                                        >
                                            <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                                            <option value="UPI">UPI</option>
                                            <option value="Cash">Cash</option>
                                        </select>
                                        <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    </div>
                                    
                                    {paymentMethod === 'UPI' && selectedStaff?.staff_id && (
                                        <div className="mt-3 flex flex-col items-center justify-center p-4 border border-slate-200 rounded-xl bg-slate-50">
                                            <p className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wide">Warden's UPI QR Code</p>
                                            {qrCodeUrl ? (
                                                <img 
                                                    src={qrCodeUrl}
                                                    alt="Warden QR Code"
                                                    onClick={() => setIsQrEnlarged(true)}
                                                    className="w-40 h-40 object-contain bg-white rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:scale-105 transition-transform"
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                        e.target.nextElementSibling.style.display = 'block';
                                                    }}
                                                />
                                            ) : null}
                                            <p className={`${qrCodeUrl ? 'hidden' : 'block'} text-sm text-slate-400 font-medium italic mt-2 text-center`}>
                                                No QR code uploaded by Warden.
                                            </p>
                                        </div>
                                    )}

                                    {['Bank Transfer', 'UPI'].includes(paymentMethod) && (
                                        <input 
                                            type="text" 
                                            placeholder="Transaction ID / Reference (Optional)"
                                            value={paymentReference}
                                            onChange={(e) => setPaymentReference(e.target.value)}
                                            className="w-full h-11 px-4 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 mt-2 focus:outline-none focus:border-orange-500"
                                        />
                                    )}
                                </div>
                            </div>
                            
                            <div className="p-6 border-t border-slate-100 bg-white shrink-0 flex gap-3">
                                <button 
                                    onClick={() => setIsPaymentModalOpen(false)}
                                    className="flex-1 h-12 rounded-xl font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleConfirmPayment}
                                    disabled={isProcessing}
                                    className="flex-[2] h-12 rounded-xl font-bold text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/20 transition-all disabled:opacity-70 flex items-center justify-center gap-2"
                                >
                                    {isProcessing ? <Clock size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                                    {isProcessing ? 'Processing...' : 'Confirm Payment'}
                                </button>
                            </div>
                            </motion.div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* QR Enlarged Modal */}
            <AnimatePresence>
                {isQrEnlarged && qrCodeUrl && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={() => setIsQrEnlarged(false)}
                            className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm cursor-pointer"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="relative z-10 bg-white p-2 rounded-[2rem] shadow-2xl max-w-[90vw] max-h-[90vh]"
                        >
                            <button 
                                onClick={() => setIsQrEnlarged(false)}
                                className="absolute -top-4 -right-4 w-10 h-10 bg-white rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-lg border border-slate-100"
                            >
                                <XCircle size={24} />
                            </button>
                            <img 
                                src={qrCodeUrl}
                                alt="Warden QR Code Enlarged"
                                className="w-full h-full max-w-[500px] max-h-[80vh] object-contain rounded-[1.5rem]"
                            />
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Toast Notification */}
            {toast.show && (
                <Toast 
                    message={toast.message} 
                    type={toast.type} 
                    onClose={() => setToast(prev => ({ ...prev, show: false }))} 
                />
            )}

            {/* Salary Slip Modal */}
            <AnimatePresence>
                {selectedSlip && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm m-0">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            {/* Modal Header Actions (No print) */}
                            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 no-print">
                                <h3 className="text-sm sm:text-base font-bold text-slate-800">Salary Slip</h3>
                                <div className="flex items-center gap-1.5 sm:gap-2">
                                    <button 
                                        onClick={handlePrint}
                                        title="Download PDF"
                                        className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
                                    >
                                        <Download size={16} className="sm:w-4 sm:h-4" />
                                    </button>
                                    <button 
                                        onClick={() => setSelectedSlip(null)}
                                        className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-white border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
                                    >
                                        <X size={18} className="sm:w-5 sm:h-5" />
                                    </button>
                                </div>
                            </div>

                            {/* Printable Area */}
                            <div className="overflow-y-auto p-8 sm:p-10 bg-white" id="printable-payslip">
                                <style>{`
                                    @media print {
                                        body * {
                                            visibility: hidden;
                                        }
                                        #printable-payslip, #printable-payslip * {
                                            visibility: visible;
                                        }
                                        #printable-payslip {
                                            position: absolute;
                                            left: 0;
                                            top: 0;
                                            width: 100%;
                                            background: white;
                                            margin: 0;
                                            padding: 0;
                                            border: none !important;
                                            box-shadow: none !important;
                                        }
                                        .no-print {
                                            display: none !important;
                                        }
                                    }
                                `}</style>
                                
                                {/* Company Header */}
                                <div className="text-right pb-4 sm:pb-6 border-b-2 border-slate-800 mb-6 sm:mb-8">
                                    {selectedSlip.hostel_logo_url && (
                                        <div className="flex justify-end mb-2 sm:mb-4">
                                            <img 
                                                src={selectedSlip.hostel_logo_url} 
                                                alt="Hostel Logo" 
                                                className="h-12 sm:h-16 w-auto object-contain rounded-lg"
                                            />
                                        </div>
                                    )}
                                    <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight uppercase leading-tight sm:leading-normal">{selectedSlip.hostel_name || 'Aavastay Management'}</h1>
                                    <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-0.5 sm:mt-1 leading-snug">{selectedSlip.hostel_address || '123 Corporate Office, Sector 4, New Delhi - 110085'}</p>
                                    <div className="inline-block mt-3 sm:mt-4 px-3 sm:px-4 py-1 sm:py-1.5 bg-slate-100 rounded-lg">
                                        <h2 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-widest">
                                            Salary Slip - {formatMonth(selectedSlip.salary_month)}
                                        </h2>
                                    </div>
                                </div>

                                {/* Employee Details */}
                                <div className="grid grid-cols-2 gap-x-8 gap-y-4 mb-8">
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Employee Name</p>
                                        <p className="font-bold text-slate-900 text-sm">{selectedSlip.staff_name || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Staff ID</p>
                                        <p className="font-bold text-slate-900 text-sm">{selectedSlip.staff_code || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Designation</p>
                                        <p className="font-bold text-slate-900 text-sm">{selectedSlip.role || 'Warden'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date of Joining</p>
                                        <p className="font-bold text-slate-900 text-sm">
                                            {selectedSlip.date_of_joining ? new Date(selectedSlip.date_of_joining).toLocaleDateString('en-GB') : 'N/A'}
                                        </p>
                                    </div>
                                </div>

                                {/* Earnings & Deductions Table */}
                                <div className="border border-slate-300 rounded-xl overflow-hidden mb-8">
                                    <div className="grid grid-cols-2 bg-slate-100 border-b border-slate-300">
                                        <div className="p-2 sm:p-3 text-[10px] sm:text-[11px] font-black text-slate-700 uppercase tracking-widest border-r border-slate-300">Earnings</div>
                                        <div className="p-2 sm:p-3 text-[10px] sm:text-[11px] font-black text-slate-700 uppercase tracking-widest">Deductions</div>
                                    </div>

                                    <div className="grid grid-cols-2">
                                        {/* Earnings Column */}
                                        <div className="border-r border-slate-300 p-2 sm:p-4 space-y-3 sm:space-y-4">
                                            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2 text-xs sm:text-sm">
                                                <span className="font-semibold text-slate-600 leading-tight">Basic Salary</span>
                                                <span className="font-bold text-slate-900">{formatINR(selectedSlip.base_salary)}</span>
                                            </div>
                                            {selectedSlip.bonus > 0 && (
                                                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2 text-xs sm:text-sm">
                                                    <span className="font-semibold text-slate-600 leading-tight">Bonus</span>
                                                    <span className="font-bold text-slate-900">{formatINR(selectedSlip.bonus)}</span>
                                                </div>
                                            )}
                                            {selectedSlip.previous_arrears > 0 && (
                                                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2 text-xs sm:text-sm">
                                                    <span className="font-semibold text-slate-600 leading-tight">
                                                        Arrears {selectedSlip.arrears_months && <span className="text-[10px] text-slate-400 block font-normal leading-tight mt-0.5">{selectedSlip.arrears_months}</span>}
                                                    </span>
                                                    <span className="font-bold text-slate-900">{formatINR(selectedSlip.previous_arrears)}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Deductions Column */}
                                        <div className="p-2 sm:p-4 space-y-3 sm:space-y-4">
                                            {selectedSlip.advance_deduction > 0 ? (
                                                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2 text-xs sm:text-sm">
                                                    <span className="font-semibold text-slate-600 leading-tight">Advance Deductions</span>
                                                    <span className="font-bold text-slate-900">{formatINR(selectedSlip.advance_deduction)}</span>
                                                </div>
                                            ) : (
                                                <div className="text-xs sm:text-sm font-semibold text-slate-400 italic">No deductions</div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Totals Row */}
                                    <div className="grid grid-cols-2 bg-slate-50 border-t border-slate-300">
                                        <div className="p-2 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between border-r border-slate-300 gap-0.5 sm:gap-2">
                                            <span className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">Total Earnings</span>
                                            <span className="text-sm sm:text-base font-black text-slate-900">
                                                {formatINR((selectedSlip.base_salary || 0) + (selectedSlip.bonus || 0) + (selectedSlip.previous_arrears || 0))}
                                            </span>
                                        </div>
                                        <div className="p-2 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2">
                                            <span className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">Total Deductions</span>
                                            <span className="text-sm sm:text-base font-black text-slate-900">
                                                {formatINR(selectedSlip.advance_deduction || 0)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Net Payable & Signature */}
                                <div className="flex flex-col items-end gap-8 border-t border-slate-200 pt-8 mt-4">
                                    <div className="text-right">
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">Net Payable Amount</p>
                                        <div>
                                            <span className="text-3xl font-black text-green-600 tracking-tight">{formatINR(selectedSlip.net_payable)}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="text-right space-y-1">
                                        <p className="text-xs font-bold text-slate-900 uppercase tracking-widest border-b border-slate-900 pb-1 inline-block">Authorized Signatory</p>
                                        <p className="text-[10px] font-semibold text-slate-500 mt-2">{selectedSlip.hostel_name || 'Aavastay Management'}</p>
                                    </div>
                                </div>

                                {/* Payment Details Reference */}
                                {selectedSlip.status === 'Paid' && (
                                    <div className="mt-8 bg-green-50 border border-green-100 rounded-xl p-4 text-center">
                                        <p className="text-xs font-bold text-green-800">
                                            Paid via {selectedSlip.payment_method || 'Bank Transfer'} 
                                            {selectedSlip.payment_reference ? ` (Ref: ${selectedSlip.payment_reference})` : ''}
                                        </p>
                                    </div>
                                )}

                                {/* Footer Disclaimer */}
                                <div className="mt-8 text-center border-t border-dashed border-slate-200 pt-6">
                                    <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                                        This is a computer generated document and does not require a physical signature.
                                    </p>
                                </div>

                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
