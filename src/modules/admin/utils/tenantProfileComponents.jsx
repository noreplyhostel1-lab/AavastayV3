import React from 'react';

export function BoxDetail({ label, value, icon, isBold }) {
    return (
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                {icon}
                {label}
            </p>
            <p className={`text-slate-900 ${isBold ? 'text-2xl font-[1000] text-orange-600' : 'text-sm font-semibold'}`}>
                {value || 'N/A'}
            </p>
        </div>
    )
}

export function InfoRow({ label, value }) {
    return (
        <div className="flex justify-between items-start py-2 border-b border-slate-50 last:border-0 gap-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest shrink-0">{label}</span>
            <span className="text-sm font-semibold text-slate-700 text-right">{value || '-'}</span>
        </div>
    )
}
