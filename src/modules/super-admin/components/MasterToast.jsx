import React from 'react';
import { ShieldAlert } from 'lucide-react';

export default function MasterToast({ message }) {
    if (!message) return null;

    return (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[100] bg-slate-800 text-white px-6 py-3 rounded-full shadow-2xl font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
            <ShieldAlert size={18} className="text-emerald-400" />
            {message}
        </div>
    );
}
