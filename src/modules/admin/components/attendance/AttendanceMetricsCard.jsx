import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

export default function AttendanceMetricsCard({ metrics }) {
    const totalActive = metrics.totalActive;
    
    const statCards = [
        { label: 'Present', count: metrics.present, icon: CheckCircle2, bg: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
        { label: 'Absent', count: metrics.absent, icon: XCircle, bg: 'bg-rose-500', light: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-100' },
        { label: 'On Leave', count: metrics.leave, icon: AlertCircle, bg: 'bg-amber-500', light: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100' }
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {statCards.map((stat, i) => (
                <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                    className={`bg-white rounded-2xl p-4 border ${stat.border} shadow-sm flex items-center gap-4 relative overflow-hidden group hover:-translate-y-0.5 transition-all duration-300`}
                >
                    <div className={`shrink-0 w-12 h-12 rounded-xl ${stat.light} ${stat.text} flex items-center justify-center transition-transform group-hover:scale-110`}>
                        <stat.icon size={22} strokeWidth={2.5} />
                    </div>
                    <div className="flex-1 text-left">
                        <div className="text-2xl font-black text-slate-800 tracking-tight leading-none">{stat.count}</div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">{stat.label}</div>

                        <div className="w-full h-1 bg-slate-100 rounded-full mt-2 overflow-hidden">
                            <div
                                className={`h-full ${stat.bg} rounded-full`}
                                style={{ width: `${totalActive > 0 ? (stat.count / totalActive) * 100 : 0}%`, transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
                            />
                        </div>
                    </div>
                </motion.div>
            ))}
        </div>
    );
}
