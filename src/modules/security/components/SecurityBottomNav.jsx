import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Package, UserCheck, Shield, QrCode, User } from 'lucide-react';
import { motion } from 'framer-motion';

export default function SecurityBottomNav() {
    const location = useLocation();
    const path = location.pathname;

    const isDashboard = path === '/security' || path === '/security/dashboard';
    const isParcels = path.startsWith('/security/parcels');
    const isVisitors = path.startsWith('/security/visitor-passes') || path.startsWith('/security/visitors');
    const isQRLogs = path.startsWith('/security/qr-logs');
    const isProfile = path.startsWith('/security/profile');

    return (
        <div className="lg:hidden fixed bottom-3 inset-x-3 sm:inset-x-6 z-[9999] max-w-sm mx-auto">
            <div className="bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-2xl border border-slate-200/90 dark:border-[#27272a] rounded-full shadow-[0_10px_35px_rgba(0,0,0,0.12)] dark:shadow-[0_15px_45px_rgba(0,0,0,0.9)] px-2 py-1.5 flex items-center justify-between relative pb-[calc(0.375rem+env(safe-area-inset-bottom))]">
                
                {/* 1. Parcels */}
                <Link
                    to="/security/parcels"
                    className={`flex-1 flex flex-col items-center justify-center py-1 transition-all cursor-pointer ${
                        isParcels ? 'text-orange-600 dark:text-orange-500' : 'text-slate-400 dark:text-zinc-400 hover:text-slate-600 dark:hover:text-zinc-200'
                    }`}
                >
                    <Package size={18} className={isParcels ? "stroke-[2.5]" : "stroke-[1.8]"} />
                    <span className={`text-[9px] tracking-tight mt-0.5 leading-none ${isParcels ? 'font-black' : 'font-semibold'}`}>
                        Parcels
                    </span>
                    {isParcels && (
                        <motion.span 
                            layoutId="activeDot" 
                            className="w-1 h-1 rounded-full bg-orange-600 dark:bg-orange-500 mt-0.5" 
                        />
                    )}
                </Link>

                {/* 2. Visitors */}
                <Link
                    to="/security/visitor-passes"
                    className={`flex-1 flex flex-col items-center justify-center py-1 transition-all cursor-pointer ${
                        isVisitors ? 'text-orange-600 dark:text-orange-500' : 'text-slate-400 dark:text-zinc-400 hover:text-slate-600 dark:hover:text-zinc-200'
                    }`}
                >
                    <UserCheck size={18} className={isVisitors ? "stroke-[2.5]" : "stroke-[1.8]"} />
                    <span className={`text-[9px] tracking-tight mt-0.5 leading-none ${isVisitors ? 'font-black' : 'font-semibold'}`}>
                        Visitors
                    </span>
                    {isVisitors && (
                        <motion.span 
                            layoutId="activeDot" 
                            className="w-1 h-1 rounded-full bg-orange-600 dark:bg-orange-500 mt-0.5" 
                        />
                    )}
                </Link>

                {/* 3. CENTER BUTTON: Dashboard */}
                <Link
                    to="/security/dashboard"
                    className="flex-1 flex flex-col items-center justify-center cursor-pointer relative"
                >
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center shadow-md transition-all duration-200 active:scale-90 border-2 border-white dark:border-[#09090b] -mt-5 ${
                        isDashboard 
                            ? 'bg-orange-600 text-white shadow-orange-600/40 scale-105 ring-2 ring-orange-500/20' 
                            : 'bg-slate-900 dark:bg-zinc-900 text-white shadow-slate-900/20 hover:bg-orange-600'
                    }`}>
                        <Shield size={19} className="stroke-[2.5]" />
                    </div>
                    <span className={`text-[9px] tracking-tight mt-0.5 leading-none ${isDashboard ? 'font-black text-orange-600 dark:text-orange-500' : 'font-semibold text-slate-500 dark:text-zinc-400'}`}>
                        Dashboard
                    </span>
                </Link>

                {/* 4. QR Scans */}
                <Link
                    to="/security/qr-logs"
                    className={`flex-1 flex flex-col items-center justify-center py-1 transition-all cursor-pointer ${
                        isQRLogs ? 'text-orange-600 dark:text-orange-400' : 'text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                >
                    <QrCode size={18} className={isQRLogs ? "stroke-[2.5]" : "stroke-[1.8]"} />
                    <span className={`text-[9px] tracking-tight mt-0.5 leading-none ${isQRLogs ? 'font-black' : 'font-semibold'}`}>
                        QR Logs
                    </span>
                    {isQRLogs && (
                        <motion.span 
                            layoutId="activeDot" 
                            className="w-1 h-1 rounded-full bg-orange-600 dark:bg-orange-400 mt-0.5" 
                        />
                    )}
                </Link>

                {/* 5. Profile */}
                <Link
                    to="/security/profile"
                    className={`flex-1 flex flex-col items-center justify-center py-1 transition-all cursor-pointer ${
                        isProfile ? 'text-orange-600 dark:text-orange-400' : 'text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                >
                    <User size={18} className={isProfile ? "stroke-[2.5]" : "stroke-[1.8]"} />
                    <span className={`text-[9px] tracking-tight mt-0.5 leading-none ${isProfile ? 'font-black' : 'font-semibold'}`}>
                        Profile
                    </span>
                    {isProfile && (
                        <motion.span 
                            layoutId="activeDot" 
                            className="w-1 h-1 rounded-full bg-orange-600 dark:bg-orange-400 mt-0.5" 
                        />
                    )}
                </Link>

            </div>
        </div>
    );
}
