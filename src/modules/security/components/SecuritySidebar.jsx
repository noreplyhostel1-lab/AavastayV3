import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, UserCheck, QrCode, Package, LogOut, X, Shield, User } from 'lucide-react';
import { supabase } from '@/services/supabase';

export default function SecuritySidebar({ isOpen, onClose, className = "" }) {
    const location = useLocation();
    const isDashboard = location.pathname === '/security' || location.pathname === '/security/dashboard';
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await supabase.auth.signOut();
            navigate('/login', { replace: true });
        } catch (error) {
            console.error("Error signing out:", error.message);
        }
    };

    const sidebarContent = (
        <div className="flex flex-col h-full bg-white dark:bg-[#09090b] transition-colors duration-200">
            {/* Sidebar Header */}
            <div className="h-16 flex items-center justify-between px-6 border-b border-slate-100 dark:border-[#27272a] bg-white dark:bg-[#09090b]">
                <Link to="/security" onClick={() => onClose && onClose()} className="flex items-center">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center mr-3 shadow-sm overflow-hidden shrink-0">
                        <img src="/assets/logo.svg" alt="Aavastay Logo" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col">
                        <h1 className="text-lg font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight leading-none">Aavastay</h1>
                        <span className="text-[9px] font-black text-orange-600 dark:text-orange-400 uppercase tracking-[0.2em] mt-1">Security Gate</span>
                    </div>
                </Link>

                <button
                    onClick={() => onClose && onClose()}
                    className="lg:hidden p-1.5 text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-200 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Navigation Links */}
            <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1 bg-white dark:bg-[#09090b] scrollbar-hide">
                <Link
                    to="/security"
                    onClick={() => onClose && onClose()}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 ${isDashboard
                        ? 'bg-orange-600 text-white font-bold shadow-md shadow-orange-600/20'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#18181b] font-semibold'}`}
                >
                    <LayoutDashboard size={18} />
                    <span className="text-sm">Gate Control</span>
                </Link>

                <Link
                    to="/security/visitor-passes"
                    onClick={() => onClose && onClose()}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 ${location.pathname.startsWith('/security/visitor-passes')
                        ? 'bg-orange-600 text-white font-bold shadow-md shadow-orange-600/20'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#18181b] font-semibold'}`}
                >
                    <UserCheck size={18} />
                    <span className="text-sm">Visitor Entry Logs</span>
                </Link>

                <Link
                    to="/security/qr-logs"
                    onClick={() => onClose && onClose()}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 ${location.pathname.startsWith('/security/qr-logs')
                        ? 'bg-orange-600 text-white font-bold shadow-md shadow-orange-600/20'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#18181b] font-semibold'}`}
                >
                    <QrCode size={18} />
                    <span className="text-sm">Student QR Logs</span>
                </Link>

                <Link
                    to="/security/parcels"
                    onClick={() => onClose && onClose()}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 ${location.pathname.startsWith('/security/parcels')
                        ? 'bg-orange-600 text-white font-bold shadow-md shadow-orange-600/20'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#18181b] font-semibold'}`}
                >
                    <Package size={18} />
                    <span className="text-sm">Parcel & Courier</span>
                </Link>

                <Link
                    to="/security/profile"
                    onClick={() => onClose && onClose()}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 ${location.pathname.startsWith('/security/profile')
                        ? 'bg-orange-600 text-white font-bold shadow-md shadow-orange-600/20'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#18181b] font-semibold'}`}
                >
                    <User size={18} />
                    <span className="text-sm">My Profile</span>
                </Link>
            </div>

            {/* Logout Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-[#27272a] bg-white dark:bg-[#09090b]">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold text-sm transition-colors cursor-pointer"
                >
                    <LogOut size={18} />
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );

    return (
        <aside className={`hidden lg:flex fixed left-0 top-0 z-40 w-56 h-[100dvh] border-r border-slate-200 dark:border-[#27272a] shadow-[4px_0_24px_rgba(0,0,0,0.02)] ${className}`}>
            {sidebarContent}
        </aside>
    );
}
