import React, { useState, useEffect } from 'react';
import { UtensilsCrossed, Clock, Sun, Sunset, Coffee, Moon, CalendarDays, SearchX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useOutletContext, Link } from 'react-router-dom';
import { supabase } from '@/services/supabase';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEALS_CONFIG = [
    { id: 'Breakfast', icon: Coffee, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/10', border: 'border-amber-200 dark:border-amber-500/20' },
    { id: 'Lunch', icon: Sun, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-500/10', border: 'border-orange-200 dark:border-orange-500/20' },
    { id: 'Snacks', icon: Sunset, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-500/10', border: 'border-rose-200 dark:border-rose-500/20' },
    { id: 'Dinner', icon: Moon, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-500/10', border: 'border-indigo-200 dark:border-indigo-500/20' }
];

export default function StudentMessMenu() {
    const { tenantData, isAssigned } = useOutletContext();
    const [menuData, setMenuData] = useState(null);
    const [mealTimings, setMealTimings] = useState(null);
    const [loading, setLoading] = useState(true);

    const defaultDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const initialDay = DAYS.includes(defaultDay) ? defaultDay : 'Monday';
    const [activeDay, setActiveDay] = useState(initialDay);

    useEffect(() => {
        if (!isAssigned) {
            setLoading(false);
            return;
        }
        const fetchMenu = async () => {
            setLoading(true);
            try {
                const { data, error } = await supabase.from('hostel_mess_menus').select('menu_data, meal_timings').single();
                if (!error && data) {
                    setMenuData(data.menu_data);
                    setMealTimings(data.meal_timings);
                }
            } catch (err) {
                console.error('Failed fetching mess menu', err);
            }
            setLoading(false);
        };
        fetchMenu();
    }, [isAssigned]);

    if (!isAssigned) {
        return (
            <div className="flex flex-col flex-1 items-center justify-center p-8 text-center animate-in fade-in h-[60vh]">
                <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                    <SearchX size={40} className="text-slate-400 dark:text-slate-500" />
                </div>
                <h1 className="text-2xl font-black text-slate-800 dark:text-white mb-2">Hostel Not Assigned</h1>
                <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-8 font-medium text-sm">
                    You haven't been assigned to any hostel yet. Once you're assigned a room, you'll be able to view the mess menu available for your stay.
                </p>
                <Link to="/student" className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-orange-600/20 active:scale-95 transition-all">
                    Back to Dashboard
                </Link>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex flex-1 items-center justify-center h-[60vh]">
                <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
            </div>
        );
    }

    if (!menuData) {
        return (
            <div className="flex flex-col flex-1 items-center justify-center p-8 text-center animate-in fade-in h-[60vh]">
                <div className="w-24 h-24 bg-orange-50 dark:bg-orange-500/10 rounded-full flex items-center justify-center mb-6">
                    <UtensilsCrossed size={40} className="text-orange-400 dark:text-orange-500" />
                </div>
                <h1 className="text-2xl font-black text-slate-800 dark:text-white mb-2">No Menu Published</h1>
                <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-8 font-medium text-sm">
                    The mess menu for this hostel hasn't been uploaded by the admin yet. Check back later or contact the warden.
                </p>
            </div>
        );
    }

    // Determine current live meal
    const now = new Date();
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    const currentTime = `${h}:${m}`;
    const isToday = activeDay === defaultDay;

    let activeMealId = null;
    if (isToday) {
        for (const [meal, times] of Object.entries(mealTimings || {})) {
            if (times.start && times.end && currentTime >= times.start && currentTime <= times.end) {
                activeMealId = meal;
                break;
            }
        }
    }

    return (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500 pb-10">
            {/* Page Header */}
            <div>
                <h1 className="text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight">Weekly Mess Menu</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium text-sm">Discover what's cooking through the week and plan your meals.</p>
            </div>

            {/* Premium Days Navigator (Pill Tabs) */}
            <div className="flex gap-2 sm:gap-3 overflow-x-auto hide-scrollbar pb-2">
                {DAYS.map(day => (
                    <button
                        key={day}
                        onClick={() => setActiveDay(day)}
                        className={`shrink-0 px-5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-sm font-bold transition-all flex items-center gap-2.5 ${activeDay === day
                                ? 'bg-slate-900 dark:bg-orange-600 text-white shadow-lg shadow-slate-900/20 dark:shadow-orange-600/20'
                                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white border border-slate-200/60 dark:border-slate-800 shadow-sm'
                            }`}
                    >
                        {day}
                        {day === defaultDay && (
                            <span className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-lg border ${activeDay === day ? 'bg-slate-700/50 dark:bg-orange-700/50 border-slate-600 dark:border-orange-500 text-orange-400 dark:text-orange-200' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                }`}>Today</span>
                        )}
                    </button>
                ))}
            </div>

            {/* Active Day Menu Grid - Redesigned ultra clean cards */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeDay}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.2 }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6"
                >
                    {MEALS_CONFIG.map(config => {
                        const items = menuData[activeDay]?.[config.id];
                        const Icon = config.icon;
                        const isLiveMeal = activeMealId === config.id;
                        const timeWindow = mealTimings?.[config.id];
                        const hasTime = timeWindow?.start && timeWindow?.end;

                        return (
                            <div
                                key={config.id}
                                className={`flex flex-col bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-8 border-2 transition-all duration-300 ${isLiveMeal ? 'border-orange-400 dark:border-orange-500 shadow-xl shadow-orange-500/10' : 'border-slate-100 dark:border-slate-800 shadow-sm hover:border-slate-200 dark:hover:border-slate-700 hover:shadow-md'}`}
                            >
                                <div className="flex items-start justify-between mb-8">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center ${config.bg} ${config.color} shadow-inner`}>
                                            <Icon size={28} strokeWidth={2.5} />
                                        </div>
                                        <div>
                                            <h3 className="text-xl sm:text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-none mb-1.5">
                                                {config.id}
                                            </h3>
                                            {hasTime ? (
                                                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-bold text-[11px] sm:text-xs">
                                                    <Clock size={12} strokeWidth={2.5} />
                                                    {timeWindow.start} to {timeWindow.end}
                                                </div>
                                            ) : (
                                                <span className="text-slate-400 dark:text-slate-500 text-xs font-bold">Unscheduled</span>
                                            )}
                                        </div>
                                    </div>

                                    {isLiveMeal && (
                                        <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-orange-700 dark:text-orange-300 bg-orange-100 dark:bg-orange-500/20 px-3 py-1.5 rounded-xl border border-orange-200/60 dark:border-orange-500/30 shrink-0 shadow-sm">
                                            <span className="w-1.5 h-1.5 rounded-full bg-orange-600 dark:bg-orange-400 animate-pulse"></span>
                                            Serving
                                        </span>
                                    )}
                                </div>

                                <div className="flex-1 mt-auto">
                                    <div className="bg-slate-50/50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 min-h-[120px] flex flex-col justify-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 flex items-center gap-2">
                                            <Coffee size={12} /> On The Menu
                                        </p>
                                        {items ? (
                                            <p className="text-slate-700 dark:text-slate-200 font-bold text-sm sm:text-base leading-relaxed">
                                                {items}
                                            </p>
                                        ) : (
                                            <p className="text-slate-400 dark:text-slate-500 font-bold text-sm sm:text-base italic">
                                                No items scheduled yet.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
