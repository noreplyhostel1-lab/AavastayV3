import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, KeyRound, Eye, EyeOff, Check, ArrowRight, Lock, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '@/services/supabase';

export default function ResetPassword() {
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [checkingSession, setCheckingSession] = useState(true);
    const [showSuccessModal, setShowSuccessModal] = useState(false);

    // 1. PKCE-aware session verification (fixes redirect-to-login bug)
    useEffect(() => {
        let cancelled = false;
        const verifySession = async () => {
            try {
                const url = new URL(window.location.href);
                const error = url.searchParams.get('error');
                const errorCode = url.searchParams.get('error_code');
                const errorDesc = url.searchParams.get('error_description');
                const code = url.searchParams.get('code');

                // Handle Supabase error redirects (expired/used link)
                if (error) {
                    const msg = errorDesc ? decodeURIComponent(errorDesc.replace(/\+/g, ' ')) : error;
                    if (errorCode === 'otp_expired' || /expired/i.test(msg)) {
                        setError('This reset link has expired or was already used. Please request a new one.');
                    } else {
                        setError(msg || 'Invalid or expired reset link.');
                    }
                    setCheckingSession(false);
                    return;
                }

                // PKCE: detectSessionInUrl:true already auto-exchanges code in supabase.js
                // Do NOT call exchangeCodeForSession manually here — it causes "code verifier not found"
                // when link is opened in a different browser/device or verifier was cleared.
                // Instead wait for session via getSession + PASSWORD_RECOVERY event below.
                if (code) {
                    // Give detectSessionInUrl a moment to finish. If verifier missing (cross-device),
                    // Supabase will set ?error=... and we already handled above. For PKCE verifier missing
                    // without error param, detect via subsequent getSession === null.
                    // Clean the URL to avoid re-processing code on refresh
                    try { window.history.replaceState({}, '', window.location.pathname); } catch {}
                }

                const { data: { session } } = await supabase.auth.getSession();
                if (cancelled) return;
                if (!session) {
                    const hasRecoveryParams = url.searchParams.has('code') || url.searchParams.has('error') || url.hash.includes('type=recovery');
                    if (!hasRecoveryParams) {
                        navigate('/login', { replace: true });
                    } else {
                        // Wait briefly for auth state to settle (PKCE async via detectSessionInUrl)
                        // If still no session after wait, it's a cross-device / cleared-storage case
                        setTimeout(async () => {
                            if (cancelled) return;
                            const { data: { session: s2 } } = await supabase.auth.getSession();
                            if (!s2) {
                                // Check if we had a code but no session -> likely PKCE verifier missing (different browser)
                                if (code) {
                                    setError('This reset link was opened in a different browser or device, or your storage was cleared. Please open the link in the same browser where you requested the reset, or request a new link from the login page.');
                                    setCheckingSession(false);
                                    return;
                                }
                                navigate('/login', { replace: true });
                            }
                            if (!cancelled) setCheckingSession(false);
                        }, 1200);
                        return;
                    }
                }
            } catch (err) {
                console.error('verifySession error', err);
                setError('Unable to verify reset link. Please try again.');
            } finally {
                if (!cancelled) setCheckingSession(false);
            }
        };

        verifySession();

        // Listen for PASSWORD_RECOVERY (Supabase fires this when recovery session is established)
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (cancelled) return;
            if (event === 'PASSWORD_RECOVERY' && session) {
                setCheckingSession(false);
                setError(null);
            }
            // Do NOT auto-redirect on SIGNED_OUT here — handleSubmit will navigate after success
            // Only redirect if session becomes null while not in success flow
            if (event === 'SIGNED_OUT' && !showSuccessModal) {
                // Allow user to stay on page if they manually signed out elsewhere - optional
            }
        });

        return () => {
            cancelled = true;
            subscription.unsubscribe();
        };
    }, [navigate, showSuccessModal]);

    // Dynamic password strength checks
    const hasMinLength = password.length >= 8;
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    // Calculate strength percentage
    const strengthScore = (hasMinLength ? 1 : 0) + (hasNumber ? 1 : 0) + (hasSpecialChar ? 1 : 0);
    const strengthPercentage = (strengthScore / 3) * 100;
    
    const strengthColor = 
        strengthScore === 0 ? 'bg-slate-200' :
        strengthScore === 1 ? 'bg-rose-400' :
        strengthScore === 2 ? 'bg-amber-400' : 'bg-emerald-500';
        
    const passwordsMatch = password === confirmPassword && password.length > 0;
    const isFormValid = strengthScore === 3 && passwordsMatch;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (!isFormValid) return;
        setLoading(true);
        
        try {
            // Update the user's password using the active session
            const { error: updateError } = await supabase.auth.updateUser({
                password: password
            });

            if (updateError) {
                throw updateError;
            }

            // Password updated successfully — do NOT sign out all sessions per spec (keep current session, just redirect)
            // Supabase automatically updates the session; we clear local state and redirect to login for re-auth
            setShowSuccessModal(true);
            setTimeout(() => {
                navigate('/login', { replace: true });
            }, 3500);

        } catch (err) {
            setError(err.message || "Failed to update password. Your reset link may have expired.");
        } finally {
            setLoading(false);
        }
    };

    if (checkingSession) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-orange-600" />
            </div>
        );
    }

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
                        <div className="mb-8 text-center">
                            <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <Lock size={28} className="text-orange-600" />
                            </div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight mb-2">Set New Password</h1>
                            <p className="text-slate-500 font-medium text-sm">Create a strong password to secure your account</p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* New Password Field */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">New Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-600 transition-colors">
                                        <KeyRound size={18} />
                                    </div>
                                    <input 
                                        type={showPassword ? "text" : "password"} 
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-12 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium"
                                        placeholder="Enter new password"
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                                
                                {/* Strength Meter */}
                                {password.length > 0 && (
                                    <motion.div 
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="pt-2 px-1"
                                    >
                                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                                            <motion.div 
                                                className={`h-full ${strengthColor}`}
                                                initial={{ width: 0 }}
                                                animate={{ width: `${strengthPercentage}%` }}
                                                transition={{ duration: 0.3 }}
                                            />
                                        </div>
                                        <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                                            <div className={`flex items-center gap-1.5 text-[10px] font-bold ${hasMinLength ? 'text-emerald-500' : 'text-slate-400'}`}>
                                                <Check size={12} strokeWidth={3} className={hasMinLength ? "opacity-100" : "opacity-30"} /> 8+ Characters
                                            </div>
                                            <div className={`flex items-center gap-1.5 text-[10px] font-bold ${hasNumber ? 'text-emerald-500' : 'text-slate-400'}`}>
                                                <Check size={12} strokeWidth={3} className={hasNumber ? "opacity-100" : "opacity-30"} /> Numbers
                                            </div>
                                            <div className={`flex items-center gap-1.5 text-[10px] font-bold ${hasSpecialChar ? 'text-emerald-500' : 'text-slate-400'}`}>
                                                <Check size={12} strokeWidth={3} className={hasSpecialChar ? "opacity-100" : "opacity-30"} /> Special Char
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </div>

                            {/* Confirm Password Field */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Confirm Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-600 transition-colors">
                                        <ShieldCheck size={18} />
                                    </div>
                                    <input 
                                        type={showConfirmPassword ? "text" : "password"} 
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className={`w-full bg-slate-50 border ${confirmPassword.length > 0 ? (passwordsMatch ? 'border-emerald-500' : 'border-rose-500') : 'border-slate-200'} rounded-2xl py-4 pl-12 pr-12 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium`}
                                        placeholder="Repeat new password"
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                                    >
                                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                                {confirmPassword.length > 0 && !passwordsMatch && (
                                    <p className="text-xs font-bold text-rose-500 mt-1 pl-1">Passwords do not match</p>
                                )}
                            </div>

                            <AnimatePresence>
                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="bg-red-50 border border-red-100 text-red-600 text-sm p-4 rounded-2xl mt-2 font-semibold text-center">
                                            {error}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="pt-4">
                                <button 
                                    type="submit"
                                    disabled={loading || !isFormValid}
                                    className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-orange-600/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100"
                                >
                                    {loading ? (
                                        <Loader2 size={20} className="animate-spin" />
                                    ) : (
                                        <>
                                            Update Password
                                            <ArrowRight size={18} />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </motion.div>
            </main>

            <Footer />

            {/* Success Modal */}
            <AnimatePresence>
                {showSuccessModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
                            className="bg-white w-full max-w-sm rounded-[2rem] p-8 text-center shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500" />
                            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                                <div className="absolute inset-0 bg-emerald-200 rounded-full animate-ping opacity-30" />
                                <Check size={36} className="text-emerald-600 relative z-10" />
                            </div>
                            <h3 className="text-2xl font-[1000] text-slate-900 tracking-tight mb-3">Password Reset!</h3>
                            <p className="text-slate-500 font-medium text-sm leading-relaxed mb-6">
                                Your password has been reset successfully. Please do not press back. We are redirecting you to the login page...
                            </p>
                            <div className="flex items-center justify-center gap-2 text-emerald-600 font-bold text-sm">
                                <Loader2 size={16} className="animate-spin" /> Redirecting
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
