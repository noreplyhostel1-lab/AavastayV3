import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check, X, Building2, Crown, Leaf, Clock,
  ArrowRight, ShieldCheck, ChevronDown, BadgeCheck, IndianRupee, BedDouble
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';
import { supabase } from '../services/supabase';

// Marketing copy + feature lists (static). PRICING + capacity come from the
// subscription_plans table (master-admin editable, realtime-published).
const BASE_PLANS = [
  {
    name: 'Uday',
    icon: Leaf,
    tagline: 'Start your digital journey zero cost',
    capacity: 'Up to 5 Students',
    monthly: 0,
    annual: 0,
    popular: false,
    perBed: null,
    trialNote: null,
    finder: { label: '5', beds: 5 },
    teaser: { label: 'Unlock everything with the Vistaar plan', beds: 60 },
    features: [
      'Manage up to 5 Students',
      'Basic Student Profiles',
      'Manual Attendance',
      'Basic Overdue Rent Tracking',
      '1 Announcement per day',
    ],
    notIncluded: [
      'QR Check-in/Out',
      'Digital Rent Agreements',
      'Student App Access',
      'Advanced Finance Ledger',
      'Warden & Guard App',
    ]
  },
  {
    name: 'Vistaar',
    icon: Building2,
    tagline: 'Growing hostels — keep everything running seamlessly',
    capacity: 'Up to 60 Beds',
    monthly: 2499,
    annual: 2124, // 15% off for annual
    popular: false,
    comingSoon: false,
    perBed: null,
    trialNote: null,
    finder: { label: '60', beds: 60 },
    teaser: { label: 'Unlocked in Vikas', beds: 100 },
    features: [
      'Manage up to 60 Beds — soft limit up to 80, never a lockdown (30 days notice)',
      'Role-based Admin Access',
      'Warden & Guard App',
      'Govt. Aadhaar KYC',
      'Advanced Finance Ledger',
      'Visitor Pass System',
      'Digital Rent Agreements',
      'Auto rent reminders (email + in-app)',
      'Smart insights — occupancy & dues dashboard',
      'Standard Customer Support (Email & Chat)',
    ],
    notIncluded: [
      'WhatsApp rent reminders',
      'AI-powered insights & monthly reports',
      'Custom branding of student app',
      'Priority support (4h SLA) + early access',
    ]
  },
  {
    name: 'Vikas',
    icon: Crown,
    tagline: 'Unlimited scale with smart automation',
    capacity: 'Unlimited Beds',
    monthly: 3999,
    annual: 3399, // 15% off for annual
    popular: false,
    comingSoon: true,
    perBed: null,
    trialNote: '14-day free trial',
    finder: { label: '60+', beds: 100 },
    teaser: null,
    features: [
      'Unlimited Beds & Students',
      'WhatsApp rent reminders + digital receipts',
      'AI-powered smart insights (occupancy, dues risk, churn alerts)',
      'Custom branding — hostel logo on the student app',
      'Role-based Admin Access',
      'Warden & Guard App',
      'Govt. Aadhaar KYC',
      'Advanced Finance Ledger',
      'Priority Customer Support (4h SLA) + early access',
    ],
    notIncluded: []
  },
];

const planIndexForBeds = (b) => {
  if (b <= 5) return 0;
  if (b <= 60) return 1;
  return 2;
};

const numFmt = (n) => new Intl.NumberFormat('en-IN').format(n);

