import React, { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, Check, Lock, Sparkles, ShieldCheck, Loader2, AlertCircle } from 'lucide-react';
import { useSubscription } from '@/context/SubscriptionContext';
import { useNavigate } from 'react-router-dom';
import { createSubscriptionOrder, loadRazorpayScript, verifySubscriptionPayment } from '@/services/paymentService';

export default function UpgradeSubscriptionModal({ request, onClose }) {
    const { subscription, invalidate } = useSubscription();
    const navigate = useNavigate();
    const planName = subscription?.plan?.name || 'Uday';
    const planCode = subscription?.plan?.code || 'uday';
    // Price comes from the DB (subscription_plans.price_inr via the RPC).
    const priceInr = subscription?.plan?.price_inr || 2499;
    const billingPeriodDays = subscription?.plan?.billing_period_days || 30;

    const [payState, setPayState] = useState('idle'); // idle | creating | checkout | verifying | success | error
    const [payError, setPayError] = useState('');
    const [paySuccessMessage, setPaySuccessMessage] = useState('');

    const resetPay = useCallback(() => {
        setPayState('idle');
        setPayError('');
        setPaySuccessMessage('');
    }, []);

    const handleClose = useCallback(() => {
        resetPay();
        onClose();
    }, [onClose, resetPay]);

    const handleUpgradeClick = () => {
        handleClose();
        navigate('/pricing');
    };

    // Full Razorpay checkout: create order -> open checkout -> verify ->
    // grant plan (only the edge function can grant it, after signature check).
    const handlePayNow = useCallback(async () => {
        if (payState !== 'idle') return;
        setPayState('creating');
        setPayError('');
        try {
            const [loaded, orderData] = await Promise.all([
                loadRazorpayScript(),
                createSubscriptionOrder('vistaar'),
            ]);
            if (!loaded) throw new Error('Payment gateway failed to load. Check your connection.');

            setPayState('checkout');
            const options = {
                key: orderData.keyId,
                amount: orderData.amount,
                currency: orderData.currency,
                name: 'Aavastay',
                description: `${orderData.plan?.name || 'Vistaar'} Plan - ${billingPeriodDays} days`,
                order_id: orderData.orderId,
                theme: { color: '#ea580c' },
                handler: async (response) => {
                    try {
                        setPayState('verifying');
                        const result = await verifySubscriptionPayment({
                            orderId: response.razorpay_order_id,
                            paymentId: response.razorpay_payment_id,
                            signature: response.razorpay_signature,
                        });
                        await invalidate(); // clears snapshot + refreshes plan (Redis purged by DB trigger)
                        setPaySuccessMessage(
                            `Payment successful! You are now on the ${result.plan?.code || 'Vistaar'} plan.`
                        );
                        setPayState('success');
                    } catch (err) {
                        setPayError(err.message || 'Payment verification failed. If money was deducted, contact support.');
                        setPayState('error');
                    }
                },
                modal: {
                    ondismiss: () => setPayState((s) => (s === 'checkout' || s === 'verifying' ? 'idle' : s)),
                },
            };
            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', (resp) => {
                setPayError(resp?.error?.description || 'Payment failed. Please try again.');
                setPayState('error');
            });
            rzp.open();
        } catch (err) {
            setPayError(err.message || 'Could not start the payment. Please try again.');
            setPayState('error');
        }
    }, [payState, billingPeriodDays, invalidate]);

    const isAlreadyVistaar = planCode === 'vistaar';

    return (
        <AnimatePresence>
            {request && (
                <div className="fixed inset-0 z-[30000] flex items-end sm:items-center justify-center sm:p-4">
                    {/* Dim Overlay */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
                        onClick={handleClose}
                    />

                    {/* Modal Bottom Sheet (Mobile) / Centered Dialog (Desktop) */}
                    <motion.div
                        initial={{ opacity: 0, y: 40, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 40, scale: 0.98 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="relative w-full sm:max-w-[440px] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden z-10 p-6 sm:p-7 flex flex-col max-h-[85vh]"
                    >
                        {/* Mobile Pull Handle */}
                        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden shrink-0" />

                        {/* Top Bar with Icon & Close Button */}
                        <div className="flex items-start justify-between mb-5 shrink-0">
                            <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shadow-sm">
                                {payState === 'success' ? <Check size={22} strokeWidth={2.2} /> : <Lock size={22} strokeWidth={2.2} />}
                            </div>
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={payState === 'checkout' || payState === 'verifying'}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                aria-label="Close"
                            >
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        </div>

                        {/* Header Content */}
                        <div className="mb-6 shrink-0">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-orange-50 text-orange-700 text-[11px] font-bold tracking-wide uppercase mb-2">
                                <Sparkles size={11} />
                                <span>Vistaar Feature</span>
                            </div>
                            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                                {request.title || "Upgrade to Unlock"}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                                {request.message || "This feature requires an active Vistaar plan subscription."}
                            </p>
                        </div>

                        {/* Content Body */}
                        <div className="overflow-y-auto custom-scrollbar flex-1 space-y-4 pr-0.5">
                            {/* Success State */}
                            {payState === 'success' && (
                                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                                        <Check size={16} strokeWidth={3} />
                                    </div>
                                    <div>
                                        <div className="text-sm font-bold text-emerald-800">Payment Successful</div>
                                        <p className="text-xs text-emerald-700 mt-0.5 leading-relaxed">
                                            {paySuccessMessage || 'Your Vistaar plan is now active. All features are unlocked.'}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Error State */}
                            {payState === 'error' && (
                                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
                                    <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
                                    <div>
                                        <div className="text-sm font-bold text-red-700">Payment not completed</div>
                                        <p className="text-xs text-red-600 mt-0.5 leading-relaxed">{payError}</p>
                                    </div>
                                </div>
                            )}

                            {/* Feature Value Highlights */}
                            {payState !== 'success' && (
                                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 sm:p-5">
                                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                                        What you get with Vistaar
                                    </div>
                                    <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 font-medium">
                                        <li className="flex items-center gap-2.5">
                                            <div className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                                                <Check size={11} strokeWidth={3} />
                                            </div>
                                            <span>Capacity up to <strong>60 Beds per Hostel</strong></span>
                                        </li>
                                        <li className="flex items-center gap-2.5">
                                            <div className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                                                <Check size={11} strokeWidth={3} />
                                            </div>
                                            <span>Digital Rent Agreements & Govt. KYC</span>
                                        </li>
                                        <li className="flex items-center gap-2.5">
                                            <div className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                                                <Check size={11} strokeWidth={3} />
                                            </div>
                                            <span>Warden & Guard Mobile App Access</span>
                                        </li>
                                        <li className="flex items-center gap-2.5">
                                            <div className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                                                <Check size={11} strokeWidth={3} />
                                            </div>
                                            <span>Automated Reminders & Finance Ledger</span>
                                        </li>
                                    </ul>
                                </div>
                            )}

                            {/* Plan Pricing Badge */}
                            {payState !== 'success' && (
                                <div className="flex items-center justify-between px-4 py-3 bg-orange-50/60 border border-orange-100 rounded-xl">
                                    <div>
                                        <div className="text-xs font-bold text-slate-900">Vistaar Plan</div>
                                        <div className="text-[11px] text-slate-500">
                                            {isAlreadyVistaar ? 'You are on this plan' : `Currently on ${planName} (Free)`}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-base font-extrabold text-orange-600">₹{priceInr.toLocaleString('en-IN')}</span>
                                        <span className="text-[11px] text-slate-500">/{billingPeriodDays} days</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* CTA Actions */}
                        <div className="mt-6 pt-2 shrink-0 space-y-2">
                            {!isAlreadyVistaar && payState !== 'success' && (
                                <button
                                    type="button"
                                    onClick={handlePayNow}
                                    disabled={payState === 'creating' || payState === 'checkout' || payState === 'verifying'}
                                    className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-orange-600 hover:bg-orange-700 transition-all active:scale-[0.98] shadow-lg shadow-orange-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {(payState === 'creating' || payState === 'verifying') && (
                                        <Loader2 size={16} className="animate-spin" />
                                    )}
                                    {payState === 'creating' && 'Creating secure payment...'}
                                    {payState === 'verifying' && 'Confirming payment...'}
                                    {payState !== 'creating' && payState !== 'verifying' && (
                                        <>Pay ₹{priceInr.toLocaleString('en-IN')} & Upgrade to Vistaar <ArrowRight size={16} /></>
                                    )}
                                </button>
                            )}
                            {payState === 'success' && (
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 transition-all active:scale-[0.98] shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <Check size={16} /> Continue to Dashboard
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={payState === 'checkout' || payState === 'verifying'}
                                className="w-full py-2.5 px-4 font-semibold text-xs sm:text-sm text-slate-400 hover:text-slate-600 transition-colors text-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                {payState === 'error' ? 'Try again later' : `Not now, continue on ${planName}`}
                            </button>
                            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
                                <ShieldCheck size={12} />
                                <span>Secured by Razorpay · 100% money-back guarantee</span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
