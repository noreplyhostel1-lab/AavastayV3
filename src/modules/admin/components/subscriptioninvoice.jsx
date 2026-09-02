import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    X, 
    Download, 
    Printer, 
    CheckCircle2, 
    AlertCircle, 
    Building2, 
    MapPin, 
    Mail, 
    Phone,
    User, 
    Receipt, 
    Calendar, 
    ShieldCheck, 
    CreditCard,
    FileText
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { supabase } from '@/services/supabase';

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDateTime = (dateStr) => {
    if (!dateStr) return '';
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return String(dateStr);
        return `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
    } catch {
        return String(dateStr);
    }
};

// Utility to convert numbers to Indian currency words
function numberToWordsINR(num) {
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const numStr = Number(num || 0).toFixed(2);
    const [wholePart, decimalPart] = numStr.split('.');
    let n = parseInt(wholePart, 10);

    if (n === 0) return 'Zero Rupees Only';

    function inWords(val) {
        let str = '';
        if (val >= 10000000) {
            str += inWords(Math.floor(val / 10000000)) + 'Crore ';
            val %= 10000000;
        }
        if (val >= 100000) {
            str += inWords(Math.floor(val / 100000)) + 'Lakh ';
            val %= 100000;
        }
        if (val >= 1000) {
            str += inWords(Math.floor(val / 1000)) + 'Thousand ';
            val %= 1000;
        }
        if (val >= 100) {
            str += inWords(Math.floor(val / 100)) + 'Hundred ';
            val %= 100;
        }
        if (val > 0) {
            if (str !== '') str += 'and ';
            if (val < 20) str += a[val];
            else str += b[Math.floor(val / 10)] + (val % 10 !== 0 ? ' ' + a[val % 10] : ' ');
        }
        return str;
    }

    let words = inWords(n).trim() + ' Rupees';
    const paise = parseInt(decimalPart, 10);
    if (paise > 0) {
        words += ' and ' + inWords(paise).trim() + ' Paise';
    }
    return words + ' Only';
}

export default function SubscriptionInvoiceModal({
    isOpen,
    onClose,
    invoiceData = null,
    hostelId = null,
    logId = null
}) {
    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const downloadContainerRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;

        loadInvoiceData();
    }, [isOpen, invoiceData, hostelId, logId]);

    const loadInvoiceData = async () => {
        setLoading(true);
        try {
            let baseData = invoiceData || {};

            const isExplicitTrial = Boolean(
                baseData?.event === 'master_assignment' ||
                baseData?.is_trial === true ||
                baseData?._is_trial === true ||
                baseData?.isTrial === true ||
                String(baseData?.status || '').toLowerCase().includes('trial') ||
                String(baseData?.plan_name || '').toLowerCase().includes('trial') ||
                String(logId || '').startsWith('trial-') ||
                (Number(baseData?.amount ?? baseData?.amount_total) === 0 && baseData?.plan_code !== 'uday' && baseData?.amount !== undefined)
            );

            if (logId || hostelId) {
                const isSyntheticTrial = String(logId || '').startsWith('trial-');
                const rpcLogId = isSyntheticTrial || isExplicitTrial ? null : (logId ? Number(logId) : null);
                const { data, error } = await supabase.rpc('rpc_get_subscription_invoice_details', {
                    p_log_id: rpcLogId,
                    p_hostel_id: hostelId || null
                });
                if (!error && data?.ok) {
                    if (isExplicitTrial) {
                        baseData = {
                            ...data,
                            ...baseData,
                            is_trial: true,
                            event: 'master_assignment',
                            status: 'Trial Plan',
                            amount: 0,
                            amount_total: 0,
                            plan_name: 'Vistaar Trial Plan'
                        };
                    } else {
                        baseData = data;
                    }
                }
            }

            if (isExplicitTrial) {
                baseData = {
                    ...baseData,
                    is_trial: true,
                    event: 'master_assignment',
                    status: 'Trial Plan',
                    amount: 0,
                    amount_total: 0,
                    plan_name: 'Vistaar Trial Plan'
                };
            }

            // Enrich admin details from admins table if missing
            if (!baseData.admin_phone || !baseData.admin_address) {
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    const { data: adminRecord } = await supabase
                        .from('admins')
                        .select('name, email, phone, secondary_phone, address')
                        .eq('id', user.id)
                        .maybeSingle();

                    if (adminRecord) {
                        baseData = {
                            ...baseData,
                            admin_name: baseData.admin_name || adminRecord.name,
                            admin_email: baseData.admin_email || adminRecord.email,
                            admin_phone: baseData.admin_phone || adminRecord.phone || adminRecord.secondary_phone,
                            admin_address: baseData.admin_address || adminRecord.address
                        };
                    }
                }
            }

            const formatted = formatInvoiceData(baseData);
            setInvoice(formatted);
        } catch (err) {
            console.error('Error fetching subscription invoice:', err);
            const fallback = formatInvoiceData(invoiceData || {});
            setInvoice(fallback);
        } finally {
            setLoading(false);
        }
    };

    const formatInvoiceData = (raw) => {
        const isTrial = Boolean(
            raw?.event === 'master_assignment' ||
            raw?.status === 'Trial Plan' ||
            raw?.is_trial === true ||
            raw?._is_trial === true ||
            raw?.isTrial === true ||
            String(raw?.plan_name || '').toLowerCase().includes('trial') ||
            String(raw?.name || '').toLowerCase().includes('trial') ||
            (Number(raw?.amount ?? raw?.amount_total) === 0 && raw?.plan_code !== 'uday' && raw?.amount !== undefined)
        );

        const amountTotal = isTrial ? 0 : Number(raw?.amount ?? raw?.amount_total ?? 0);
        // For trial, calculate standard base price to show in Taxable Subtotal before 100% discount
        const trialMonthlyPrice = Number(raw?.plan?.monthly_price ?? raw?.monthly_price ?? raw?.plan_monthly_price ?? 2199);
        const months = raw?.tenure_months ?? (raw?.tenure_days ? Math.round(raw.tenure_days / 30) : 1);
        const trialOriginalTotal = isTrial ? Math.round(trialMonthlyPrice * months * 100) / 100 : amountTotal;
        const trialOriginalBase = isTrial ? Math.round((trialOriginalTotal / 1.18) * 100) / 100 : 0;
        const trialDiscount = isTrial ? trialOriginalBase : 0;

        const amountBase = isTrial ? trialOriginalBase : (raw?.amount_base ? Number(raw.amount_base) : Math.round((amountTotal / 1.18) * 100) / 100);
        const amountGst = isTrial ? 0 : (raw?.amount_gst ? Number(raw.amount_gst) : Math.round((amountTotal - amountBase) * 100) / 100);
        const cgst = isTrial ? 0 : Math.round((amountGst / 2) * 100) / 100;
        const sgst = isTrial ? 0 : Math.round((amountGst - cgst) * 100) / 100;

        // Global 5-digit invoice numbers: AVS/INV/00001 for paid/failed, AVS/BILL/TRIAL/00001 for trial
        const isSyntheticTrialId = String(raw?.id || '').startsWith('trial-');
        const fallbackNum = String(raw?.id || 1).padStart(5, '0');
        const invoiceNum = raw?.invoice_number || (isTrial || isSyntheticTrialId ? `AVS/BILL/TRIAL/${fallbackNum}` : `AVS/INV/${fallbackNum}`);
        const issueDate = raw?.invoice_date || raw?.created_at || new Date().toISOString();
        const validFrom = raw?.valid_from || raw?.created_at || raw?._start || issueDate;
        const validUntil = raw?.valid_until || raw?.expiry_at || raw?._end || null;

        const statusRaw = raw?.status || (raw?.event === 'payment_failed' ? 'Failed' : amountTotal === 0 ? 'Free Forever' : 'Paid');
        const status = isTrial ? 'Trial Plan' : statusRaw;
        const isFailed = status === 'Failed' || raw?.event === 'payment_failed';

        // Combine invoice support: meta.hostels = [{hostel_id, hostel_name, months, tenure_days, gross, disc, net, gst, total}]
        const metaHostels = raw?.meta?.hostels || raw?.hostels || null;
        const hasCombine = Array.isArray(metaHostels) && metaHostels.length > 1;

        return {
            invoiceNumber: invoiceNum,
            issueDate: issueDate,
            status: status,
            isTrial: isTrial,
            isFailed: isFailed,
            errorMessage: raw?.error_message || raw?.meta?.reason || raw?.reason || '',
            planName: isTrial ? 'Vistaar Trial Plan' : (raw?.plan_name || (raw?.plan_code === 'uday' ? 'Uday Free Plan' : 'Vistaar Plan Upgrade')),
            planCode: raw?.plan_code || 'vistaar',
            tenureMonths: months,
            tenureLabel: `${months} Month${months === 1 ? '' : 's'}`,
            validFrom: validFrom,
            validUntil: validUntil,
            amountTotal: isTrial ? 0 : amountTotal,
            amountBase: isTrial ? trialOriginalBase : amountBase,
            trialDiscount: trialDiscount,
            trialOriginalTotal: trialOriginalTotal,
            amountGst: isTrial ? 0 : amountGst,
            cgst: isTrial ? 0 : cgst,
            sgst: isTrial ? 0 : sgst,
            sacCode: '998313',
            currency: raw?.currency || 'INR',
            paymentMethod: isTrial ? 'Trial Grant — Master Admin' : isFailed ? 'Online / Razorpay (Failed)' : (raw?.payment_method || 'Online / Razorpay Gateway'),
            paymentId: isTrial ? 'TRIAL-' + invoiceNum.replace(/\//g, '-') : isFailed ? (raw?.razorpay_payment_id || 'FAILED') : (raw?.razorpay_payment_id || raw?.payment_id || 'PAY_VERIFIED_ONLINE'),
            orderId: isTrial ? 'TRIAL-' + invoiceNum.replace(/\//g, '-') : (raw?.razorpay_order_id || raw?.order_id || 'ORD_SUB_SECURE'),
            hostelName: hasCombine ? `${metaHostels.length} Properties (Combine)` : (raw?.hostel_name || raw?.name || 'AavaStay Property Branch'),
            hostelAddress: raw?.hostel_address || raw?.address || 'Address on record, Indore, MP',
            adminName: raw?.admin_name || raw?.name || 'Rajan Mishra',
            adminEmail: raw?.admin_email || raw?.email || 'admin@aavastay.com',
            adminPhone: raw?.admin_phone || raw?.phone || raw?.secondary_phone || '',
            adminAddress: raw?.admin_address || raw?.address || raw?.hostel_address || 'Address on record',
            hostels: hasCombine ? metaHostels : null,
            rawMeta: raw?.meta || null
        };
    };

    const handlePrint = () => {
        window.print();
    };

    const handleDownloadPdf = async () => {
        if (isDownloading || !invoice) return;
        setIsDownloading(true);

        const source = document.getElementById('subscription-invoice-render-node');
        if (!source) {
            setIsDownloading(false);
            return;
        }

        // Clone off-screen for crisp desktop-width A4 capture
        const clone = source.cloneNode(true);
        clone.id = 'subscription-invoice-pdf-clone';
        clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
        clone.style.cssText = [
            'position:fixed',
            'top:0',
            'left:-9999px',
            'width:794px',
            'height:auto',
            'max-height:none',
            'overflow:visible',
            'padding:32px',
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
            const margin = 8;

            const fit = Math.min(
                (pageW - margin * 2) / canvas.width,
                (pageH - margin * 2) / canvas.height
            );
            const w = canvas.width * fit;
            const h = canvas.height * fit;

            pdf.addImage(imgData, 'JPEG', (pageW - w) / 2, (pageH - h) / 2, w, h);
            pdf.save(`Tax_Invoice_${invoice.invoiceNumber.replace(/\//g, '_')}.pdf`);
        } catch (err) {
            console.error('Failed to generate invoice PDF:', err);
        } finally {
            if (document.body.contains(clone)) {
                document.body.removeChild(clone);
            }
            setIsDownloading(false);
        }
    };

    if (!isOpen) return null;

    const isPaid = invoice?.status === 'Paid' || invoice?.status === 'Active';
    const isFailed = invoice?.status === 'Failed';

    const modalContent = (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100000] flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto bg-slate-950/80 backdrop-blur-xs">
                {/* Backdrop Click Dismiss */}
                <div className="fixed inset-0" onClick={onClose} />

                {/* Main Modal Shell */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.97, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: 12 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="relative w-full max-w-3xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 my-auto flex flex-col max-h-[94vh]"
                >
                    {/* Top Bar: Clean Action Row with Close Button */}
                    <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-200 bg-white shrink-0">
                        <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                                Subscription Tax Invoice
                            </span>
                            <span className="hidden sm:inline-block text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-bold">
                                GST Compliant
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handlePrint}
                                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-all cursor-pointer"
                                title="Print Invoice"
                            >
                                <Printer size={14} />
                                <span>Print</span>
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer"
                                aria-label="Close"
                            >
                                <X size={17} strokeWidth={2.5} />
                            </button>
                        </div>
                    </div>

                    {/* Scrollable Printable Document Area */}
                    <div className="overflow-y-auto bg-white flex-1">
                        {loading && !invoice ? (
                            <div className="py-20 text-center space-y-3 bg-white">
                                <div className="w-9 h-9 border-3 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
                                <p className="text-xs font-bold text-slate-500">Generating authentic tax invoice...</p>
                            </div>
                        ) : invoice ? (
                            /* ========================================================================= */
                            /* REAL-WORLD TAX INVOICE DOCUMENT (CRISP WHITE PAPER CANVAS) */
                            /* ========================================================================= */
                            <div 
                                id="subscription-invoice-render-node"
                                ref={downloadContainerRef}
                                className="bg-white text-slate-900 p-4 sm:p-7 md:p-8 space-y-5 sm:space-y-6 text-xs sm:text-sm font-sans"
                            >
                                {/* 1. HERO SECTION: Responsive Brand Header (Mobile: Row1=Logo+Name, Row2=Address, Row3=GST/CIN/PAN | Desktop: 2-Column) */}
                                <div className="pb-1 sm:pb-2">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
                                        {/* Row 1 on Mobile: Logo + Company Name side by side | Left Column on Desktop: Logo */}
                                        <div className="flex items-center gap-2.5 xs:gap-3 sm:gap-0 shrink-0">
                                            {/* Circular Aavastay Logo */}
                                            <div className="w-11 h-11 xs:w-13 xs:h-13 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-white border-2 border-slate-200/80 flex-shrink-0 shadow-xs flex items-center justify-center p-1.5 sm:p-2">
                                                <img src="/assets/logo.svg" alt="Aavastay Logo" className="w-full h-full object-contain rounded-full" />
                                            </div>

                                            {/* Mobile-Only Company Name (stacked in same row as logo) */}
                                            <div className="sm:hidden flex-1 min-w-0">
                                                <h1 className="text-xs xs:text-sm font-[1000] text-slate-900 tracking-tight leading-snug">
                                                    Aavastay Technologies private limited
                                                </h1>
                                            </div>
                                        </div>

                                        {/* Company Details (Name on Desktop, Address & Tax Info on Both) */}
                                        <div className="flex flex-col sm:items-end text-left sm:text-right space-y-1 sm:space-y-1">
                                            {/* Desktop-Only Company Name */}
                                            <h1 className="hidden sm:block text-base sm:text-xl font-[1000] text-slate-900 tracking-tight leading-tight">
                                                Aavastay Technologies private limited
                                            </h1>

                                            {/* Company Address (Row 2 on Mobile) */}
                                            <p className="text-[10px] xs:text-[11px] sm:text-sm font-medium text-slate-500 max-w-full sm:max-w-[480px] leading-relaxed">
                                                E-3, Sant Asharam Nagar Phase - II, 80 Feet Road, Baghmugaliya, Bhopal, Madhya Pradesh, 462043
                                            </p>

                                            {/* GSTIN | PAN | CIN Tax Identifiers */}
                                            <div className="font-mono text-[8.5px] xs:text-[9.5px] sm:text-[11px] font-bold text-slate-600 pt-0.5 sm:pt-1">
                                                <div className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 max-w-full">
                                                    <span className="whitespace-nowrap">GSTIN: 23AAGCA1234F1ZQ</span>
                                                    <span className="text-slate-300">|</span>
                                                    <span className="whitespace-nowrap">PAN: AAGCA1234F</span>
                                                    <span className="text-slate-300">|</span>
                                                    <span className="whitespace-nowrap">CIN: U72900MP2024PTC012345</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* 2. BILL DETAILS SECTION HEADER (Centered with Left & Right Half Lines) */}
                                <div className="relative flex items-center justify-center pt-2 pb-1">
                                    <div className="grow border-t border-slate-300" />
                                    <span className="shrink-0 px-4 sm:px-6 text-xs sm:text-sm font-[1000] tracking-widest uppercase text-slate-800 bg-white">
                                        Bill Details
                                    </span>
                                    <div className="grow border-t border-slate-300" />
                                </div>

                                {/* 3. BILL DETAILS TWO-COLUMN LAYOUT */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pb-2 text-xs">
                                    {/* Left Column: Bill To (Customer Details from admins table) */}
                                    <div className="space-y-1.5 text-xs">
                                        <span className="text-xs sm:text-sm font-[1000] uppercase tracking-wider text-slate-900 block pb-0.5 border-b border-slate-200/90">
                                            Bill To
                                        </span>
                                        <p className="font-black text-slate-900 text-xs sm:text-sm">
                                            {invoice.adminName}
                                        </p>
                                        {invoice.adminPhone ? (
                                            <p className="text-slate-600 font-semibold font-mono flex items-center gap-1.5 text-[11px]">
                                                <Phone size={12} className="text-slate-400 shrink-0" />
                                                <span>{invoice.adminPhone}</span>
                                            </p>
                                        ) : null}
                                        <p className="text-slate-600 font-medium flex items-center gap-1.5">
                                            <Mail size={12} className="text-slate-400 shrink-0" />
                                            <span>{invoice.adminEmail}</span>
                                        </p>
                                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed flex items-start gap-1.5">
                                            <MapPin size={12} className="text-slate-400 shrink-0 mt-0.5" />
                                            <span>{invoice.adminAddress}</span>
                                        </p>
                                        <p className="text-[11px] text-slate-700 font-bold flex items-center gap-1.5 pt-0.5">
                                            <Building2 size={12} className="text-orange-500 shrink-0" />
                                            <span>Property Branch: <strong className="text-slate-900 font-extrabold">{invoice.hostelName}</strong></span>
                                        </p>
                                    </div>

                                    {/* Right Column: Invoice Reference Details */}
                                    <div className="space-y-1.5 sm:border-l sm:border-slate-200 sm:pl-6 text-xs">
                                        <span className="text-xs sm:text-sm font-[1000] uppercase tracking-wider text-slate-900 block pb-0.5 border-b border-slate-200/90">
                                            Invoice Reference Details
                                        </span>
                                        <div className="space-y-1 font-mono text-xs text-slate-700">
                                            <p>
                                                <span className="text-slate-500 font-sans text-[11px] font-semibold">Invoice No: </span>
                                                <strong className="text-slate-900 font-black">{invoice.invoiceNumber}</strong>
                                            </p>
                                            <p>
                                                <span className="text-slate-500 font-sans text-[11px] font-semibold">Date of Payment: </span>
                                                <strong className="text-slate-800 font-mono text-[11px]">
                                                    {formatDateTime(invoice.issueDate)}
                                                </strong>
                                            </p>
                                            <p className="text-[11px]">
                                                <span className="text-slate-500 font-sans font-semibold">Payment Mode: </span>
                                                <strong className="text-slate-800 font-sans font-bold">{invoice.paymentMethod}</strong>
                                            </p>
                                            <p className="text-[11px]">
                                                <span className="text-slate-500 font-sans font-semibold">Order ID: </span>
                                                <strong className="text-slate-800">{invoice.orderId}</strong>
                                            </p>
                                            <p className="text-[11px]">
                                                <span className="text-slate-500 font-sans font-semibold">Payment ID: </span>
                                                <strong className="text-slate-800">{invoice.paymentId}</strong>
                                            </p>
                                            <p className="text-[11px]">
                                                <span className="text-slate-500 font-sans font-semibold">Payment Status: </span>
                                                {invoice.isTrial ? (
                                                    <span className="text-amber-800 font-black font-sans uppercase bg-amber-50 border border-amber-200 px-2 py-0.5 rounded text-[10px]">
                                                        Trial Plan
                                                    </span>
                                                ) : (
                                                    <span className="text-emerald-700 font-bold font-sans uppercase">{invoice.status}</span>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* FAILED BANNER - red banner with reason when payment_failed invoice */}
                                {invoice.isFailed && (
                                    <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 flex items-start gap-2.5">
                                        <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
                                        <div className="space-y-1">
                                            <p className="text-xs font-black uppercase tracking-wider">Payment Failed</p>
                                            <p className="text-xs font-semibold leading-relaxed">{invoice.errorMessage || 'Payment could not be captured. This invoice is marked as Failed.'}</p>
                                        </div>
                                    </div>
                                )}

                                {/* 3. ITEMIZED TAX INVOICE SECTION (RESPONSIVE) - supports combine cart hostels */}
                                <div>
                                    {/* Mobile Card Layout (< sm) */}
                                    <div className="sm:hidden space-y-3">
                                        {invoice.hostels && invoice.hostels.length > 1 ? (
                                            invoice.hostels.map((h, idx) => {
                                                const hMonths = h.months || 1;
                                                const hTenure = `${hMonths} Month${hMonths===1?'':'s'}`;
                                                const hNet = h.net != null ? Number(h.net) : invoice.amountBase / invoice.hostels.length;
                                                return (
                                                    <div key={h.hostel_id || idx} className="bg-slate-50/80 rounded-xl border border-slate-200 p-3.5 space-y-3">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="space-y-0.5">
                                                                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">#{idx+1} {h.hostel_name}</span>
                                                                <h4 className="font-black text-slate-900 text-xs sm:text-sm">{invoice.planName} — {h.hostel_name}</h4>
                                                            </div>
                                                            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-md bg-purple-950 text-purple-200 font-mono shrink-0 shadow-2xs">{hTenure}</span>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed">Cloud platform license for {h.hostel_name} — rent agreements, AI verification, visitor passes & accounts.</p>
                                                        <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs">
                                                            <div>
                                                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight block">Taxable Value</span>
                                                                <span className="font-mono font-bold text-slate-800">{fmtINR(hNet)}</span>
                                                            </div>
                                                            <div className="text-right">
                                                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight block">Amount (INR)</span>
                                                                <span className="font-mono font-black text-slate-900 text-sm">{fmtINR(hNet)}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="bg-slate-50/80 rounded-xl border border-slate-200 p-3.5 space-y-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="space-y-0.5">
                                                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">#1 Service Description</span>
                                                        <h4 className="font-black text-slate-900 text-xs sm:text-sm">{invoice.planName}</h4>
                                                    </div>
                                                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-md bg-purple-950 text-purple-200 font-mono shrink-0 shadow-2xs">
                                                        {invoice.tenureLabel}
                                                    </span>
                                                </div>

                                                <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                                                    Cloud platform license for student management, rent agreements, AI verification, visitor passes & accounts.
                                                </p>

                                                <div className="text-[10px] font-bold text-orange-700 bg-orange-50 border border-orange-200/60 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                                                    <span>Coverage:</span>
                                                    <span className="font-mono">
                                                        {new Date(invoice.validFrom).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                        {' → '}
                                                        {invoice.validUntil ? new Date(invoice.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Ongoing'}
                                                    </span>
                                                </div>

                                                <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs">
                                                    <div>
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight block">Taxable Value</span>
                                                        <span className="font-mono font-bold text-slate-800">{fmtINR(invoice.amountBase)}</span>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight block">Amount (INR)</span>
                                                        <span className="font-mono font-black text-slate-900 text-sm">{fmtINR(invoice.amountBase)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Tablet & Desktop Table Layout (>= sm) */}
                                    <div className="hidden sm:block overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-slate-900 text-white text-[10px] sm:text-[11px] uppercase tracking-wider font-bold">
                                                    <th className="py-2.5 px-3 rounded-l-md w-10 text-center">#</th>
                                                    <th className="py-2.5 px-3">Service Description</th>
                                                    <th className="py-2.5 px-3 text-center">Tenure</th>
                                                    <th className="py-2.5 px-3 text-right">Taxable Value</th>
                                                    <th className="py-2.5 px-3 rounded-r-md text-right">Amount (INR)</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200 text-xs">
                                                {invoice.hostels && invoice.hostels.length > 1 ? (
                                                    invoice.hostels.map((h, idx) => {
                                                        const hMonths = h.months || 1;
                                                        const hTenure = `${hMonths} Month${hMonths===1?'':'s'}`;
                                                        const hNet = h.net != null ? Number(h.net) : 0;
                                                        return (
                                                            <tr key={h.hostel_id || idx}>
                                                                <td className="py-3 px-3 text-center font-mono font-bold text-slate-500">{idx+1}</td>
                                                                <td className="py-3 px-3">
                                                                    <div className="font-black text-slate-900 text-xs sm:text-sm">{invoice.planName} — {h.hostel_name}</div>
                                                                    <div className="text-[11px] text-slate-500 font-medium leading-relaxed mt-0.5">Cloud platform license for {h.hostel_name} — rent agreements, visitor passes & accounts.</div>
                                                                    <div className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded inline-block mt-1">Coverage: {new Date(invoice.validFrom).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} → {invoice.validUntil ? new Date(invoice.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Ongoing'}</div>
                                                                </td>
                                                                <td className="py-3 px-3 text-center font-mono font-bold text-purple-900 whitespace-nowrap">{hTenure}</td>
                                                                <td className="py-3 px-3 text-right font-mono font-bold text-slate-800 whitespace-nowrap">{fmtINR(hNet)}</td>
                                                                <td className="py-3 px-3 text-right font-mono font-black text-slate-900 whitespace-nowrap">{fmtINR(hNet)}</td>
                                                            </tr>
                                                        );
                                                    })
                                                ) : (
                                                    <tr>
                                                        <td className="py-3 px-3 text-center font-mono font-bold text-slate-500">1</td>
                                                        <td className="py-3 px-3">
                                                            <div className="font-black text-slate-900 text-xs sm:text-sm">
                                                                {invoice.planName}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500 font-medium leading-relaxed mt-0.5">
                                                                Cloud platform license for student management, rent agreements, AI verification, visitor passes & accounts.
                                                            </div>
                                                            <div className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded inline-block mt-1">
                                                                Coverage: {new Date(invoice.validFrom).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                {' → '}
                                                                {invoice.validUntil ? new Date(invoice.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Ongoing'}
                                                            </div>
                                                        </td>
                                                        <td className="py-3 px-3 text-center font-mono font-bold text-purple-900 whitespace-nowrap">{invoice.tenureLabel}</td>
                                                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-800 whitespace-nowrap">{fmtINR(invoice.amountBase)}</td>
                                                        <td className="py-3 px-3 text-right font-mono font-black text-slate-900 whitespace-nowrap">{fmtINR(invoice.amountBase)}</td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* 4. TOTALS & TAX BREAKDOWN (SPLIT ROW) */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
                                    {/* Left: Amount in Words & Payment Reference */}
                                    <div className="space-y-3">
                                        <div>
                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-0.5">
                                                Invoice Amount in Words:
                                            </span>
                                            <p className="text-xs font-extrabold text-slate-800 italic bg-slate-50 p-2 rounded border border-slate-200/80">
                                                {numberToWordsINR(invoice.amountTotal)}
                                            </p>
                                        </div>

                                        <div className="text-[11px] text-slate-600 space-y-1 bg-slate-50 p-3 rounded border border-slate-200/80">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                                                Payment & Transaction Information:
                                            </span>
                                            <p><strong>Payment Mode:</strong> {invoice.paymentMethod}</p>
                                            <p className="font-mono text-[10px]"><strong>Payment Ref:</strong> {invoice.paymentId}</p>
                                            <p className="font-mono text-[10px]"><strong>Order ID:</strong> {invoice.orderId}</p>
                                        </div>
                                    </div>

                                    {/* Right: Structured Tax Calculation Table */}
                                    <div className="space-y-2 text-xs">
                                        <div className="flex justify-between text-slate-600 py-1 border-b border-slate-100">
                                            <span>Taxable Subtotal:</span>
                                            <span className="font-bold text-slate-900 font-mono">{fmtINR(invoice.amountBase)}</span>
                                        </div>
                                        {invoice.isTrial && (
                                            <div className="flex justify-between text-emerald-700 font-bold py-1 border-b border-emerald-100 bg-emerald-50 px-2 rounded">
                                                <span>Trial Discount – 100%:</span>
                                                <span className="font-bold font-mono">- {fmtINR(invoice.trialDiscount || invoice.amountBase)}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between text-slate-600 py-1 border-b border-slate-100">
                                            <span>Central GST (CGST @ 9.0%):</span>
                                            <span className="font-bold text-slate-800 font-mono">{fmtINR(invoice.cgst)}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-600 py-1 border-b border-slate-100">
                                            <span>State GST (SGST @ 9.0%):</span>
                                            <span className="font-bold text-slate-800 font-mono">{fmtINR(invoice.sgst)}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-700 py-1 font-semibold border-b border-slate-200">
                                            <span>Total GST Tax (18.0%):</span>
                                            <span className="font-bold text-slate-900 font-mono">{fmtINR(invoice.amountGst)}</span>
                                        </div>

                                        {/* Final Invoice Total */}
                                        <div className="flex justify-between items-center pt-2 text-sm sm:text-base font-black bg-slate-900 text-white p-3 rounded-lg mt-2 shadow-xs">
                                            <span className="uppercase tracking-wider text-xs sm:text-sm">Total Amount Paid</span>
                                            <span className="text-base sm:text-lg font-mono text-[#ea580c]">
                                                {fmtINR(invoice.amountTotal)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* 5. SIGNATORY & LEGAL COMPLIANCE FOOTER */}
                                <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-slate-500">
                                    <p className="text-center sm:text-left leading-relaxed">
                                        This is a computer-generated tax invoice issued in accordance with Section 31 of the CGST Act, 2017.<br className="hidden sm:inline" />
                                        No physical signature is required.
                                    </p>
                                    <div className="text-center sm:text-right shrink-0">
                                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-bold border border-slate-200">
                                            <ShieldCheck size={13} className="text-emerald-600" />
                                            <span>Authorized Digital Signatory</span>
                                        </div>
                                        <p className="text-[9px] text-slate-400 mt-0.5">AavaStay Platform Billing Division</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="py-12 text-center text-slate-500 font-semibold bg-white rounded-xl">
                                No invoice record found for this selection.
                            </div>
                        )}
                    </div>

                    {/* Bottom Modal Actions */}
                    <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-center gap-3 sm:gap-4 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-2.5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs sm:text-sm transition-all cursor-pointer shadow-2xs active:scale-[0.98]"
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadPdf}
                            disabled={isDownloading || !invoice}
                            className="px-6 py-2.5 rounded-full bg-[#ea580c] hover:bg-[#c2410c] text-white font-extrabold text-xs sm:text-sm transition-all cursor-pointer shadow-md active:scale-[0.98] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isDownloading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    <span>Generating PDF...</span>
                                </>
                            ) : (
                                <>
                                    <Download size={15} strokeWidth={2.5} />
                                    <span>Download Invoice</span>
                                </>
                            )}
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );

    return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
