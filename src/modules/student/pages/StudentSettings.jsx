import React, { useState, useEffect } from 'react';
import { Moon, Sun, Monitor, Lock, KeyRound, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2, ShieldCheck, Mail } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '@/services/supabase';
import Toast from '../../../components/Toast';

export default function StudentSettings() {
    const [theme, setTheme] = useState('light');

    // Password form states
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Toggle password visibility
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Loading & Toast states
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSendingReset, setIsSendingReset] = useState(false);
    const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' });

    const showToast = (message, type = 'success') => {
        setToast({ isOpen: true, message, type });
    };

    const [isRecoveryMode, setIsRecoveryMode] = useState(false);

    useEffect(() => {
        if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            setTheme('dark');
        } else {
            setTheme('light');
        }

        const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'PASSWORD_RECOVERY') {
                setIsRecoveryMode(true);
                showToast('Recovery link verified! You can now set a new password directly below.', 'success');
            }
        });

        if (window.location.hash.includes('type=recovery') || window.location.search.includes('type=recovery')) {
            setIsRecoveryMode(true);
        }

        return () => {
            if (authListener?.subscription) {
                authListener.subscription.unsubscribe();
            }
        };
    }, []);

    const handleThemeChange = (newTheme) => {
        setTheme(newTheme);
        if (newTheme === 'dark') {
            localStorage.theme = 'dark';
        } else {
            localStorage.theme = 'light';
        }
        window.dispatchEvent(new Event('themeChange'));
    };

    // Password validation criteria
    const hasMinLength = newPassword.length >= 8;
    const hasNumber = /\d/.test(newPassword);
    const hasSpecialOrUpper = /[A-Z!@#$%^&*(),.?":{}|<>]/.test(newPassword);
    const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

    const handlePasswordUpdate = async (e) => {
        e.preventDefault();

        if (!isRecoveryMode && !currentPassword) {
            showToast('Please enter your current password for verification.', 'error');
            return;
        }

        if (!hasMinLength || !hasNumber) {
            showToast('New password must be at least 8 characters long and contain a number.', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            showToast('New passwords do not match.', 'error');
            return;
        }

        if (!isRecoveryMode && currentPassword === newPassword) {
            showToast('New password must be different from your current password.', 'warning');
            return;
        }

        setIsSubmitting(true);
        try {
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            if (userError || !user || !user.email) {
                showToast('Session expired or email not found. Please log in again.', 'error');
                return;
            }

            // Verify current password first when not in recovery mode
            if (!isRecoveryMode) {
                const { error: signInError } = await supabase.auth.signInWithPassword({
                    email: user.email,
                    password: currentPassword
                });

                if (signInError) {
                    showToast('Incorrect current password. If forgotten, use the reset link option below.', 'error');
                    return;
                }
            }

            // Update to the new password
            const { error: updateError } = await supabase.auth.updateUser({
                password: newPassword
            });

            if (updateError) {
                throw updateError;
            }

            showToast('Password updated successfully! 🔒', 'success');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setIsRecoveryMode(false);
        } catch (err) {
            showToast(err.message || 'Failed to update password. Please try again.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSendResetEmail = async () => {
        setIsSendingReset(true);
        try {
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            if (userError || !user || !user.email) {
                showToast('Could not retrieve your registered email. Please re-login.', 'error');
                return;
            }

            const { error: resetError } = await supabase.auth.resetPasswordForEmail(user.email, {
                redirectTo: `${window.location.origin}/student/settings`
            });

            if (resetError) throw resetError;

            showToast(`Password reset link sent to ${user.email}! Please check your inbox.`, 'success');
        } catch (err) {
            showToast(err.message || 'Failed to send reset email.', 'error');
        } finally {
            setIsSendingReset(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto w-full pb-20">
            <header className="mb-8">
                <h1 className="text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight mb-2">
                    Settings
                </h1>
                <p className="text-slate-500 dark:text-slate-400 font-medium">
                    Manage your app preferences and account security.
                </p>
            </header>

            <div className="space-y-6">
                {/* Appearance Card */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-5 mb-6">
                        <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                            <Monitor size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Appearance</h2>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                Customize how the portal looks on your device.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Light Mode Button */}
                        <button
                            onClick={() => handleThemeChange('light')}
                            className={`flex items-center gap-4 p-5 rounded-2xl border-2 text-left transition-all duration-200 w-full group ${theme === 'light'
                                ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10 dark:border-orange-500'
                                : 'border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/50'
                                }`}
                        >
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-colors ${theme === 'light' ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:text-orange-500'
                                }`}>
                                <Sun size={24} strokeWidth={2.5} />
                            </div>
                            <div>
                                <h3 className={`font-bold text-base ${theme === 'light' ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>Light Mode</h3>
                                <p className={`text-xs font-medium mt-0.5 ${theme === 'light' ? 'text-orange-600/80 dark:text-orange-400/80' : 'text-slate-500 dark:text-slate-500'}`}>
                                    Clean and bright
                                </p>
                            </div>
                        </button>

                        {/* Dark Mode Button */}
                        <button
                            onClick={() => handleThemeChange('dark')}
                            className={`flex items-center gap-4 p-5 rounded-2xl border-2 text-left transition-all duration-200 w-full group ${theme === 'dark'
                                ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10 dark:border-orange-500'
                                : 'border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/50'
                                }`}
                        >
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-colors ${theme === 'dark' ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:text-orange-500'
                                }`}>
                                <Moon size={24} strokeWidth={2.5} />
                            </div>
                            <div>
                                <h3 className={`font-bold text-base ${theme === 'dark' ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>Dark Mode</h3>
                                <p className={`text-xs font-medium mt-0.5 ${theme === 'dark' ? 'text-orange-600/80 dark:text-orange-400/80' : 'text-slate-500 dark:text-slate-500'}`}>
                                    Easy on the eyes
                                </p>
                            </div>
                        </button>
                    </div>
                </div>

                {/* Security & Password Card */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5 mb-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                                <KeyRound size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Security & Password</h2>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                    Update your password or request a secure reset link if forgotten.
                                </p>
                            </div>
                        </div>
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-500/20">
                            <ShieldCheck size={14} />
                            Protected
                        </span>
                    </div>

                    <form onSubmit={handlePasswordUpdate} className="space-y-6">
                        {/* Current Password Field */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                                    Current Password <span className="text-red-500">*</span>
                                </label>
                                <button
                                    type="button"
                                    onClick={handleSendResetEmail}
                                    disabled={isSendingReset}
                                    className="text-xs font-bold text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300 transition-colors flex items-center gap-1.5"
                                >
                                    {isSendingReset ? (
                                        <>
                                            <Loader2 size={12} className="animate-spin" />
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Mail size={12} />
                                            Forgot Current Password?
                                        </>
                                    )}
                                </button>
                            </div>
                            <div className="relative">
                                <input
                                    type={showCurrentPassword ? 'text' : 'password'}
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    placeholder="Enter your current account password"
                                    required
                                    className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all pr-12"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                                >
                                    {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {/* New Password Field */}
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                                New Password <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type={showNewPassword ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Create a strong new password"
                                    required
                                    className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all pr-12"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                                >
                                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>

                            {/* Password Strength Checklist */}
                            {newPassword.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs font-semibold">
                                    <div className={`flex items-center gap-2 ${hasMinLength ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                        <CheckCircle2 size={14} className={hasMinLength ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'} />
                                        At least 8 characters
                                    </div>
                                    <div className={`flex items-center gap-2 ${hasNumber ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                        <CheckCircle2 size={14} className={hasNumber ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'} />
                                        Contains a number (0-9)
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Confirm Password Field */}
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                                Confirm New Password <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Re-enter your new password"
                                    required
                                    className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all pr-12"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                                >
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {confirmPassword.length > 0 && (
                                <p className={`text-xs font-bold flex items-center gap-1.5 mt-1 ${passwordsMatch ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
                                    {passwordsMatch ? (
                                        <>
                                            <CheckCircle2 size={14} /> Passwords match perfectly
                                        </>
                                    ) : (
                                        <>
                                            <AlertCircle size={14} /> Passwords do not match yet
                                        </>
                                    )}
                                </p>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800">
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                Changing your password will keep your session secure.
                            </p>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full sm:w-auto px-6 py-3.5 bg-orange-500 hover:bg-orange-600 active:scale-95 disabled:opacity-50 disabled:pointer-events-none text-white rounded-2xl font-bold text-sm shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition-all"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Updating Password...
                                    </>
                                ) : (
                                    <>
                                        <Lock size={16} />
                                        Update Password
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <Toast
                isOpen={toast.isOpen}
                message={toast.message}
                type={toast.type}
                onClose={() => setToast(prev => ({ ...prev, isOpen: false }))}
            />
        </div>
    );
}

