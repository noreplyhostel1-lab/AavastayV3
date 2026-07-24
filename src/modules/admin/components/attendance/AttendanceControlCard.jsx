import React from 'react';
import { motion } from 'framer-motion';
import { Building2, Calendar, CheckSquare, ChevronRight } from 'lucide-react';

export default function AttendanceControlCard({
    hostels,
    selectedHostel, setSelectedHostel,
    selectedDate, setSelectedDate,
    handleLoadAttendance,
    loading
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-[2rem] p-6 lg:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 relative overflow-hidden"
        >
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-50/50 rounded-full blur-3xl -z-10 translate-x-20 -translate-y-20"></div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
                <div className="md:col-span-5 relative group">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-2.5 flex items-center gap-2">
                        <Building2 size={14} className="text-[#ea580c]" />
                        Property Location
                    </label>
                    <div className="relative">
                        <select
                            value={selectedHostel}
                            onChange={(e) => setSelectedHostel(e.target.value)}
                            className="w-full pl-5 pr-12 py-4 bg-slate-50/50 hover:bg-slate-50 border border-slate-200 rounded-2xl text-slate-800 font-semibold focus:outline-none focus:border-[#ea580c] focus:ring-4 focus:ring-[#ea580c]/10 transition-all appearance-none cursor-pointer"
                        >
                            <option value="" disabled>Select a property...</option>
                            {hostels.map(h => (
                                <option key={h.id} value={h.id}>{h.name}</option>
                            ))}
                        </select>
                        <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-[#ea580c] transition-colors">
                            <ChevronRight size={18} className="rotate-90" />
                        </div>
                    </div>
                </div>
                <div className="md:col-span-4 relative group">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-2.5 flex items-center gap-2">
                        <Calendar size={14} className="text-[#ea580c]" />
                        Register Date
                    </label>
                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full px-5 py-4 bg-slate-50/50 hover:bg-slate-50 border border-slate-200 rounded-2xl text-slate-800 font-semibold focus:outline-none focus:border-[#ea580c] focus:ring-4 focus:ring-[#ea580c]/10 transition-all cursor-pointer"
                    />
                </div>
                <div className="md:col-span-3">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleLoadAttendance}
                        disabled={loading}
                        className="w-full h-[58px] flex items-center justify-center gap-2.5 px-6 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all disabled:opacity-70 disabled:cursor-not-allowed shadow-[0_8px_20px_-6px_rgba(0,0,0,0.3)]"
                    >
                        {loading ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <CheckSquare size={18} />
                                Load Attendance
                            </>
                        )}
                    </motion.button>
                </div>
            </div>
        </motion.div>
    );
}