const faqs = [
  {
    q: 'Is the Uday plan really free forever?',
    a: 'Yes — the Uday plan has no expiry. It is completely free for managing up to 5 students. When your property grows, you can upgrade to Vistaar or Vikas.'
  },
  {
    q: 'Is the price per bed or per property?',
    a: 'Per property (hostel) — a fixed flat rate based on the capacity limit. No per-bed commission, no surprises.'
  },
  {
    q: 'Is there a commission on rent collection?',
    a: 'Absolutely not. Aavastay takes 0% commission on rent collections. Just a flat subscription fee — your rent is 100% yours.'
  },
  {
    q: 'What does "Unlimited" mean in the Vikas plan?',
    a: 'The Vikas plan gives you the freedom to add any number of beds and students within a single property. There is no capacity cap. It also includes WhatsApp rent reminders, AI-powered insights, and custom branding.'
  },
  {
    q: 'What is the real difference between Vistaar and Vikas?',
    a: 'Vistaar has everything you need — QR, agreements, KYC, ledger, warden app. Vikas brings extra smart automation: WhatsApp reminders, AI insights (predicting late payments or room vacancies), your own branding on the student app, and 4-hour priority support. Plus, at 100+ beds, the effective per-bed cost of Vikas drops below Vistaar\u2019s — and it stays unlimited.'
  },
  {
    q: 'Are there separate charges for WhatsApp reminders?',
    a: 'No — WhatsApp reminders and digital receipts are included in the Vikas plan. There is no extra credit system like SMS, and no hidden per-message bills.'
  },
  {
    q: 'Can I upgrade or downgrade anytime?',
    a: 'Yes — plans can be changed anytime from the dashboard. No lock-in period, no hidden fees.'
  }
];

