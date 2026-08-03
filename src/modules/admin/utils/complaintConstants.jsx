import React from 'react';
import { Settings, Droplet, Box, Wifi, Wrench, CheckCircle2, Clock, X } from 'lucide-react';

export const COMPLAINT_CATEGORIES = [
    { id: 'electrical', label: 'Electrical', icon: Settings, color: 'text-amber-500', bg: 'bg-amber-50' },
    { id: 'plumbing', label: 'Plumbing', icon: Droplet, color: 'text-blue-500', bg: 'bg-blue-50' },
    { id: 'cleaning', label: 'Cleaning', icon: Box, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { id: 'internet', label: 'Internet', icon: Wifi, color: 'text-indigo-500', bg: 'bg-indigo-50' },
    { id: 'other', label: 'Other', icon: Wrench, color: 'text-slate-500', bg: 'bg-slate-50' },
];

export const ComplaintStatusBadge = ({ status }) => {
    switch (status) {
        case 'Open':
            return (
                <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"></span> Open
                </span>
            );
        case 'In Progress':
            return (
                <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100 whitespace-nowrap">
                    <Clock size={11} strokeWidth={3} className="shrink-0" /> In Progress
                </span>
            );
        case 'Resolved':
            return (
                <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100 whitespace-nowrap">
                    <CheckCircle2 size={11} strokeWidth={3} className="shrink-0" /> Resolved
                </span>
            );
        case 'Cancelled':
            return (
                <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200 whitespace-nowrap">
                    <X size={11} strokeWidth={3} className="shrink-0" /> Cancelled
                </span>
            );
        default:
            return null;
    }
};
