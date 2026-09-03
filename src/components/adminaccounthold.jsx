import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/services/supabase';
import { Warning2 } from 'iconsax-react';
import { Loader2 } from 'lucide-react';

// Centralized "Account On Hold" modal shown to an ADMIN whose account has been
// held by the master admin. Shows the block reason (only to the blocked admin).
// Premium white theme, iconsax, responsive, Understood → signOut.
export default function AdminAccountHoldModal({ isOpen, reason }) {
    const [busy, setBusy] = useState(false);

    if (!isOpen) return null;

    const handleOk = async () => {
        if (busy) return;
        setBusy(true);
        try {
            await supabase.auth.signOut();
            localStorage.clear();
            sessionStorage.clear();
        } catch (err) {
            console.error('Failed to clear session:', err);
        } finally {
            window.location.assign('/login');
        }
    };

    return (
        <div className="fixed inset-0 z-[110000] min-h-screen w-screen flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-sm">
            <div className="w-full max-w-[360px] bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden transition-all">
                <div className="p-6 text-center">
                    {/* Brand Icon Badge */}
                    <div className="w-13 h-13 sm:w-14 sm:h-14 mx-auto rounded-2xl bg-orange-50 text-[#ea580c] border border-orange-100/80 flex items-center justify-center mb-3.5 ring-4 ring-orange-500/10 shadow-sm">
                        <Warning2 size={26} variant="Bulk" />
                    </div>

                    {/* Heading & Subtext */}
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                        Account On Hold
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-500 font-medium leading-relaxed">
                        Your administrator access has been temporarily placed on hold by system admin.
                    </p>

                    {/* Reason Container */}
                    {reason && (
                        <div className="mt-3.5 bg-orange-50/50 border border-orange-100/90 rounded-2xl p-3 text-left">
                            <span className="text-[10px] font-black text-[#ea580c] uppercase tracking-wider block">
                                Reason
                            </span>
                            <p className="text-xs font-semibold text-slate-700 mt-0.5 leading-relaxed">
                                {reason}
                            </p>
                        </div>
                    )}

                    {/* Support Contact Info */}
                    <p className="mt-3.5 text-[11px] text-slate-400 font-medium leading-normal">
                        Please contact support for assistance.<br />
                        <span className="text-slate-700 font-semibold">support@aavastay.com</span> • <span className="text-slate-700 font-semibold">+91 9407175982</span>
                    </p>

                    {/* Action Button */}
                    <button
                        onClick={handleOk}
                        disabled={busy}
                        className="w-full mt-5 bg-[#ea580c] hover:bg-[#c2410c] disabled:bg-orange-300 text-white font-bold py-3 px-4 rounded-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-md shadow-orange-500/20 text-sm cursor-pointer disabled:cursor-not-allowed"
                    >
                        {busy && <Loader2 size={16} className="animate-spin" />}
                        Understood
                    </button>
                </div>
            </div>
        </div>
    );
}
