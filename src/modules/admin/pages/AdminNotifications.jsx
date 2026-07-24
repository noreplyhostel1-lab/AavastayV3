import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCheck, BellOff, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import NotificationItem from '../../../components/NotificationItem';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';

const TABS = [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread' },
    { key: 'read', label: 'Read' }
];

export default function AdminNotifications() {
    const navigate = useNavigate();
    const { userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('all');

    const {
        unreadCount, notifications, loading,
        markAsRead, markAllAsRead, removeNotification
    } = useAdminNotifications();

    const handleLogout = () => {
        logout();
    };

    const displayedNotifications = activeTab === 'unread'
        ? notifications.filter(n => !n.is_read)
        : activeTab === 'read'
            ? notifications.filter(n => n.is_read)
            : notifications;

    return (
        <div className="flex min-h-screen bg-[#F8FAFC] font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            <AdminSidebar onLogout={handleLogout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

                <main className="flex-1 lg:ml-64 w-full h-[100dvh] overflow-y-auto overflow-x-hidden">
                <AdminNavbar userName={userName} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

                <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
            {/* Header section */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 tracking-tight">
                        Admin Notifications
                    </h1>
                    <p className="text-slate-500 font-medium mt-2">
                        Stay up to date with your property alerts and system activities.
                    </p>
                </div>
                {unreadCount > 0 && (
                    <button
                        onClick={markAllAsRead}
                        className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-md flex items-center gap-2 justify-center"
                    >
                        <CheckCheck size={20} />
                        Mark all read
                    </button>
                )}
            </div>

            {/* Main Notifications Container */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-sm flex flex-col gap-6">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="flex gap-2 overflow-x-auto hide-scrollbar">
                        {TABS.map(tab => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`px-4 sm:px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap
                                    ${activeTab === tab.key
                                        ? 'bg-slate-900 text-white shadow-md'
                                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 border border-transparent hover:border-slate-200'}`}
                            >
                                {tab.label}
                                {tab.key === 'unread' && unreadCount > 0 && (
                                    <span className={`ml-2 px-2 py-0.5 rounded-md text-xs
                                        ${activeTab === tab.key ? 'bg-orange-500 text-white' : 'bg-orange-100 text-orange-600'}`}>
                                        {unreadCount}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col gap-3 min-h-[400px]">
                    {loading ? (
                        <div className="flex-1 flex items-center justify-center">
                            <div className="w-8 h-8 border-4 border-slate-200 border-t-orange-500 rounded-full animate-spin" />
                        </div>
                    ) : displayedNotifications.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex-1 flex flex-col items-center justify-center text-center max-w-sm mx-auto"
                        >
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                                <BellOff className="text-slate-300" size={40} />
                            </div>
                            <h3 className="text-lg font-black text-slate-900 mb-2">
                                {activeTab === 'unread' ? 'No unread notifications' : "You're all caught up!"}
                            </h3>
                            <p className="text-sm font-medium text-slate-500">
                                {activeTab === 'unread'
                                    ? 'Everything is read.'
                                    : "When there are updates about your hostels, staff, or settings, they'll show up here."
                                }
                            </p>
                        </motion.div>
                    ) : (
                        <AnimatePresence mode="popLayout">
                            {displayedNotifications.map((n) => (
                                <motion.div
                                    key={n.id}
                                    layout
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="block"
                                >
                                    <NotificationItem
                                        n={n}
                                        onRead={markAsRead}
                                        onDelete={removeNotification}
                                    />
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    )}
                </div>
            </div>
                </div>
                </main>
        </div>
    );
}
