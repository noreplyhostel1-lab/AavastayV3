import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/services/supabase';
import { FileText, Calendar, CheckCircle2, Clock, X, Printer, Briefcase, Download, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export default function WardenPaySlips({ wardenData, qrUrl: propQrUrl }) {
    const [slips, setSlips] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedSlip, setSelectedSlip] = useState(null);
    const [fetchedQrUrl, setFetchedQrUrl] = useState(null);
    const downloadingRef = useRef(false);

    const activeQrUrl = propQrUrl || fetchedQrUrl;

    const staffId = wardenData?.id;
    const adminId = wardenData?.admin_id;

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

    // Safely fetch Staff's Payout QR code without 400 Bad Request console errors
    useEffect(() => {
        const fetchStaffQr = async () => {
            if (!adminId || !staffId) return;

            try {
                const { data: listData, error: listError } = await supabase.storage
                    .from('staff_payment_data')
                    .list(`${adminId}/${staffId}`);

                if (listError || !listData || listData.length === 0) return;

                const hasQr = listData.some(f => f.name === 'qr_code.webp');
                if (!hasQr) return;

                const filePath = `${adminId}/${staffId}/qr_code.webp`;
                const { data, error } = await supabase.storage
                    .from('staff_payment_data')
                    .createSignedUrl(filePath, 60 * 60);

                if (!error && data?.signedUrl) {
                    setFetchedQrUrl(data.signedUrl);
                }
            } catch (err) {
                // Ignore if QR not uploaded
            }
        };

        fetchStaffQr();
    }, [adminId, staffId]);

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
        if (downloadingRef.current) return;
        downloadingRef.current = true;

        const source = document.getElementById('printable-payslip');
        if (!source) {
            downloadingRef.current = false;
            return;
        }

        // Clone the slip into an OFF-SCREEN desktop-width container.
        // NOTE: the clone must stay fully visible (no opacity tricks) —
        // html2canvas renders it transparent and the PDF comes out blank.
        // Off-screen placement + fixed desktop width make the capture
        // identical on every device and independent of scroll position.
        const clone = source.cloneNode(true);
        clone.id = 'printable-payslip-clone';
        clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        clone.style.cssText = [
            'position:fixed',
            'top:0',
            'left:-9999px',
            'width:794px',                 // A4 width @ 96dpi → sm: breakpoints apply
            'height:auto',
            'max-height:none',
            'overflow:visible',
            'padding:40px',
            'margin:0',
            'background:#ffffff',
            'pointer-events:none'
        ].join(';');

        document.body.appendChild(clone);

        try {
            const canvas = await html2canvas(clone, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                scrollX: 0,
                scrollY: 0,
                windowWidth: 794,
                width: 794,
                height: clone.offsetHeight
            });

            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();
            const margin = 10;

            // Scale the slip to fit ONE A4 page, preserving aspect ratio
            const fit = Math.min(
                (pageW - margin * 2) / canvas.width,
                (pageH - margin * 2) / canvas.height
            );
            const w = canvas.width * fit;
            const h = canvas.height * fit;

            pdf.addImage(imgData, 'JPEG', (pageW - w) / 2, (pageH - h) / 2, w, h);
            pdf.save(`Salary_Slip_${selectedSlip?.salary_month || 'Receipt'}.pdf`);
        } finally {
            document.body.removeChild(clone);
            downloadingRef.current = false;
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="w-12 h-12 rounded-2xl bg-orange-600/10 text-orange-600 flex items-center justify-center mb-2 animate-pulse">
                    <FileText size={24} />
                </div>
                <p className="mt-4 text-sm font-bold text-slate-500 dark:text-zinc-400">Loading pay slips...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 bg-rose-50 dark:bg-rose-950/40 rounded-[2rem] border border-rose-100 dark:border-rose-900/50 text-center">
                <p className="text-sm font-bold text-rose-600 dark:text-rose-400">{error}</p>
            </div>
        );
    }

    if (slips.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-[#121215] rounded-[2rem] border border-slate-100 dark:border-[#27272a] shadow-sm text-center">
                <div className="w-16 h-16 bg-slate-50 dark:bg-[#18181b] rounded-full flex items-center justify-center text-slate-400 dark:text-zinc-500 mb-4">
                    <FileText size={32} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100">No Pay Slips Yet</h3>
                <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1 max-w-xs">Your salary records will appear here once they are processed by the administrator.</p>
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
                            className="bg-white dark:bg-[#121215] rounded-[1.5rem] border border-slate-100 dark:border-[#27272a] overflow-hidden shadow-sm hover:shadow-md hover:border-slate-200 dark:hover:border-zinc-700 transition-all cursor-pointer group"
                            onClick={() => setSelectedSlip(slip)}
                        >
                            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                                {/* Left Side: Icon + Month Title & Status Pill */}
                                <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4 w-full sm:w-auto">
                                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                        <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 ${isPaid ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' : 'bg-orange-50 dark:bg-orange-950/40 text-orange-500 dark:text-orange-400'}`}>
                                            <FileText size={22} className="sm:w-6 sm:h-6" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="font-bold text-slate-900 dark:text-zinc-100 text-sm sm:text-base truncate">{formatMonth(slip.salary_month)}</h3>
                                            <div className="flex items-center gap-2 mt-0.5 sm:mt-1">
                                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                                                    isPaid ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50' : 'bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-900/50'
                                                }`}>
                                                    {isPaid ? <CheckCircle2 size={10} /> : <Clock size={10} />}
                                                    {slip.status}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Mobile Only Arrow Indicator */}
                                    <div className="w-8 h-8 rounded-full bg-slate-50 dark:bg-[#18181b] flex items-center justify-center text-slate-400 dark:text-zinc-500 group-hover:bg-orange-50 dark:group-hover:bg-orange-950/40 group-hover:text-orange-500 dark:group-hover:text-orange-400 transition-colors sm:hidden shrink-0">
                                        <ArrowRight size={16} />
                                    </div>
                                </div>

                                {/* Right Side / Bottom Row on Mobile: Net Payable & Desktop Arrow Button */}
                                <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto pt-2.5 sm:pt-0 border-t border-slate-100 dark:border-slate-800/80 sm:border-0">
                                    <div className="text-left sm:text-right">
                                        <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-0.5">Net Payable</p>
                                        <p className="font-black text-slate-900 dark:text-zinc-100 text-base sm:text-lg">{formatCurrency(slip.net_payable)}</p>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-slate-50 dark:bg-[#18181b] hidden sm:flex items-center justify-center text-slate-400 dark:text-zinc-500 group-hover:bg-orange-50 dark:group-hover:bg-orange-950/40 group-hover:text-orange-500 dark:group-hover:text-orange-400 transition-colors shrink-0">
                                        <ArrowRight size={18} />
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {/* PAYSLIP MODAL (React Portal onto document.body for 100% full screen backdrop) */}
            {createPortal(
                <AnimatePresence>
                    {selectedSlip && (
                        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[999999] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs m-0">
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
                                            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
                                        >
                                            <Download size={16} className="sm:w-4 sm:h-4" />
                                        </button>
                                        <button 
                                            onClick={() => setSelectedSlip(null)}
                                            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-white border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
                                        >
                                            <X size={18} className="sm:w-5 sm:h-5" />
                                        </button>
                                    </div>
                                </div>

                                {/* Printable Area */}
                                <div className="overflow-y-auto p-6 sm:p-10 bg-white" id="printable-payslip">
                                    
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
                                            <p className="font-bold text-slate-900 text-sm">{wardenData?.local_staff_id || wardenData?.staff_code || 'N/A'}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Designation</p>
                                            <p className="font-bold text-slate-900 text-sm">{wardenData?.staff_role || wardenData?.role || 'Staff Member'}</p>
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

                                    {/* Payment Details Reference & Payout QR Code */}
                                    <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                                        {selectedSlip.status === 'Paid' ? (
                                            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3.5 text-center">
                                                <p className="text-xs font-bold text-emerald-800">
                                                    Paid via {selectedSlip.payment_method || 'Bank Transfer'} 
                                                    {selectedSlip.payment_reference ? ` (Ref: ${selectedSlip.payment_reference})` : ''}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="bg-amber-50 border border-amber-100 rounded-xl p-3.5 text-center">
                                                <p className="text-xs font-bold text-amber-800">
                                                    Payment Status: Pending
                                                </p>
                                            </div>
                                        )}

                                        {activeQrUrl && (
                                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-3">
                                                <img src={activeQrUrl} alt="Staff Payout QR Code" className="w-14 h-14 object-contain bg-white rounded-lg border border-slate-200 p-1 shrink-0" />
                                                <div>
                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payout QR Code</p>
                                                    <p className="text-xs font-bold text-slate-900">Staff Verified Payout QR</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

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
                </AnimatePresence>,
                document.body
            )}
        </>
    );
}
