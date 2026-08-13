import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building, MapPin, Crown, Leaf, Clock, Receipt, CheckCircle2, ShieldCheck, IndianRupee, Loader2, AlertCircle } from 'lucide-react';
import { useSubscription } from '@/context/SubscriptionContext';
import { getAvailablePlans } from '@/services/subscriptionService';
import { createSubscriptionOrder, loadRazorpayScript, verifySubscriptionPayment, logSubscriptionEvent } from '@/services/paymentService';
import { supabase } from '@/services/supabase';

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const round2 = (n) => Math.round(n * 100) / 100;
const GST_PERCENT = 18;

const TENURES = [1, 3, 6, 12];

export default function SubscriptionTab({ detailedHostels }) {
    const { subscriptionForHostel, invalidate, refresh } = useSubscription();

    // Sub-section navigation state ('overview' or 'pricing')
    const [activeSubTab, setActiveSubTab] = useState('overview');

    // Per-hostel plan selection: { [hostelId]: { included: boolean, months: 1|3|6|12 } }
    const [hostelPlans, setHostelPlans] = useState({});
    const [plans, setPlans] = useState([]);

    // Payment state
    const [paying, setPaying] = useState(false);
    const [payError, setPayError] = useState('');
    const [paySuccess, setPaySuccess] = useState('');

    const vistaar = useMemo(
        () => (plans || []).find((p) => Number(p.monthly_price) > 0 && p.code !== 'uday') || null,
        [plans]
    );
    const basePrice = Number(vistaar?.monthly_price ?? 2499);
    const discountForMonths = (m) => Number(vistaar?.[`discount_pct_${m}m`] ?? (m >= 12 ? 12 : 0));

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const list = await getAvailablePlans();
                if (cancelled) return;
                setPlans(list);
            } catch {
                // Plan catalog unavailable - fall back to sensible defaults.
            }
        })();
        return () => { cancelled = true; };
    }, []);

    // REALTIME: master-admin pricing edits (monthly_price / discounts) on
    // subscription_plans propagate instantly to the Billing Summary.
    useEffect(() => {
        const channel = supabase
            .channel('realtime:plans-catalog')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'subscription_plans' },
                async () => {
                    try {
                        const list = await getAvailablePlans();
                        setPlans(list);
                    } catch {
                        // Keep the last known prices on refresh failure.
                    }
                },
            )
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, []);

    // Initialize per-hostel selection (default: include every hostel on the paid plan)
    useEffect(() => {
        if (!Array.isArray(detailedHostels) || detailedHostels.length === 0) return;
        setHostelPlans((prev) => {
            const next = { ...prev };
            detailedHostels.forEach((h) => {
                if (!next[h.id]) next[h.id] = { included: true, months: 12 };
            });
            return next;
        });
    }, [detailedHostels]);

    const toggleHostelIncluded = useCallback((hostelId) => {
        setHostelPlans((prev) => ({
            ...prev,
            [hostelId]: { ...(prev[hostelId] || { included: true, months: 12 }), included: !(prev[hostelId]?.included ?? true) },
        }));
    }, []);

    const setHostelPlanMonths = useCallback((hostelId, months) => {
        setHostelPlans((prev) => ({
            ...prev,
            [hostelId]: { ...(prev[hostelId] || { included: true, months: 12 }), months },
        }));
    }, []);

    const includedHostels = useMemo(
        () => (detailedHostels || []).filter((h) => (hostelPlans[h.id]?.included ?? true)),
        [detailedHostels, hostelPlans]
    );

    const rows = useMemo(
        () => includedHostels.map((h) => {
            const months = hostelPlans[h.id]?.months ?? 12;
            const gross = round2(basePrice * months);
            const discPct = discountForMonths(months);
            const disc = discPct > 0 ? round2((gross * discPct) / 100) : 0;
            return { hostel: h, months, gross, disc, net: round2(gross - disc), discPct };
        }),
        [includedHostels, hostelPlans, basePrice]
    );

    const subtotal = useMemo(() => round2(rows.reduce((s, r) => s + r.net, 0)), [rows]);
    const totalDiscount = useMemo(() => round2(rows.reduce((s, r) => s + r.disc, 0)), [rows]);
    const gstAmt = useMemo(() => round2((subtotal * GST_PERCENT) / 100), [subtotal]);
    const total = useMemo(() => round2(subtotal + gstAmt), [subtotal, gstAmt]);

    // Overview stats
    const totalProperties = detailedHostels?.length || 0;
    const paidCount = useMemo(
        () => (detailedHostels || []).filter((h) => Number(subscriptionForHostel(h.id)?.plan?.monthly_price ?? 0) > 0).length,
        [detailedHostels, subscriptionForHostel]
    );
    const freeCount = totalProperties - paidCount;
    const expiringSoon = useMemo(
        () => (detailedHostels || []).filter((h) => {
            const validUntil = subscriptionForHostel(h.id)?.plan?.expires_at || subscriptionForHostel(h.id)?.valid_until;
            if (!validUntil) return false;
            const days = Math.ceil((new Date(validUntil) - new Date()) / 86400000);
            return days >= 0 && days <= 30;
        }).length,
        [detailedHostels, subscriptionForHostel]
    );

    // Sequential per-hostel checkout: one Razorpay order per included property.
    const handlePayNow = useCallback(async () => {
        if (paying || rows.length === 0) return;
        setPaying(true);
        setPayError('');
        setPaySuccess('');
        let lastAttempt = null; // { hostelId, orderId, planCode, tenureDays }
        try {
            const loaded = await loadRazorpayScript();
            if (!loaded) throw new Error('Payment gateway failed to load. Check your connection.');

            for (const r of rows) {
                const orderData = await createSubscriptionOrder({
                    planCode: vistaar?.code || 'vistaar',
                    hostelId: r.hostel.id,
                    tenureDays: r.months * 30,
                });
                lastAttempt = {
                    hostelId: r.hostel.id,
                    orderId: orderData.orderId,
                    planCode: vistaar?.code || 'vistaar',
                    tenureDays: r.months * 30,
                };
                await new Promise((resolve, reject) => {
                    const options = {
                        key: orderData.keyId,
                        amount: orderData.amount,
                        currency: orderData.currency,
                        name: 'Aavastay',
                        description: `${orderData.plan?.name || vistaar?.name || 'Vistaar'} Plan - ${r.months} month(s) (${r.hostel.name || 'Hostel'})`,
                        order_id: orderData.orderId,
                        theme: { color: '#ea580c' },
                        handler: async (response) => {
                            try {
                                await verifySubscriptionPayment({
                                    orderId: response.razorpay_order_id,
                                    paymentId: response.razorpay_payment_id,
                                    signature: response.razorpay_signature,
                                });
                                lastAttempt = null;
                                resolve();
                            } catch (err) {
                                reject(err);
                            }
                        },
                        modal: { ondismiss: () => reject(new Error('Payment window closed before completing.')) },
                    };
                    const rzp = new window.Razorpay(options);
                    rzp.on('payment.failed', (resp) => {
                        reject(new Error(resp?.error?.description || 'Payment failed. Please try again.'));
                    });
                    rzp.open();
                });
            }

            await invalidate();
            await refresh({ force: true });
            setPaySuccess(`Payment successful! ${rows.length} ${rows.length === 1 ? 'property is' : 'properties are'} now on the ${vistaar?.name || 'Vistaar'} plan.`);
        } catch (err) {
            // Audit: checkout aborted without paying (server derives the true
            // captured/failed state from Razorpay - this is informational).
            if (lastAttempt) {
                logSubscriptionEvent({
                    event: 'payment_cancelled',
                    hostelId: lastAttempt.hostelId,
                    planCode: lastAttempt.planCode,
                    orderId: lastAttempt.orderId,
                    tenureDays: lastAttempt.tenureDays,
                    errorMessage: err?.message,
                }).catch(() => { /* audit logging never blocks checkout */ });
            }
            setPayError(err.message || 'Could not complete the payment. Please try again.');
        } finally {
            setPaying(false);
        }
    }, [paying, rows, vistaar, invalidate, refresh]);

    const planBadge = (hostelId) => {
        const sub = subscriptionForHostel(hostelId);
        const isPaid = Number(sub?.plan?.monthly_price ?? 0) > 0;
        return isPaid
            ? { icon: Crown, cls: 'bg-amber-100 text-amber-700', text: sub?.plan?.name || 'Vistaar' }
            : { icon: Leaf, cls: 'bg-emerald-100 text-emerald-700', text: sub?.plan?.name || 'Uday' };
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
                    <Crown size={24} />
                </div>
                <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">Subscription Plan</h2>
                    <p className="text-sm font-semibold text-slate-500">Manage your current billing and subscription details.</p>
                </div>
            </div>

            {/* Sub Navigation */}
            <div className="inline-flex items-center space-x-1 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-sm">
                <button
                    onClick={() => setActiveSubTab('overview')}
                    className={`px-6 py-2.5 text-sm font-bold rounded-lg transition-all ${
                        activeSubTab === 'overview' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                    }`}
                >
                    My Subscription
                </button>
                <button
                    onClick={() => setActiveSubTab('pricing')}
                    className={`px-6 py-2.5 text-sm font-bold rounded-lg transition-all ${
                        activeSubTab === 'pricing' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                    }`}
                >
                    Pricing & Renewal
                </button>
            </div>

            <AnimatePresence mode="wait">
                {/* MY SUBSCRIPTION - Overview */}
                {activeSubTab === 'overview' && (
                    <motion.div
                        key="overview"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-6"
                    >
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-3">
                                    <Building size={20} />
                                </div>
                                <p className="text-2xl font-black text-slate-900">{totalProperties}</p>
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-0.5">Total Properties</p>
                            </div>
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-3">
                                    <Crown size={20} />
                                </div>
                                <p className="text-2xl font-black text-slate-900">{paidCount}</p>
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-0.5">On Vistaar</p>
                            </div>
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
                                    <Leaf size={20} />
                                </div>
                                <p className="text-2xl font-black text-slate-900">{freeCount}</p>
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-0.5">On Uday (Free)</p>
                            </div>
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                                    <Clock size={20} />
                                </div>
                                <p className="text-2xl font-black text-slate-900">{expiringSoon}</p>
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-0.5">Expiring in 30 Days</p>
                            </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                            <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                                    <Building size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900">Per-Property Coverage</h3>
                                    <p className="text-xs font-semibold text-slate-500">Live plan status for every property you manage</p>
                                </div>
                            </div>
                            <div className="p-5 space-y-4">
                                {detailedHostels && detailedHostels.length > 0 ? (
                                    detailedHostels.map((h) => {
                                        const sub = subscriptionForHostel(h.id);
                                        const badge = planBadge(h.id);
                                        const validUntil = sub?.plan?.expires_at || sub?.valid_until;
                                        const daysLeft = validUntil ? Math.ceil((new Date(validUntil) - new Date()) / 86400000) : null;
                                        const statusCls = daysLeft !== null && daysLeft <= 30
                                            ? 'bg-amber-100 text-amber-700'
                                            : 'bg-emerald-100 text-emerald-700';
                                        const statusText = daysLeft !== null && daysLeft <= 30
                                            ? `Expiring in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`
                                            : 'Active';
                                        return (
                                            <div key={h.id} className="p-5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-4 flex-wrap">
                                                <div className="flex items-center gap-4 min-w-0">
                                                    <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                                                        {h.logo_url ? (
                                                            <img src={h.logo_url} alt={h.name || 'Hostel Logo'} className="w-full h-full object-contain p-1" />
                                                        ) : (
                                                            <Building className="w-6 h-6 text-slate-400" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="font-extrabold text-slate-900 text-base truncate">{h.name || h.hostel_name || 'Hostel Property'}</h3>
                                                        <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-0.5 flex items-center gap-1.5">
                                                            <MapPin size={14} className="text-slate-400 shrink-0" />
                                                            <span className="truncate">{h.address || h.location || 'Address not provided'}</span>
                                                        </p>
                                                        <p className="text-xs font-semibold text-slate-400 mt-1">
                                                            {badge.text}
                                                            {validUntil ? ` · Valid till ${new Date(validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : ' · Free forever'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wide ${badge.cls}`}>
                                                        <badge.icon size={12} /> {badge.text}
                                                    </span>
                                                    <span className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wide ${statusCls}`}>{statusText}</span>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="p-10 text-center text-slate-500 font-medium">
                                        No properties assigned yet.
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* PRICING & RENEWAL - Hostels + toggle + Billing Summary */}
                {activeSubTab === 'pricing' && (
                    <motion.div
                        key="pricing"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                    >
                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
                            {/* Left: Per-Property Plan Selection */}
                            <div className="lg:col-span-3 space-y-4">
                                <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                                    <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                                                <Building size={20} />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-slate-900">Choose Properties & Plans</h3>
                                                <p className="text-xs font-semibold text-slate-500">Toggle each property onto Vistaar and pick a duration</p>
                                            </div>
                                        </div>
                                        <span className="text-xs font-black bg-slate-900 text-white px-3 py-1.5 rounded-lg shrink-0">
                                            {includedHostels.length} / {totalProperties} Selected
                                        </span>
                                    </div>

                                    {detailedHostels && detailedHostels.length > 0 ? (
                                        <div className="p-5 space-y-4">
                                            {detailedHostels.map((h) => {
                                                const plan = hostelPlans[h.id] || { included: true, months: 12 };
                                                return (
                                                    <div key={h.id} className={`rounded-2xl border-2 transition-all duration-300 p-4 ${plan.included ? 'border-indigo-200 bg-indigo-50/40' : 'border-slate-200 bg-white opacity-80'}`}>
                                                        <div className="flex items-center justify-between gap-4">
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                                                                    {h.logo_url ? (
                                                                        <img src={h.logo_url} alt={h.name || 'Hostel Logo'} className="w-full h-full object-contain p-0.5" />
                                                                    ) : (
                                                                        <Building className="w-5 h-5 text-slate-400" />
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <div className="font-extrabold text-slate-900 truncate">{h.name || h.hostel_name || 'Hostel Property'}</div>
                                                                    <div className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                                                                        <MapPin size={12} className="text-slate-400 shrink-0" />
                                                                        <span className="truncate">{h.address || h.location || 'Address not provided'}</span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Toggle: Uday (free) <-> Vistaar (paid) */}
                                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                                <button
                                                                    onClick={() => toggleHostelIncluded(h.id)}
                                                                    title={plan.included ? 'Switch back to Uday (free)' : 'Upgrade to Vistaar'}
                                                                    className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${plan.included ? 'bg-indigo-500' : 'bg-slate-300'}`}
                                                                >
                                                                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ease-in-out shadow-sm ${plan.included ? 'translate-x-6' : 'translate-x-1'}`} />
                                                                </button>
                                                                <span className={`text-[10px] font-black uppercase tracking-wide ${plan.included ? 'text-indigo-600' : 'text-slate-400'}`}>
                                                                    {plan.included ? 'Vistaar' : 'Uday'}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {plan.included && (
                                                            <div className="mt-4 flex flex-wrap gap-2">
                                                                {TENURES.map((m) => {
                                                                    const dPct = discountForMonths(m);
                                                                    return (
                                                                        <button
                                                                            key={m}
                                                                            onClick={() => setHostelPlanMonths(h.id, m)}
                                                                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                                                                plan.months === m
                                                                                    ? 'bg-slate-900 text-white shadow-md'
                                                                                    : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600'
                                                                            }`}
                                                                        >
                                                                            {m} {m === 1 ? 'Month' : 'Months'}
                                                                            {dPct > 0 && (
                                                                                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${plan.months === m ? 'bg-emerald-400 text-emerald-950' : 'bg-emerald-100 text-emerald-700'}`}>
                                                                                    Save {dPct}%
                                                                                </span>
                                                                            )}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="p-10 text-center text-slate-500 font-medium">
                                            No properties assigned yet.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right: Billing Summary */}
                            <div className="lg:col-span-2">
                                <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm lg:sticky lg:top-6 space-y-4">
                                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                                        <Receipt className="text-slate-400" size={20} />
                                        Billing Summary
                                    </h3>

                                    {paySuccess && (
                                        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
                                            <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                                            <p className="text-sm font-bold text-emerald-800">{paySuccess}</p>
                                        </div>
                                    )}
                                    {payError && (
                                        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
                                            <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
                                            <p className="text-sm font-bold text-red-700">{payError}</p>
                                        </div>
                                    )}

                                    {rows.length === 0 ? (
                                        <div className="py-8 text-center">
                                            <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                                                <Building size={22} />
                                            </div>
                                            <p className="text-sm font-semibold text-slate-500">Toggle at least one property onto Vistaar to see your bill.</p>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                                                {rows.map((r) => (
                                                    <div key={r.hostel.id} className="pb-3 border-b border-dashed border-slate-200 last:border-0 last:pb-0">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="text-sm font-bold text-slate-700 truncate">{r.hostel.name || r.hostel.hostel_name || 'Hostel'}</span>
                                                            <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg shrink-0">
                                                                {r.months} {r.months === 1 ? 'Month' : 'Months'}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mt-1">
                                                            <span>{fmtINR(r.gross)}</span>
                                                            {r.disc > 0 ? (
                                                                <span className="text-emerald-600 font-bold">Save {r.discPct}% · -{fmtINR(r.disc)}</span>
                                                            ) : (
                                                                <span>{fmtINR(r.net)}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="pt-3 space-y-2 border-t border-slate-100">
                                                {totalDiscount > 0 && (
                                                    <div className="flex items-center justify-between text-emerald-600">
                                                        <span className="font-bold text-sm">Total Discount</span>
                                                        <span className="font-bold">- {fmtINR(totalDiscount)}</span>
                                                    </div>
                                                )}
                                                <div className="flex items-center justify-between text-sm font-semibold">
                                                    <span className="text-slate-500">Subtotal</span>
                                                    <span className="font-bold text-slate-800">{fmtINR(subtotal)}</span>
                                                </div>
                                                <div className="flex items-center justify-between text-sm font-semibold">
                                                    <span className="text-slate-500">GST ({GST_PERCENT}%)</span>
                                                    <span className="font-bold text-slate-800">+ {fmtINR(gstAmt)}</span>
                                                </div>
                                                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                                    <span className="text-lg font-black text-slate-900">Total Payable</span>
                                                    <span className="text-3xl font-black text-indigo-600 tracking-tight">{fmtINR(total)}</span>
                                                </div>
                                            </div>
                                        </>
                                    )}

                                    <div className="pt-2">
                                        <button
                                            onClick={handlePayNow}
                                            disabled={rows.length === 0 || paying}
                                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            {paying ? (
                                                <>
                                                    <Loader2 className="animate-spin" size={18} /> Completing Payment...
                                                </>
                                            ) : rows.length === 0 ? (
                                                'Select Properties First'
                                            ) : (
                                                <>
                                                    <IndianRupee size={18} />
                                                    Pay & Upgrade to Vistaar ({rows.length} {rows.length === 1 ? 'Property' : 'Properties'})
                                                </>
                                            )}
                                        </button>
                                        <p className="text-center text-xs font-semibold text-slate-400 mt-3 flex items-center justify-center gap-1">
                                            <ShieldCheck size={14} /> Secured by Razorpay
                                        </p>
                                        <p className="text-center text-[11px] font-semibold text-slate-400 mt-2">
                                            {fmtINR(basePrice)} / property / month · up to {discountForMonths(12)}% off on 12-month plans
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}