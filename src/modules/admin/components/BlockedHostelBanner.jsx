import React from 'react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { ShieldAlert } from 'lucide-react';

export default function BlockedHostelBanner() {
    const { hostels } = useAdminAuth();
    const blockedHostels = (hostels || []).filter((h) => h.is_blocked);
    if (blockedHostels.length === 0) return null;

    return (
        <div className="w-full space-y-3 mb-6">
            {blockedHostels.map((h) => (
                <div
                    key={h.id}
                    className="bg-gradient-to-br from-red-50 to-rose-50 border-2 border-red-200 rounded-2xl px-4 sm:px-5 py-4 flex items-start gap-3.5 shadow-sm animate-pulse"
                    style={{ animationDuration: '2.2s' }}
                >
                    <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0 border border-red-200 shadow-sm">
                        <ShieldAlert size={19} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-black text-red-900 leading-snug">
                            Your <span className="underline decoration-red-300 decoration-2">{h.name}</span> is blocked by the top authorities
                            {h.blocked_reason ? ` for ${h.blocked_reason}` : ''}. Please contact the support team related to this issue.
                        </p>
                        <p className="text-[11px] font-bold text-red-700/80 mt-1.5 flex items-center gap-1.5">
                            <span>Support: support@aavastay.com • +91 9407175982</span>
                            {h.block_scope && <span className="px-2 py-0.5 rounded-full bg-red-100 border border-red-200 text-[10px] font-black uppercase">{h.block_scope}</span>}
                        </p>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white text-[10px] font-black uppercase tracking-wider shrink-0 shadow-md animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                        Blocked
                    </span>
                </div>
            ))}
        </div>
    );
}
