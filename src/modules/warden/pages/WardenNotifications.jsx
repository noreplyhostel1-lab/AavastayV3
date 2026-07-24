import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCheck, BellOff, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../../context/NotificationContext';
import NotificationItem from '../../../components/NotificationItem';

export default function WardenNotifications() {
    const navigate = useNavigate();
    const {
        unreadCount, notifications, loading,
        markRead, markAllRead, deleteNotification, fetchNotifications
    } = useNotifications();

    useEffect(() => {
        fetchNotifications({ limit: 50, offset: 0 });
    }, [fetchNotifications]);

    return (
        <div className="p-4 lg:p-8 max-w-4xl mx-auto space-y-6 pb-24">
            {/* Header section */}
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={() => navigate(-1)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white rounded-xl transition-all shadow-sm"
                >
                    <ArrowLeft size={24} strokeWidth={2.5} />
                </button>
                <div className="flex-1 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                            Notifications
                        </h1>
                        <p className="text-sm font-medium text-slate-500">
                            Stay up to date with your hostel alerts.
                        </p>
                    </div>
                </div>
            </div>

            {/* Main Notifications Container */}
            <div className="bg-white rounded-3xl p-4 sm:p-6 lg:p-8 shadow-sm border border-slate-100 flex flex-col gap-6">

                <div className="flex items-center justify-between">
                    <div className="flex gap-2 items-center">
                        <span className="font-bold text-slate-700">All Updates</span>
                        {unreadCount > 0 && (
                            <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded-md text-xs font-bold">
                                {unreadCount} new
                            </span>
                        )}
                    </div>
                    {unreadCount > 0 && (
                        <button
                            onClick={markAllRead}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-colors"
                        >
                            <CheckCheck size={18} />
                            <span className="hidden sm:inline">Mark all read</span>
                        </button>
                    )}
                </div>

                <div className="flex flex-col gap-3 min-h-[400px]">
                    {loading ? (
                        <div className="flex-1 flex items-center justify-center">
                            <div className="w-8 h-8 border-4 border-slate-200 border-t-orange-500 rounded-full animate-spin" />
                        </div>
                    ) : notifications.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex-1 flex flex-col items-center justify-center text-center max-w-sm mx-auto"
                        >
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                                <BellOff className="text-slate-300" size={40} />
                            </div>
                            <h3 className="text-lg font-black text-slate-900 mb-2">You're all caught up!</h3>
                            <p className="text-sm font-medium text-slate-500">
                                When there are updates about your hostels, staff, or settings, they'll show up here.
                            </p>
                        </motion.div>
                    ) : (
                        <AnimatePresence mode="popLayout">
                            {notifications.map((n) => (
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
                                        onRead={markRead}
                                        onDelete={deleteNotification}
                                    />
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    )}
                </div>
            </div>
        </div>
    );
}
