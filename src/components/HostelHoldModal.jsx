import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/services/supabase';
import { Lock1 } from 'iconsax-react';
import { Loader2 } from 'lucide-react';

export default function HostelHoldModal({ isOpen, hostelName, reason }) {
    const [busy, setBusy] = useState(false);
    if (!isOpen) return null;
    const handleOk = async () => {
        if (busy) return;
        setBusy(true);
        try { await supabase.auth.signOut(); localStorage.clear(); sessionStorage.clear(); } catch {}
        window.location.assign('/login');
    };
    return createPortal(
        <div className="fixed inset-0 z-[110000] flex items-center justify-center p-3 xs:p-4 bg-slate-900/70 backdrop-blur-md">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_60px_-16px_rgba(0,0,0,0.3)] overflow-hidden border border-slate-100">
                <div className="px-6 xs:px-8 pt-8 xs:pt-10 pb-6 xs:pb-8 text-center">
                    <div className="w-16 h-16 xs:w-20 xs:h-20 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-5 ring-8 ring-rose-50/60 shadow-sm">
                        <Lock1 size={32} variant="Bulk" />
                    </div>
                    <h2 className="text-xl xs:text-2xl font-black text-slate-900 tracking-tight">Access Restricted</h2>
                    <p className="mt-3 text-xs xs:text-sm text-slate-600 leading-relaxed font-medium">
                        Accessing of the dashboard is restricted for <span className="font-black text-slate-900">{hostelName || 'this hostel'}</span>
                        {reason ? ` — ${reason}` : ''}. Please contact support.
                    </p>
                    <p className="mt-3 text-xs text-slate-500">Support: <span className="font-bold text-slate-700">support@aavastay.com</span> • +91 9407175982</p>
                </div>
                <div className="px-6 xs:px-8 pb-6 xs:pb-8">
                    <button onClick={handleOk} disabled={busy} className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg text-sm">
                        {busy && <Loader2 size={16} className="animate-spin" />} Understood
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
