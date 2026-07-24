import React, { useState, useEffect } from 'react';
import { supabase } from '@/services/supabase';
import { FileText, Calendar, CheckCircle2, Clock, X, Printer, Briefcase, Download, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import html2pdf from 'html2pdf.js';

export default function WardenPaySlips({ wardenData }) {
    const [slips, setSlips] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedSlip, setSelectedSlip] = useState(null);

    const staffId = wardenData?.id;

    useEffect(() => {
        const fetchSlips = async () => {
            if (!staffId) return;
            try {
                setLoading(true);
                const { data, error: fetchError } = await supabase
                    .rpc('rpc_get_warden_pay_slips', { p_staff_id: staffId });

                if (fetchError) throw fetchError;
                setSlips(data || []);
            } catch (err) {
                console.error("Error fetching pay slips:", err);
                setError("Failed to load pay slips.");
            } finally {
                setLoading(false);
            }
        };

        fetchSlips();
    }, [staffId]);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(amount || 0);
    };

    const formatMonth = (monthStr) => {
        if (!monthStr) return '';
        const [year, month] = monthStr.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1);
        return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    };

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

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-[2rem] border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="w-10 h-10 border-4 border-slate-200 border-t-orange-500 rounded-full animate-spin"></div>
                <p className="mt-4 text-sm font-bold text-slate-500">Loading pay slips...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 bg-red-50 rounded-[2rem] border border-red-100 text-center">
                <p className="text-sm font-bold text-red-600">{error}</p>
            </div>
        );
    }

    if (slips.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-[2rem] border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 mb-4">
                    <FileText size={32} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">No Pay Slips Yet</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-xs">Your salary records will appear here once they are processed by the administrator.</p>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-4 relative">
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

                {slips.map((slip, index) => {
                    const isPaid = slip.status === 'Paid';
                    
                    return (
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            key={slip.id}
                            className="bg-white rounded-[1.5rem] border border-slate-100 overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-md hover:border-slate-200 transition-all cursor-pointer group"
                            onClick={() => setSelectedSlip(slip)}
                        >
                            <div className="p-5 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${isPaid ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-500'}`}>
                                        <FileText size={24} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-base">{formatMonth(slip.salary_month)}</h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                                                isPaid ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                                            }`}>
                                                {isPaid ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                                                {slip.status}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-5">
                                    <div className="text-right">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">Net Payable</p>
                                        <p className="font-black text-slate-900 text-lg">{formatCurrency(slip.net_payable)}</p>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-orange-50 group-hover:text-orange-500 transition-colors">
                                        <ArrowRight size={18} />
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {/* PAYSLIP MODAL */}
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
                                        title="Download PDF / Print"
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
                                        <p className="font-bold text-slate-900 text-sm">{wardenData?.full_name || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Staff ID</p>
                                        <p className="font-bold text-slate-900 text-sm">{wardenData?.local_staff_id || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Designation</p>
                                        <p className="font-bold text-slate-900 text-sm">{wardenData?.staff_role || 'Warden'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date of Joining</p>
                                        <p className="font-bold text-slate-900 text-sm">
                                            {wardenData?.date_of_joining ? new Date(wardenData.date_of_joining).toLocaleDateString('en-GB') : 'N/A'}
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
                                                <span className="font-bold text-slate-900">{formatCurrency(selectedSlip.base_salary)}</span>
                                            </div>
                                            {selectedSlip.bonus > 0 && (
                                                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2 text-xs sm:text-sm">
                                                    <span className="font-semibold text-slate-600 leading-tight">Bonus</span>
                                                    <span className="font-bold text-slate-900">{formatCurrency(selectedSlip.bonus)}</span>
                                                </div>
                                            )}
                                            {selectedSlip.previous_arrears > 0 && (
                                                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2 text-xs sm:text-sm">
                                                    <span className="font-semibold text-slate-600 leading-tight">Arrears</span>
                                                    <span className="font-bold text-slate-900">{formatCurrency(selectedSlip.previous_arrears)}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Deductions Column */}
                                        <div className="p-2 sm:p-4 space-y-3 sm:space-y-4">
                                            {selectedSlip.advance_deduction > 0 ? (
                                                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2 text-xs sm:text-sm">
                                                    <span className="font-semibold text-slate-600 leading-tight">Advance Deductions</span>
                                                    <span className="font-bold text-slate-900">{formatCurrency(selectedSlip.advance_deduction)}</span>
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
                                                {formatCurrency((selectedSlip.base_salary || 0) + (selectedSlip.bonus || 0) + (selectedSlip.previous_arrears || 0))}
                                            </span>
                                        </div>
                                        <div className="p-2 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-0.5 sm:gap-2">
                                            <span className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">Total Deductions</span>
                                            <span className="text-sm sm:text-base font-black text-slate-900">
                                                {formatCurrency(selectedSlip.advance_deduction || 0)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Net Payable & Signature */}
                                <div className="flex flex-col items-end gap-8 border-t border-slate-200 pt-8 mt-4">
                                    <div className="text-right">
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">Net Payable Amount</p>
                                        <div>
                                            <span className="text-3xl font-black text-green-600 tracking-tight">{formatCurrency(selectedSlip.net_payable)}</span>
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
        </>
    );
}
