import React, { useEffect, useState, useRef } from 'react';
import { Menu, Bell, CheckCheck, BellOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import LogoSection from '../../../components/LogoSection';
import { useNotifications } from '../../../context/NotificationContext';
import NotificationItem from '../../../components/NotificationItem';

export default function StudentNavbar({ setSidebarOpen }) {
    const [userName, setUserName] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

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

    useEffect(() => {
        const fetchUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user && user.user_metadata?.full_name) {
                setUserName(user.user_metadata.full_name);
            }
        };
        fetchUser();
    }, []);

    const getInitials = (name) => {
        if (!name) return 'S';
        return name.split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase();
    };

    return (
        <header className="h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8 transition-colors duration-200">
            {/* LEFT */}
            <div className="flex items-center">
                <div className="lg:hidden">
                    <LogoSection size="sm" showTagline={false} />
                </div>
                <div className="hidden lg:block">
                    <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">
                        Welcome back, {userName.split(' ')[0] || 'Student'} 👋
                    </h2>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        Here is what's happening with your stay today.
                    </p>
                </div>
            </div>

            {/* RIGHT */}
            <div className="flex items-center gap-2 sm:gap-4">

                {/* NOTIFICATIONS DROPDOWN */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        className={`relative p-2.5 rounded-xl transition-all duration-200
                            ${dropdownOpen ? 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'}`}
                    >
                        <Bell size={20} className={unreadCount > 0 ? 'animate-ringing' : ''} />

                        <AnimatePresence>
                            {unreadCount > 0 && (
                                <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    exit={{ scale: 0 }}
                                    className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] flex items-center justify-center bg-orange-500 text-white text-[10px] font-bold rounded-full px-1 border-2 border-white dark:border-slate-900 shadow-sm"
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
                                className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[72px] sm:top-12 sm:w-[420px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50 origin-top-right"
                            >
                                {/* Header */}
                                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center gap-2">
                                        <span className="font-black text-slate-900 dark:text-white text-base">Notifications</span>
                                        {unreadCount > 0 && (
                                            <span className="bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400 px-2 py-0.5 rounded-md text-xs font-bold">
                                                {unreadCount} new
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex gap-2">
                                        {unreadCount > 0 && (
                                            <button
                                                onClick={markAllRead}
                                                className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400 rounded-lg transition-colors"
                                                title="Mark all as read"
                                            >
                                                <CheckCheck size={16} />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* List — 4 items visible, scrollable up to 10 */}
                                <div className="max-h-[calc(4*72px)] overflow-y-auto custom-scrollbar">
                                    {loading ? (
                                        <div className="flex items-center justify-center py-10">
                                            <div className="w-5 h-5 border-2 border-slate-200 dark:border-slate-700 border-t-orange-500 rounded-full animate-spin" />
                                        </div>
                                    ) : notifications.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                                            <div className="w-12 h-12 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-3">
                                                <BellOff className="text-slate-300 dark:text-slate-500" size={24} />
                                            </div>
                                            <p className="text-sm font-bold text-slate-900 dark:text-white">No notifications yet</p>
                                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">We'll let you know when there's an update.</p>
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
                                <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                                    <button
                                        onClick={() => { setDropdownOpen(false); navigate('/student/notifications'); }}
                                        className="w-full py-2 text-sm font-bold text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:text-orange-500 dark:hover:text-orange-400 dark:hover:bg-orange-500/10 rounded-xl transition-colors"
                                    >
                                        See all notifications
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Profile Desktop */}
                <div className="hidden lg:flex items-center gap-3 pl-3 lg:pl-5 border-l border-slate-200 dark:border-slate-800">
                    <div className="text-right">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{userName || 'Loading...'}</p>
                        <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Tenant</p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-slate-900 dark:bg-slate-800 flex items-center justify-center text-white font-bold text-sm shadow-md border-2 border-white dark:border-slate-700">
                        {getInitials(userName)}
                    </div>
                </div>

                {/* Mobile Menu Toggle */}
                <button
                    onClick={() => setSidebarOpen(true)}
                    className="p-2 -mr-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg lg:hidden"
                >
                    <Menu size={24} />
                </button>
            </div>
        </header>
    );
}
