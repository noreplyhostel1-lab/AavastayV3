import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence, animate } from 'framer-motion';
import { 
    Buildings, 
    MapPin, 
    Clock, 
    Receipt, 
    CheckCircle, 
    ShieldCheck, 
    CurrencyInr, 
    CircleNotch, 
    WarningCircle, 
    CaretDown, 
    CaretUp, 
    ClockCounterClockwise, 
    Sparkle, 
    Lightning, 
    Stack, 
    MagnifyingGlass, 
    ArrowsDownUp, 
    Check, 
    Plus,
    CalendarBlank, 
    CalendarCheck, 
    Package, 
    Funnel, 
    CreditCard, 
    Flame, 
    ArrowRight,
    ArrowsClockwise 
} from '@phosphor-icons/react';
import { useSubscription } from '@/context/SubscriptionContext';
import { getAvailablePlans, getHostelPaymentHistory } from '@/services/subscriptionService';
import { createSubscriptionOrder, loadRazorpayScript, verifySubscriptionPayment } from '@/services/paymentService';
import { supabase } from '@/services/supabase';
import SubscriptionInvoiceModal from './subscriptioninvoice';

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const round2 = (n) => Math.round(n * 100) / 100;
const GST_PERCENT = 18;

const TENURES = [1, 3, 6, 12];

/**
 * AnimatedPriceCounter - Alternating Cascading Number Shuffler
 * Shuffles digit-by-digit in an alternating wave: even digits roll DOWN, odd digits roll UP,
 * with a staggered cascade delay across numbers.
 */