const PricingPage = () => {
  const [beds, setBeds] = useState(100);
  const [isAnnual, setIsAnnual] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const navigate = useNavigate();

  // Live pricing from subscription_plans (realtime: master-admin edits
  // propagate to this page instantly).
  const [dbPlans, setDbPlans] = useState(null);

  const loadDbPlans = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('rpc_get_subscription_plans');
      if (error || !Array.isArray(data)) return;
      setDbPlans(data);
    } catch {
      // Fall back to the static pricing below.
    }
  }, []);

  useEffect(() => {
    loadDbPlans();
    const channel = supabase
      .channel('realtime:pricing_plans')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscription_plans' }, () => loadDbPlans())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [loadDbPlans]);

  const PLANS = useMemo(() => BASE_PLANS.map((base) => {
    const db = dbPlans?.find((p) => p.code === base.name.toLowerCase());
    if (!db) return base;
    const monthly = Number(db.monthly_price ?? 0);
    const annualPrice = Math.round(monthly * 12 * (1 - (Number(db.discount_pct_12m ?? 0) / 100)));
    const studentLimit = Number(db.limits?.students ?? -2);
    return {
      ...base,
      monthly,
      annual: annualPrice,
      capacity: studentLimit === -1 ? 'Unlimited Students' : (studentLimit >= 0 ? `Up to ${studentLimit} Students` : base.capacity),
      finder: studentLimit === -1
        ? { label: '60+', beds: 100 }
        : (studentLimit >= 0 ? { label: `${Math.min(studentLimit, 60)}`, beds: Math.min(studentLimit, 60) } : base.finder),
      teaser: studentLimit === -1 ? null : base.teaser,
    };
  }), [dbPlans]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const planIdx = planIndexForBeds(beds);
  const plan = PLANS[planIdx];
  const price = isAnnual ? plan.annual : plan.monthly;
  const priceNum = typeof price === 'number' ? price : null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-orange-100 selection:text-orange-600">
      <Seo
        title="Pricing Plans | AI Student Hostel Software & Verified PG Finder"
        description="Simple, transparent pricing for AavaStay hostel management software. No commission, no hidden fees - just a flat monthly rate based on your hostel capacity."
        keywords="student hostel software pricing, PG room management fees, AI hostel booking system cost, AavaStay pricing"
        canonicalPath="/pricing"
      />
      <Navbar showSearch={false} />

      <main>
        {/* HERO */}
        <section className="pt-36 sm:pt-44 pb-12 sm:pb-16 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto text-center">
            <motion.span
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-orange-600 bg-orange-50 border border-orange-100 px-4 py-1.5 rounded-full shadow-sm"
            >
              <BadgeCheck size={14} strokeWidth={2.5} className="text-orange-500" /> 0% Commission · No Hidden Fees
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight mt-6 mb-5 leading-tight"
            >
              Tell us your hostel size,<br className="hidden sm:block" />
              <span className="text-orange-600">get your price instantly</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-base sm:text-lg text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed"
            >
              3 simple plans tailored for every scale. Use the slider below to find the perfect plan for your property instantly.
            </motion.p>
          </div>
        </section>

        {/* INTERACTIVE PLAN FINDER */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-6 lg:gap-8 items-stretch">
            {/* Slider card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5 }}
              className="bg-white rounded-[2rem] border border-slate-200 shadow-[0_8px_30px_rgba(0,0,0,0.04)] p-6 sm:p-10 flex flex-col"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <BedDouble className="text-orange-500 w-5 h-5" strokeWidth={2.5} />
                <span className="text-sm font-bold uppercase tracking-widest text-slate-900">Capacity Finder</span>
              </div>
              <p className="text-sm text-slate-500 font-medium mb-8 leading-relaxed">
                How many students or beds do you need to manage? Move the slider and choose your plan.
              </p>

              <div className="text-center mb-6">
                <span className="text-6xl font-black text-slate-900 tabular-nums">{beds}{beds === 100 ? '+' : ''}</span>
                <span className="ml-2 text-lg font-bold text-slate-400">{beds <= 5 ? 'students' : 'beds'} <span className="block sm:inline text-sm font-semibold opacity-75">per hostel</span></span>
              </div>

              <input
                type="range"
                min={1}
                max={100}
                step={1}
                value={beds}
                onChange={(e) => setBeds(+e.target.value)}
                className="w-full h-2.5 bg-slate-100 rounded-full appearance-none cursor-pointer accent-orange-500 focus:outline-none"
                aria-label="Hostel bed capacity"
              />

              <div className="flex items-center justify-between mt-3 mb-8 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>1</span>
                <span>Unlimited (60+)</span>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-8">
                {PLANS.filter((p) => p.finder).map((chip) => (
                  <button
                    key={chip.name}
                    onClick={() => setBeds(chip.finder.beds)}
                    className={`py-3 rounded-xl border text-center transition-all active:scale-95 cursor-pointer ${
                      planIdx === planIndexForBeds(chip.finder.beds)
                        ? 'bg-orange-500 border-orange-500 text-white shadow-[0_8px_20px_-6px_rgba(249,115,22,0.5)]'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-orange-200 hover:bg-orange-50'
                    }`}
                  >
                    <span className="block text-sm font-bold">{chip.finder.label}</span>
                    <span className="block text-[10px] font-semibold opacity-80 uppercase tracking-widest mt-0.5">{chip.name}</span>
                  </button>
                ))}
              </div>

              {/* Billing toggle */}
              <div className="mt-auto flex items-center justify-center gap-4 pt-4 border-t border-slate-100">
                <span className={`text-sm font-bold transition-colors ${!isAnnual ? 'text-slate-900' : 'text-slate-400'}`}>Monthly</span>
                <button
                  onClick={() => setIsAnnual(!isAnnual)}
                  aria-label="Toggle billing period"
                  className={`w-14 h-7 rounded-full p-1 relative transition-colors shadow-inner cursor-pointer ${isAnnual ? 'bg-orange-600' : 'bg-slate-200'}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-300 ${isAnnual ? 'translate-x-7' : 'translate-x-0'}`} />
                </button>
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-bold transition-colors ${isAnnual ? 'text-slate-900' : 'text-slate-400'}`}>Annually</span>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-widest rounded-md border border-emerald-100">Save 15%</span>
                </div>
              </div>
            </motion.div>

            {/* Live result card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-slate-900 rounded-[2rem] text-white flex flex-col p-6 sm:p-10 shadow-xl"
            >
              <div className="flex items-center justify-between gap-3 flex-wrap mb-8">
                <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest bg-white/10 text-orange-400 px-3 py-1.5 rounded-full">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500" />
                  </span>
                  Live Result
                </span>
                <span className="text-[10px] sm:text-xs font-medium text-slate-400 uppercase tracking-widest">
                  {beds <= 5 ? `${beds} students` : beds > 60 ? 'Unlimited beds' : `${beds} beds`} · {isAnnual ? 'annual' : 'monthly'}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${planIdx}-${isAnnual}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col flex-1"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
                      <plan.icon className="w-5 h-5 text-orange-400" strokeWidth={2} />
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-bold text-white">{plan.name}</h3>
                  </div>
                  <p className="text-slate-400 font-medium text-sm mb-6">{plan.tagline}</p>

                  <div className="flex items-baseline gap-2 mb-2">
                    {plan.comingSoon ? (
                      <span className="text-3xl sm:text-4xl font-black tracking-tight text-white uppercase">Coming Soon</span>
                    ) : priceNum !== null ? (
                      <>
                        <IndianRupee className="w-5 h-5 text-orange-400" strokeWidth={2.5} />
                        <span className="text-4xl sm:text-5xl font-black tracking-tight text-white">{priceNum === 0 ? '0' : numFmt(priceNum)}</span>
                      </>
                    ) : (
                      <span className="text-4xl sm:text-5xl font-black tracking-tight text-white">Custom</span>
                    )}
                    {!plan.comingSoon && priceNum !== null && <span className="text-slate-400 font-medium text-sm">/mo per hostel</span>}
                  </div>
                  <p className="text-sm font-medium text-slate-400 mb-2">
                    {plan.comingSoon
                      ? 'Launching soon — we\'ll notify you when it\'s ready for your property'
                      : priceNum === null
                        ? 'Tailored pricing for massive scale'
                        : priceNum === 0
                          ? 'Free forever — no credit card needed'
                          : isAnnual
                            ? <>Billed <span className="text-white font-bold">₹{numFmt(priceNum * 12)}</span> yearly</>
                            : <>or <span className="text-white font-bold">₹{numFmt(plan.annual)}/mo</span> annually — save 15%</>}
                  </p>
                  {plan.perBed && (
                    <p className="text-xs font-semibold text-orange-400/90 mb-8">{plan.perBed}</p>
                  )}

                  <div className="space-y-4 mb-6">
                    {plan.features.slice(0, 4).map((f, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className="mt-0.5 w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 text-emerald-400" strokeWidth={3} />
                        </div>
                        <span className="text-sm text-slate-300 font-medium leading-snug">{f}</span>
                      </div>
                    ))}
                  </div>

                  {plan.teaser && (
                    <div className="rounded-2xl bg-slate-800/70 border border-slate-700 p-4 mb-6">
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-orange-400">{plan.teaser.label}</span>
                        <button
                          onClick={() => setBeds(plan.teaser.beds)}
                          className="text-[10px] font-bold uppercase tracking-widest text-orange-400 border border-orange-400/40 rounded-full px-2.5 py-1 hover:bg-orange-500/10 transition-all cursor-pointer"
                        >
                          Unlock
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {plan.notIncluded.slice(0, 3).map((f, i) => (
                          <div key={i} className="flex items-center gap-2.5">
                            <div className="w-3 h-3 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
                              <X className="w-2 h-2 text-slate-400" strokeWidth={3} />
                            </div>
                            <span className="text-[11px] text-slate-400 font-medium">{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {plan.comingSoon ? (
                    <button
                      disabled
                      className="w-full py-4 bg-slate-800 text-slate-400 font-bold rounded-xl cursor-not-allowed flex items-center justify-center gap-2 mt-auto text-sm"
                    >
                      <Clock size={16} /> Coming Soon
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate('/register')}
                      className="w-full py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl shadow-[0_10px_20px_-10px_rgba(249,115,22,0.5)] transition-all active:scale-95 flex items-center justify-center gap-2 mt-auto text-sm"
                    >
                      {priceNum === 0 ? 'Start Free' : plan.trialNote ? 'Start 14-day Free Trial' : 'Get Started'} <ArrowRight size={16} />
                    </button>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>
        </section>



        {/* ALL PLANS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
          <div className="text-center mb-12 sm:mb-16">
            <span className="text-[11px] font-bold uppercase tracking-widest text-orange-600 bg-orange-50 border border-orange-100 px-4 py-1.5 rounded-full shadow-sm">All Plans</span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mt-6 mb-4">
              A plan for every scale
            </h2>
            <p className="text-base text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
              A flat rate that scales only with your capacity. See the full feature list below.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-7xl mx-auto items-start">
            {PLANS.map((pl, idx) => {
              const p = isAnnual ? pl.annual : pl.monthly;
              const isNum = typeof p === 'number';
              const isHero = pl.popular;
              return (
                <motion.div
                  key={pl.name}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: idx * 0.08 }}
                  className={`relative bg-white rounded-[2rem] p-6 sm:p-8 flex flex-col transition-all duration-300 ${
                    isHero
                      ? 'border-2 border-orange-500 shadow-[0_20px_50px_-12px_rgba(249,115,22,0.15)] lg:-translate-y-2'
                      : 'border border-slate-200 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:-translate-y-1'
                  }`}
                >
                  {isHero && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-1 bg-orange-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-full flex items-center gap-1.5 whitespace-nowrap shadow-sm">
                      Most Popular
                    </div>
                  )}

                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${isHero ? 'bg-orange-50 text-orange-600' : 'bg-slate-50 border border-slate-100 text-slate-600'}`}>
                    <pl.icon className="w-5 h-5" strokeWidth={2} />
                  </div>

                  <h3 className="text-xl font-bold text-slate-900">{pl.name}</h3>
                  <div className="inline-block self-start px-2.5 py-1 bg-slate-50 border border-slate-100 text-slate-600 text-[11px] font-bold uppercase tracking-wider rounded-md mt-2 mb-6">
                    {pl.capacity}
                  </div>

                  <div className="mb-8">
                    {pl.comingSoon ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 border border-orange-200 text-orange-600 text-xs font-black uppercase tracking-widest rounded-full">
                          <Clock size={13} /> Coming Soon
                        </span>
                        <p className="mt-3 text-sm font-medium text-slate-500">Launching soon — stay tuned.</p>
                      </>
                    ) : isNum ? (
                          <>
                            <div className="flex items-baseline gap-1 flex-wrap">
                              <IndianRupee className={`w-5 h-5 ${p === 0 ? 'text-emerald-600' : 'text-slate-900'}`} strokeWidth={2.5} />
                              <span className={`text-4xl font-black tracking-tight ${p === 0 ? 'text-emerald-600' : 'text-slate-900'}`}>{p}</span>
                              <span className="text-slate-500 font-medium text-sm">/mo per hostel</span>
                            </div>
                            {p === 0 ? (
                              <p className="mt-2 text-sm font-semibold text-emerald-600">Free forever</p>
                            ) : (
                              <>
                                {pl.perBed && <p className="mt-2 text-xs font-bold text-orange-600">{pl.perBed}</p>}
                                <p className="mt-1 text-sm font-medium text-slate-500">
                                  {isAnnual ? (
                                    <>Billed <span className="font-bold text-slate-900">₹{numFmt(p * 12)}</span> yearly</>
                                  ) : (
                                    <>Save 15% — <span className="font-bold text-slate-900">₹{numFmt(pl.annual)}</span>/mo yearly</>
                                  )}
                                </p>
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            <div className="flex items-baseline gap-1">
                              <span className="text-4xl font-black text-slate-900 tracking-tight">Custom</span>
                            </div>
                            <p className="mt-2 text-sm font-medium text-slate-500">Tailored pricing — Talk to Sales</p>
                          </>
                        )}
                  </div>

                  {pl.comingSoon ? (
                    <button
                      disabled
                      className="w-full py-3.5 rounded-xl font-bold transition-all mb-8 text-sm bg-slate-100 text-slate-400 cursor-not-allowed"
                    >
                      Coming Soon
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate(isNum ? '/register' : '/contact')}
                      className={`w-full py-3.5 rounded-xl font-bold transition-all active:scale-95 mb-8 text-sm ${
                        isHero
                          ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-[0_8px_20px_-6px_rgba(249,115,22,0.4)]'
                          : 'bg-white border border-slate-200 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 text-slate-900'
                      }`}
                    >
                      {p === 0 ? 'Start Free' : !isNum ? 'Talk to Sales' : pl.trialNote ? 'Start 14-day Free Trial' : 'Get Started'}
                    </button>
                  )}

                  <div className="space-y-4 mt-auto pt-4 border-t border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">What's included</p>
                    {pl.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className="mt-0.5 w-4 h-4 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 text-emerald-600" strokeWidth={3} />
                        </div>
                        <span className="text-sm text-slate-600 font-medium leading-snug">{feature}</span>
                      </div>
                    ))}
                  </div>

                  {pl.teaser && (
                    <div className="mt-6 pt-4 border-t border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">{pl.teaser.label}</p>
                      <div className="rounded-2xl bg-slate-900 p-4 space-y-2">
                        {pl.notIncluded.map((feature, i) => (
                          <div key={`not-${i}`} className="flex items-center gap-2.5">
                            <div className="w-3.5 h-3.5 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
                              <X className="w-2 h-2 text-slate-400" strokeWidth={3} />
                            </div>
                            <span className="text-xs text-slate-300 font-medium">{feature}</span>
                          </div>
                        ))}
                        <button
                          onClick={() => setBeds(pl.teaser.beds)}
                          className="w-full mt-2 py-2 rounded-lg bg-orange-500/15 border border-orange-500/30 text-orange-400 text-[11px] font-bold uppercase tracking-widest hover:bg-orange-500/25 transition-all cursor-pointer"
                        >
                          {pl.teaser.beds === 100 ? 'Unlock — Show Vikas' : 'Unlock — Show Vistaar'}
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* TRUST STRIP */}
        <section className="bg-white border-t border-b border-slate-100 py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-10">
              {[
                { icon: ShieldCheck, title: '0% Commission', desc: 'No percentage cuts on rent collection. What your property earns is 100% yours.' },
                { icon: BadgeCheck, title: 'No Hidden Fees', desc: 'What you see is what you pay. No setup fees, no cancellation fees — nothing extra.' },
                { icon: IndianRupee, title: 'Flat Rate, Fixed', desc: 'A fixed rate based on your capacity. Upgrade your plan anytime as you grow.' }
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: idx * 0.08 }}
                  className="flex flex-col items-center text-center gap-4"
                >
                  <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
                    <item.icon className="text-orange-600 w-6 h-6" strokeWidth={2} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-xs">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center mb-12 sm:mb-16">
            <span className="text-[11px] font-bold uppercase tracking-widest text-orange-600 bg-orange-50 border border-orange-100 px-4 py-1.5 rounded-full shadow-sm">FAQs</span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mt-6 mb-4">
              Everything about billing
            </h2>
            <p className="text-base text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
              Straight answers to your most frequently asked questions.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  className={`bg-white rounded-2xl border transition-all ${
                    isOpen ? 'border-orange-200 shadow-md' : 'border-slate-100 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:border-orange-100'
                  }`}
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer"
                  >
                    <span className="text-sm font-bold text-slate-900">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-orange-500 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                      strokeWidth={2.5}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-6 text-sm text-slate-500 font-medium leading-relaxed">{faq.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24 text-center">
          <div className="bg-orange-500 rounded-[2rem] p-8 sm:p-12 md:p-16 shadow-[0_20px_50px_-12px_rgba(249,115,22,0.3)] text-white relative overflow-hidden">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight mb-6 relative z-10 leading-tight">
              Make your first hostel <br className="hidden sm:block" /> digital today
            </h2>
            <p className="text-orange-100 font-medium text-base sm:text-lg max-w-2xl mx-auto mb-10 relative z-10">
              Start with the Uday plan — completely free. Upgrade to Vistaar — ₹2,499/month — when your property grows past 5 students; the bigger Vikas plan is coming soon.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
              <button
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto px-8 py-4 bg-white text-orange-600 font-bold text-sm rounded-xl transition-all active:scale-95 hover:bg-slate-50 flex items-center justify-center gap-2 shadow-lg"
              >
                Get Started Free <ArrowRight size={16} />
              </button>
              <button
                onClick={() => navigate('/contact')}
                className="w-full sm:w-auto px-8 py-4 bg-transparent text-white font-bold text-sm rounded-xl border border-white/30 transition-all active:scale-95 flex items-center justify-center gap-2 hover:bg-white/10"
              >
                Talk to Sales
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PricingPage;