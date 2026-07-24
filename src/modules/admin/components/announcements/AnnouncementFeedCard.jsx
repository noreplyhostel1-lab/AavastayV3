import React, { useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Archive, Calendar, Trash2, Loader2 } from 'lucide-react';
import { ANNOUNCEMENT_CONSTANTS } from '../../utils/announcementConstants';

export default function AnnouncementFeedCard({
    viewMode, setViewMode,
    loadingAnnouncements, announcements,
    openDeleteModal,
    hasMore, isFetchingMore, loadMore
}) {
    const observer = useRef();

    const lastElementRef = useCallback(node => {
        if (loadingAnnouncements || isFetchingMore) return;
        if (observer.current) observer.current.disconnect();
        
        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore) {
                loadMore();
            }
        });
        
        if (node) observer.current.observe(node);
    }, [loadingAnnouncements, isFetchingMore, hasMore, loadMore]);

    return (
        <>
            {/* Feed Header */}
            <div className="flex items-center justify-end pb-2 border-b border-slate-200">
                <div className="relative z-10 bg-slate-100/70 p-1.5 rounded-full flex items-center shadow-inner border border-slate-200/50">
                    <button
                        onClick={() => setViewMode(ANNOUNCEMENT_CONSTANTS.VIEW_MODES.ACTIVE)}
                        className={`flex-1 md:flex-none relative px-6 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${viewMode === ANNOUNCEMENT_CONSTANTS.VIEW_MODES.ACTIVE
                            ? 'text-orange-600 bg-white shadow-[0_2px_10px_rgb(0,0,0,0.06)]'
                            : 'text-slate-500 hover:text-slate-700'
                            }`}
                    >
                        Active
                    </button>
                    <button
                        onClick={() => setViewMode(ANNOUNCEMENT_CONSTANTS.VIEW_MODES.HISTORY)}
                        className={`flex-1 md:flex-none relative px-6 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${viewMode === ANNOUNCEMENT_CONSTANTS.VIEW_MODES.HISTORY
                            ? 'text-slate-900 bg-white shadow-[0_2px_10px_rgb(0,0,0,0.06)]'
                            : 'text-slate-500 hover:text-slate-700'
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
                        {[1, 2, 3].map(i => <div key={i} className="h-32 bg-white rounded-3xl border border-slate-200"></div>)}
                    </div>
                ) : announcements.length === 0 ? (
                    <div className="py-16 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            {viewMode === ANNOUNCEMENT_CONSTANTS.VIEW_MODES.ACTIVE ? <CheckCircle2 size={32} className="text-slate-300" /> : <Archive size={32} className="text-slate-300" />}
                        </div>
                        <p className="text-slate-600 font-bold">No {viewMode} announcements</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <AnimatePresence>
                            {announcements.map((ann) => {
                                const isExpired = new Date(ann.end_date) < new Date().setHours(0, 0, 0, 0);
                                
                                return (
                                    <motion.div
                                        key={ann.id}
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 hover:border-orange-200 shadow-sm hover:shadow-md transition-all group"
                                    >
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="flex-1 min-w-0 pr-4">
                                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                                    <span className={`text-[10px] uppercase tracking-widest font-black px-2 py-1 rounded-md ${isExpired ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-600'}`}>
                                                        {isExpired ? 'Expired' : 'Live'}
                                                    </span>
                                                    <span className="text-[10px] uppercase tracking-widest font-black px-2 py-1 bg-orange-50 text-orange-600 rounded-md truncate max-w-[150px]">
                                                        {ann.is_all_hostels
                                                            ? 'All Hostels'
                                                            : `${ann.target_hostel_ids?.length || 0} Hostels`}
                                                    </span>
                                                    <span className="text-[10px] uppercase tracking-widest font-black px-2 py-1 bg-indigo-50 text-indigo-600 rounded-md">
                                                        By {ann.publisher_name} ({ann.publisher_role})
                                                    </span>
                                                </div>
                                                <h3 className="text-lg font-black text-slate-900 leading-snug">{ann.title}</h3>
                                            </div>
                                            {ann.can_delete && (
                                                <button onClick={() => openDeleteModal(ann.id)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors sm:opacity-0 group-hover:opacity-100">
                                                    <Trash2 size={18} />
                                                </button>
                                            )}
                                        </div>

                                        <p className="text-sm font-medium text-slate-600 leading-relaxed mb-4 whitespace-pre-wrap">{ann.content}</p>

                                        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
                                            <Calendar size={14} className="text-slate-300" />
                                            {new Date(ann.created_at).toLocaleDateString('en-GB')} - {new Date(ann.end_date).toLocaleDateString('en-GB')}
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                        
                        {/* Loading Indicator for Infinite Scroll */}
                        {isFetchingMore && (
                            <div className="flex justify-center py-6">
                                <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
                            </div>
                        )}
                        {hasMore && !isFetchingMore && announcements.length > 0 && (
                            <div ref={lastElementRef} className="h-4" aria-hidden="true" />
                        )}
                        {!hasMore && announcements.length > 0 && (
                            <div className="text-center py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
                                You have reached the end
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