function AnimatedPriceCounter({ value, className = '', prefix = '₹' }) {
    const formatted = `${prefix}${Number(value || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

    const chars = formatted.split('');

    return (
        <span className={`inline-flex items-baseline overflow-hidden tabular-nums font-mono align-baseline ${className}`}>
            {chars.map((char, i) => {
                const rightIdx = chars.length - 1 - i;
                const isEven = i % 2 === 0;

                // Alternating directions: even characters slide top-to-bottom, odd characters slide bottom-to-top
                const initialY = isEven ? '-125%' : '125%';
                const exitY = isEven ? '125%' : '-125%';
                const staggerDelay = i * 0.026; // Smooth staggered cascade delay

                return (
                    <span key={rightIdx} className="inline-block relative overflow-hidden h-[1.18em] leading-none align-baseline">
                        <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                                key={`${rightIdx}-${char}`}
                                initial={{ y: initialY, opacity: 0 }}
                                animate={{ y: '0%', opacity: 1 }}
                                exit={{ y: exitY, opacity: 0 }}
                                transition={{
                                    type: 'spring',
                                    stiffness: 380,
                                    damping: 22,
                                    mass: 0.55,
                                    delay: staggerDelay,
                                }}
                                className="inline-block leading-none"
                            >
                                {char}
                            </motion.span>
                        </AnimatePresence>
                    </span>
                );
            })}
        </span>
    );
}

export default function SubscriptionTab({ detailedHostels }) {
    const { subscriptionForHostel, invalidate, refresh } = useSubscription();

    // Sub-section navigation state ('overview' or 'pricing')
    const [activeSubTab, setActiveSubTab] = useState('overview');

    // Filter & Search states for Per-Property Coverage
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'vistaar' | 'uday' | 'expiring'
    const [sortBy, setSortBy] = useState('default'); // 'default' | 'name-asc' | 'expiry-soon' | 'plan'
    const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
    const sortDropdownRef = useRef(null);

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

    // Per-hostel subscription history (tenure + expiry of every purchase, active or expired)
    const [historyMap, setHistoryMap] = useState({});
    const [historyLoading, setHistoryLoading] = useState({});
    const [expandedHostel, setExpandedHostel] = useState(null);

    // Subscription Invoice Modal State
    const [invoiceModalState, setInvoiceModalState] = useState({
        isOpen: false,
        invoiceData: null,
        hostelId: null,
        logId: null
    });

    const openInvoiceModal = useCallback((data = null, hostelId = null, logId = null) => {
        setInvoiceModalState({
            isOpen: true,
            invoiceData: data,
            hostelId: hostelId,
            logId: logId
        });
    }, []);

    const closeInvoiceModal = useCallback(() => {
        setInvoiceModalState((prev) => ({ ...prev, isOpen: false }));
    }, []);

    // Close sort dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target)) {
                setIsSortDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const loadHistory = useCallback(async (hostelId, force = false) => {
        if (!hostelId || (!force && historyMap[hostelId])) return;
        setHistoryLoading((p) => ({ ...p, [hostelId]: true }));
        try {
            const rows = await getHostelPaymentHistory(hostelId);
            setHistoryMap((p) => ({ ...p, [hostelId]: rows }));
        } catch {
            setHistoryMap((p) => ({ ...p, [hostelId]: [] }));
        } finally {
            setHistoryLoading((p) => ({ ...p, [hostelId]: false }));
        }
    }, [historyMap]);

    const toggleHistory = useCallback((hostelId) => {
        const next = expandedHostel === hostelId ? null : hostelId;
        setExpandedHostel(next);
        if (next) loadHistory(next);
    }, [expandedHostel, loadHistory]);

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

    // REALTIME: master-admin pricing edits on subscription_plans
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

    // REALTIME: master assignment / payment -> hostel billing record + history
    // When master grants Trial (master_assignment) or payment succeeds, hostel_subscriptions
    // flips and a payment log is written. Clear cached history so expanded "Purchase History"
    // instantly shows the new Trial Plan row with its tenure (1/3/6/12) and carry-forwarded covers dates.
    useEffect(() => {
        const ch = supabase
            .channel('realtime:hostel-billing-history')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'hostel_subscriptions' }, () => {
                setHistoryMap({});
                if (expandedHostel) loadHistory(expandedHostel, true);
            })
            .subscribe();
        return () => { supabase.removeChannel(ch); };
    }, [expandedHostel, loadHistory]);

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
        () => (detailedHostels || []).filter((h) => {
            const sub = subscriptionForHostel(h.id);
            return Number(sub?.plan?.price_inr ?? sub?.plan?.monthly_price ?? 0) > 0;
        }).length,
        [detailedHostels, subscriptionForHostel]
    );
    const freeCount = totalProperties - paidCount;
    const expiringSoon = useMemo(
        () => (detailedHostels || []).filter((h) => {
            const sub = subscriptionForHostel(h.id);
            const validUntil = sub?.valid_until ?? sub?.plan?.expires_at ?? sub?.plan?.valid_until;
            if (!validUntil) return false;
            const days = Math.ceil((new Date(validUntil) - new Date()) / 86400000);
            return days >= 0 && days <= 30;
        }).length,
        [detailedHostels, subscriptionForHostel]
    );

    // Filter & Sort properties for Per-Property Coverage
    const filteredHostels = useMemo(() => {
        if (!detailedHostels || detailedHostels.length === 0) return [];
        
        let result = [...detailedHostels];

        // 1. Text Search (Hostel Name or Address)
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            result = result.filter(h => 
                (h.name || h.hostel_name || '').toLowerCase().includes(q) ||
                (h.address || h.location || '').toLowerCase().includes(q)
            );
        }

        // 2. Status Filter
        if (statusFilter !== 'all') {
            result = result.filter(h => {
                const sub = subscriptionForHostel(h.id);
                const isPaid = Number(sub?.plan?.price_inr ?? sub?.plan?.monthly_price ?? 0) > 0;
                const validUntil = sub?.valid_until ?? sub?.plan?.expires_at ?? sub?.plan?.valid_until;
                const daysLeft = validUntil ? Math.ceil((new Date(validUntil) - new Date()) / 86400000) : null;

                if (statusFilter === 'vistaar') return isPaid;
                if (statusFilter === 'uday') return !isPaid;
                if (statusFilter === 'expiring') return daysLeft !== null && daysLeft >= 0 && daysLeft <= 30;
                return true;
            });
        }

        // 3. Sorting
        if (sortBy === 'name-asc') {
            result.sort((a, b) => (a.name || a.hostel_name || '').localeCompare(b.name || b.hostel_name || ''));
        } else if (sortBy === 'expiry-soon') {
            result.sort((a, b) => {
                const subA = subscriptionForHostel(a.id);
                const subB = subscriptionForHostel(b.id);
                const valA = subA?.valid_until ?? subA?.plan?.expires_at ?? subA?.plan?.valid_until;
                const valB = subB?.valid_until ?? subB?.plan?.expires_at ?? subB?.plan?.valid_until;
                if (!valA && !valB) return 0;
                if (!valA) return 1;
                if (!valB) return -1;
                return new Date(valA).getTime() - new Date(valB).getTime();
            });
        } else if (sortBy === 'plan') {
            result.sort((a, b) => {
                const subA = subscriptionForHostel(a.id);
                const subB = subscriptionForHostel(b.id);
                const isPaidA = Number(subA?.plan?.price_inr ?? subA?.plan?.monthly_price ?? 0) > 0;
                const isPaidB = Number(subB?.plan?.price_inr ?? subB?.plan?.monthly_price ?? 0) > 0;
                return isPaidB - isPaidA;
            });
        }

        return result;
    }, [detailedHostels, searchQuery, statusFilter, sortBy, subscriptionForHostel]);

    // Payment Gateway Checkout
    const handlePayNow = useCallback(async () => {
        if (paying || rows.length === 0) return;
        setPaying(true);
        setPayError('');
        setPaySuccess('');
        try {
            const loaded = await loadRazorpayScript();
            if (!loaded) throw new Error('Payment gateway failed to load. Check your connection.');

            const orderData = await createSubscriptionOrder({
                planCode: vistaar?.code || 'vistaar',
                hostels: rows.map((r) => ({ hostelId: r.hostel.id, tenureDays: r.months * 30 })),
            });

            await new Promise((resolve, reject) => {
                const totalLabel = rows.length === 1 ? `${rows[0].months} month(s)` : `${rows.length} properties`;
                const options = {
                    key: orderData.keyId,
                    amount: orderData.amount,
                    currency: orderData.currency,
                    name: 'Aavastay',
                    description: `${orderData.plan?.name || vistaar?.name || 'Vistaar'} Plan - ${totalLabel} · ${fmtINR(total)} total`,
                    order_id: orderData.orderId,
                    theme: { color: '#f97316' },
                    handler: async (response) => {
                        try {
                            await verifySubscriptionPayment({
                                orderId: response.razorpay_order_id,
                                paymentId: response.razorpay_payment_id,
                                signature: response.razorpay_signature,
                            });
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

            await invalidate();
            await refresh({ force: true });
            setHistoryMap({});
            rows.forEach((r) => loadHistory(r.hostel.id, true));
            setPaySuccess(`Payment successful! ${rows.length} ${rows.length === 1 ? 'property is' : 'properties are'} now on the ${vistaar?.name || 'Vistaar'} plan.`);
        } catch (err) {
            setPayError(err.message || 'Could not complete the payment. Please try again.');
        } finally {
            setPaying(false);
        }
    }, [paying, rows, vistaar, invalidate, refresh, total]);

    // High-contrast, executive plan badge configuration (NO CROWN OR STAR ICONS)
    const planBadge = (hostelId) => {
        const sub = subscriptionForHostel(hostelId);
        const isPaid = Number(sub?.plan?.price_inr ?? sub?.plan?.monthly_price ?? 0) > 0;
        const isTrial = sub?.plan?.code === 'vistaar' && sub?.plan?.price_inr === 0 && isPaid === false && sub?.plan?.name?.toLowerCase().includes('trial');

        if (isPaid) {
            return {
                icon: ShieldCheck,
                badgeCls: 'bg-orange-500 text-white font-extrabold shadow-sm',
                text: sub?.plan?.name || 'VISTAAR',
                tier: 'Paid Tier'
            };
        }
        if (isTrial) {
            return {
                icon: Sparkles,
                badgeCls: 'bg-indigo-600 text-white font-extrabold shadow-sm',
                text: 'TRIAL PLAN',
                tier: 'Master Promo'
            };
        }
        return {
            icon: Package,
            badgeCls: 'bg-slate-800 text-white font-bold',
            text: sub?.plan?.name || 'UDAY',
            tier: 'Free Tier'
        };
    };

    return (
        <div className="space-y-6">
            {/* Header Card with Aavastay Orange Vibe Icon & Full-Width Subtitle */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 md:p-6 shadow-sm">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
                    {/* Title Block: Icon + Title in 1 Row, Subtitle below taking Full Width */}
                    <div className="space-y-1.5 min-w-0 flex-1">
                        {/* Top Row: Reduced Icon Size + Reduced Text Size in the SAME row */}
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-orange-50 text-orange-600 border border-orange-200/80 rounded-xl flex items-center justify-center shadow-2xs shrink-0">
                                <Stack size={18} weight="duotone" className="sm:hidden" />
                                <Stack size={22} weight="duotone" className="hidden sm:block" />
                            </div>
                            <h2 className="text-base sm:text-lg md:text-xl font-black text-slate-900 tracking-tight">
                                Subscription & Plan Coverage
                            </h2>
                        </div>
                        {/* Subtitle text: Starts from the starting of the card (full width) */}
                        <p className="text-xs sm:text-sm font-semibold text-slate-500 leading-relaxed">
                            Manage live property entitlements, per-branch features, and renewals.
                        </p>
                    </div>

                    {/* Sub Navigation Bar with Fluid Framer Motion Pill - Full Width on Mobile */}
                    <div className="grid grid-cols-2 sm:flex sm:items-center p-1 bg-slate-100 border border-slate-200 rounded-xl w-full lg:w-auto shadow-2xs shrink-0">
                        <button
                            onClick={() => setActiveSubTab('overview')}
                            className={`relative px-2.5 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                                activeSubTab === 'overview' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            {activeSubTab === 'overview' && (
                                <motion.div
                                    layoutId="activeSubTabIndicator"
                                    className="absolute inset-0 bg-orange-500 rounded-lg shadow-sm"
                                    transition={{ type: 'spring', bounce: 0.15, duration: 0.35 }}
                                />
                            )}
                            <span className="relative z-10 flex items-center gap-1 sm:gap-1.5 font-extrabold whitespace-nowrap">
                                <Buildings size={15} weight="duotone" /> My Subscription
                            </span>
                        </button>

                        <button
                            onClick={() => setActiveSubTab('pricing')}
                            className={`relative px-2.5 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                                activeSubTab === 'pricing' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            {activeSubTab === 'pricing' && (
                                <motion.div
                                    layoutId="activeSubTabIndicator"
                                    className="absolute inset-0 bg-orange-500 rounded-lg shadow-sm"
                                    transition={{ type: 'spring', bounce: 0.15, duration: 0.35 }}
                                />
                            )}
                            <span className="relative z-10 flex items-center gap-1 sm:gap-1.5 font-extrabold whitespace-nowrap">
                                <CreditCard size={15} weight="duotone" /> Pricing & Renewal
                            </span>
                        </button>
                    </div>
                </div>
            </div>

            <AnimatePresence mode="wait">
                {/* ============================================================== */}
                {/* TAB 1: MY SUBSCRIPTION (Overview + 80%/20% Per Property Card) */}
                {/* ============================================================== */}
                {activeSubTab === 'overview' && (
                    <motion.div
                        key="overview"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                        className="space-y-4 sm:space-y-6"
                    >
                        {/* Per-Property Coverage Section */}
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                            
                            {/* Card Top Banner with Title (NO "2 of 2 Displayed" chip, full-width subtitle) */}
                            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 bg-slate-50/60 space-y-1">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                                        <Buildings size={16} weight="duotone" className="sm:hidden" />
                                        <Buildings size={18} weight="duotone" className="hidden sm:block" />
                                    </div>
                                    <h3 className="text-sm sm:text-base font-black text-slate-900">Per-Property Live Coverage</h3>
                                </div>
                                <p className="text-[11px] sm:text-xs font-semibold text-slate-500 leading-relaxed">
                                    Live subscription status, validity, and purchase records for every branch.
                                </p>
                            </div>

                            {/* UNIQUE INTERACTIVE TOOLBAR (Aavastay Vibe Selector - Mobile & Tablet Optimized) */}
                            <div className="p-3 sm:p-4 md:p-5 border-b border-slate-100 bg-white flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 sm:gap-3.5">
                                
                                {/* Segmented Filter Pills */}
                                <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none bg-slate-100 p-1 rounded-xl border border-slate-200">
                                    {[
                                        { id: 'all', label: `All (${totalProperties})` },
                                        { id: 'vistaar', label: `Vistaar (${paidCount})` },
                                        { id: 'uday', label: `Uday Free (${freeCount})` },
                                        { id: 'expiring', label: `Expiring (${expiringSoon})` }
                                    ].map((f) => {
                                        const isActive = statusFilter === f.id;
                                        return (
                                            <button
                                                key={f.id}
                                                type="button"
                                                onClick={() => setStatusFilter(f.id)}
                                                className={`relative px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all shrink-0 cursor-pointer ${
                                                    isActive
                                                        ? 'text-white'
                                                        : 'text-slate-600 hover:text-slate-900'
                                                }`}
                                            >
                                                {isActive && (
                                                    <motion.div
                                                        layoutId="propertyStatusFilterPill"
                                                        className="absolute inset-0 bg-orange-500 rounded-lg shadow-xs"
                                                        transition={{ type: 'spring', bounce: 0.15, duration: 0.35 }}
                                                    />
                                                )}
                                                <span className="relative z-10">{f.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Right Side: Search Input + Custom Sort Popover */}
                                <div className="flex items-center gap-2 sm:gap-2.5 w-full xl:w-auto">
                                    {/* Instant Search Bar with Perfect Icon Alignment */}
                                    <div className="relative flex-1 min-w-0 xl:w-64">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                            <MagnifyingGlass size={15} weight="bold" />
                                        </div>
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search property..."
                                            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/10 transition-colors"
                                        />
                                    </div>

                                    {/* Custom Luxury Sort Selector */}
                                    <div className="relative shrink-0" ref={sortDropdownRef}>
                                        <button
                                            type="button"
                                            onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
                                            className="px-3 py-2 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
                                        >
                                            <ArrowsDownUp size={13} weight="bold" className="text-orange-500" />
                                            <span className="hidden sm:inline text-slate-600 font-bold">Sort:</span>
                                            <span className="text-orange-600 font-extrabold text-[11px] sm:text-xs">
                                                {sortBy === 'default' ? 'Default' : sortBy === 'name-asc' ? 'A-Z' : sortBy === 'expiry-soon' ? 'Expiry' : 'Plan'}
                                            </span>
                                            <CaretDown size={12} weight="bold" className={`text-slate-500 transition-transform ${isSortDropdownOpen ? 'rotate-180' : ''}`} />
                                        </button>

                                        {/* Luxury Animated Sort Dropdown Menu */}
                                        <AnimatePresence>
                                            {isSortDropdownOpen && (
                                                <motion.div
                                                    initial={{ opacity: 0, scale: 0.95, y: 6 }}
                                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                                    exit={{ opacity: 0, scale: 0.95, y: 6 }}
                                                    transition={{ duration: 0.15 }}
                                                    className="absolute right-0 top-full mt-2 w-48 sm:w-52 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-30 space-y-1"
                                                >
                                                    {[
                                                        { id: 'default', label: 'Default Order' },
                                                        { id: 'name-asc', label: 'Property Name (A to Z)' },
                                                        { id: 'expiry-soon', label: 'Expiry Date (Soonest)' },
                                                        { id: 'plan', label: 'Subscription Plan Tier' },
                                                    ].map((opt) => (
                                                        <button
                                                            key={opt.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setSortBy(opt.id);
                                                                setIsSortDropdownOpen(false);
                                                            }}
                                                            className={`w-full px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                                                                sortBy === opt.id
                                                                    ? 'bg-orange-50 text-orange-600 font-extrabold'
                                                                    : 'text-slate-700 hover:bg-slate-100'
                                                            }`}
                                                        >
                                                            <span>{opt.label}</span>
                                                            {sortBy === opt.id && <Check size={14} weight="bold" className="text-orange-600" />}
                                                        </button>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </div>

                            {/* Per-Property Cards List with Responsive Division */}
                            <div className="p-3 sm:p-5 md:p-6 space-y-3.5 sm:space-y-4">
                                {filteredHostels.length > 0 ? (
                                    filteredHostels.map((h) => {
                                        const sub = subscriptionForHostel(h.id);
                                        const badge = planBadge(h.id);
                                        const validUntil = sub?.valid_until ?? sub?.plan?.expires_at ?? sub?.plan?.valid_until;
                                        const daysLeft = validUntil ? Math.ceil((new Date(validUntil) - new Date()) / 86400000) : null;
                                        const isExpired = validUntil ? new Date(validUntil).getTime() <= Date.now() : false;

                                        // Light luxury status pills
                                        const statusObj = !validUntil
                                            ? { bg: 'bg-slate-100 text-slate-700 border border-slate-200', text: 'FREE FOREVER', dot: 'bg-slate-400' }
                                            : isExpired
                                                ? { bg: 'bg-rose-50 text-rose-700 border border-rose-200', text: 'EXPIRED', dot: 'bg-rose-500' }
                                                : daysLeft !== null && daysLeft <= 30
                                                    ? { bg: 'bg-amber-50 text-amber-800 border border-amber-200', text: `EXPIRING IN ${daysLeft}D`, dot: 'bg-amber-500' }
                                                    : { bg: 'bg-emerald-50 text-emerald-700 border border-emerald-200', text: 'ACTIVE & LIVE', dot: 'bg-emerald-500 animate-pulse' };

                                        const isExpanded = expandedHostel === h.id;
                                        const hist = historyMap[h.id] || [];
                                        const isHistLoading = !!historyLoading[h.id];

                                        const BadgeIcon = badge.icon;

                                        return (
                                            <div 
                                                key={h.id} 
                                                className="bg-white border border-slate-200 hover:border-orange-300 rounded-2xl overflow-hidden shadow-xs transition-all"
                                            >
                                                {/* ========================================================= */}
                                                {/* 2-PART DIVISION: Left (Logo+Name row + Full-Width Address) & Right (Plan+Status) */}
                                                {/* Mobile & Tablet & Desktop Unified Responsive Grid */}
                                                {/* ========================================================= */}
                                                <div className="flex flex-col md:flex-row items-stretch">
                                                    
                                                    {/* PART 1: LEFT SIDE - HOSTEL LOGO + NAME IN 1 ROW, FULL-WIDTH ADDRESS BELOW */}
                                                    <div className="w-full md:w-[65%] lg:w-[68%] xl:w-[74%] p-4 sm:p-5 md:p-6 flex flex-col justify-center gap-2.5 sm:gap-3.5 border-b md:border-b-0 md:border-r border-slate-100 bg-white">
                                                        
                                                        {/* Row 1: Hostel Logo + Hostel Name (Side by Side in the SAME row/container, No ellipsis truncation) */}
                                                        <div className="flex items-center gap-3 sm:gap-4">
                                                            {/* Hostel Logo */}
                                                            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-orange-50/50 border border-orange-100 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                                                                {h.logo_url ? (
                                                                    <img 
                                                                        src={h.logo_url} 
                                                                        alt={h.name || 'Hostel Logo'} 
                                                                        className="w-full h-full object-contain p-1" 
                                                                    />
                                                                ) : (
                                                                    <Buildings size={22} weight="duotone" className="text-orange-500 sm:hidden" />
                                                                )}
                                                                {!h.logo_url && (
                                                                    <Buildings size={26} weight="duotone" className="text-orange-500 hidden sm:block" />
                                                                )}
                                                            </div>

                                                            {/* Hostel Name: Complete full name with natural wrapping, never truncated with hm... or ellipsis */}
                                                            <h4 className="font-black text-slate-900 text-sm sm:text-base md:text-lg tracking-tight break-words leading-snug flex-1">
                                                                {h.name || h.hostel_name || 'Hostel Property'}
                                                            </h4>
                                                        </div>

                                                        {/* Row 2: FULL ADDRESS COVERING THE FULL CARD WIDTH */}
                                                        <div className="w-full text-xs sm:text-sm font-semibold text-slate-600 flex items-start gap-1.5 leading-relaxed break-words whitespace-normal pt-1 border-t border-slate-50">
                                                            <MapPin size={15} weight="duotone" className="text-orange-500 shrink-0 mt-0.5" />
                                                            <span className="text-slate-700">{h.address || h.location || 'Complete address not specified for this property.'}</span>
                                                        </div>
                                                    </div>

                                                    {/* PART 2: RIGHT SIDE - PLAN, STATUS & UN-TRUNCATED VALIDITY */}
                                                    <div className="w-full md:w-[35%] lg:w-[32%] xl:w-[26%] min-w-[210px] p-3.5 sm:p-5 bg-slate-50/70 lg:bg-slate-50/40 flex flex-col justify-between gap-3 shrink-0 rounded-b-2xl md:rounded-b-none md:rounded-r-2xl">
                                                        
                                                        {/* Top: Plan & Status Rows */}
                                                        <div className="space-y-2 sm:space-y-2.5">
                                                            {/* Plan Tier Row */}
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Plan</span>
                                                                <span className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[11px] sm:text-xs uppercase tracking-wider ${badge.badgeCls}`}>
                                                                    <BadgeIcon size={13} weight="bold" className="shrink-0" />
                                                                    <span>{badge.text}</span>
                                                                </span>
                                                            </div>

                                                            {/* Live Status Row */}
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</span>
                                                                <span className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-2xs ${statusObj.bg}`}>
                                                                    <span className={`w-1.5 h-1.5 rounded-full ${statusObj.dot}`} />
                                                                    <span>{statusObj.text}</span>
                                                                </span>
                                                            </div>

                                                            {/* Validity Date Row (UN-TRUNCATED, CRISP FULL DATE) */}
                                                            <div className="pt-1.5 sm:pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-slate-600">
                                                                <span className="flex items-center gap-1 text-slate-500 font-semibold shrink-0">
                                                                    <CalendarCheck size={13} weight="duotone" className="text-orange-500 shrink-0" />
                                                                    <span>Valid:</span>
                                                                </span>
                                                                <span className="font-extrabold text-slate-900 whitespace-nowrap text-right text-xs sm:text-[13px]">
                                                                    {validUntil 
                                                                        ? new Date(validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) 
                                                                        : 'Free Forever'}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Bottom Action: Purchase History Toggle Button */}
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleHistory(h.id)}
                                                            className="w-full py-1.5 sm:py-2 px-3 bg-white hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 text-slate-700 border border-slate-200 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.98] cursor-pointer"
                                                        >
                                                            <Receipt size={13} weight="duotone" className="text-orange-500" />
                                                            <span>{isExpanded ? 'Hide' : 'History'}</span>
                                                            {isExpanded ? <CaretUp size={12} weight="bold" /> : <CaretDown size={12} weight="bold" />}
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* EXPANDABLE PURCHASE HISTORY DRAWER (LIGHT LUXURY AESTHETIC - MOBILE & TABLET OPTIMIZED) */}
                                                <AnimatePresence>
                                                    {isExpanded && (() => {
                                                        const addMonths = (d, m) => { const x = new Date(d); const day = x.getDate(); x.setMonth(x.getMonth() + m); if (x.getDate() < day) x.setDate(0); return x; };
                                                        
                                                        // Include synthetic trial grant if no transaction logs exist but live row is a trial Vistaar
                                                        // Activation = valid_until - tenure (calendar months), not now-30d
                                                        let rawList = [...hist];
                                                        if (rawList.length === 0 && sub?.plan?.code === 'vistaar' && validUntil) {
                                                            const subMonths = [1,3,6,12].reduce((a,c)=>{
                                                                const test = addMonths(new Date(validUntil), -c).getTime();
                                                                const diff = Math.abs(test - Date.now());
                                                                const curDiff = Math.abs(addMonths(new Date(validUntil), -a).getTime() - Date.now());
                                                                return diff < curDiff ? c : a;
                                                            }, 1);
                                                            // Try to infer real start as valid_until - tenure (calendar)
                                                            let trialStart;
                                                            try { trialStart = addMonths(new Date(validUntil), -subMonths); } catch (e) { trialStart = new Date(Date.now() - subMonths*30*86400000); }
                                                            rawList = [{
                                                                id: sub?.id || `trial-${h.id}`,
                                                                event: 'master_assignment',
                                                                plan_name: 'Vistaar Trial Plan',
                                                                tenure_months: subMonths,
                                                                tenure_days: subMonths*30,
                                                                created_at: trialStart.toISOString(),
                                                                amount: 0,
                                                                valid_until: validUntil,
                                                                expiry_at: validUntil,
                                                                _is_trial: true
                                                            }];
                                                        }

                        const sortedAsc = rawList.sort((a,b) => new Date(a.created_at) - new Date(b.created_at));
                        let cursor = null;
                        const windows = sortedAsc.map((orig) => {
                            let r = orig;
                            // FIX: combine invoice (3 hostels in one order) stores sum tenure_days (90) at top level
                            // but meta.hostels has per-hostel months/total. For per-hostel billing view we must use the matching entry.
                            let perHostel = null;
                            if (Array.isArray(orig.meta?.hostels) && orig.meta.hostels.length > 1) {
                                perHostel = orig.meta.hostels.find((x) => x.hostel_id === h.id) || null;
                                if (perHostel) {
                                    // Clone r with per-hostel overrides so _months/amount reflect this hostel only
                                    r = { ...orig, tenure_months: perHostel.months ?? orig.tenure_months, tenure_days: perHostel.tenure_days ?? orig.tenure_days, amount: perHostel.total ?? perHostel.net ?? orig.amount, _perHostel: perHostel };
                                }
                            } else if (Array.isArray(orig.meta?.hostels) && orig.meta.hostels.length === 1) {
                                // Single-hostel combine still has array - use it for consistency
                                perHostel = orig.meta.hostels[0];
                                if (perHostel && perHostel.hostel_id === h.id) {
                                    r = { ...orig, tenure_months: perHostel.months ?? orig.tenure_months, tenure_days: perHostel.tenure_days ?? orig.tenure_days, amount: perHostel.total ?? orig.amount, _perHostel: perHostel };
                                }
                            }
                            const months = Number(r.tenure_months || (r.tenure_days ? Math.round(r.tenure_days/30) : 1));
                            const purchasedAt = new Date(r.created_at);
                            const start = cursor && cursor.getTime() > purchasedAt.getTime() ? new Date(cursor) : purchasedAt;
                            const end = r.valid_until ? new Date(r.valid_until) : addMonths(new Date(start), months);
                            const isCarry = cursor && cursor.getTime() > purchasedAt.getTime();
                            cursor = end;
                            return { ...r, _start: start, _end: end, _isCarry: isCarry, _months: months, _perHostel: perHostel };
                        });
                                                        const display = [...windows].reverse();
                                                        const liveEnd = windows.length ? windows[windows.length-1]._end : null;
                                                        const totalMonths = windows.reduce((s,w)=> s+w._months,0);

                                                        return (
                                                            <motion.div
                                                                initial={{ opacity: 0, height: 0 }}
                                                                animate={{ opacity: 1, height: 'auto' }}
                                                                exit={{ opacity: 0, height: 0 }}
                                                                transition={{ duration: 0.28, ease: 'easeOut' }}
                                                                className="border-t border-slate-200 bg-slate-50/50 p-3.5 sm:p-5 md:p-6 overflow-hidden space-y-3.5 sm:space-y-4"
                                                            >
                                                                {/* Header with Title (NO "2 Transactions" chip) */}
                                                                <div className="space-y-1 pb-3.5 border-b border-slate-200/80">
                                                                    <div className="flex items-center gap-2.5 sm:gap-3">
                                                                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-orange-50 text-orange-600 border border-orange-200/80 flex items-center justify-center shrink-0 shadow-2xs">
                                                                            <Receipt size={17} weight="duotone" className="sm:hidden" />
                                                                            <Receipt size={20} weight="duotone" className="hidden sm:block" />
                                                                        </div>
                                                                        <h4 className="text-xs sm:text-sm md:text-base font-black text-slate-900 tracking-tight">
                                                                            Billing Records & License History
                                                                        </h4>
                                                                    </div>
                                                                    <p className="text-[11px] sm:text-xs font-semibold text-slate-500 leading-relaxed">
                                                                        Official ledger records and entitlement periods for <span className="text-orange-600 font-bold">{h.name || 'this property'}</span>
                                                                    </p>
                                                                </div>

                                                                {/* Cumulative Live Coverage Banner (Clean & Minimal Solid Aavastay Card) */}
                                                                {liveEnd && (
                                                                    <div className="p-3.5 sm:p-4 bg-white border border-emerald-200 rounded-2xl flex items-center gap-3 shadow-2xs">
                                                                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0 shadow-2xs">
                                                                            <ShieldCheck size={22} weight="duotone" />
                                                                        </div>
                                                                        <div className="min-w-0">
                                                                            <span className="text-[10px] sm:text-[11px] font-extrabold text-emerald-700 uppercase tracking-wider block">
                                                                                Entitlement Active Until
                                                                            </span>
                                                                            <span className="text-sm sm:text-base font-black text-slate-900 truncate block">
                                                                                {liveEnd.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                {/* Loading, Empty, or List of Cards */}
                                                                {isHistLoading ? (
                                                                    <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500 font-bold text-xs">
                                                                        <CircleNotch className="animate-spin text-orange-500" size={24} />
                                                                        <span>Retrieving verified transaction logs...</span>
                                                                    </div>
                                                                ) : display.length === 0 ? (
                                                                    <div className="py-8 text-center bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5 shadow-2xs">
                                                                        <Package size={28} weight="duotone" className="mx-auto text-slate-400" />
                                                                        <p className="text-xs sm:text-sm font-black text-slate-800">No Paid Billing Records</p>
                                                                        <p className="text-[11px] sm:text-xs font-semibold text-slate-500 max-w-sm mx-auto">
                                                                            This branch is currently running on the complimentary Uday plan. Upgrades and renewals will be logged here.
                                                                        </p>
                                                                    </div>
                                                                ) : (
                                                                    <div className="space-y-2.5 sm:space-y-3">
                                                                        {display.map((r, idx) => {
                                                                            const isTrial = r.event === 'master_assignment' || r._is_trial;
                                                                            const tenureLabel = r._months ? `${r._months} Month${r._months === 1 ? '' : 's'}` : '—';
                                                                            const isRowExpired = r._end.getTime() <= Date.now();
                                                                            const isRowActive = !isRowExpired;
                                                                            const receiptIdStr = String(r?.id || '');

                                                                            return (
                                                                                <div 
                                                                                    key={r.id || idx} 
                                                                                    className={`relative overflow-hidden p-3.5 sm:p-4.5 md:p-5 rounded-xl sm:rounded-2xl border transition-all ${
                                                                                        isRowActive 
                                                                                            ? 'bg-white border-l-4 border-l-emerald-500 border-t border-r border-b border-emerald-200/80 hover:border-emerald-300 shadow-xs' 
                                                                                            : 'bg-white border-l-4 border-l-rose-500 border-t border-r border-b border-rose-200/80 hover:border-rose-300 opacity-90 shadow-xs'
                                                                                    }`}
                                                                                >
                                                                                    {/* FULL ROW WATERMARK: GREEN FOR ACTIVE, RED FOR EXPIRED */}
                                                                                    <div 
                                                                                        aria-hidden="true"
                                                                                        className={`absolute right-3 sm:right-10 md:right-28 top-1/2 -translate-y-1/2 select-none pointer-events-none font-black text-3xl sm:text-5xl md:text-6xl lg:text-7xl uppercase tracking-widest z-0 ${
                                                                                            isRowActive ? 'text-emerald-500/10' : 'text-rose-500/10'
                                                                                        }`}
                                                                                    >
                                                                                        {isRowActive ? 'ACTIVE' : 'EXPIRED'}
                                                                                    </div>

                                                                                    {/* ============================================================== */}
                                                                                    {/* MOBILE VIEW (Restructured: Top Plan/Month, Progress Bar, 2-Col Tags, Bottom Price/Date) */}
                                                                                    {/* ============================================================== */}
                                                                                    <div className="md:hidden space-y-2.5 relative z-10">
                                                                                        {/* Tier 1: Plan Name on Left, Dark Purple Plan Month on Right */}
                                                                                        <div className="flex items-center justify-between gap-2">
                                                                                            <h5 className="text-xs font-black text-slate-900 tracking-tight">
                                                                                                {isTrial ? 'Vistaar Plan Upgrade (Trial Promo)' : (r.plan_name || 'Vistaar Plan Upgrade')}
                                                                                            </h5>

                                                                                            {/* Plan Month with Dark Purple Background */}
                                                                                            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-lg bg-purple-950 text-purple-200 border border-purple-800/80 font-mono shadow-2xs shrink-0">
                                                                                                {tenureLabel}
                                                                                            </span>
                                                                                        </div>

                                                                                        {/* Tier 2: Coverage Progress Bar (Point A to Point B - Ultra Compact & Icon-Free) */}
                                                                                        <div className="w-full bg-slate-50 border border-slate-200/90 rounded-xl p-2 sm:p-2.5 space-y-1 shadow-2xs">
                                                                                            <div className="flex items-center justify-between gap-1 text-[9px] xs:text-[10px]">
                                                                                                <div className="flex items-baseline gap-1 text-slate-500 font-semibold truncate">
                                                                                                    <span className="text-[8px] xs:text-[9px] font-bold text-slate-400 uppercase tracking-tight">From:</span>
                                                                                                    <span className="font-mono font-bold text-slate-800">
                                                                                                        {r._start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                                                    </span>
                                                                                                </div>
                                                                                                <div className="flex items-baseline gap-1 font-semibold shrink-0 text-right">
                                                                                                    <span className="text-[8px] xs:text-[9px] font-bold text-slate-400 uppercase tracking-tight">To:</span>
                                                                                                    <span className={`font-mono font-black ${isRowActive ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                                                                        {r._end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                                                    </span>
                                                                                                </div>
                                                                                            </div>

                                                                                            {/* Visual Progress Bar Track */}
                                                                                            <div className="flex items-center gap-1 pt-0.5">
                                                                                                <span className={`w-1.5 h-1.5 rounded-full ${isRowActive ? 'bg-emerald-500 ring-1 ring-emerald-300' : 'bg-rose-400'} shrink-0`} />
                                                                                                <div className={`h-1 flex-1 rounded-full ${isRowActive ? 'bg-emerald-500' : 'bg-rose-300'}`} />
                                                                                                <span className={`w-1.5 h-1.5 rounded-full ${isRowActive ? 'bg-emerald-600 ring-1 ring-emerald-300' : 'bg-rose-500'} shrink-0`} />
                                                                                            </div>
                                                                                        </div>

                                                                                        {/* Tier 3: Tags Strip (Carry-Forward on Left, Receipt ID on Right) */}
                                                                                        <div className="flex items-center justify-between gap-2 text-[10px]">
                                                                                            {r._isCarry ? (
                                                                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-200 shadow-2xs">
                                                                                                    <ArrowsClockwise size={11} weight="bold" className="text-amber-600 shrink-0" />
                                                                                                    <span>Carry-Forwarded</span>
                                                                                                </span>
                                                                                            ) : (
                                                                                                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-tight">Standard License</span>
                                                                                            )}

                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => openInvoiceModal(r, h.id, r.id)}
                                                                                                className="inline-flex items-center gap-1 text-[10px] font-bold bg-orange-50 hover:bg-orange-100 px-2.5 py-1 rounded-lg border border-orange-200 text-orange-700 shadow-2xs transition-all cursor-pointer"
                                                                                                title="View Subscription Invoice"
                                                                                            >
                                                                                                <Receipt size={12} weight="duotone" className="text-orange-500 shrink-0" />
                                                                                                <span>View Bill</span>
                                                                                            </button>
                                                                                        </div>

                                                                                        {/* Tier 4: Bottom Footer (Structured Price & Purchased Date) */}
                                                                                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 bg-slate-50/70 -mx-3.5 -mb-3.5 px-3.5 py-2.5 rounded-b-xl">
                                                                                            {/* Bottom Left: Price + 18% GST */}
                                                                                            <div className="flex flex-col">
                                                                                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-tight">Amount Paid</span>
                                                                                                <div className="flex items-baseline gap-1">
                                                                                                    <span className="text-sm font-black text-orange-600 tracking-tight">
                                                                                                        {r.amount ? fmtINR(r.amount) : 'Free / Promo'}
                                                                                                    </span>
                                                                                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tight">
                                                                                                        {r.amount ? '(18% GST)' : ''}
                                                                                                    </span>
                                                                                                </div>
                                                                                            </div>

                                                                                            {/* Bottom Right: Activation / Purchased Date */}
                                                                                            <div className="flex flex-col items-end">
                                                                                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-tight">
                                                                                                    {isTrial ? 'Activation Date' : 'Purchased Date'}
                                                                                                </span>
                                                                                                <span className="text-[11px] font-extrabold text-slate-800 font-mono">
                                                                                                    {new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                                                </span>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>

                                                                                    {/* ============================================================== */}
                                                                                    {/* DESKTOP & TABLET VIEW (Preserved & Enhanced with Bill View) */}
                                                                                    {/* ============================================================== */}
                                                                                    <div className="relative z-10 hidden md:flex md:items-center justify-between gap-4">
                                                                                        
                                                                                        {/* Left: STACKED Plan Title & Tenure (with Carry-Forward tag), plus Coverage Timeline */}
                                                                                        <div className="space-y-1.5 sm:space-y-2 min-w-0 flex-1">
                                                                                            {/* Top: Plan Name + Tenure Pill + Carry-Forwarded Tag */}
                                                                                            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                                                                                <h5 className="text-xs sm:text-sm md:text-base font-black text-slate-900 tracking-tight">
                                                                                                    {isTrial ? 'Vistaar Plan Upgrade (Trial Promo)' : (r.plan_name || 'Vistaar Plan Upgrade')}
                                                                                                </h5>

                                                                                                {/* Plan Tenure Pill */}
                                                                                                <span className="text-[10px] sm:text-xs font-black px-2 sm:px-2.5 py-0.5 rounded-md sm:rounded-lg bg-orange-50 text-orange-600 border border-orange-200 font-mono shadow-2xs">
                                                                                                    {tenureLabel}
                                                                                                </span>

                                                                                                {/* Carry-Forwarded Tag (Upgraded pill with ArrowsClockwise icon) */}
                                                                                                {r._isCarry && (
                                                                                                    <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-200 shadow-2xs">
                                                                                                        <ArrowsClockwise size={11} weight="bold" className="text-amber-600 shrink-0" />
                                                                                                        <span>Carry-Forwarded</span>
                                                                                                    </span>
                                                                                                )}
                                                                                            </div>

                                                                                            {/* Sub-Row: Coverage Timeline */}
                                                                                            <div className="flex items-center gap-1.5 sm:gap-3 text-xs font-semibold text-slate-600 flex-wrap">
                                                                                                {/* Active Coverage Window */}
                                                                                                <div className="flex items-center gap-1 sm:gap-1.5 bg-slate-50 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border border-slate-200 text-slate-700 shadow-2xs">
                                                                                                    <Clock size={12} weight="duotone" className="text-orange-500 shrink-0" />
                                                                                                    <span className="text-slate-500 font-bold text-[10px] sm:text-[11px]">Coverage:</span>
                                                                                                    <span className="font-mono text-[10px] sm:text-xs text-slate-800 font-semibold">
                                                                                                        {r._start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                                                    </span>
                                                                                                    <ArrowRight size={10} weight="bold" className="text-slate-400" />
                                                                                                    <span className={`font-mono text-[10px] sm:text-xs font-black ${isRowActive ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                                                                        {r._end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                                                    </span>
                                                                                                </div>
                                                                                            </div>
                                                                                        </div>

                                                                                        {/* Right: Amount & 18% GST in 1 ROW, Activation Date + Bill View Button */}
                                                                                        <div className="text-left md:text-right shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-1.5">
                                                                                            {/* 1 ROW: Price + smaller 18% GST Incl. */}
                                                                                            <div className="flex items-baseline md:justify-end gap-1.5">
                                                                                                <span className="text-sm sm:text-base md:text-lg font-black text-orange-600 tracking-tight">
                                                                                                    {r.amount ? fmtINR(r.amount) : 'Free / Promo'}
                                                                                                </span>
                                                                                                <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 uppercase tracking-tight">
                                                                                                    {r.amount ? '(18% GST)' : 'Free'}
                                                                                                </span>
                                                                                            </div>

                                                                                            {/* Bottom of Price: Activation/Purchased Date */}
                                                                                            <div className="flex items-center md:justify-end gap-1 text-[10px] sm:text-[11px] font-semibold text-slate-500">
                                                                                                <CalendarBlank size={11} weight="duotone" className="text-orange-500" />
                                                                                                <span>{isTrial ? 'Activated:' : 'Purchased:'} <strong className="text-slate-700">{new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong></span>
                                                                                            </div>

                                                                                            {/* Bill View Action Button */}
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => openInvoiceModal(r, h.id, r.id)}
                                                                                                className="mt-1 px-2.5 py-1 bg-white hover:bg-orange-50 hover:text-orange-600 border border-slate-200 hover:border-orange-200 text-slate-700 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer shadow-2xs active:scale-[0.98]"
                                                                                                title="View Subscription Bill / Invoice"
                                                                                            >
                                                                                                <Receipt size={12} weight="duotone" className="text-orange-500" />
                                                                                                <span>View Bill</span>
                                                                                            </button>
                                                                                        </div>

                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                )}
                                                            </motion.div>
                                                        );
                                                    })()}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="p-8 sm:p-12 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl space-y-2 sm:space-y-3">
                                        <Buildings size={32} weight="duotone" className="mx-auto text-slate-400" />
                                        <h4 className="text-sm sm:text-base font-extrabold text-slate-900">No Matching Properties Found</h4>
                                        <p className="text-xs font-semibold text-slate-500 max-w-sm mx-auto">
                                            {searchQuery ? `No properties matched your search "${searchQuery}".` : 'No properties found for the selected status filter.'}
                                        </p>
                                        {(searchQuery || statusFilter !== 'all') && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSearchQuery('');
                                                    setStatusFilter('all');
                                                }}
                                                className="px-3.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-extrabold transition-colors cursor-pointer shadow-xs"
                                            >
                                                Clear Filters
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* ============================================================== */}
                {/* TAB 2: PRICING & RENEWAL (Billing Layout + Tenure Selection)  */}
                {/* ============================================================== */}
                {activeSubTab === 'pricing' && (
                    <motion.div
                        key="pricing"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                    >
                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 items-start">
                            
                            {/* Left: Per-Property Plan Selection (3 cols) */}
                            <div className="lg:col-span-3 space-y-4">
                                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                                    <div className="px-4 sm:px-6 py-3.5 sm:py-5 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                                                <Stack size={20} weight="duotone" className="sm:hidden" />
                                                <Stack size={22} weight="duotone" className="hidden sm:block" />
                                            </div>
                                            <div>
                                                <h3 className="font-black text-slate-900 text-sm sm:text-base">Select Properties to Upgrade</h3>
                                                <p className="text-[11px] sm:text-xs font-semibold text-slate-500">Toggle individual properties onto Vistaar and select your billing tenure.</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center self-start sm:self-auto">
                                            <span className="text-[11px] sm:text-xs font-extrabold bg-orange-50 text-orange-700 border border-orange-200 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl shrink-0">
                                                {includedHostels.length} of {totalProperties} Selected
                                            </span>
                                        </div>
                                    </div>

                                    {detailedHostels && detailedHostels.length > 0 ? (
                                        <div className="p-3.5 sm:p-5 space-y-3 sm:space-y-4">
                                            {detailedHostels.map((h) => {
                                                const plan = hostelPlans[h.id] || { included: true, months: 12 };
                                                const sub = subscriptionForHostel(h.id);
                                                const isCurrentlyPaid = Number(sub?.plan?.price_inr ?? sub?.plan?.monthly_price ?? 0) > 0;
                                                const gross = round2(basePrice * plan.months);
                                                const discPct = discountForMonths(plan.months);
                                                const disc = discPct > 0 ? round2((gross * discPct) / 100) : 0;
                                                const netPrice = round2(gross - disc);

                                                const startDate = sub?.valid_until ? new Date(sub.valid_until) : new Date();
                                                const addMonths = (d, m) => { const x = new Date(d); const day = x.getDate(); x.setMonth(x.getMonth() + m); if (x.getDate() < day) x.setDate(0); return x; };
                                                const endDate = addMonths(startDate, plan.months);

                                                return (
                                                    <div 
                                                        key={h.id} 
                                                        className={`rounded-xl sm:rounded-2xl border transition-all p-3.5 sm:p-4.5 ${
                                                            plan.included 
                                                                ? 'border-orange-300 bg-orange-50/20 shadow-xs' 
                                                                : 'border-slate-200 bg-slate-50/40 opacity-75'
                                                        }`}
                                                    >
                                                        {/* ============================================================== */}
                                                        {/* MOBILE VIEW (Dedicated Redesigned Hostel Selection Card) */}
                                                        {/* ============================================================== */}
                                                        <div className="md:hidden space-y-3">
                                                            {/* Top Section: Row 1 - Hostel Logo + Full Width Name */}
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                <div className="w-10 h-10 rounded-xl bg-orange-50/50 border border-orange-100 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                                                                    {h.logo_url ? (
                                                                        <img src={h.logo_url} alt={h.name || 'Hostel Logo'} className="w-full h-full object-contain p-0.5" />
                                                                    ) : (
                                                                        <Buildings size={20} weight="duotone" className="text-orange-500" />
                                                                    )}
                                                                </div>
                                                                <h4 className="font-black text-slate-900 text-sm tracking-tight break-words leading-tight flex-1">
                                                                    {h.name || h.hostel_name || 'Hostel Property'}
                                                                </h4>
                                                            </div>

                                                            {/* Row 2: In Cart / Upgrade Toggle Action Button */}
                                                            <div className="flex items-center justify-between gap-2 pt-1 pb-0.5">
                                                                <div className="flex items-center gap-1.5 min-w-0">
                                                                    <span className={`w-2 h-2 rounded-full shrink-0 ${plan.included ? 'bg-emerald-500 ring-2 ring-emerald-200' : 'bg-slate-300'}`} />
                                                                    <span className="text-[11px] font-extrabold text-slate-600">
                                                                        {plan.included ? 'Selected for Vistaar' : 'Not Included in Order'}
                                                                    </span>
                                                                </div>

                                                                {/* Clear, Tactile Action Button */}
                                                                <motion.button
                                                                    type="button"
                                                                    whileTap={{ scale: 0.95 }}
                                                                    onClick={() => toggleHostelIncluded(h.id)}
                                                                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                                                                        plan.included
                                                                            ? 'bg-orange-500 hover:bg-orange-600 text-white border border-orange-600 shadow-orange-500/20'
                                                                            : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300'
                                                                    }`}
                                                                >
                                                                    {plan.included ? (
                                                                        <>
                                                                            <Check size={13} weight="bold" className="text-white" />
                                                                            <span>In Cart</span>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <Plus size={13} weight="bold" className="text-slate-400" />
                                                                            <span>Include</span>
                                                                        </>
                                                                    )}
                                                                </motion.button>
                                                            </div>

                                                            {/* Middle Section (Plan Options): Visible only when toggle is ON */}
                                                            {plan.included && (
                                                                <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
                                                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Select Duration:</div>
                                                                    <div className="grid grid-cols-2 gap-2">
                                                                        {TENURES.map((m) => {
                                                                            const dPct = discountForMonths(m);
                                                                            const isSelected = plan.months === m;
                                                                            return (
                                                                                <motion.button
                                                                                    key={m}
                                                                                    type="button"
                                                                                    whileTap={{ scale: 0.96 }}
                                                                                    onClick={() => setHostelPlanMonths(h.id, m)}
                                                                                    className={`px-3 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-between cursor-pointer border ${
                                                                                        isSelected
                                                                                            ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25 border-orange-500 ring-2 ring-orange-400/30'
                                                                                            : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300 shadow-2xs'
                                                                                    }`}
                                                                                >
                                                                                    <span>{m} {m === 1 ? 'Mo' : 'Months'}</span>
                                                                                    {dPct > 0 ? (
                                                                                        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md font-mono ${
                                                                                            isSelected ? 'bg-white text-orange-600 shadow-2xs' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                                                        }`}>
                                                                                            -{dPct}%
                                                                                        </span>
                                                                                    ) : (
                                                                                        <span className={`text-[9px] font-bold ${isSelected ? 'text-orange-100' : 'text-slate-400'}`}>Base</span>
                                                                                    )}
                                                                                </motion.button>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Bottom Section: Address + Coverage Progress + Price/Date */}
                                                            <div className="space-y-2 pt-2 border-t border-slate-200/80">
                                                                {/* Compact Property Address */}
                                                                <div className="text-[11px] font-semibold text-slate-600 flex items-start gap-1 leading-snug break-words">
                                                                    <MapPin size={13} weight="duotone" className="text-orange-500 shrink-0 mt-0.5" />
                                                                    <span>{h.address || h.location || 'Complete address not specified.'}</span>
                                                                </div>

                                                                {/* Coverage Timeline Chip (Progress Bar Style) */}
                                                                {plan.included && (
                                                                    <div className="w-full bg-slate-50 border border-slate-200/90 rounded-xl p-2 space-y-1 shadow-2xs">
                                                                        <div className="flex items-center justify-between gap-1 text-[9px] xs:text-[10px]">
                                                                            <div className="flex items-baseline gap-1 text-slate-500 font-semibold truncate">
                                                                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tight">From:</span>
                                                                                <span className="font-mono font-bold text-slate-800">
                                                                                    {startDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                                </span>
                                                                            </div>
                                                                            <div className="flex items-baseline gap-1 font-semibold shrink-0 text-right">
                                                                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tight">To:</span>
                                                                                <span className="font-mono font-black text-emerald-700">
                                                                                    {endDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-center gap-1 pt-0.5">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 ring-1 ring-emerald-300 shrink-0" />
                                                                            <div className="h-1 flex-1 rounded-full bg-emerald-500" />
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 ring-1 ring-emerald-300 shrink-0" />
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                {/* Very Bottom: Price on Left, Effective Date on Right */}
                                                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 bg-slate-50/70 -mx-3.5 -mb-3.5 px-3.5 py-2.5 rounded-b-xl">
                                                                    <div className="flex flex-col">
                                                                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-tight">Plan Price</span>
                                                                        <div className="flex items-baseline gap-1">
                                                                            <AnimatedPriceCounter 
                                                                                value={plan.included ? netPrice : 0} 
                                                                                className="text-sm font-black text-orange-600 tracking-tight" 
                                                                            />
                                                                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tight">
                                                                                {plan.included ? '(Net)' : 'Free'}
                                                                            </span>
                                                                        </div>
                                                                    </div>

                                                                    <div className="flex flex-col items-end">
                                                                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-tight">Effective Date</span>
                                                                        <span className="text-[11px] font-extrabold text-slate-800 font-mono">
                                                                            {startDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* ============================================================== */}
                                                        {/* DESKTOP & TABLET VIEW (Preserved & Unchanged) */}
                                                        {/* ============================================================== */}
                                                        <div className="hidden md:block">
                                                            <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 sm:gap-4">
                                                                <div className="flex items-start xs:items-center gap-3 sm:gap-3.5 min-w-0">
                                                                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-orange-50/50 border border-orange-100 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                                                                        {h.logo_url ? (
                                                                            <img src={h.logo_url} alt={h.name || 'Hostel Logo'} className="w-full h-full object-contain p-1" />
                                                                        ) : (
                                                                            <Buildings size={22} weight="duotone" className="text-orange-500" />
                                                                        )}
                                                                    </div>
                                                                    <div className="min-w-0 space-y-0.5">
                                                                        <h4 className="font-black text-slate-900 text-sm sm:text-base truncate">{h.name || h.hostel_name || 'Hostel Property'}</h4>
                                                                        <p className="text-[11px] sm:text-xs font-semibold text-slate-600 flex items-start gap-1 leading-snug break-words">
                                                                            <MapPin size={13} weight="duotone" className="text-orange-500 shrink-0 mt-0.5" />
                                                                            <span>{h.address || h.location || 'Address not specified'}</span>
                                                                        </p>
                                                                        <div className="pt-0.5 text-[11px] sm:text-xs font-extrabold">
                                                                            <span className="text-orange-600">Current: </span>
                                                                            <span className="text-slate-900 uppercase">{isCurrentlyPaid ? (sub?.plan?.name || 'VISTAAR') : 'UDAY (FREE)'}</span>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Solid Toggle: Uday (free) <-> Vistaar (paid) */}
                                                                <div className="flex items-center xs:flex-col xs:items-end justify-between xs:justify-center gap-1.5 pt-2 xs:pt-0 border-t xs:border-t-0 border-slate-100 shrink-0">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => toggleHostelIncluded(h.id)}
                                                                        title={plan.included ? 'Exclude from Vistaar upgrade' : 'Include in Vistaar upgrade'}
                                                                        className={`relative inline-flex h-6 sm:h-7 w-11 sm:w-12 items-center rounded-full transition-colors cursor-pointer border border-slate-300 ${
                                                                            plan.included ? 'bg-orange-500' : 'bg-slate-300'
                                                                        }`}
                                                                    >
                                                                        <span className={`inline-block h-4.5 sm:h-5 w-4.5 sm:w-5 transform rounded-full bg-white transition-transform duration-200 ease-in-out shadow-xs ${
                                                                            plan.included ? 'translate-x-5.5 sm:translate-x-6' : 'translate-x-1'
                                                                        }`} />
                                                                    </button>
                                                                    <span className={`text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider ${plan.included ? 'text-orange-600' : 'text-slate-500'}`}>
                                                                        {plan.included ? 'Buying Vistaar' : 'Uday (Free)'}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {/* Tenure Selector when Toggle is ON (row on tablet/desktop) */}
                                                            {plan.included && (
                                                                <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-200">
                                                                    <div className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Select Duration:</div>
                                                                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
                                                                        {TENURES.map((m) => {
                                                                            const dPct = discountForMonths(m);
                                                                            const isSelected = plan.months === m;
                                                                            return (
                                                                                <button
                                                                                    key={m}
                                                                                    type="button"
                                                                                    onClick={() => setHostelPlanMonths(h.id, m)}
                                                                                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-extrabold transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer ${
                                                                                        isSelected
                                                                                            ? 'bg-orange-500 text-white shadow-xs border border-orange-500'
                                                                                            : 'bg-white border border-slate-200 text-slate-700 hover:border-orange-300'
                                                                                    }`}
                                                                                >
                                                                                    <span>{m} {m === 1 ? 'Mo' : 'Months'}</span>
                                                                                    {dPct > 0 && (
                                                                                        <span className={`text-[9px] sm:text-[10px] font-black uppercase px-1 sm:px-1.5 py-0.2 rounded-md ${
                                                                                            isSelected ? 'bg-white text-orange-700' : 'bg-emerald-100 text-emerald-800'
                                                                                        }`}>
                                                                                            -{dPct}%
                                                                                        </span>
                                                                                    )}
                                                                                </button>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="p-8 sm:p-10 text-center text-slate-500 font-bold text-xs">
                                            No properties assigned to your administrator account yet.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right: Billing Summary (2 cols) */}
                            <div className="lg:col-span-2">
                                <div className="p-4 sm:p-6 bg-white border border-slate-200 rounded-2xl shadow-sm lg:sticky lg:top-6 space-y-3.5 sm:space-y-4">
                                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                        <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                                            <Receipt className="text-orange-500" size={20} weight="duotone" />
                                            <span>Billing Summary</span>
                                        </h3>
                                        <span className="text-[11px] sm:text-xs font-bold text-slate-500 font-mono">18% GST</span>
                                    </div>

                                    {paySuccess && (
                                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3.5 sm:p-4 flex items-start gap-2.5 sm:gap-3 shadow-xs">
                                            <CheckCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-emerald-600" />
                                            <p className="text-xs font-bold leading-relaxed">{paySuccess}</p>
                                        </div>
                                    )}
                                    {payError && (
                                        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3.5 sm:p-4 flex items-start gap-2.5 sm:gap-3 shadow-xs">
                                            <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-rose-600" />
                                            <p className="text-xs font-bold leading-relaxed">{payError}</p>
                                        </div>
                                    )}

                                    {rows.length === 0 ? (
                                        <div className="py-6 sm:py-8 text-center space-y-2">
                                            <div className="w-10 h-10 sm:w-12 sm:h-12 mx-auto rounded-xl sm:rounded-2xl bg-orange-50 text-orange-500 border border-orange-100 flex items-center justify-center shadow-2xs">
                                                <Buildings size={20} weight="duotone" />
                                            </div>
                                            <p className="text-xs font-bold text-slate-600">Please toggle at least one property onto Vistaar above.</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Selected Items Breakdown */}
                                            <div className="space-y-2.5 sm:space-y-3 max-h-[260px] overflow-y-auto pr-1 divide-y divide-slate-100">
                                                {rows.map((r) => (
                                                    <div key={r.hostel.id} className="pt-2.5 sm:pt-3 first:pt-0">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="text-xs font-extrabold text-slate-900 truncate">{r.hostel.name || r.hostel.hostel_name || 'Hostel'}</span>
                                                            <span className="text-[10px] sm:text-[11px] font-black text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md shrink-0">
                                                                {r.months} {r.months === 1 ? 'Mo' : 'Months'}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-600 mt-1">
                                                            <span>Base: <AnimatedPriceCounter value={r.gross} /></span>
                                                            {r.disc > 0 ? (
                                                                <span className="text-emerald-700 font-extrabold">
                                                                    Save {r.discPct}% · -<AnimatedPriceCounter value={r.disc} />
                                                                </span>
                                                            ) : (
                                                                <span>Net: <AnimatedPriceCounter value={r.net} /></span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Price Deductions & Calculations with Rolling Number Animation */}
                                            <div className="pt-3 space-y-2 border-t border-slate-100">
                                                {totalDiscount > 0 && (
                                                    <div className="flex items-center justify-between text-emerald-700 text-xs font-extrabold">
                                                        <span>Tenure Discount</span>
                                                        <span>- <AnimatedPriceCounter value={totalDiscount} /></span>
                                                    </div>
                                                )}
                                                <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                                                    <span>Subtotal (Net)</span>
                                                    <span className="font-extrabold text-slate-900">
                                                        <AnimatedPriceCounter value={subtotal} />
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                                                    <span>GST ({GST_PERCENT}%)</span>
                                                    <span className="font-extrabold text-slate-900">
                                                        + <AnimatedPriceCounter value={gstAmt} />
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                                    <div>
                                                        <span className="text-xs sm:text-sm font-black text-slate-900 block">Total Payable</span>
                                                        <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">All Taxes & GST Included</span>
                                                    </div>
                                                    <AnimatedPriceCounter 
                                                        value={total} 
                                                        className="text-xl sm:text-3xl font-black text-orange-600 tracking-tight" 
                                                    />
                                                </div>
                                            </div>
                                        </>
                                    )}

                                    {/* Action Checkout Button */}
                                    <div className="pt-2">
                                        <button
                                            type="button"
                                            onClick={handlePayNow}
                                            disabled={rows.length === 0 || paying}
                                            className="w-full bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-black py-3 sm:py-3.5 px-3 sm:px-4 rounded-xl shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer text-xs sm:text-sm"
                                        >
                                            {paying ? (
                                                <>
                                                    <CircleNotch className="animate-spin" size={16} />
                                                    <span>Processing Gateway...</span>
                                                </>
                                            ) : rows.length === 0 ? (
                                                'Select Properties First'
                                            ) : (
                                                <>
                                                    <CurrencyInr size={16} weight="bold" />
                                                    <span>Pay & Activate ({rows.length} {rows.length === 1 ? 'Property' : 'Properties'})</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Subscription Invoice Modal */}
            <SubscriptionInvoiceModal
                isOpen={invoiceModalState.isOpen}
                onClose={closeInvoiceModal}
                invoiceData={invoiceModalState.invoiceData}
                hostelId={invoiceModalState.hostelId}
                logId={invoiceModalState.logId}
            />
        </div>
    );
}