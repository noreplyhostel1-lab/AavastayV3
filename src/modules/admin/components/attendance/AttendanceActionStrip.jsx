import React from 'react';
import { Search, X, CheckCircle2, CheckSquare, AlertTriangle } from 'lucide-react';

export default function AttendanceActionStrip({
    searchTerm, setSearchTerm,
    totalActive, studentsLength,
    isSubmitting, hasUnsavedChanges,
    setIsMarkAllModalOpen,
    handleSaveAttendance
}) {
    return (
        <div className="bg-white rounded-[2rem] p-4 lg:p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
                <input
                    type="text"
                    placeholder="Search by resident name or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-none rounded-2xl text-slate-800 font-medium placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-[#ea580c]/10 transition-all"
                />
                <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                {searchTerm && (
                    <button onClick={() => setSearchTerm('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        <X size={16} />
                    </button>
                )}
            </div>

            <div className="flex items-center gap-3">
                {hasUnsavedChanges && (
                    <div className="px-4 py-2 bg-amber-50 rounded-xl border border-amber-200 flex items-center gap-2">
                        <AlertTriangle size={14} className="text-amber-600" />
                        <span className="text-[11px] font-black text-amber-700">Unsaved</span>
                    </div>
                )}
                <div className="px-4 py-2 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-[11px] font-black uppercase text-slate-400">Total Valid</p>
                    <p className="text-sm font-bold text-slate-700">{totalActive} Records</p>
                </div>
                <button
                    onClick={() => setIsMarkAllModalOpen(true)}
                    disabled={studentsLength === 0 || isSubmitting}
                    className="h-12 px-6 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold inline-flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-200"
                >
                    <CheckCircle2 size={18} className="text-slate-500" />
                    <span className="hidden sm:inline">Mark All Present</span>
                </button>
                <button
                    onClick={handleSaveAttendance}
                    disabled={studentsLength === 0 || isSubmitting}
                    className="h-12 px-6 rounded-xl bg-[#ea580c] hover:bg-[#c2410a] text-white font-bold inline-flex items-center gap-2 shadow-lg shadow-orange-500/25 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isSubmitting ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                        <CheckSquare size={18} />
                    )}
                    <span className="hidden sm:inline">Submit Logs</span>
                </button>
            </div>
        </div>
    );
}
