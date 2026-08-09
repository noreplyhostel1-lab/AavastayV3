import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/services/supabase';
import { AlertTriangle, Loader2 } from 'lucide-react';

// Centralized "subscription expired" modal shown to tenants & staff when their
// hostel (or its admin) is blocked. The OK button clears the session and does
// a FULL page reload to the login page, so every in-memory state (realtime
// channels, guards, caches) is wiped and the app boots fresh.
export default function SubscriptionExpiredModal({ isOpen }) {
    const busyRef = useRef(false);

    if (!isOpen) return null;

    const handleOk = async () => {
        if (busyRef.current) return;
        busyRef.current = true;
        try {
            await supabase.auth.signOut();
        } catch (err) {
            console.error('Failed to clear session:', err);
        } finally {
            // Clear all portal-level caches so a fresh login starts clean
            localStorage.removeItem('tenantProfile');
            localStorage.removeItem('activeStay');
            localStorage.removeItem('admin_session_id');
            // Hard reload to the login page - wipes all in-memory state
            window.location.assign('/login');
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] overflow-hidden text-center border border-slate-100">
                <div className="px-8 pt-10 pb-8">
                    <div className="w-20 h-20 mx-auto rounded-full bg-red-50 text-red-500 flex items-center justify-center mb-6 ring-8 ring-red-50/50">
                        <AlertTriangle size={36} strokeWidth={2.5} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                        Access Restricted
                    </h2>
                    <p className="mt-4 text-sm text-slate-500 leading-relaxed font-medium">
                        This property's subscription has expired or it has been temporarily suspended. Please try again later or contact your administrator to renew the subscription.
                    </p>
                </div>
                <div className="px-8 pb-10">
                    <button
                        onClick={handleOk}
                        disabled={busyRef.current}
                        className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-semibold py-4 px-4 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg"
                    >
                        {busyRef.current && <Loader2 size={18} className="animate-spin" />}
                        Understood, Go Back
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
