import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BellOff, CheckCheck } from 'lucide-react';
import { useNotifications } from '../../../context/NotificationContext';
import NotificationItem from '../../../components/NotificationItem';

const TABS = [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread' },
    { key: 'read', label: 'Read' }
];

export default function NotificationsPage() {
    const [activeTab, setActiveTab] = useState('all');
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [totalCount, setTotalCount] = useState(0);

    const { notifications, loading, unreadCount, fetchNotifications, markRead, markAllRead, deleteNotification } = useNotifications();

    const load = useCallback(async (tab = activeTab, pageNum = 0, append = false) => {
        const result = await fetchNotifications({
            limit: 20,
            offset: pageNum * 20,
            unreadOnly: tab === 'unread',
            append: append
        });
        if (result) {
            setTotalCount(result.total_count);
            setHasMore((pageNum * 20 + result.notifications.length) < result.total_count);
        }
    }, [fetchNotifications, activeTab]);

    // Re-fetch when tab changes
    useEffect(() => {
        setPage(0);
        load(activeTab, 0, false);
    }, [activeTab]);

    const handleLoadMore = async () => {
        if (!hasMore || loading) return;
        const next = page + 1;
        setPage(next);
        await load(activeTab, next, true);
    };

    // 'read' tab is filtered client-side from already-fetched data
    const displayed = activeTab === 'read'
        ? notifications.filter(n => n.is_read)
        : notifications;

    return (
        <div className="max-w-6xl mx-auto py-2 sm:py-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight">Notifications</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
                        {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
                    </p>
                </div>
                {unreadCount > 0 && (
                    <button
                        onClick={markAllRead}
                        className="flex items-center gap-2 text-sm font-bold text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 bg-orange-50 dark:bg-orange-500/10 hover:bg-orange-100 dark:hover:bg-orange-500/20 px-4 py-2 rounded-xl transition-colors"
                    >
                        <CheckCheck size={16} /> Mark all read
                    </button>
                )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                {/* Tabs */}
                <div className="flex items-center px-2 sm:px-6 pt-4 sm:pt-6 border-b border-slate-100 dark:border-slate-800 overflow-x-auto hide-scrollbar">
                    <div className="flex gap-2">
                        {TABS.map(tab => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`px-4 sm:px-6 py-2.5 rounded-t-xl text-sm font-bold transition-all whitespace-nowrap
                                    ${activeTab === tab.key
                                        ? 'bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white border-x border-t border-slate-200 dark:border-slate-700 shadow-sm'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/30'}`}
                            >
                                {tab.label}
                                {tab.key === 'unread' && unreadCount > 0 && (
                                    <span className={`ml-2 px-2 py-0.5 rounded-md text-xs
                                        ${activeTab === tab.key ? 'bg-orange-500 text-white' : 'bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400'}`}>
                                        {unreadCount}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* List Body */}
                <div className="min-h-[400px] w-full bg-slate-50/30 dark:bg-slate-900/50">
                    {loading && page === 0 ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="w-8 h-8 border-4 border-slate-200 dark:border-slate-700 border-t-orange-500 rounded-full animate-spin" />
                        </div>
                    ) : displayed.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-28 px-4 text-center">
                            <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                                <BellOff className="text-slate-400 dark:text-slate-500" size={32} />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                {activeTab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                            </h3>
                            <p className="text-sm text-slate-400 dark:text-slate-500 font-medium mt-1">
                                {activeTab === 'unread'
                                    ? 'Everything is read.'
                                    : "Notifications will appear here when there's activity on your stay."
                                }
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-col">
                            <AnimatePresence initial={false}>
                                {displayed.map(n => (
                                    <NotificationItem
                                        key={n.id}
                                        n={n}
                                        onRead={markRead}
                                        onDelete={deleteNotification}
                                    />
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </div>

                {hasMore && displayed.length > 0 && (
                    <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                        <button
                            onClick={handleLoadMore}
                            disabled={loading}
                            className="w-full py-3 text-sm font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors"
                        >
                            {loading ? 'Loading...' : 'Load older notifications'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
