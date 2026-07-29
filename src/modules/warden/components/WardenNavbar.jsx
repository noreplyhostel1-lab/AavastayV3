import React, { useState, useRef, useEffect } from 'react';
import { Menu, Bell, CheckCheck, BellOff, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import NotificationItem from '../../../components/NotificationItem';

export default function WardenNavbar({ setSidebarOpen }) {
    const navigate = useNavigate();
    const { user, wardenData } = useWardenAuth();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark');

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.documentElement.classList.add('dark');
            setIsDark(true);
        } else if (savedTheme === 'light') {
            document.documentElement.classList.remove('dark');
            setIsDark(false);
        }
    }, []);

    const toggleTheme = () => {
        const nextDark = !isDark;
        setIsDark(nextDark);
        
        const applyTheme = () => {
            if (nextDark) {
                document.documentElement.classList.add('dark');
                localStorage.setItem('theme', 'dark');
            } else {
                document.documentElement.classList.remove('dark');
                localStorage.setItem('theme', 'light');
            }
        };

        if (document.startViewTransition) {
            document.startViewTransition(applyTheme);
        } else {
            applyTheme();
        }
    };

    const {
        unreadCount, notifications, loading,
        markRead, markAllRead, deleteNotification, fetchNotifications
    } = useNotifications();

    // Refresh dropdown contents when opened
    useEffect(() => {
        if (dropdownOpen) fetchNotifications({ limit: 10, offset: 0 });
    }, [dropdownOpen, fetchNotifications]);

    // Close on outside click
    useEffect(() => {
        function handler(e) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    return (
        <>
            <header className="fixed top-0 right-0 left-0 lg:left-56 h-16 bg-white/80 dark:bg-[#09090b]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#27272a] z-50 flex items-center justify-between px-4 lg:px-8 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-colors duration-200">
                {/* LEFT: Mobile Only Logo Icon (Text removed) | Desktop Warden Portal Title */}
                <div className="flex items-center gap-3">
                    <Link to="/warden" className="lg:hidden flex items-center">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm border border-slate-100 dark:border-[#27272a]">
                            <img src="/assets/logo.svg" alt="Aavastay Logo" className="w-full h-full object-cover" />
                        </div>
                    </Link>
                    <div className="hidden lg:block">
                        <Link to="/warden">
                            <h2 className="text-xl font-bold text-slate-800 dark:text-zinc-100 leading-tight hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer">
                                Warden Portal
                            </h2>
                        </Link>
                        <p className="text-sm font-medium text-slate-500 dark:text-zinc-400">
                            Manage your assigned properties.
                        </p>
                    </div>
                </div>

                {/* RIGHT: Theme Toggle (Left of Bell) + Bell Icon + Profile + Mobile Hamburger */}
                <div className="flex items-center gap-1.5 sm:gap-4">
                    {/* Dark / Light Mode Toggle Button */}
                    <button
                        onClick={toggleTheme}
                        className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-[#18181b] text-slate-700 dark:text-amber-400 hover:bg-slate-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer border border-slate-200 dark:border-[#27272a] active:scale-95 flex items-center justify-center shrink-0"
                        title="Toggle Dark/Light Mode"
                    >
                        {isDark ? <Sun size={16} className="sm:w-[18px] sm:h-[18px]" /> : <Moon size={16} className="sm:w-[18px] sm:h-[18px]" />}
                    </button>

                    {/* NOTIFICATIONS DROPDOWN */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className={`relative p-2 sm:p-2.5 rounded-lg sm:rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0
                                ${dropdownOpen 
                                    ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-900/50' 
                                    : 'bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-[#27272a] hover:bg-slate-200 dark:hover:bg-zinc-800'}`}
                        >
                            <Bell size={16} className={`sm:w-[18px] sm:h-[18px] ${unreadCount > 0 ? 'animate-ringing' : ''}`} />
                            <AnimatePresence>
                                {unreadCount > 0 && (
                                    <motion.span
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        exit={{ scale: 0 }}
                                        className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1.5 min-w-[14px] h-[14px] sm:min-w-[16px] sm:h-[16px] flex items-center justify-center bg-red-500 text-white text-[8px] sm:text-[9px] font-bold rounded-full px-0.5 border-2 border-white dark:border-[#121215] shadow-sm"
                                    >
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </motion.span>
                                )}
                            </AnimatePresence>
                        </button>

                        <AnimatePresence>
                            {dropdownOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                                    transition={{ duration: 0.15 }}
                                    className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[72px] sm:top-12 sm:w-[420px] bg-white dark:bg-[#121215] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#27272a] overflow-hidden z-50 origin-top-right"
                                >
                                    {/* Header */}
                                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-[#27272a]">
                                        <div className="flex items-center gap-2">
                                            <span className="font-black text-slate-900 dark:text-zinc-100 text-base">Notifications</span>
                                            {unreadCount > 0 && (
                                                <span className="bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-md text-xs font-bold border border-orange-200 dark:border-orange-900/50">
                                                    {unreadCount} new
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex gap-2">
                                            {unreadCount > 0 && (
                                                <button
                                                    onClick={markAllRead}
                                                    className="p-1.5 text-slate-400 dark:text-zinc-500 hover:text-emerald-500 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-lg transition-colors"
                                                    title="Mark all as read"
                                                >
                                                    <CheckCheck size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* List — 4 items visible, scrollable up to 10 */}
                                    <div className="max-h-[calc(4*72px)] overflow-y-auto divide-y divide-slate-50 dark:divide-zinc-800/50 pb-2">
                                        {loading ? (
                                            <div className="flex items-center justify-center py-10">
                                                <div className="w-5 h-5 border-2 border-slate-200 dark:border-zinc-700 border-t-orange-500 rounded-full animate-spin" />
                                            </div>
                                        ) : notifications.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                                                <div className="w-12 h-12 bg-slate-50 dark:bg-[#18181b] rounded-full flex items-center justify-center mb-3">
                                                    <BellOff className="text-slate-300 dark:text-zinc-600" size={24} />
                                                </div>
                                                <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">No notifications yet</p>
                                                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400 mt-1">We'll let you know when there's an update.</p>
                                            </div>
                                        ) : (
                                            notifications.map(n => (
                                                <NotificationItem
                                                    key={n.id}
                                                    n={n}
                                                    onRead={markRead}
                                                    onDelete={deleteNotification}
                                                />
                                            ))
                                        )}
                                    </div>

                                    {/* Footer */}
                                    <div className="p-2 border-t border-slate-100 dark:border-[#27272a] bg-slate-50/50 dark:bg-[#18181b]/50">
                                        <button
                                            onClick={() => { setDropdownOpen(false); navigate('/warden/notifications'); }}
                                            className="w-full py-2 text-sm font-bold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-950/40 rounded-xl transition-colors"
                                        >
                                            See all notifications
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Profile Desktop */}
                    <div className="hidden lg:flex items-center gap-3 pl-3 lg:pl-5 border-l border-slate-200 dark:border-[#27272a]">
                        <div className="text-right">
                            <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">{wardenData?.full_name || 'Staff'}</p>
                            <p className="text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">{wardenData?.staff_role || 'Warden'}</p>
                        </div>
                        <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-900/50 flex items-center justify-center text-orange-600 dark:text-orange-400 font-bold text-sm shadow-sm">
                            {wardenData?.full_name ? wardenData.full_name[0].toUpperCase() : 'W'}
                        </div>
                    </div>

                    {/* Mobile Hamburger Menu */}
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="lg:hidden p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-[#27272a] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
                    >
                        <Menu size={18} className="sm:w-5 sm:h-5" strokeWidth={2.5} />
                    </button>
                </div>
            </header>
        </>
    );
}
