import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Printer, Building2, User, CalendarDays, ReceiptText, CreditCard, Download } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { supabase } from '@/services/supabase';

export default function PaymentReceipt({ paymentId, onClose }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const downloadingRef = useRef(false);

    useEffect(() => {
        if (paymentId) fetchReceipt();
    }, [paymentId]);

    const fetchReceipt = async () => {
        try {
            setLoading(true);
            const { data: result, error: rpcErr } = await supabase.rpc('rpc_get_payment_receipt_details', { p_payment_id: paymentId });

            if (rpcErr) throw rpcErr;
            setData(result);
        } catch (err) {
            console.error("Error fetching receipt:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = async () => {
        if (downloadingRef.current) return;
        downloadingRef.current = true;

        const source = document.getElementById('receipt-download-content');
        if (!source) {
            downloadingRef.current = false;
            return;
        }

        // Clone the receipt into an OFF-SCREEN desktop-width container.
        // NOTE: the clone must stay fully visible (no opacity tricks) —
        // html2canvas renders it transparent and the PDF comes out blank.
        // Off-screen placement + fixed desktop width make the capture
        // identical on every device and independent of scroll position.
        const clone = source.cloneNode(true);
        clone.id = 'receipt-download-print-clone';
        clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        clone.style.cssText = [
            'position:fixed',
            'top:0',
            'left:-9999px',
            'width:794px',                 // A4 width @ 96dpi → md: breakpoints apply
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

            // Scale the receipt to fit ONE A4 page, preserving aspect ratio
            const fit = Math.min(
                (pageW - margin * 2) / canvas.width,
                (pageH - margin * 2) / canvas.height
            );
            const w = canvas.width * fit;
            const h = canvas.height * fit;

            pdf.addImage(imgData, 'JPEG', (pageW - w) / 2, (pageH - h) / 2, w, h);
            pdf.save(`Aavastay_Receipt_${data.payment_id.substring(0, 8)}.pdf`);
        } finally {
            document.body.removeChild(clone);
            downloadingRef.current = false;
        }
    };

    const monthNames = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    if (!paymentId) return null;

    return (
        <AnimatePresence>
            {true && (
                <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 print:p-0">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm print:hidden"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] print:max-h-none print:shadow-none print:rounded-none"
                    >
                        {loading ? (
                            <div className="flex-1 flex justify-center items-center min-h-[400px]">
                                <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        ) : error ? (
                            <div className="flex-1 flex flex-col justify-center items-center min-h-[400px]">
                                <div className="text-red-500 mb-4">{error}</div>
                                <button onClick={onClose} className="px-4 py-2 bg-slate-100 rounded-lg font-bold">Close</button>
                            </div>
                        ) : data ? (
                            <>
                                {/* Header Controls (Hidden on Print) */}
                                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50 print:hidden">
                                    <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                        <ReceiptText size={20} className="text-orange-600" />
                                        Payment Invoice
                                    </h2>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={handleDownload}
                                            className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors"
                                            title="Download PDF"
                                        >
                                            <Download size={20} />
                                        </button>
                                        <button
                                            onClick={handlePrint}
                                            className="p-2 text-slate-500 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-colors"
                                            title="Print Bill"
                                        >
                                            <Printer size={20} />
                                        </button>
                                        <button
                                            onClick={onClose}
                                            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                                        >
                                            <X size={20} />
                                        </button>
                                    </div>
                                </div>

                                {/* Bill Content (Printable Area) */}
                                <div id="receipt-download-content" className="flex-1 overflow-y-auto p-8 sm:p-10 hide-scrollbar bg-white">
                                    {/* Brand Details (Full Width Header) */}
                                    <div className="flex flex-col items-end text-right mb-6 pb-6 border-b border-dashed border-slate-200">
                                        {/* Dynamic Logo or Initials */}
                                        {data.hostel_logo_url ? (
                                            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white border border-slate-100 flex-shrink-0 shadow-sm flex items-center justify-center mb-3">
                                                <img src={data.hostel_logo_url} alt={data.hostel_name} className="w-full h-full object-contain p-1" />
                                            </div>
                                        ) : (
                                            <div className="w-14 h-14 rounded-2xl bg-orange-600 text-white flex items-center justify-center shadow-sm text-xl font-black uppercase tracking-wider mb-3">
                                                {data.hostel_name ? data.hostel_name.substring(0, 2) : 'AA'}
                                            </div>
                                        )}
                                        <h1 className="text-xl sm:text-2xl font-[1000] text-slate-900 tracking-tight leading-tight">
                                            {data.hostel_name || 'AAVASTAY'}
                                        </h1>
                                        <p className="text-sm font-medium text-slate-500 mt-1 max-w-[80%] sm:max-w-[450px] leading-relaxed line-clamp-3">
                                            {data.hostel_address}
                                        </p>

                                        {/* Owner Contact numbers right-aligned below hostel address */}
                                        {(() => {
                                            const phones = [
                                                data.admin_phone,
                                                data.secondary_phone,
                                                data.tertiary_phone
                                            ].filter(Boolean);

                                            if (phones.length === 0) return null;

                                            return (
                                                <p className="text-xs sm:text-sm font-extrabold text-slate-700 font-mono mt-1 flex items-center gap-1.5 justify-end">
                                                    <span>{phones.map(p => `+91 ${p}`).join('  |  ')}</span>
                                                </p>
                                            );
                                        })()}
                                    </div>

                                    {/* Details Grid */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
                                        {/* Accommodation Info */}
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
                                                <Building2 size={18} className="text-orange-500" />
                                                Accommodation
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Floor</span>
                                                    <span className="font-semibold text-slate-900">{data.floor_name}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Room Number</span>
                                                    <span className="font-semibold text-slate-900">{data.room_number}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Tenant Info */}
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
                                                <User size={18} className="text-blue-500" />
                                                Tenant Details
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Full Name</span>
                                                    <span className="font-semibold text-slate-900">{data.tenant_name}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">AAVA ID</span>
                                                    <span className="font-mono font-bold text-slate-600 bg-slate-50 px-1 rounded">{data.tenant_code}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Tenant ID</span>
                                                    <span className="font-mono font-bold text-slate-600 bg-slate-50 px-1 rounded">{data.local_tenant_id || '-'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Schedule & Billing */}
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
                                                <CalendarDays size={18} className="text-purple-500" />
                                                Billing Period
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Cycle</span>
                                                    <span className="font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded">
                                                        {data.billing_month && data.billing_year ? `${monthNames[data.billing_month]} ${data.billing_year}` : 'Initial Join'}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Issued On</span>
                                                    <span className="font-semibold text-slate-900">
                                                        {new Date(data.captured_at || new Date()).toLocaleDateString('en-IN')}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Payment Type</span>
                                                    <span className="font-semibold text-slate-900 uppercase">{data.payment_type.replace(/_/g, ' ')}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Transaction Status */}
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
                                                <ReceiptText size={18} className="text-emerald-500" />
                                                Transaction Details
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Txn ID</span>
                                                    <span className="font-mono font-bold text-slate-600">{data.razorpay_payment_id}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Method</span>
                                                    <span className="font-semibold text-slate-900 capitalize">{data.payment_gateway || 'Online'}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Status</span>
                                                    <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase text-xs tracking-widest">{data.status}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Line Items Detail */}
                                    {(() => {
                                        // Compute effective rent for backwards compatibility with old records that didn't store rent_amount
                                        const deposit = Number(data.security_deposit_amount) || 0;
                                        const lateFee = Number(data.late_fee_applied) || 0;
                                        const penalty = Number(data.penalty_amount) || 0;
                                        const prebooking = Number(data.prebooking_deduction_amount) || 0;
                                        const totalPaid = Number(data.amount) || 0;
                                        const storedRent = Number(data.rent_amount) || 0;
                                        // If rent_amount was stored as 0 but payment isn't penalty_only, derive it
                                        const effectiveRent = storedRent > 0 ? storedRent :
                                            (data.payment_type !== 'penalty_only' ? Math.max(0, totalPaid + prebooking - deposit - lateFee - penalty) : 0);

                                        return (
                                            <>
                                                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-200 pb-2 mb-3">
                                                    <span>Description</span>
                                                    <span>Amount</span>
                                                </div>

                                                {deposit > 0 && (
                                                    <div className="flex justify-between items-center text-sm font-semibold text-slate-800 py-2">
                                                        <span>Security Deposit (Refundable)</span>
                                                        <span>₹{deposit.toLocaleString('en-IN')}</span>
                                                    </div>
                                                )}
                                                {effectiveRent > 0 && (
                                                    <div className="flex justify-between items-center text-sm font-semibold text-slate-800 py-2">
                                                        <span>Room Rent</span>
                                                        <span>₹{effectiveRent.toLocaleString('en-IN')}</span>
                                                    </div>
                                                )}
                                                {lateFee > 0 && (
                                                    <div className="flex justify-between items-center text-sm font-semibold text-rose-600 py-2">
                                                        <span>Late Payment Penalty</span>
                                                        <span>₹{lateFee.toLocaleString('en-IN')}</span>
                                                    </div>
                                                )}
                                                {penalty > 0 && (
                                                    <div className="flex justify-between items-center text-sm font-semibold text-rose-600 py-2">
                                                        <span>Disciplinary Penalty</span>
                                                        <span>₹{penalty.toLocaleString('en-IN')}</span>
                                                    </div>
                                                )}
                                                {prebooking > 0 && (
                                                    <div className="flex justify-between items-center text-sm font-semibold text-emerald-600 py-2">
                                                        <span>Prebooking Advance Applied</span>
                                                        <span>- ₹{prebooking.toLocaleString('en-IN')}</span>
                                                    </div>
                                                )}
                                            </>
                                        );
                                    })()}

                                    {/* Payment Summary Box */}
                                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 mb-6 print:bg-white print:border-slate-200">
                                        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                            <CreditCard size={18} className="text-emerald-600" />
                                            Payment Summary
                                        </h3>

                                        <div className="flex flex-col sm:flex-row justify-end items-start sm:items-center gap-4">
                                            <div className="text-right">
                                                <div className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-1">Total Paid</div>
                                                <div className="text-4xl font-[900] text-slate-900 tracking-tight">
                                                    <span className="text-2xl text-slate-400 font-medium mr-1">₹</span>
                                                    {Number(data.amount).toLocaleString('en-IN')}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col items-center gap-1.5">
                                        <p className="text-center text-xs text-slate-400 font-medium">
                                            This is a system-generated rent invoice. For any discrepancies, please contact your hostel administration.
                                        </p>
                                        <p className="text-center font-[900] text-orange-500/80 uppercase tracking-[0.2em] text-[10px]">
                                            POWERED BY AAVASTAY
                                        </p>
                                    </div>
                                </div>
                            </>
                        ) : null}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
