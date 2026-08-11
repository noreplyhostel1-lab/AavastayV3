import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, Check, Lock, Sparkles, Zap, ShieldCheck } from 'lucide-react';
import { useSubscription } from '@/context/SubscriptionContext';
import { useNavigate } from 'react-router-dom';

export default function UpgradeSubscriptionModal({ request, onClose }) {
    const { subscription } = useSubscription();
    const navigate = useNavigate();
    const planName = subscription?.plan?.name || 'Uday';

    const handleUpgradeClick = () => {
        onClose();
        navigate('/pricing');
    };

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
                        onClick={onClose}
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
                                <Lock size={22} strokeWidth={2.2} />
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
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
                            
                            {/* Feature Value Highlights */}
                            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 sm:p-5">
                                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                                    What you get with Vistaar
                                </div>
                                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 font-medium">
                                    <li className="flex items-center gap-2.5">
                                        <div className="w-4 h-4 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                                            <Check size={11} strokeWidth={3} />
                                        </div>
                                        <span>Capacity up to <strong>60 Beds</strong></span>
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

                            {/* Plan Pricing Badge */}
                            <div className="flex items-center justify-between px-4 py-3 bg-orange-50/60 border border-orange-100 rounded-xl">
                                <div>
                                    <div className="text-xs font-bold text-slate-900">Vistaar Plan</div>
                                    <div className="text-[11px] text-slate-500">Currently on {planName} (Free)</div>
                                </div>
                                <div className="text-right">
                                    <span className="text-base font-extrabold text-orange-600">₹2,499</span>
                                    <span className="text-[11px] text-slate-500">/mo</span>
                                </div>
                            </div>
                        </div>

                        {/* CTA Actions */}
                        <div className="mt-6 pt-2 shrink-0 space-y-2">
                            <button
                                type="button"
                                onClick={handleUpgradeClick}
                                className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-orange-600 hover:bg-orange-700 transition-all active:scale-[0.98] shadow-lg shadow-orange-600/20 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                Upgrade to Vistaar <ArrowRight size={16} />
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-full py-2.5 px-4 font-semibold text-xs sm:text-sm text-slate-400 hover:text-slate-600 transition-colors text-center cursor-pointer"
                            >
                                Not now, continue on {planName}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
