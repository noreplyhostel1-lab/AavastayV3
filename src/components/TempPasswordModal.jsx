import React, { useState, useEffect } from 'react';
import { KeyRound, ArrowRight, X, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { supabase } from '@/services/supabase';

export default function TempPasswordModal({ onNavigateToSecurity }) {
    const { user } = useAdminAuth();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);

    // Check if user has updated their password via DB RPC & metadata
    const checkTempPasswordStatus = async () => {
        if (!user) return;

        // 1. DO NOT open modal if password was changed permanently
        if (localStorage.getItem('password_changed_permanently') === 'true') {
            setIsOpen(false);
            return;
        }

        // 2. DO NOT open modal if user is ALREADY on the Security Tab or Security Page
        const currentSearch = window.location.search || '';
        const currentPath = window.location.pathname || '';
        const currentHash = window.location.hash || '';
        if (currentSearch.includes('tab=security') || currentPath.includes('/security') || currentHash.includes('security')) {
            setIsOpen(false);
            return;
        }

        try {
            // Check metadata
            const metaPasswordChanged = user.user_metadata?.password_changed === true;
            if (metaPasswordChanged) {
                localStorage.setItem('password_changed_permanently', 'true');
                setIsOpen(false);
                return;
            }

            // Check database via RPC
            const { data: rpcData, error } = await supabase.rpc('rpc_check_password_changed');
            if (!error && rpcData && rpcData.password_changed === true) {
                localStorage.setItem('password_changed_permanently', 'true');
                setIsOpen(false);
                return;
            }

            // If password_changed is false, check 15-minute interval timer from localStorage
            const lastDismissed = localStorage.getItem('temp_password_reminder_dismissed_at');
            const FIFTEEN_MINS_MS = 15 * 60 * 1000;

            if (!lastDismissed || (Date.now() - Number(lastDismissed)) >= FIFTEEN_MINS_MS) {
                setIsOpen(true);
            }
        } catch (err) {
            console.error('Failed to check password status:', err);
            const isPasswordChanged = user.user_metadata?.password_changed === true;
            if (isPasswordChanged) {
                localStorage.setItem('password_changed_permanently', 'true');
                setIsOpen(false);
            } else {
                const lastDismissed = localStorage.getItem('temp_password_reminder_dismissed_at');
                if (!lastDismissed || (Date.now() - Number(lastDismissed)) >= 15 * 60 * 1000) {
                    setIsOpen(true);
                }
            }
        }
    };

    useEffect(() => {
        checkTempPasswordStatus();

        const interval = setInterval(checkTempPasswordStatus, 30000);
        return () => clearInterval(interval);
    }, [user]);

    const handleDismiss = () => {
        localStorage.setItem('temp_password_reminder_dismissed_at', Date.now().toString());
        setIsOpen(false);
    };

    const handleChangePasswordClick = () => {
        // Set cooldown so modal does not re-open during route transition
        localStorage.setItem('temp_password_reminder_dismissed_at', Date.now().toString());
        setIsOpen(false);

        if (onNavigateToSecurity) {
            onNavigateToSecurity();
        } else {
            const role = user?.user_metadata?.role || 'admin';
            if (role === 'admin' || role === 'master_admin') {
                navigate('/admin/profile?tab=security');
            } else if (role === 'warden') {
                navigate('/warden/profile?tab=security');
            } else {
                navigate('/admin/profile?tab=security');
            }
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            
            {/* Minimal Mobile-First Card */}
            <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-5 sm:p-6 max-w-xs sm:max-w-sm w-full shadow-2xl relative space-y-4 font-body animate-in zoom-in-95 duration-200">
                
                {/* Close Button */}
                <button
                    onClick={handleDismiss}
                    className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
                    title="Dismiss"
                >
                    <X size={16} className="sm:w-5 sm:h-5" />
                </button>

                {/* Minimal Header */}
                <div className="flex items-center gap-3 pr-6">
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                        <KeyRound size={18} className="sm:w-5 sm:h-5" />
                    </div>

                    <div>
                        <span className="text-[10px] sm:text-xs font-bold text-orange-600 uppercase tracking-wider block">
                            Security Notice
                        </span>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight leading-snug">
                            Update Password
                        </h3>
                    </div>
                </div>

                {/* Minimal Content */}
                <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
                    You are logged in with a temporary password. Please update your password to secure your account.
                </p>

                {/* Compact Actions Stack */}
                <div className="space-y-2 pt-1">
                    <button
                        type="button"
                        onClick={handleChangePasswordClick}
                        className="w-full py-2.5 sm:py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs sm:text-sm transition-colors shadow-xs flex items-center justify-center gap-2"
                    >
                        <span>Change Password</span>
                        <ArrowRight size={14} className="sm:w-4 sm:h-4" />
                    </button>

                    <button
                        type="button"
                        onClick={handleDismiss}
                        className="w-full py-2 sm:py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-[11px] sm:text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                        <Clock size={12} className="sm:w-3.5 sm:h-3.5" />
                        <span>Remind Me Later (15m)</span>
                    </button>
                </div>

            </div>
        </div>
    );
}
