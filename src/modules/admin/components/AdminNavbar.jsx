import React, { useState, useRef, useEffect } from 'react';
import { Bell, Search, Menu, BellOff, Sparkles, Crown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import { useSubscription } from '@/context/SubscriptionContext';
import NotificationItem from '../../../components/NotificationItem';
import TempPasswordModal from '../../../components/TempPasswordModal';

export default function AdminNavbar({ userName = 'Admin', userRole = 'admin', onToggleSidebar }) {
    const initials = userName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    const displayRole = userRole.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const navigate = useNavigate();
    const dropdownRef = useRef(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);

    // Live plan chip (updates in realtime when the subscription row changes).
    const { subscription: planSub, loading: planLoading } = useSubscription();
    const isMaster = planSub?.is_master || planSub?.unlimited;
    const planCode = planSub?.plan?.code;
    const planName = planSub?.plan?.name || 'Plan';
    const chipStyle = isMaster
        ? 'bg-slate-900 text-white border border-slate-700'
        : planCode === 'vistaar'
            ? 'bg-orange-500 text-white border border-orange-600 shadow-orange-500/30'
            : 'bg-slate-100 text-slate-600 border border-slate-200';

    const {
        unreadCount, notifications, loading,
        markAsRead, removeNotification, refresh
    } = useAdminNotifications();

    // Refresh dropdown contents when opened
    useEffect(() => {
        if (dropdownOpen && refresh) refresh();
    }, [dropdownOpen, refresh]);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <>
            <TempPasswordModal onNavigateToSecurity={() => navigate('/admin/profile?tab=security')} />
            <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 font-body fixed top-0 right-0 left-0 lg:left-[211px] z-50">


                {/* Mobile Left: Aavastay Logo */}
                <div className="flex lg:hidden items-center gap-2">
                    <img
                        src="/assets/logo.svg"
                        alt="Aavastay Logo"
                        className="w-8 h-8 object-cover rounded-lg"
                    />
                    <span className="text-lg font-[1000] text-slate-900 tracking-tight">
                        Aavastay
                    </span>
                </div>

                {/* Desktop Center: Search Bar */}
                <div className="hidden lg:flex flex-1 justify-center">
                    <div className="relative w-full max-w-lg">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            placeholder="Search complaints, finance, IDs..."
                            className="w-full pl-11 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-[13px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all hover:bg-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)]"
                        />
                    </div>
                </div>

                {/* Right Flow */}
                <div className="flex items-center gap-4 lg:gap-6">

                    {/* Notification Bell Dropdown */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="relative text-slate-500 hover:text-orange-600 transition-colors p-1"
                        >
                            <Bell size={20} />
                            {unreadCount > 0 && (
                                <span className="absolute top-0 right-0 flex items-center justify-center min-w-[16px] h-4 bg-red-500 text-white text-[9px] font-bold rounded-full translate-x-1/3 -translate-y-1/3 border-2 border-white px-1 leading-none">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>

                        <AnimatePresence>
                            {dropdownOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    transition={{ duration: 0.2 }}
                                    className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[72px] sm:top-full sm:mt-3 sm:w-96 bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden flex flex-col z-[100] origin-top-right"
                                >
                                    {/* Header */}
                                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                                        <div className="flex items-center gap-2">
                                            <span className="font-black text-slate-900 text-base">Notifications</span>
                                            {unreadCount > 0 && (
                                                <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded-md text-xs font-bold">
                                                    {unreadCount} new
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Body */}
                                    <div className="max-h-[60vh] overflow-y-auto">
                                        {loading && notifications.length === 0 ? (
                                            <div className="flex items-center justify-center py-10">
                                                <div className="w-5 h-5 border-2 border-slate-200 border-t-orange-500 rounded-full animate-spin" />
                                            </div>
                                        ) : notifications.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                                                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                                                    <BellOff className="text-slate-300" size={24} />
                                                </div>
                                                <p className="text-sm font-bold text-slate-900">No notifications yet</p>
                                                <p className="text-xs font-medium text-slate-500 mt-1">We'll let you know when there's an update.</p>
                                            </div>
                                        ) : (
                                            notifications.map(n => (
                                                <NotificationItem
                                                    key={n.id}
                                                    n={n}
                                                    onRead={markAsRead}
                                                    onDelete={removeNotification}
                                                />
                                            ))
                                        )}
                                    </div>

                                    {/* Footer */}
                                    <div className="p-2 border-t border-slate-100 bg-slate-50/50">
                                        <button
                                            onClick={() => { setDropdownOpen(false); navigate('/admin/notifications'); }}
                                            className="w-full py-2 text-sm font-bold text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded-xl transition-colors"
                                        >
                                            See all notifications
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Live Plan Chip (realtime - updates the moment the plan changes) */}
                    <button
                        onClick={() => navigate('/admin/profile?tab=subscription')}
                        title={isMaster ? 'Master Admin - unlimited access' : `Current plan: ${planName} - click to manage`}
                        className={`flex items-center gap-1.5 pl-2.5 pr-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wide transition-all shadow-sm cursor-pointer hover:scale-[1.03] active:scale-[0.97] ${chipStyle}`}
                    >
                        {isMaster ? <Crown size={12} /> : <Sparkles size={12} />}
                        <span>{planLoading && !planSub ? 'Plan…' : isMaster ? 'Master' : planName}</span>
                    </button>

                    {/* Mobile Hamburger Menu */}
                    <button
                        onClick={onToggleSidebar}
                        className="lg:hidden text-slate-500 hover:text-orange-600"
                    >
                        <Menu size={24} />
                    </button>

                    {/* Desktop User Profile Block */}
                    <div className="hidden lg:flex items-center gap-3 border-l border-slate-200 pl-6 cursor-pointer">
                        <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-sm">
                            {initials}
                        </div>
                        <div className="hidden lg:block">
                            <p className="text-sm font-bold text-slate-900 leading-none">{userName}</p>
                            <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-bold">{displayRole}</p>
                        </div>
                    </div>
                </div>
            </header>
            {/* Transparent spacer to prevent content from sliding under the newly fixed navbar */}
            <div className="h-16 shrink-0 w-full pointer-events-none" />
        </>
    );
}

