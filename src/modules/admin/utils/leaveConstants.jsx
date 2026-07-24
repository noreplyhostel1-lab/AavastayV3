import { CheckCircle2, XCircle, Clock } from 'lucide-react';

export const getLeaveStatusStyle = (status) => {
    switch (status) {
        case 'Approved': return { color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-100', bar: 'bg-indigo-500', icon: CheckCircle2 };
        case 'Rejected': return { color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-100', bar: 'bg-rose-500', icon: XCircle };
        case 'Verified': return { color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100', bar: 'bg-emerald-500', icon: CheckCircle2 };
        case 'Expired': return { color: 'text-slate-500', bg: 'bg-slate-100', border: 'border-slate-200', bar: 'bg-slate-400', icon: Clock };
        default: return { color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-100', bar: 'bg-amber-500', icon: Clock };
    }
};
