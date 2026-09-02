import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, KeyRound, CheckCircle2, Loader2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '@/services/supabase';

export default function ForgotPassword() {
    const [mode, setMode] = useState('request'); // 'request' | 'sent'
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const [requestCount, setRequestCount] = useState(() => {
        try { const v = localStorage.getItem('aavastay_reset_count'); return v ? parseInt(v, 10) || 0 : 0; } catch { return 0; }
    });
    const [lockoutUntil, setLockoutUntil] = useState(() => {
        try { const v = localStorage.getItem('aavastay_reset_lockout'); return v ? parseInt(v, 10) || null : null; } catch { return null; }
    });
    const [lockoutTimer, setLockoutTimer] = useState(0);

    // Persist to localStorage (survives refresh, no Redis per spec)
    useEffect(() => {
        try { localStorage.setItem('aavastay_reset_count', String(requestCount)); } catch {}
    }, [requestCount]);
    useEffect(() => {
        try {
            if (lockoutUntil) localStorage.setItem('aavastay_reset_lockout', String(lockoutUntil));
            else localStorage.removeItem('aavastay_reset_lockout');
        } catch {}
    }, [lockoutUntil]);

    React.useEffect(() => {
        if (!lockoutUntil) {
            setLockoutTimer(0);
            return;
        }
        const update = () => {
            const diff = Math.ceil((lockoutUntil - Date.now()) / 1000);
            if (diff <= 0) {
                setLockoutUntil(null);
                setRequestCount(0);
                setLockoutTimer(0);
                try { localStorage.removeItem('aavastay_reset_count'); localStorage.removeItem('aavastay_reset_lockout'); } catch {}
            } else {
                setLockoutTimer(diff);
            }
        };
        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, [lockoutUntil]);

    const handleRequestReset = async (e) => {
        e.preventDefault();

        if (lockoutTimer > 0) {
            setError(`Too many password reset requests. Please wait ${lockoutTimer} seconds.`);
            return;
        }

        setError(null);
        setIsLoading(true);

        try {
            const formattedEmail = email.trim().toLowerCase();

            // 1. Verify that the user is NOT a master_admin
            const { data: canReset, error: rpcError } = await supabase.rpc('rpc_can_reset_password', {
                p_email: formattedEmail
            });

            if (rpcError) {
                throw new Error("Unable to verify account details at this time.");
            }

            if (canReset === false) {
                throw new Error("Master Administrators cannot reset passwords via this method. Please contact system support.");
            }

            // Audit log (best-effort, no Redis per spec)
            try { await supabase.rpc('rpc_log_password_reset_attempt', { p_email: formattedEmail }); } catch {}

            // 2. If allowed, trigger the Supabase Auth reset email
            const { error: authError } = await supabase.auth.resetPasswordForEmail(formattedEmail, {
                redirectTo: 'https://aavastay.com/reset-password',
            });

            if (authError) {
                throw authError;
            }

            // Success: Switch UI to confirmation
            setRequestCount(0);
            setMode('sent');
        } catch (err) {
            const newCount = requestCount + 1;
            setRequestCount(newCount);
            if (newCount >= 3) {
                const until = Date.now() + 60000;
                setLockoutUntil(until);
                setError("Too many password reset requests. Please wait 60 seconds.");
            } else {
                setError(err.message || "An error occurred while requesting the password reset.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600">
            <Navbar 
                onNearMe={() => {}} 
                onClearNearMe={() => {}} 
                isNearMeActive={false} 
                isNearMeLoading={false} 
                locationName={null} 
                onGlobalSearch={() => {}} 
                globalSearchQuery={""} 
                searchResults={[]} 
            />

            <main className="flex-grow flex items-center justify-center p-4 relative pt-24 sm:pt-32 pb-16">
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="w-full max-w-md relative z-10"
                >
                    <div className="bg-white rounded-[2rem] border border-slate-200 p-8 sm:p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)]">
                        
                        <AnimatePresence mode="wait">
                            {mode === 'request' && (
                                <motion.div
                                    key="request"
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    <div className="text-center mb-8">
                                        <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                            <KeyRound size={28} className="text-orange-600" />
                                        </div>
                                        <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight mb-2">Forgot Password?</h1>
                                        <p className="text-sm text-slate-500 font-medium">
                                            Enter the email address associated with your account and we'll send you a link to reset your password.
                                        </p>
                                    </div>

                                    <form onSubmit={handleRequestReset} className="space-y-5">
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                                            <div className="relative group">
                                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-600 transition-colors">
                                                    <Mail size={18} />
                                                </div>
                                                <input 
                                                    type="email" 
                                                    required
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium"
                                                    placeholder="you@example.com"
                                                />
                                            </div>
                                        </div>

                                        <AnimatePresence>
                                            {error && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="bg-red-50 border border-red-100 text-red-600 text-sm p-4 rounded-2xl mt-4 font-semibold text-center">
                                                        {error}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        <div className="pt-4">
                                            <button 
                                                type="submit"
                                                disabled={isLoading || !email.trim()}
                                                className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-orange-600/20 transition-all active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100"
                                            >
                                                {isLoading ? (
                                                    <Loader2 size={20} className="animate-spin" />
                                                ) : (
                                                    "Send Reset Link"
                                                )}
                                            </button>
                                        </div>
                                    </form>
                                </motion.div>
                            )}

                            {mode === 'sent' && (
                                <motion.div
                                    key="sent"
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{ duration: 0.2 }}
                                    className="text-center py-4"
                                >
                                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                                        <div className="absolute inset-0 bg-emerald-200 rounded-full animate-ping opacity-30" />
                                        <CheckCircle2 size={36} className="text-emerald-600 relative z-10" />
                                    </div>
                                    <h2 className="text-3xl font-[1000] text-slate-900 tracking-tight mb-3">Check your inbox</h2>
                                    <p className="text-slate-500 font-medium text-sm leading-relaxed mb-8">
                                        We've sent a password reset link to<br/>
                                        <span className="font-bold text-slate-800 mt-1 inline-block text-base">{email}</span>
                                    </p>
                                    
                                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 mb-8">
                                        <p className="text-xs text-slate-500 leading-relaxed font-medium">
                                            Didn't receive the email? Check your spam folder or 
                                            <button onClick={() => { setMode('request'); setError(null); }} className="text-orange-600 font-bold ml-1 hover:underline">
                                                try another email address
                                            </button>.
                                        </p>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Back to Login Link */}
                        <div className="mt-8 text-center pt-6 border-t border-slate-100">
                            <Link 
                                to="/login"
                                className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-400 hover:text-orange-600 transition-colors"
                            >
                                <ArrowLeft size={16} /> Back to Login
                            </Link>
                        </div>
                    </div>
                </motion.div>
            </main>

            <Footer />
        </div>
    );
}
