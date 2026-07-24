import React from 'react';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';

export const StatusBadge = ({ status }) => {
    const s = String(status).toLowerCase();
    if (s === 'paid') {
        return (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                <CheckCircle2 size={12} /><span>Paid</span>
            </div>
        );
    }
    if (s === 'processing') {
        return (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                <Clock size={12} className="animate-pulse" /><span>Processing</span>
            </div>
        );
    }
    return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
            <AlertCircle size={12} /><span>Pending</span>
        </div>
    );
};
