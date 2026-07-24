import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Wallet, CreditCard, Receipt, Clock, CheckCircle2,
    AlertCircle, Download, FileText, IndianRupee, ShieldCheck, Search
} from 'lucide-react';
import { supabase } from '@/services/supabase';
import { useStudentAuth } from '../../../context/StudentAuthContext';
import PaymentReceipt from '../../../components/PaymentReceipt';

export default function StudentPayment() {
    const { userName } = useStudentAuth();

    const [loading, setLoading] = useState(true);
    const [activeStay, setActiveStay] = useState(null);
    const [dues, setDues] = useState(null);
    const [history, setHistory] = useState([]);
    const [processingAction, setProcessingAction] = useState(false);
    const [paymentStatusText, setPaymentStatusText] = useState("Processing...");
    const [showOverlayWarning, setShowOverlayWarning] = useState(false);
    const [showReceiptId, setShowReceiptId] = useState(null);
    const [alertState, setAlertState] = useState({ show: false, title: "", message: "", type: "info" });

    // Refs to track realtime channels for safe cleanup
    const settingsSubRef = useRef(null);
    const paymentsSubRef = useRef(null);
    const isMountedRef = useRef(true);

    // ─── OPTIMIZED: Single unified data fetch ───
    const fetchPaymentData = useCallback(async (isInitialLoad = false) => {
        try {
            if (isInitialLoad) setLoading(true);

            // PARALLEL FETCH: Stay + Dues in one shot (no sequential blocking)
            const [stayResult, dueResult] = await Promise.all([
                supabase.rpc('get_my_active_stay'),
                supabase.rpc('rpc_get_payment_due')
            ]);

            if (!isMountedRef.current) return;

            const stayData = stayResult.data;
            const dueData = dueResult.data;

            if (stayData) {
                // Fetch settings in parallel with processing (non-blocking)
                const { data: settingsData } = await supabase
                    .from('admin_hostel_settings')
                    .select('online_payments_enabled')
                    .eq('hostel_id', stayData.hostel_id)
                    .single();

                if (!isMountedRef.current) return;

                const paymentsEnabled = settingsData ? settingsData.online_payments_enabled : true;

                setActiveStay({
                    ...stayData,
                    online_payments_enabled: paymentsEnabled
                });

                if (dueData) setDues(dueData);

                // Fetch history using the tenant_id from stay context (no extra auth call needed!)
                const { data: historyData } = await supabase
                    .from('tenant_payments')
                    .select('id, amount, status, payment_type, billing_month, billing_year, captured_at, created_at, razorpay_payment_id')
                    .eq('stay_id', stayData.stay_id)
                    .eq('status', 'captured')
                    .order('created_at', { ascending: false })
                    .limit(20);

                if (!isMountedRef.current) return;

                if (historyData) {
                    const mNames = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                    setHistory(historyData.map(tx => ({
                        id: tx.id,
                        date: tx.captured_at || tx.created_at,
                        amount: tx.amount,
                        status: tx.status,
                        month: tx.billing_month && tx.billing_year ? `${mNames[tx.billing_month]} Rent ${tx.billing_year}` : tx.payment_type,
                        razorpay_payment_id: tx.razorpay_payment_id
                    })));
                }
            }
        } catch (error) {
            console.error("Error fetching payment data:", error);
        } finally {
            if (isMountedRef.current) setLoading(false);
        }
    }, []);

    // ─── FIXED: Realtime subscriptions with proper cleanup ───
    useEffect(() => {
        isMountedRef.current = true;

        // Initial data load
        fetchPaymentData(true);

        // Realtime setup (deferred slightly to allow state to populate)
        let settingsChannel = null;
        let paymentsChannel = null;
        let setupTimeout = null;

        setupTimeout = setTimeout(async () => {
            try {
                const { data: stayInfo } = await supabase.rpc('get_my_active_stay');
                if (!isMountedRef.current || !stayInfo?.hostel_id || !stayInfo?.stay_id) return;

                const ts = Date.now();

                // Channel 1: Admin settings toggle (live UI switch)
                settingsChannel = supabase
                    .channel(`student-settings-${stayInfo.hostel_id}-${ts}`)
                    .on('postgres_changes', {
                        event: '*',
                        schema: 'public',
                        table: 'admin_hostel_settings',
                        filter: `hostel_id=eq.${stayInfo.hostel_id}`
                    }, (payload) => {
                        if (isMountedRef.current && payload.new?.online_payments_enabled !== undefined) {
                            setActiveStay(prev => prev ? { ...prev, online_payments_enabled: payload.new.online_payments_enabled } : prev);
                        }
                    })
                    .subscribe();

                // Channel 2: Payment changes (auto-refresh on new payments)
                paymentsChannel = supabase
                    .channel(`student-payments-${stayInfo.stay_id}-${ts}`)
                    .on('postgres_changes', {
                        event: 'INSERT',
                        schema: 'public',
                        table: 'tenant_payments',
                        filter: `stay_id=eq.${stayInfo.stay_id}`
                    }, () => {
                        if (isMountedRef.current) fetchPaymentData(false);
                    })
                    .subscribe();

                settingsSubRef.current = settingsChannel;
                paymentsSubRef.current = paymentsChannel;
            } catch (e) {
                console.error("Realtime setup error:", e);
            }
        }, 100); // Small delay prevents React Strict Mode double-fire race

        return () => {
            isMountedRef.current = false;
            if (setupTimeout) clearTimeout(setupTimeout);
            if (settingsSubRef.current) {
                supabase.removeChannel(settingsSubRef.current);
                settingsSubRef.current = null;
            }
            if (paymentsSubRef.current) {
                supabase.removeChannel(paymentsSubRef.current);
                paymentsSubRef.current = null;
            }
            // Also cleanup any channels created but not yet assigned to refs
            if (settingsChannel && settingsChannel !== settingsSubRef.current) {
                supabase.removeChannel(settingsChannel);
            }
            if (paymentsChannel && paymentsChannel !== paymentsSubRef.current) {
                supabase.removeChannel(paymentsChannel);
            }
        };
    }, [fetchPaymentData]);

    // ─── Razorpay Script Loader (Cached) ───
    const loadRazorpay = useCallback(() => {
        return new Promise((resolve) => {
            if (window.Razorpay) return resolve(true);
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    }, []);

    // ─── OPTIMIZED: Payment Handler with Parallel Loading ───
    const handlePayment = async () => {
        if (!activeStay || !dues) return;
        
        if (dues.total_amount === 0) {
            setProcessingAction(true);
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) throw new Error("Authentication session missing.");

                const { data: zeroPaymentData, error: zeroPaymentErr } = await supabase.rpc('rpc_process_zero_rupee_prebooking_payment', {
                    p_stay_id: activeStay.stay_id,
                    p_billing_month: dues.billing_month,
                    p_billing_year: dues.billing_year,
                    p_total_amount: dues.total_amount,
                    p_security_deposit: dues.security_deposit_amount || 0,
                    p_rent: dues.rent_amount || 0,
                    p_late_fee: dues.late_fee_amount || 0,
                    p_penalty_amount: dues.penalty_amount || 0,
                    p_prebooking_deduction: dues.prebooking_deduction || 0,
                    p_payment_type: dues.payment_type || 'combined'
                });

                if (zeroPaymentErr || !zeroPaymentData.success) {
                    throw new Error(zeroPaymentErr?.message || zeroPaymentData?.error || "Failed to process prebooking payment.");
                }

                setAlertState({ show: true, title: "Payment Successful", message: "Rent cleared using Prebooking Balance!", type: "success" });
                fetchPaymentData(false);
                if (zeroPaymentData.payment_id) {
                    setShowReceiptId(zeroPaymentData.payment_id);
                }
            } catch (err) {
                setAlertState({ show: true, title: "Error", message: err.message, type: "error" });
            } finally {
                setProcessingAction(false);
            }
            return;
        }

        setProcessingAction(true);

        const shufflingTexts = ["Initiating...", "Securing Connection...", "Generating Order...", "Authenticating..."];
        let textIndex = 0;
        setPaymentStatusText(shufflingTexts[0]);
        const textInterval = setInterval(() => {
            textIndex = (textIndex + 1) % shufflingTexts.length;
            setPaymentStatusText(shufflingTexts[textIndex]);
        }, 800);

        try {
            // PARALLEL: Load Razorpay SDK + Get Auth Session simultaneously
            const [loaded, { data: { session } }] = await Promise.all([
                loadRazorpay(),
                supabase.auth.getSession()
            ]);

            if (!loaded) {
                setAlertState({ show: true, title: "Connection Error", message: "Payment gateway failed to load. Check your internet connection.", type: "error" });
                setProcessingAction(false);
                return;
            }
            if (!session) throw new Error("Authentication session missing.");

            // Create Order via Edge Function
            const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-payment-order`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    amount: dues.total_amount,
                    currency: 'INR',
                    paymentType: dues.payment_type,
                    stayId: activeStay.stay_id,
                    billingMonth: dues.billing_month,
                    billingYear: dues.billing_year,
                    securityDepositAmount: dues.security_deposit_amount,
                    rentAmount: dues.rent_amount,
                    penaltyAmount: dues.penalty_amount || 0
                })
            });

            const orderData = await res.json();
            if (!res.ok) {
                setAlertState({ show: true, title: "Order Creation Failed", message: `Error: ${orderData.error || 'Failed to create order.'}`, type: "error" });
                setProcessingAction(false);
                return;
            }

            const options = {
                key: orderData.keyId,
                amount: orderData.amount,
                currency: orderData.currency,
                name: 'Aavastay',
                description: dues.payment_type === 'combined'
                    ? 'Security Deposit + First Month Rent'
                    : 'Monthly Rent',
                order_id: orderData.orderId,
                prefill: {
                    name: activeStay.full_name,
                    email: activeStay.email,
                    contact: activeStay.mobile
                },
                theme: { color: '#ea580c' },
                handler: async (response) => {
                    try {
                        const captureRes = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/capture-payment`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${session.access_token}`
                            },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                stayId: activeStay.stay_id,
                                paymentType: dues.payment_type,
                                totalAmount: dues.total_amount,
                                securityDepositAmount: dues.security_deposit_amount || 0,
                                rentAmount: dues.rent_amount || 0,
                                lateFeeAmount: dues.late_fee_amount || 0,
                                penaltyAmount: dues.penalty_amount || 0,
                                prebookingDeductionAmount: dues.prebooking_deduction || 0,
                                billingMonth: dues.billing_month,
                                billingYear: dues.billing_year
                            })
                        });

                        const captureData = await captureRes.json();
                        if (!captureRes.ok) throw new Error(captureData.error);

                        setShowOverlayWarning(false);
                        setProcessingAction(false);
                        setAlertState({ show: true, title: "Payment Successful", message: "Payment successful! Your rent is now cleared.", type: "success" });
                        fetchPaymentData(false);

                        if (captureData.payment?.id) {
                            setShowReceiptId(captureData.payment.id);
                        }
                    } catch (captureErr) {
                        setShowOverlayWarning(false);
                        setProcessingAction(false);
                        setAlertState({ show: true, title: "Capture Failed", message: `Payment capture failed: ${captureErr.message}`, type: "error" });
                    }
                },
                modal: {
                    ondismiss: () => {
                        setProcessingAction(false);
                        setShowOverlayWarning(false);
                    }
                }
            };

            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', function (response) {
                setAlertState({ show: true, title: "Payment Failed", message: `Payment failed: ${response.error.description}`, type: "error" });
                setProcessingAction(false);
                setShowOverlayWarning(false);
            });

            clearInterval(textInterval);
            setPaymentStatusText("Awaiting Payment Completion...");
            setShowOverlayWarning(true);
            rzp.open();

        } catch (error) {
            clearInterval(textInterval);
            console.error("Payment flow error:", error);
            setAlertState({ show: true, title: "Unexpected Error", message: error.message || "An unexpected error occurred.", type: "error" });
            setProcessingAction(false);
            setShowOverlayWarning(false);
        }
    };

    const monthNames = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    if (loading) {
        return (
            <div className="flex items-center justify-center p-20">
                <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-12 relative dark:bg-slate-900">
            <AnimatePresence>
                {alertState.show && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 10 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 10 }}
                            className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-6 max-w-sm w-full text-center border-t-4 flex flex-col items-center"
                            style={{ 
                                borderColor: alertState.type === 'success' ? '#10b981' : 
                                             alertState.type === 'error' ? '#ef4444' : '#f97316' 
                            }}
                        >
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${
                                alertState.type === 'success' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' : 
                                alertState.type === 'error' ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 
                                'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
                            }`}>
                                {alertState.type === 'success' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
                            </div>
                            
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">
                                {alertState.title}
                            </h3>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-6">
                                {alertState.message}
                            </p>
                            
                            <button
                                onClick={() => setAlertState(prev => ({ ...prev, show: false }))}
                                className="w-full py-3 px-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
                            >
                                Okay
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            <AnimatePresence>
                {showOverlayWarning && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-white rounded-[2rem] shadow-2xl p-8 max-w-sm w-full text-center border-t-4 border-orange-500 overflow-hidden relative"
                        >
                            <div className="absolute -top-12 -left-12 w-32 h-32 bg-orange-100 rounded-full blur-3xl opacity-50"></div>
                            <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-rose-100 rounded-full blur-3xl opacity-50"></div>

                            <div className="mx-auto w-20 h-20 bg-gradient-to-tr from-orange-100 to-rose-50 rounded-2xl flex items-center justify-center mb-6 shadow-sm border border-orange-100/50 relative z-10">
                                <AlertCircle className="text-orange-600 size-10" />
                            </div>

                            <h3 className="text-xl sm:text-2xl font-[900] text-slate-800 mb-3 relative z-10 tracking-tight">Payment in Progress</h3>

                            <p className="text-sm sm:text-base text-slate-500 font-medium mb-8 leading-relaxed relative z-10">
                                Please <strong className="text-orange-600 font-bold bg-orange-50 px-1 rounded">do not close or refresh</strong> this window while the payment gateway is open.
                            </p>

                            <div className="flex justify-center items-center gap-3 relative z-10 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                <div className="w-4 h-4 rounded-full border-2 border-orange-500 border-t-transparent animate-spin"></div>
                                <span className="text-xs font-[800] text-slate-600 uppercase tracking-widest">{paymentStatusText}</span>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            {/* Header Section */}
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-4 sm:px-0">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-[1000] tracking-tight text-slate-900 dark:text-white">Payments</h1>
                    <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1 font-medium">Manage your rent, dues, and payment history.</p>
                </div>
                {activeStay && (
                    <div className="flex items-center gap-3 bg-white dark:bg-slate-900 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm w-full md:w-auto">
                        <div className="w-10 h-10 bg-slate-900 dark:bg-slate-800 text-white rounded-full flex items-center justify-center font-bold text-sm shrink-0 shadow-inner border border-slate-700">
                            #{activeStay.room_number || 'N/A'}
                        </div>
                        <div className="flex-1 overflow-hidden pr-2">
                            <p className="text-[10px] sm:text-[11px] font-bold tracking-widest text-slate-400 uppercase leading-none mb-1.5 truncate">
                                {activeStay.hostel_name || 'Hostel'}
                            </p>
                            <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-none">
                                Active Stay
                            </p>
                        </div>
                    </div>
                )}
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 px-4 sm:px-0">
                {/* Active Statement Column */}
                <div className="lg:col-span-7 space-y-4 sm:space-y-6">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                        <Wallet size={20} className="text-orange-500" />
                        Current Statement
                    </h3>

                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                        {dues?.payment_required ? (
                            <>
                                <div className="p-6 sm:p-8">
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-8 gap-4 sm:gap-0">
                                        <div>
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Total Amount Due</p>
                                            <div className="flex flex-wrap items-baseline gap-1">
                                                <IndianRupee size={24} className="text-slate-400 dark:text-slate-500 font-bold sm:size-[28px]" />
                                                <h2 className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tighter">
                                                    {dues.total_amount.toLocaleString()}
                                                </h2>
                                            </div>
                                        </div>
                                        <div className="self-start bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-widest flex items-center gap-1.5 border border-orange-100 dark:border-orange-500/20">
                                            <AlertCircle size={14} /> Due Now
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2">Bill Breakdown</p>
                                        {dues.line_items.map((item, idx) => (
                                            <div key={idx} className="flex justify-between items-center py-2">
                                                <span className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-semibold">{item.label}</span>
                                                <span className="text-sm sm:text-base text-slate-900 dark:text-white font-black">₹{item.amount.toLocaleString()}</span>
                                            </div>
                                        ))}
                                        {(dues.prebooking_deduction && dues.prebooking_deduction > 0) ? (
                                            <div className="flex justify-between items-center py-2 text-emerald-600 dark:text-emerald-400">
                                                <span className="text-sm sm:text-base font-bold flex items-center gap-1"><ShieldCheck size={16} /> Prebooking Advance Applied</span>
                                                <span className="text-sm sm:text-base font-black">- ₹{dues.prebooking_deduction.toLocaleString()}</span>
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                                <div className="bg-slate-50 dark:bg-slate-800 p-6 sm:px-8 border-t border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
                                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold">
                                        <ShieldCheck size={18} className="text-emerald-500 dark:text-emerald-400" />
                                        <span>Secured by Razorpay</span>
                                    </div>
                                    <button
                                        onClick={handlePayment}
                                        disabled={processingAction || activeStay.online_payments_enabled === false}
                                        className={`w-full sm:w-auto px-6 sm:px-8 py-3.5 font-black text-sm sm:text-base rounded-xl transition-all flex items-center justify-center gap-2 ${activeStay.online_payments_enabled === false
                                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed text-xs sm:text-xs tracking-wider'
                                            : processingAction
                                                ? 'bg-orange-600 opacity-70 cursor-not-allowed shadow-none active:scale-100 text-white'
                                                : 'bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-600/20 active:scale-[0.98]'
                                            }`}
                                    >
                                        {activeStay.online_payments_enabled === false
                                            ? 'Disabled by authorities, pay Offline / Cash'
                                            : processingAction
                                                ? paymentStatusText
                                                : dues.total_amount === 0 
                                                    ? 'Clear Dues with Prebooking'
                                                    : `Pay ₹${dues.total_amount.toLocaleString()}`
                                        }
                                        {activeStay.online_payments_enabled !== false && !processingAction && <CreditCard size={18} />}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="p-8 sm:p-12 text-center flex flex-col items-center">
                                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 dark:bg-emerald-500/10 rounded-full flex items-center justify-center mb-4 sm:mb-6 border border-emerald-100 dark:border-emerald-500/20">
                                    <CheckCircle2 size={32} className="text-emerald-500 sm:size-[36px]" />
                                </div>
                                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">You're all caught up!</h3>
                                <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium max-w-xs mx-auto">No pending dues for this billing cycle.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* History Column */}
                <div className="lg:col-span-5 space-y-4 sm:space-y-6">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                        <Receipt size={20} className="text-slate-400 dark:text-slate-500" />
                        Transaction History
                    </h3>

                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                        {history.length > 0 ? (
                            <div className="divide-y divide-slate-50 dark:divide-slate-800/50">
                                {history.map((tx) => (
                                    <div key={tx.id} className="p-4 sm:p-5 flex items-start sm:items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group cursor-default gap-4">
                                        <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-50 dark:bg-slate-800 group-hover:bg-white dark:group-hover:bg-slate-700/50 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0 transition-colors">
                                                <FileText size={18} className="sm:size-[20px]" />
                                            </div>
                                            <div className="space-y-0.5 sm:space-y-1">
                                                <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight">
                                                    {tx.month}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                                    <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400">
                                                        {new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                    </span>
                                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                                                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                                                        {tx.status}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">₹{tx.amount.toLocaleString()}</p>
                                            <button
                                                onClick={() => setShowReceiptId(tx.id)}
                                                className="text-slate-400 dark:text-slate-500 hover:text-orange-600 dark:hover:text-orange-400 mt-1 flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wider justify-end w-full sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                                            >
                                                Invoice <Download size={12} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-8 sm:p-12 text-center flex flex-col items-center">
                                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                                    <Search size={20} className="text-slate-300 dark:text-slate-600 sm:size-[24px]" />
                                </div>
                                <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">No transactions</p>
                                <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">Your payment history will appear here.</p>
                            </div>
                        )}
                        {history.length > 0 && (
                            <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800/50">
                                <button className="w-full py-2 text-xs sm:text-sm font-black text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors uppercase tracking-widest">
                                    View All Past Receipts
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Receipt Modal */}
            {showReceiptId && (
                <PaymentReceipt paymentId={showReceiptId} onClose={() => setShowReceiptId(null)} />
            )}
        </div>
    );
}
