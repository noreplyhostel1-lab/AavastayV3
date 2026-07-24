import React from 'react';
import { FileText } from 'lucide-react';

export function InfoRow({ label, value, isBold }) {
    if (!value || value === 'N/A') return null;
    return (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 sm:gap-4 py-1.5 border-b border-slate-50 last:border-0">
            <span className="text-[11px] sm:text-xs font-bold text-slate-400 capitalize w-full sm:w-auto shrink-0">{label}</span>
            <span className={`text-sm ${isBold ? 'font-[1000] text-slate-900' : 'font-bold text-slate-700'} text-left sm:text-right w-full sm:w-auto break-words`}>{value}</span>
        </div>
    );
}

export function DocumentCard({ label, url }) {
    if (!url) return null;
    return (
        <div className="border border-slate-200 rounded-2xl overflow-hidden group mb-4 last:mb-0 shadow-sm bg-white">
            <div className="bg-slate-50 px-3 sm:px-4 py-3 border-b border-slate-200 flex flex-row justify-between items-center gap-2">
                <span className="text-[11px] sm:text-xs font-black tracking-wide text-slate-600 truncate">{label}</span>
                <a href={url} target="_blank" rel="noreferrer" className="shrink-0 text-orange-600 hover:text-orange-700 text-[9px] sm:text-[10px] font-black uppercase tracking-widest bg-orange-100 hover:bg-orange-200 px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1">
                    Preview
                </a>
            </div>
            <div className="h-32 sm:h-44 bg-slate-100 flex items-center justify-center relative overflow-hidden cursor-pointer" onClick={() => window.open(url, '_blank')}>
                {url.toLowerCase().endsWith('pdf') ? (
                    <div className="flex flex-col items-center text-slate-400 group-hover:scale-110 transition-transform">
                        <FileText size={40} strokeWidth={1} />
                        <span className="text-[10px] mt-2 font-bold tracking-widest uppercase">View PDF</span>
                    </div>
                ) : (
                    <img src={url} alt={label} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all" />
                )}
            </div>
        </div>
    );
}
