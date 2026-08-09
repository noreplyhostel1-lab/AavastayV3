import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/services/supabase';
import { PauseCircle, Loader2 } from 'lucide-react';

// Centralized "Account On Hold" modal shown to an ADMIN whose account has been
// held by the master admin (the TOP of the access-control tree). The admin is
// force-logged-out the moment the hold is applied and every login attempt is
// gated here - no dashboard access - until the master admin releases the hold.
export default function AdminAccountHoldModal({ isOpen }) {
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
            // Hard reload wipes all in-memory state; the login page re-checks
            // the hold status and this modal re-appears while the hold is on.
            window.location.assign('/login');
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[110000] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] overflow-hidden text-center border border-slate-100">
                <div className="px-8 pt-10 pb-8">
                    <div className="w-20 h-20 mx-auto rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mb-6 ring-8 ring-amber-50/50">
                        <PauseCircle size={36} strokeWidth={2.5} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                        Account On Hold
                    </h2>
                    <p className="mt-4 text-sm text-slate-500 leading-relaxed font-medium">
                        Your account has been temporarily placed on hold by the system administrator. Please contact support team for assistance.
                        
                    </p>
                </div>
                <div className="px-8 pb-10">
                    <button
                        onClick={handleOk}
                        disabled={busyRef.current}
                        className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-semibold py-4 px-4 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg"
                    >
                        {busyRef.current && <Loader2 size={18} className="animate-spin" />}
                        Return to Login
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
