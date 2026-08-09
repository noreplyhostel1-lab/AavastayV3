import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/services/supabase';
import { X, Printer, Building2 } from 'lucide-react';
import { useAdminAuth } from '@/context/AdminAuthContext';

export default function SubscriptionInvoiceModal({ isOpen, onClose, orderId, manualData }) {
    const { user, userName } = useAdminAuth();
    const [invoiceData, setInvoiceData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Dummy Company Info
    const COMPANY_INFO = {
        name: "Aavastay Technologies Pvt. Ltd.",
        addressLine1: "123 Tech Park, MG Road",
        addressLine2: "Bengaluru, Karnataka 560001",
        email: "billing@aavastay.com",
        gstin: "29XXXXX0000X1Z5"
    };

    useEffect(() => {
        if (!isOpen) {
            setInvoiceData(null);
            setError(null);
            return;
        }

        const fetchInvoice = async () => {
            if (manualData) {
                // Construct pseudo-invoice for manual grant (100% discount)
                setInvoiceData({
                    order_id: manualData.order_id,
                    invoice_number: manualData.invoice_number,
                    status: 'completed',
                    paid_at: manualData.created_at,
                    created_at: manualData.created_at,
                    razorpay_payment_id: 'MANUAL_GRANT_ACCESS',
                    subtotal: manualData.net_amount,
                    discount_total: manualData.grand_total, // Show full discount to make it 0
                    gst_total: manualData.grand_total - manualData.net_amount,
                    grand_total: 0, // It's free
                    admin_name: userName || user?.user_metadata?.name || 'Admin',
                    admin_email: user?.email || 'admin@example.com',
                    admin_phone: user?.phone || user?.user_metadata?.phone || '',
                    admin_address: user?.user_metadata?.address || '',
                    is_manual: true,
                    items: [
                        {
                            hostel_name: manualData.hostel_name || 'Assigned Property',
                            plan_name: manualData.plan_name,
                            months: manualData.months,
                            unit_price: manualData.net_amount / (manualData.months || 1),
                            gross_amount: manualData.net_amount,
                            discount_amount: manualData.net_amount, // 100% discount on item level
                            net_amount: 0, // Final net for item is 0
                            activated_start: manualData.activated_start,
                            activated_end: manualData.activated_end
                        }
                    ]
                });
                return;
            }

            if (orderId) {
                setLoading(true);
                try {
                    const { data, error } = await supabase.rpc('rpc_admin_get_invoice_details', { p_order_id: orderId });
                    if (error) throw error;
                    if (!data || !data.ok) throw new Error(data?.error || 'Failed to fetch invoice details.');
                    setInvoiceData(data);
                } catch (err) {
                    setError(err.message);
                } finally {
                    setLoading(false);
                }
            }
        };

        fetchInvoice();
    }, [isOpen, orderId, manualData, user, userName]);

    if (!isOpen) return null;

    const handlePrint = () => {
        window.print();
    };

    const fmtINR = (amount) => {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(amount) || 0);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return 'N/A';
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return createPortal(
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 sm:p-6 print:p-0 print:static print:bg-white print:z-auto bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden relative print:shadow-none print:h-auto print:max-h-none print:w-full print:rounded-none">
                
                {/* Header (Hidden in Print) */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 print:hidden bg-white sticky top-0 z-10">
                    <h2 className="text-xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
                        <Building2 className="text-emerald-500" size={24} />
                        Invoice {invoiceData?.invoice_number ? '#' + invoiceData.invoice_number : '#' + (invoiceData?.order_id?.slice(0, 8).toUpperCase() || '...')}
                    </h2>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={handlePrint}
                            disabled={loading || error || !invoiceData}
                            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 font-semibold rounded-xl hover:bg-indigo-100 transition-colors disabled:opacity-50"
                        >
                            <Printer size={18} />
                            Print
                        </button>
                        <button 
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-8 print:p-0 print:overflow-visible">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                            Loading invoice...
                        </div>
                    ) : error ? (
                        <div className="bg-red-50 text-red-600 p-6 rounded-2xl text-center">
                            <p className="font-bold">Error loading invoice</p>
                            <p className="text-sm mt-1">{error}</p>
                        </div>
                    ) : invoiceData ? (
                        <div className="max-w-3xl mx-auto print:max-w-full">
                            
                            {/* Invoice Header */}
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12 print:flex-row print:mb-8">
                                <div>
                                    <img src="/assets/logo.svg" alt="Aavastay Logo" className="h-14 md:h-16 w-auto" />
                                </div>
                                <div className="text-right">
                                    <div className="text-sm text-slate-500 font-medium leading-relaxed">
                                        {COMPANY_INFO.name}<br />
                                        {COMPANY_INFO.addressLine1}<br />
                                        {COMPANY_INFO.addressLine2}<br />
                                        GSTIN: <span className="text-slate-700 font-bold">{COMPANY_INFO.gstin}</span>
                                    </div>
                                </div>
                            </div>

                            <hr className="border-slate-200 mb-10 border-dashed" />

                            {/* Details Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-12 print:grid-cols-2 print:gap-10">
                                <div>
                                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Billed To</h3>
                                    <div className="font-bold text-lg text-slate-800">{invoiceData.admin_name || 'Admin'}</div>
                                    <div className="text-sm text-slate-600 mt-1 space-y-0.5">
                                        <p>{invoiceData.admin_email}</p>
                                        <p>{invoiceData.admin_phone}</p>
                                        {invoiceData.admin_address && <p className="max-w-xs">{invoiceData.admin_address}</p>}
                                    </div>
                                </div>
                                <div className="md:text-right print:text-right">
                                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Invoice Details</h3>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between md:justify-end gap-6">
                                            <span className="text-slate-500">Invoice No.</span>
                                            <span className="font-bold text-slate-800 uppercase">{invoiceData.invoice_number || invoiceData.order_id?.slice(0, 8)}</span>
                                        </div>
                                        <div className="flex justify-between md:justify-end gap-6">
                                            <span className="text-slate-500">Date</span>
                                            <span className="font-bold text-slate-800">{formatDate(invoiceData.paid_at)}</span>
                                        </div>
                                        <div className="flex justify-between md:justify-end gap-6">
                                            <span className="text-slate-500">Payment Ref</span>
                                            <span className="font-bold text-slate-800">{invoiceData.razorpay_payment_id || 'N/A'}</span>
                                        </div>
                                        <div className="flex justify-between md:justify-end gap-6">
                                            <span className="text-slate-500">Order ID</span>
                                            <span className="font-bold text-slate-800 break-all">{invoiceData.order_id}</span>
                                        </div>
                                        <div className="flex justify-between md:justify-end gap-6">
                                            <span className="text-slate-500">Payment Type</span>
                                            <span className="font-bold text-slate-800">{invoiceData.is_manual ? 'Manual Grant' : 'Online Payment (Razorpay)'}</span>
                                        </div>
                                        <div className="flex justify-between md:justify-end gap-6">
                                            <span className="text-slate-500">Payment Status</span>
                                            <span className={`font-bold ${invoiceData.is_manual || invoiceData.status === 'completed' ? 'text-emerald-600' : invoiceData.status === 'failed' ? 'text-red-600' : 'text-amber-600'}`}>
                                                {invoiceData.is_manual ? 'Completed' : invoiceData.status === 'completed' ? 'Paid' : (invoiceData.status || 'N/A')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Items Table */}
                            <div className="mb-10 overflow-hidden rounded-2xl border border-slate-200 print:border-none print:rounded-none">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50 print:bg-white print:border-b-2 print:border-slate-800">
                                            <th className="py-4 px-5 text-xs font-black text-slate-500 uppercase tracking-wider w-1/2">Description</th>
                                            <th className="py-4 px-5 text-xs font-black text-slate-500 uppercase tracking-wider text-right">Price</th>
                                            <th className="py-4 px-5 text-xs font-black text-slate-500 uppercase tracking-wider text-right">Discount</th>
                                            <th className="py-4 px-5 text-xs font-black text-slate-500 uppercase tracking-wider text-right">Net</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {invoiceData.items?.map((item, idx) => (
                                            <tr key={idx} className="print:border-b print:border-slate-100">
                                                <td className="py-4 px-5">
                                                    <div className="font-bold text-slate-800">{item.plan_name}</div>
                                                    <div className="text-sm text-slate-500 mt-1">Property: {item.hostel_name}</div>
                                                    <div className="text-xs font-semibold text-indigo-500 bg-indigo-50 inline-block px-2 py-0.5 rounded-md mt-2">
                                                        {item.months} {item.months === 1 ? 'Month' : 'Months'}
                                                    </div>
                                                </td>
                                                <td className="py-4 px-5 text-right font-medium text-slate-600 align-top">
                                                    {fmtINR(item.gross_amount)}
                                                </td>
                                                <td className="py-4 px-5 text-right font-medium text-emerald-600 align-top">
                                                    {item.discount_amount > 0 ? `-${fmtINR(item.discount_amount)}` : '-'}
                                                </td>
                                                <td className="py-4 px-5 text-right font-bold text-slate-900 align-top">
                                                    {fmtINR(item.net_amount)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Totals Section */}
                            <div className="flex flex-col items-end">
                                <div className="w-full max-w-sm space-y-3 text-sm">
                                    <div className="flex justify-between items-center px-4">
                                        <span className="text-slate-500 font-medium">Subtotal</span>
                                        <span className="font-bold text-slate-700">{fmtINR(invoiceData.subtotal)}</span>
                                    </div>
                                    {invoiceData.discount_total > 0 && (
                                        <div className="flex justify-between items-center px-4">
                                            <span className="text-slate-500 font-medium">Discount</span>
                                            <span className="font-bold text-emerald-600">-{fmtINR(invoiceData.discount_total)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between items-center px-4">
                                        <span className="text-slate-500 font-medium">GST (18%)</span>
                                        <span className="font-bold text-slate-700">{fmtINR(invoiceData.gst_total)}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-4 bg-slate-50 rounded-xl mt-4 print:bg-white print:border-t-2 print:border-slate-800 print:rounded-none">
                                        <span className="text-base font-black text-slate-800 uppercase tracking-widest">Grand Total</span>
                                        <span className="text-2xl font-black text-indigo-600 print:text-slate-900">{fmtINR(invoiceData.grand_total)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="mt-16 text-center text-xs font-semibold text-slate-400 print:mt-32">
                                <p>Thank you for choosing Aavastay. This is a computer-generated invoice and does not require a physical signature.</p>
                            </div>

                        </div>
                    ) : null}
                </div>
            </div>

            {/* Print Styles */}
            <style>{`
                @media print {
                    @page { margin: 2cm; }
                    body * {
                        visibility: hidden;
                    }
                    .fixed.inset-0, .fixed.inset-0 * {
                        visibility: visible;
                    }
                    .fixed.inset-0 {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        height: 100%;
                        background: white !important;
                    }
                    .print\\:hidden {
                        display: none !important;
                    }
                }
            `}</style>
        </div>,
        document.body
    );
}
