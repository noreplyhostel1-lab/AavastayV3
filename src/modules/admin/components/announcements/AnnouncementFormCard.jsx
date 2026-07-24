import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, Calendar, Globe, ChevronRight } from 'lucide-react';

export default function AnnouncementFormCard({
    title, setTitle,
    content, setContent,
    endDate, setEndDate,
    isAnnounceToAll, toggleAnnounceAll,
    selectedHostels, handleHostelToggle,
    hostels,
    submitting, handleSubmit
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/60 relative overflow-hidden"
        >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-orange-400 to-orange-600"></div>

            <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-[14px] bg-orange-50 border-2 border-orange-100 flex items-center justify-center shrink-0">
                    <Megaphone className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-slate-900">New Post</h2>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mt-1">Announcement</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Title</label>
                    <input
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        placeholder="E.g. Diwali Vacation Leaves..."
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 font-semibold text-slate-900 text-sm transition-all"
                        maxLength={200}
                    />
                </div>

                <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Message Body</label>
                    <textarea
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        placeholder="Write your announcement details here..."
                        rows="4"
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 font-medium text-slate-700 text-sm transition-all resize-none"
                        maxLength={1000}
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Published At</label>
                        <div className="w-full flex items-center gap-2 px-4 py-3 bg-slate-100 border-2 border-slate-100 rounded-2xl opacity-70 cursor-not-allowed">
                            <Calendar size={16} className="text-slate-400" />
                            <span className="text-sm font-bold text-slate-600">Today</span>
                        </div>
                    </div>
                    <div>
                        <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Valid Until</label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={e => setEndDate(e.target.value)}
                            className="w-full px-4 py-[10.5px] bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-orange-500 font-bold text-slate-700 text-sm transition-all"
                        />
                    </div>
                </div>

                <div className="pt-2">
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Target Audience</label>

                    <button
                        type="button"
                        onClick={toggleAnnounceAll}
                        className={`w-full py-3.5 px-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all border-2 ${isAnnounceToAll
                            ? 'bg-orange-50 border-orange-500 text-orange-600 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                    >
                        <Globe size={18} className={isAnnounceToAll ? 'text-orange-500' : 'text-slate-400'} />
                        {isAnnounceToAll ? 'Broadcasting to All Hostels' : 'Broadcast to All Hostels'}
                    </button>

                    <AnimatePresence>
                        {!isAnnounceToAll && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden mt-3"
                            >
                                <div className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 grid gap-2 max-h-48 overflow-y-auto">
                                    {hostels?.map(h => (
                                        <label key={h.id} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-orange-200 transition-colors">
                                            <input
                                                type="checkbox"
                                                checked={selectedHostels.has(h.id)}
                                                onChange={() => handleHostelToggle(h.id)}
                                                className="w-4 h-4 rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                                            />
                                            <span className="text-sm font-bold text-slate-700">{h.name}</span>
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
                    className="w-full py-4 mt-2 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                    {submitting ? 'Publishing...' : (
                        <>Publish <ChevronRight size={18} /></>
                    )}
                </button>
            </form>
        </motion.div>
    );
}
