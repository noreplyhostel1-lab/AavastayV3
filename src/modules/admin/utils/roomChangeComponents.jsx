import React from 'react';

export function HeartbeatAesthetic() {
    return (
        <div className="absolute top-8 left-8 w-16 h-16 pointer-events-none opacity-20">
            <svg viewBox="0 0 100 100" className="w-full h-full text-orange-500">
                <path d="M 0 50 L 20 50 L 30 20 L 50 80 L 60 50 L 100 50" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="animate-pulse" />
            </svg>
        </div>
    );
}

export function DetailRow({ icon, label, value, meta, isAccent }) {
    return (
        <div className="flex items-center gap-4 py-2 border-b border-white/5 last:border-0 relative">
            <div className="text-slate-400 shrink-0">
                {React.cloneElement(icon, { size: 18 })}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</p>
                {isAccent ? (
                    <p className="text-lg font-[1000] text-orange-400 mt-0.5">₹{value}</p>
                ) : (
                    <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-sm font-semibold text-slate-200 truncate">{value || 'N/A'}</p>
                        {meta && <span className="px-2 py-0.5 bg-white/10 text-[10px] font-bold rounded text-slate-300">{meta}</span>}
                    </div>
                )}
            </div>
        </div>
    );
}
