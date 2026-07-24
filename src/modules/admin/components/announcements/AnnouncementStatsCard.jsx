import React from 'react';

export default function AnnouncementStatsCard({ stats }) {
    return (
        <div className="grid grid-cols-3 gap-4">
            <div className="bg-white border-2 border-emerald-100 bg-emerald-50/30 rounded-3xl p-5">
                <p className="text-[10px] font-black uppercase text-emerald-600/80 tracking-widest">Active</p>
                <p className="text-3xl font-black text-emerald-600 mt-2">{stats.active}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-3xl p-5">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">History</p>
                <p className="text-3xl font-black text-slate-700 mt-2">{stats.history}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-3xl p-5">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Total</p>
                <p className="text-3xl font-black text-slate-700 mt-2">{stats.total}</p>
            </div>
        </div>
    );
}
