import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { supabase } from '@/services/supabase';
import { getAnnouncements, getAnnouncementStats, manageAnnouncement, deleteAnnouncement } from '@/services/announcementService';
import Toast from '../../admin/components/Toast';
import ConfirmationModal from '../../../components/ConfirmationModal';
import {
    Megaphone, Calendar, Building2, Trash2,
    CheckCircle2, Globe, ChevronRight, Archive, Loader2
} from 'lucide-react';

export default function WardenAnnouncement() {
    const { wardenData } = useWardenAuth();
    const { markModuleAsRead } = useNotifications();
    const hostels = wardenData?.hostels || [];

    // Toast
    const [toastConfig, setToastConfig] = useState(null);
    const showToast = (message, type = 'success') => setToastConfig({ message, type });

    // Data States
    const [announcements, setAnnouncements] = useState([]);
    const [stats, setStats] = useState({ active: 0, history: 0, total: 0 });
    const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
    const [viewMode, setViewMode] = useState('active'); // active | history

    // Pagination states (server-side: rpc_get_announcements(limit, offset))
    const PAGE_SIZE = 20;
    const offsetRef = useRef(0);
    const [hasMore, setHasMore] = useState(true);
    const [isFetchingMore, setIsFetchingMore] = useState(false);
    const observerRef = useRef();

    // Form States
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedHostels, setSelectedHostels] = useState(new Set());
    const [isAnnounceToAll, setIsAnnounceToAll] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Delete Modal States
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [announcementToDelete, setAnnouncementToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const setDefaultDates = () => {
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        setStartDate(today.toISOString().split('T')[0]);
        setEndDate(nextWeek.toISOString().split('T')[0]);
    };

    const fetchData = async (initial = true, silent = false) => {
        if (initial && !silent) setLoadingAnnouncements(true);
        if (!initial) setIsFetchingMore(true);
        try {
            const currentOffset = initial ? 0 : offsetRef.current;
            const [annList, statsRes] = await Promise.all([
                getAnnouncements(viewMode, PAGE_SIZE, currentOffset),
                getAnnouncementStats()
            ]);

            setHasMore(Array.isArray(annList) && annList.length === PAGE_SIZE);
            if (annList) {
                setAnnouncements(prev => initial ? annList : [...prev, ...annList]);
                offsetRef.current = currentOffset + annList.length;
            }

            if (statsRes) {
                setStats(statsRes);
            }
        } catch (error) {
            console.error('Failed to load announcements:', error);
            if (!silent) showToast('Failed to load announcements', 'error');
        } finally {
            if (initial && !silent) setLoadingAnnouncements(false);
            setIsFetchingMore(false);
        }
    };

    const loadMore = useCallback(() => {
        if (isFetchingMore || !hasMore || loadingAnnouncements) return;
        fetchData(false, true);
    }, [isFetchingMore, hasMore, loadingAnnouncements]);

    const lastElementRef = useCallback(node => {
        if (loadingAnnouncements || isFetchingMore) return;
        if (observerRef.current) observerRef.current.disconnect();
        observerRef.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore) loadMore();
        });
        if (node) observerRef.current.observe(node);
    }, [loadingAnnouncements, isFetchingMore, hasMore, loadMore]);

    useEffect(() => {
        if (!wardenData) return;

        setDefaultDates();

        fetchData(true, announcements.length > 0);

        const channelId = `warden_announcement_realtime_${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
                fetchData(true, true);
            }).subscribe();

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchData(true, true);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        const handleFocus = () => fetchData(true, true);
        window.addEventListener('focus', handleFocus);

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', handleFocus);
        };
    }, [viewMode, wardenData]);

    const handleHostelToggle = (hostelId) => {
        const newSelected = new Set(selectedHostels);
        if (newSelected.has(hostelId)) newSelected.delete(hostelId);
        else newSelected.add(hostelId);
        setSelectedHostels(newSelected);
    };

    const toggleAnnounceAll = () => {
        setIsAnnounceToAll(!isAnnounceToAll);
        if (!isAnnounceToAll) setSelectedHostels(new Set());
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedTitle = title.trim();
        const trimmedContent = content.trim();

        if (!trimmedTitle || !trimmedContent) {
            return showToast('Please enter title and content', 'error');
        }
        if (!isAnnounceToAll && selectedHostels.size === 0) {
            return showToast('Please select at least one target property', 'error');
        }
        // Mirror the server rule: Valid Until cannot be in the past
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (!endDate) {
            return showToast('Please choose a Valid Until date', 'error');
        }
        if (new Date(endDate) < today) {
            return showToast('Valid Until cannot be in the past', 'error');
        }

        setSubmitting(true);
        try {
            const targetHostelIds = isAnnounceToAll ? [] : Array.from(selectedHostels);

            const data = await manageAnnouncement({
                id: null,
                title: trimmedTitle,
                content: trimmedContent,
                endDate: endDate,
                isAllHostels: isAnnounceToAll,
                targetHostelIds: targetHostelIds
            });

            showToast(data.message, 'success');
            setTitle('');
            setContent('');
            setDefaultDates();
            await fetchData(true, true);
        } catch (err) {
            console.error(err);
            showToast(err.message || 'Failed to publish announcement', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const openDeleteModal = (id) => {
        setAnnouncementToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!announcementToDelete) return;
        setIsDeleting(true);
        try {
            await deleteAnnouncement(announcementToDelete);

            showToast('Announcement deleted', 'success');
            fetchData(true, true);
        } catch (err) {
            console.error(err);
            showToast(err.message || 'Failed to delete', 'error');
        } finally {
            setIsDeleting(false);
            setIsDeleteModalOpen(false);
            setAnnouncementToDelete(null);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 pb-24 md:pb-12 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            {toastConfig && (
                <Toast
                    message={toastConfig.message}
                    type={toastConfig.type}
                    onClose={() => setToastConfig(null)}
                />
            )}

            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="Delete Announcement?"
                message="This will instantly remove the announcement from the student dashboards. This cannot be undone."
                confirmText={isDeleting ? 'Deleting...' : 'Delete Permanently'}
                cancelText="Keep It"
                isLoading={isDeleting}
                isDestructive={true}
            />

            <main className="w-full px-4 sm:px-10 py-5 sm:py-8 space-y-6 max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-4 sm:mb-8">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">Announcements</h1>
                    <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium mt-1">Create and manage property announcements</p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8">
                    {/* LEFT COLUMN: Create Form */}
                    <div className="xl:col-span-5 space-y-6">
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-8 shadow-sm border border-slate-200/60 dark:border-slate-800 relative overflow-hidden transition-colors"
                        >
                            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-orange-400 to-orange-600"></div>

                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] bg-orange-50 dark:bg-orange-950/40 border-2 border-orange-100 dark:border-orange-900/50 flex items-center justify-center shrink-0">
                                    <Megaphone className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600 dark:text-orange-400" />
                                </div>
                                <div>
                                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">New Post</h2>
                                    <p className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5">Announcement</p>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                                <div>
                                    <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">Title</label>
                                    <input
                                        value={title}
                                        onChange={e => setTitle(e.target.value)}
                                        placeholder="E.g. Diwali Vacation Leaves..."
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 font-semibold text-slate-900 dark:text-white text-sm transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                        maxLength={200}
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">Message Body</label>
                                    <textarea
                                        value={content}
                                        onChange={e => setContent(e.target.value)}
                                        placeholder="Write your announcement details here..."
                                        rows="4"
                                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 font-medium text-slate-700 dark:text-slate-200 text-sm transition-all resize-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                        maxLength={1000}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                    <div>
                                        <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">Published At</label>
                                        <div className="w-full flex items-center gap-2 px-3.5 sm:px-4 py-3 bg-slate-100 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-800 rounded-2xl opacity-70 cursor-not-allowed">
                                            <Calendar size={16} className="text-slate-400 dark:text-slate-500 shrink-0" />
                                            <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">Today</span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">Valid Until</label>
                                        <input
                                            type="date"
                                            value={endDate}
                                            onChange={e => setEndDate(e.target.value)}
                                            className="w-full px-3.5 sm:px-4 py-[10.5px] bg-white dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl focus:outline-none focus:border-orange-500 font-bold text-slate-700 dark:text-slate-200 text-xs sm:text-sm transition-all cursor-pointer"
                                        />
                                    </div>
                                </div>

                                <div className="pt-2">
                                    <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3 px-1">Target Audience</label>

                                    <button
                                        type="button"
                                        onClick={toggleAnnounceAll}
                                        className={`w-full py-3.5 px-4 rounded-2xl font-bold flex items-center justify-center gap-2 text-xs sm:text-sm transition-all border-2 ${isAnnounceToAll
                                            ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-500 text-orange-600 dark:text-orange-400 shadow-sm'
                                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                                            }`}
                                    >
                                        <Globe size={18} className={isAnnounceToAll ? 'text-orange-500 dark:text-orange-400' : 'text-slate-400 dark:text-slate-500'} />
                                        {isAnnounceToAll ? 'Broadcasting to All Assigned' : 'Broadcast to All Assigned'}
                                    </button>

                                    <AnimatePresence>
                                        {!isAnnounceToAll && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="overflow-hidden mt-3"
                                            >
                                                <div className="bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-slate-800 rounded-2xl p-3 sm:p-4 grid gap-2 max-h-48 overflow-y-auto">
                                                    {hostels?.map(h => (
                                                        <label key={h.id} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-orange-200 dark:hover:border-orange-900/50 transition-colors">
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedHostels.has(h.id)}
                                                                onChange={() => handleHostelToggle(h.id)}
                                                                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-orange-500 focus:ring-orange-500"
                                                            />
                                                            <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">{h.name}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full py-4 mt-2 bg-orange-500 hover:bg-orange-600 shadow-[0_4px_12px_rgb(249,115,22,0.25)] text-white rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 active:scale-95"
                                >
                                    {submitting ? <Loader2 size={18} className="animate-spin" /> : (
                                        <>Publish <ChevronRight size={18} /></>
                                    )}
                                </button>
                            </form>
                        </motion.div>
                    </div>

                    {/* RIGHT COLUMN: Feed & Stats */}
                    <div className="xl:col-span-7 space-y-6">
                        {/* Stats Row */}
                        <div className="grid grid-cols-3 gap-3 sm:gap-4">
                            <div className="bg-white dark:bg-slate-900 border-2 border-emerald-100 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/20 rounded-2xl sm:rounded-3xl p-3 sm:p-5 transition-colors">
                                <p className="text-[9px] sm:text-[10px] font-black uppercase text-emerald-600/80 dark:text-emerald-400/80 tracking-widest">Active</p>
                                <p className="text-xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1 sm:mt-2">{stats.active}</p>
                            </div>
                            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3 sm:p-5 transition-colors">
                                <p className="text-[9px] sm:text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">History</p>
                                <p className="text-xl sm:text-3xl font-black text-slate-700 dark:text-slate-200 mt-1 sm:mt-2">{stats.history}</p>
                            </div>
                            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3 sm:p-5 transition-colors">
                                <p className="text-[9px] sm:text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">Total</p>
                                <p className="text-xl sm:text-3xl font-black text-slate-700 dark:text-slate-200 mt-1 sm:mt-2">{stats.total}</p>
                            </div>
                        </div>

                        {/* Feed Header */}
                        <div className="flex items-center justify-end pb-2 border-b border-slate-200 dark:border-slate-800">
                            <div className="relative z-10 bg-slate-100/70 dark:bg-slate-900/80 p-1.5 rounded-full flex items-center shadow-inner border border-slate-200/50 dark:border-slate-800">
                                <button
                                    onClick={() => setViewMode('active')}
                                    className={`flex-1 md:flex-none relative px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${viewMode === 'active'
                                        ? 'text-orange-600 dark:text-orange-400 bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgb(0,0,0,0.06)]'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                        }`}
                                >
                                    Active
                                </button>
                                <button
                                    onClick={() => setViewMode('history')}
                                    className={`flex-1 md:flex-none relative px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${viewMode === 'history'
                                        ? 'text-slate-900 dark:text-white bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgb(0,0,0,0.06)]'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                        }`}
                                >
                                    History
                                </button>
                            </div>
                        </div>

                        {/* Feed List */}
                        <div className="space-y-4">
                            {loadingAnnouncements ? (
                                <div className="animate-pulse space-y-4">
                                    {[1, 2, 3].map(i => <div key={i} className="h-32 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800"></div>)}
                                </div>
                            ) : announcements.length === 0 ? (
                                <div className="py-12 sm:py-16 text-center">
                                    <div className="w-16 h-16 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-200 dark:border-slate-800">
                                        {viewMode === 'active' ? <CheckCircle2 size={32} className="text-slate-300 dark:text-slate-600" /> : <Archive size={32} className="text-slate-300 dark:text-slate-600" />}
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-400 font-bold">No {viewMode} announcements</p>
                                </div>
                            ) : (
                                <>
                                    <AnimatePresence>
                                        {announcements.map(ann => {
                                            const isExpired = new Date(ann.end_date) < new Date().setHours(0, 0, 0, 0);
                                            return (
                                            <motion.div
                                                key={ann.id}
                                                initial={{ opacity: 0, scale: 0.98 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 hover:border-orange-200 dark:hover:border-orange-500/50 shadow-sm hover:shadow-md transition-all group"
                                            >
                                                <div className="flex justify-between items-start mb-3">
                                                    <div className="flex-1 min-w-0 pr-4">
                                                        <div className="flex flex-wrap items-center gap-2 mb-2">
                                                            <span className={`text-[10px] uppercase tracking-widest font-black px-2 py-1 rounded-md ${isExpired ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'}`}>
                                                                {isExpired ? 'Expired' : 'Live'}
                                                            </span>
                                                            <span className="text-[10px] uppercase tracking-widest font-black px-2 py-1 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 rounded-md truncate max-w-[150px]">
                                                                {ann.is_all_hostels
                                                                    ? 'All Assigned'
                                                                    : `${ann.target_hostel_ids?.length || 0} Property`}
                                                            </span>
                                                            <span className="text-[10px] uppercase tracking-widest font-black px-2 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-md">
                                                                By {ann.publisher_name} ({ann.publisher_role})
                                                            </span>
                                                        </div>
                                                        <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">{ann.title}</h3>
                                                    </div>
                                                    {ann.can_delete && (
                                                        <button onClick={() => openDeleteModal(ann.id)} className="p-2 text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors sm:opacity-0 group-hover:opacity-100">
                                                            <Trash2 size={18} />
                                                        </button>
                                                    )}
                                                </div>

                                                <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed mb-4 whitespace-pre-wrap">{ann.content}</p>

                                                <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                                    <Calendar size={14} className="text-slate-300 dark:text-slate-600" />
                                                    {new Date(ann.created_at).toLocaleDateString('en-GB')} - {new Date(ann.end_date).toLocaleDateString('en-GB')}
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                    </AnimatePresence>

                                    {/* Pagination: infinite scroll sentinel + end marker */}
                                    {isFetchingMore && (
                                        <div className="flex justify-center py-6">
                                            <Loader2 size={24} className="animate-spin text-orange-500" />
                                        </div>
                                    )}
                                    {hasMore && !isFetchingMore && announcements.length > 0 && (
                                        <div ref={lastElementRef} className="h-4" aria-hidden="true" />
                                    )}
                                    {!hasMore && announcements.length > 0 && (
                                        <div className="text-center py-4 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                                            You have reached the end
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
