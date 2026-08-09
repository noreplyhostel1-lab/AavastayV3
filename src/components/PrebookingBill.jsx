import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Printer, Building2, User, CalendarDays, ReceiptText, CreditCard, Phone, MapPin, Download, Loader2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export default function PrebookingBill({ isOpen, onClose, data }) {
    if (!data) return null;

    const downloadingRef = useRef(false);
    const [isDownloading, setIsDownloading] = useState(false);

    // Simple handler to trigger browser print
    const handlePrint = () => {
        window.print();
    };

    const handleDownload = async () => {
        if (downloadingRef.current) return;
        downloadingRef.current = true;

        const source = document.getElementById('prebooking-download-content');
        if (!source) {
            downloadingRef.current = false;
            return;
        }
        
        setIsDownloading(true);

        // Clone the bill into an OFF-SCREEN desktop-width container.
        // NOTE: the clone must stay fully visible (no opacity tricks) —
        // html2canvas renders it transparent and the PDF comes out blank.
        // Off-screen placement + fixed desktop width make the capture
        // identical on every device and independent of scroll position.
        const clone = source.cloneNode(true);
        clone.id = 'prebooking-download-print-clone';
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

            // Scale the bill to fit ONE A4 page, preserving aspect ratio
            const fit = Math.min(
                (pageW - margin * 2) / canvas.width,
                (pageH - margin * 2) / canvas.height
            );
            const w = canvas.width * fit;
            const h = canvas.height * fit;

            pdf.addImage(imgData, 'JPEG', (pageW - w) / 2, (pageH - h) / 2, w, h);
            pdf.save(`Aavastay_PrebookingBill_${(data.reference_id || data.id.substring(0, 8)).replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`);
        } finally {
            document.body.removeChild(clone);
            downloadingRef.current = false;
            setIsDownloading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 sm:p-6 print:p-0">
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
                        {/* Header Controls (Hidden on Print) */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50 print:hidden">
                            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                <ReceiptText size={20} className="text-orange-600" />
                                Bill Overview
                            </h2>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleDownload}
                                    disabled={isDownloading}
                                    className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                                    title="Download PDF"
                                >
                                    {isDownloading ? <Loader2 size={20} className="animate-spin text-emerald-600" /> : <Download size={20} />}
                                </button>
                                <button
                                    onClick={handlePrint}
                                    className="p-2 text-slate-500 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-colors cursor-pointer"
                                    title="Print Bill"
                                >
                                    <Printer size={20} />
                                </button>
                                <button
                                    onClick={onClose}
                                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Bill Content (Printable Area) */}
                        <div id="prebooking-download-content" className="flex-1 overflow-y-auto p-8 sm:p-10 hide-scrollbar bg-white">
                            {/* Brand & Ref Header */}
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-8 pb-8 border-b border-dashed border-slate-200">
                                <div className="flex-1 min-w-0 space-y-2.5">
                                    {/* Logo & Hostel Name Row */}
                                    <div className="flex items-center gap-4">
                                        {data.hostels?.logo_url ? (
                                            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 flex-shrink-0 shadow-sm flex items-center justify-center">
                                                <img src={data.hostels.logo_url} alt={data.hostels?.name} className="w-full h-full object-contain p-1" />
                                            </div>
                                        ) : (
                                            <div className="w-14 h-14 rounded-2xl bg-orange-500 text-white flex items-center justify-center flex-shrink-0 shadow-lg shadow-orange-500/30 text-xl font-black uppercase tracking-wider">
                                                {data.hostels?.name ? data.hostels.name.substring(0, 2) : 'AA'}
                                            </div>
                                        )}
                                        <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 tracking-tight leading-tight">
                                            {data.hostels?.name || 'AAVASTAY'}
                                        </h1>
                                    </div>

                                    {/* Address starting from full left alignment under logo */}
                                    {data.hostels?.address && (
                                        <div className="flex items-start gap-1.5 text-xs sm:text-sm text-slate-600 font-medium max-w-lg pt-0.5">
                                            <MapPin size={15} className="text-orange-500 shrink-0 mt-0.5" />
                                            <span>{data.hostels.address}</span>
                                        </div>
                                    )}

                                    {/* Owner Contact numbers starting from full left alignment under logo */}
                                    {(() => {
                                        const phones = [
                                            data.hostels?.admin_phone,
                                            data.hostels?.secondary_phone,
                                            data.hostels?.tertiary_phone
                                        ].filter(Boolean);

                                        if (phones.length === 0) return null;

                                        return (
                                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-extrabold text-slate-700 font-mono">
                                                <div className="flex items-center gap-1.5 whitespace-nowrap">
                                                    <Phone size={14} className="text-orange-500 shrink-0" />
                                                    <span>+91 {phones[0].replace('+91', '').trim()}</span>
                                                </div>
                                                {phones.length > 1 && (
                                                    <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
                                                        <span className="hidden sm:inline text-slate-300">|</span>
                                                        <span>+91 {phones[1].replace('+91', '').trim()}</span>
                                                    </div>
                                                )}
                                                {phones.length > 2 && (
                                                    <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
                                                        <span className="hidden sm:inline text-slate-300">|</span>
                                                        <span>+91 {phones[2].replace('+91', '').trim()}</span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>

                                <div className="text-left sm:text-right shrink-0">
                                    <div className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-1">Reference ID</div>
                                    <div className="text-2xl font-bold text-slate-900 bg-slate-50 px-3 py-1 rounded-lg inline-block border border-slate-100">{data.reference_id || data.id.substring(0, 8)}</div>
                                    <div className="text-xs font-medium text-slate-400 mt-2">
                                        Issued: {new Date(data.created_at).toLocaleString('en-IN', {
                                            dateStyle: 'medium',
                                            timeStyle: 'short'
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Details Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8">
                                {/* Hostel Details */}
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
                                        <Building2 size={18} className="text-orange-500" />
                                        Property Details
                                    </div>
                                    <div className="space-y-2.5">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Hostel</span>
                                            <span className="font-semibold text-slate-900">{data.hostels?.name}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Floor</span>
                                            <span className="font-semibold text-slate-900">{data.floors?.name}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Room</span>
                                            <span className="font-semibold text-slate-900">{data.rooms?.room_number}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Tenant Info */}
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
                                        <User size={18} className="text-blue-500" />
                                        Tenant Details
                                    </div>
                                    <div className="space-y-2.5">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Name</span>
                                            <span className="font-semibold text-slate-900">{data.tenant_name}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Mobile</span>
                                            <span className="font-semibold text-slate-900 font-mono">{data.tenant_mobile}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Email</span>
                                            <span className="font-semibold text-slate-900">{data.tenant_email}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Pre-booker Info */}
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
                                        <User size={18} className="text-slate-400" />
                                        Guardian / Pre-booker
                                    </div>
                                    <div className="space-y-2.5">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Name</span>
                                            <span className="font-semibold text-slate-900">{data.prebooker_name}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Mobile</span>
                                            <span className="font-semibold text-slate-900 font-mono">{data.prebooker_mobile}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Dates */}
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-slate-800 font-bold border-b border-slate-100 pb-2">
                                        <CalendarDays size={18} className="text-purple-500" />
                                        Schedule
                                    </div>
                                    <div className="space-y-2.5">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Visit Date</span>
                                            <span className="font-semibold text-slate-900">{data.visit_date}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Expected Shift</span>
                                            <span className="font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded">{data.shift_date}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Payment Summary */}
                            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 mb-8 print:bg-white print:border-slate-200">
                                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                    <CreditCard size={18} className="text-green-600" />
                                    Payment Summary
                                </h3>

                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                    <div className="space-y-1">
                                        <div className="text-sm text-slate-500">Payment Method: <span className="font-semibold text-slate-900 uppercase">{data.payment_method}</span></div>
                                        <div className="text-sm text-slate-500">Token Status: <span className="font-semibold text-slate-900">{data.status}</span></div>
                                    </div>

                                    <div className="text-right">
                                        <div className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-1">Total Amount</div>
                                        <div className="text-4xl font-[900] text-slate-900 tracking-tight">
                                            <span className="text-2xl text-slate-400 font-medium mr-1">₹</span>
                                            {Number(data.amount).toLocaleString('en-IN')}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <p className="text-center text-xs text-slate-400 font-medium border-t border-slate-100 pt-6">
                                This is a system-generated token receipt. For any discrepancies, please contact your hostel administration.
                            </p>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
