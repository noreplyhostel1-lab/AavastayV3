import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useAdminPaymentSettings } from '../hooks/useAdminPaymentSettings';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import {
    Key, ShieldCheck, AlertCircle, CheckCircle2,
    Eye, EyeOff, Asterisk, ArrowRight, RefreshCcw, Zap,
    CreditCard, LineChart, ListChecks, Hourglass, Check
} from 'lucide-react';



export default function AdminPaymentSettings() {
    const { userName, logout } = useAdminAuth();

    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const {
        toastConfig,
        setToastConfig,
        keyId,
        handleKeyIdChange,
        keySecret,
        handleKeySecretChange,
        showSecret,
        setShowSecret,
        saving,
        existingConfig,
        onboardingStatus,
        loadingConfig,
        detectedMode,
        isConfigured,
        configuredMode,
        handleSave
    } = useAdminPaymentSettings();

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            <AdminSidebar
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
                onLogout={logout}
            />

            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 p-4 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden">

                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">
                            Payment Settings
                        </h1>
                        <p className="text-slate-500 font-medium mt-1">
                            Connect your Razorpay account to start accepting student payments.
                        </p>
                    </div>

                    <div className="space-y-6 lg:space-y-8">

                        {/* Current Status Card */}
                        <AnimatePresence mode="wait">
                            {loadingConfig ? (
                                <motion.div
                                    key="loading"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="h-20 bg-white rounded-2xl border border-slate-100 animate-pulse"
                                />
                            ) : isConfigured ? (
                                <motion.div
                                    key="configured"
                                    initial={{ opacity: 0, y: -12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className={`rounded-2xl p-5 border flex items-center gap-4 ${configuredMode === 'live'
                                        ? 'bg-emerald-50 border-emerald-200'
                                        : 'bg-sky-50 border-sky-200'
                                        }`}
                                >
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${configuredMode === 'live' ? 'bg-emerald-100' : 'bg-sky-100'
                                        }`}>
                                        {configuredMode === 'live'
                                            ? <Zap size={20} className="text-emerald-600" />
                                            : <ShieldCheck size={20} className="text-sky-600" />
                                        }
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={`font-extrabold text-base ${configuredMode === 'live' ? 'text-emerald-900' : 'text-sky-900'
                                                }`}>
                                                Gateway Active
                                            </span>
                                            <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 rounded-full ${configuredMode === 'live'
                                                ? 'bg-emerald-500 text-white'
                                                : 'bg-sky-500 text-white'
                                                }`}>
                                                {configuredMode === 'live' ? 'Live' : 'Test'}
                                            </span>
                                        </div>
                                        <p className={`text-sm font-medium mt-0.5 ${configuredMode === 'live' ? 'text-emerald-700' : 'text-sky-700'
                                            }`}>
                                            {configuredMode === 'live'
                                                ? 'Accepting real payments from students.'
                                                : 'Test mode — no real money is processed.'
                                            }
                                            {existingConfig?.updated_at && (
                                                <span className="ml-2 opacity-60 text-xs">
                                                    Updated {new Date(existingConfig.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                    <CheckCircle2 size={20} className={`shrink-0 ${configuredMode === 'live' ? 'text-emerald-500' : 'text-sky-500'
                                        }`} />
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="not-configured"
                                    initial={{ opacity: 0, y: -12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className="bg-orange-50 border border-orange-200 rounded-2xl p-5 flex items-center gap-4"
                                >
                                    <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center shrink-0">
                                        <AlertCircle size={20} className="text-orange-600" />
                                    </div>
                                    <div>
                                        <p className="font-extrabold text-slate-900 text-base">Gateway not connected</p>
                                        <p className="text-sm font-medium text-slate-600 mt-0.5">
                                            Students can't pay online until you save your Razorpay keys below.
                                        </p>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Fully Operational Banner (Top Level) */}
                        {onboardingStatus?.is_fully_operational && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-3xl p-6 sm:p-8 shadow-lg shadow-emerald-500/20 text-white flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6 border border-emerald-400 relative overflow-hidden"
                            >
                                <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 blur-2xl rounded-full" />
                                <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0">
                                    <CheckCircle2 size={32} className="text-white drop-shadow-md" />
                                </div>
                                <div className="relative">
                                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-1">Gateway is fully operational</h3>
                                    <p className="font-medium text-emerald-50 text-sm sm:text-base opacity-90">
                                        First payment was successfully processed from your tenants. You're all set!
                                    </p>
                                </div>
                            </motion.div>
                        )}

                        {/* 2-Column Responsive Layout */}
                        <div className={`grid grid-cols-1 ${onboardingStatus?.is_fully_operational ? '' : 'lg:grid-cols-2'} gap-6 items-start`}>

                            {/* Left Column: Onboarding Tracker */}
                            {onboardingStatus && !onboardingStatus.is_fully_operational && (
                                <div className="bg-white border text-slate-900 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden h-full">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50/50 blur-3xl -z-10" />
                                    <h3 className="text-lg font-extrabold mb-8 flex items-center gap-2">
                                        <Zap className="text-orange-500" size={20} />
                                        Gateway Initialization Tracker
                                    </h3>

                                    <div className="space-y-8 relative before:absolute before:inset-0 before:ml-[1.125rem] before:-translate-x-px md:before:ml-[1.125rem] before:h-[calc(100%-2rem)] before:w-0.5 before:bg-slate-100">

                                        {/* Step 1 */}
                                        <div className="relative flex items-start gap-5 group">
                                            {/* Line Path */}
                                            <div className={`absolute top-9 left-[1.125rem] -mt-0.5 -translate-x-px w-0.5 h-[calc(100%+1rem)] transition-colors duration-500 ${onboardingStatus.hostels_enabled.status ? 'bg-emerald-500' : 'bg-transparent'}`} />

                                            <div className={`w-9 h-9 mt-0.5 rounded-full border-[3px] flex items-center justify-center shrink-0 z-10 transition-colors duration-300 ${onboardingStatus.keys_saved.status ? '!border-emerald-500 shadow-sm shadow-emerald-100 !bg-emerald-500 !text-white' : 'bg-white border-slate-200 text-slate-400 group-hover:border-slate-300'}`}>
                                                {onboardingStatus.keys_saved.status ? <Check size={18} strokeWidth={3} /> : <span className="text-sm font-bold">1</span>}
                                            </div>
                                            <div className="bg-white z-10 w-full mb-1">
                                                <h4 className={`text-base font-bold transition-colors ${onboardingStatus.keys_saved.status ? 'text-slate-900' : 'text-slate-600'}`}>Save Razorpay API Keys</h4>
                                                <p className="text-sm font-medium text-slate-500 mt-1 leading-relaxed max-w-md">Connect your Razorpay account by providing the Key ID and Secret below.</p>
                                                {onboardingStatus.keys_saved.status && (
                                                    <span className="inline-block mt-3 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                                                        Completed at {new Date(onboardingStatus.keys_saved.saved_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Step 2 */}
                                        <div className={`relative flex items-start gap-5 group transition-all duration-300 ${!onboardingStatus.keys_saved.status ? 'opacity-50 grayscale' : ''}`}>
                                            {/* Line Path */}
                                            <div className={`absolute top-9 left-[1.125rem] -mt-0.5 -translate-x-px w-0.5 h-[calc(100%+1rem)] transition-colors duration-500 ${onboardingStatus.first_payment_received.status ? 'bg-emerald-500' : 'bg-transparent'}`} />

                                            <div className={`w-9 h-9 mt-0.5 rounded-full border-[3px] flex items-center justify-center shrink-0 z-10 transition-colors duration-300 ${onboardingStatus.hostels_enabled.status ? '!border-emerald-500 shadow-sm shadow-emerald-100 !bg-emerald-500 !text-white' : 'bg-white border-slate-200 text-slate-400 group-hover:border-slate-300'}`}>
                                                {onboardingStatus.hostels_enabled.status ? <Check size={18} strokeWidth={3} /> : <span className="text-sm font-bold">2</span>}
                                            </div>
                                            <div className="bg-white z-10 w-full mb-1">
                                                <h4 className={`text-base font-bold ${onboardingStatus.hostels_enabled.status ? 'text-slate-900' : 'text-slate-600'}`}>Enable Online Payments</h4>
                                                <p className="text-sm font-medium text-slate-500 mt-1 leading-relaxed max-w-md">Go to Settings &gt; Hostels and enable online payments toggle for at least one property.</p>
                                                {onboardingStatus.hostels_enabled.status && (
                                                    <span className="inline-flex mt-3 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                                                        {onboardingStatus.hostels_enabled.count} Propert{onboardingStatus.hostels_enabled.count > 1 ? 'ies' : 'y'} Enabled
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Step 3 */}
                                        <div className={`relative flex items-start gap-5 group transition-all duration-300 ${!(onboardingStatus.keys_saved.status && onboardingStatus.hostels_enabled.status) ? 'opacity-50 grayscale' : ''}`}>
                                            <div className={`w-9 h-9 mt-0.5 rounded-full border-[3px] flex items-center justify-center shrink-0 z-10 transition-colors duration-300 ${onboardingStatus.first_payment_received.status ? '!border-emerald-500 shadow-sm shadow-emerald-100 !bg-emerald-500 !text-white' : 'bg-white border-slate-200 text-slate-400'}`}>
                                                {onboardingStatus.first_payment_received.status ? <Check size={18} strokeWidth={3} /> : <span className="text-sm font-bold">3</span>}
                                            </div>
                                            <div className="bg-white z-10 w-full mb-1">
                                                <h4 className={`text-base font-bold ${onboardingStatus.first_payment_received.status ? 'text-slate-900' : 'text-slate-600'}`}>First Complete Payment</h4>
                                                <p className="text-sm font-medium text-slate-500 mt-1 leading-relaxed max-w-md">Wait for a student to make the very first successful online payment to verify the flow.</p>
                                                {onboardingStatus.first_payment_received.status && (
                                                    <span className="inline-block mt-3 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                                                        Verified
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                    </div>
                                </div>
                            )}

                            {/* Right Column: Credentials Form Card */}
                            <div className={`bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm h-full ${onboardingStatus?.is_fully_operational ? 'max-w-2xl' : ''}`}>

                                <div className="flex items-center gap-3 mb-7">
                                    <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
                                        <Key size={20} className="text-orange-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-900">
                                            {isConfigured ? 'Update Razorpay Keys' : 'Connect Razorpay'}
                                        </h3>
                                        <p className="text-slate-400 text-sm font-medium">
                                            Find these in Razorpay Dashboard → Settings → API Keys
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-5 max-w-lg">

                                    {/* Key ID Field */}
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">
                                            Key ID
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={keyId}
                                                onChange={(e) => handleKeyIdChange(e.target.value)}
                                                placeholder="rzp_test_... or rzp_live_..."
                                                autoComplete="off"
                                                className="w-full bg-slate-50 border-2 border-slate-100 focus:bg-white focus:border-orange-500 rounded-xl px-4 py-3.5 text-slate-900 font-semibold outline-none transition-all placeholder:font-medium placeholder:text-slate-400 pr-24"
                                            />
                                            {/* Auto-detected mode badge */}
                                            <AnimatePresence>
                                                {detectedMode && detectedMode !== 'invalid' && (
                                                    <motion.span
                                                        initial={{ opacity: 0, scale: 0.8 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        exit={{ opacity: 0, scale: 0.8 }}
                                                        className={`absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg ${detectedMode === 'live'
                                                            ? 'bg-emerald-100 text-emerald-700'
                                                            : 'bg-sky-100 text-sky-700'
                                                            }`}
                                                    >
                                                        {detectedMode}
                                                    </motion.span>
                                                )}
                                                {detectedMode === 'invalid' && (
                                                    <motion.span
                                                        initial={{ opacity: 0, scale: 0.8 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        exit={{ opacity: 0 }}
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg bg-red-100 text-red-600"
                                                    >
                                                        Invalid
                                                    </motion.span>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </div>

                                    {/* Secret Field */}
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">
                                            Key Secret
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showSecret ? 'text' : 'password'}
                                                value={keySecret}
                                                onChange={(e) => handleKeySecretChange(e.target.value)}
                                                placeholder="••••••••••••••••••••"
                                                autoComplete="new-password"
                                                className="w-full bg-slate-50 border-2 border-slate-100 focus:bg-white focus:border-orange-500 rounded-xl px-4 py-3.5 text-slate-900 font-bold outline-none transition-all tracking-[0.15em] placeholder:tracking-normal placeholder:font-medium placeholder:text-slate-400 pr-12"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowSecret(v => !v)}
                                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                                            >
                                                {showSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                        <p className="text-xs font-semibold text-slate-400 mt-2 ml-1">
                                            Stored encrypted in vault — never visible after saving.
                                        </p>
                                    </div>

                                </div>

                                {/* Save Button */}
                                <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-3">
                                    <button
                                        onClick={handleSave}
                                        disabled={saving || !keyId || !keySecret || detectedMode === 'invalid'}
                                        className="bg-orange-500 hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3.5 px-7 rounded-xl transition-all shadow-md shadow-orange-500/20 active:scale-95 flex items-center gap-2"
                                    >
                                        {saving ? (
                                            <><Asterisk className="animate-spin" size={18} /> Saving...</>
                                        ) : isConfigured ? (
                                            <><RefreshCcw size={18} /> Update Keys <ArrowRight size={18} /></>
                                        ) : (
                                            <><ShieldCheck size={18} /> Save Keys <ArrowRight size={18} /></>
                                        )}
                                    </button>

                                    {isConfigured && (
                                        <p className="text-xs text-slate-400 font-medium">
                                            Saving new keys will replace the existing ones.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Info Box */}
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex gap-3">
                            <ShieldCheck size={18} className="text-slate-400 shrink-0 mt-0.5" />
                            <p className="text-sm text-slate-500 font-medium leading-relaxed">
                                Your Key Secret is encrypted and stored in Supabase Vault — it's never stored in plaintext, never exposed to the frontend, and only used server-side during payment processing.
                                {' '}
                                <a
                                    href="https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-orange-500 hover:underline font-semibold"
                                >
                                    How to find your keys →
                                </a>
                            </p>
                        </div>

                    </div>
                </main>
            </div>

            {toastConfig && (
                <Toast message={toastConfig.message} type={toastConfig.type} onClose={() => setToastConfig(null)} />
            )}
        </div>
    );
}