import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, RefreshCw, CalendarDays, Building2, CheckCircle2, ChevronRight } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useMessMenu } from '../hooks/useMessMenu';
import { DAYS, MEALS } from '../utils/messConstants.jsx';
import HostelSelect from '../components/HostelSelect';
import { useSubscription } from '../../../context/SubscriptionContext';

export default function MessMenu() {
    const { userName, logout, hostels } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const managedHostels = (hostels ?? []).filter((h) => isHostelManaged(h.id));
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        selectedHostels,
        activeDay, setActiveDay,
        mealTimings,
        saving,
        loadingData,
        menuData,
        isEditorDisabled,
        handleHostelToggle,
        handleTimingChange,
        handleMenuChange,
        fillDefaults,
        handleSaveMenu
    } = useMessMenu();

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            {/* Sidebar */}
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                {/* Navbar */}
                <AdminNavbar onToggleSidebar={() => setIsMobileSidebarOpen(true)} userName={userName} />

                <main className="flex-1 p-4 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden space-y-6">

                    {/* Header with Quick Actions */}
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-2">
                        <div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight flex items-center gap-3">
                                Mess Menu
                            </h1>
                            <p className="text-slate-500 mt-1 font-medium text-sm">Set up the weekly food menu and meal timings for your hostels.</p>
                        </div>

                        <div className="flex items-center gap-3 self-end lg:self-auto">
                            <button
                                onClick={fillDefaults}
                                disabled={isEditorDisabled}
                                className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold py-3 px-5 rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-50 flex items-center gap-2 text-sm"
                            >
                                <RefreshCw size={16} /> Auto Fill
                            </button>
                            <button
                                onClick={handleSaveMenu}
                                disabled={isEditorDisabled || saving}
                                className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg shadow-orange-600/20 hover:shadow-orange-600/40 active:scale-95 disabled:opacity-50 flex items-center gap-2 text-sm"
                            >
                                {saving ? (
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                ) : (
                                    <Save size={16} />
                                )}
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>

                    {/* Step 1: Target Properties (Horizontal Scroll Selector) */}
                    <div className="bg-white rounded-[2rem] p-4 shadow-sm border border-slate-100 relative z-20">
                        <div className="flex items-center gap-3 mb-3 px-2">
                            <Building2 size={16} className="text-slate-400" />
                            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-widest">Select Properties</h3>
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar hide-scrollbar">
                            {managedHostels.length > 0 ? (
                                managedHostels.map(hostel => {
                                    const isSelected = selectedHostels.includes(hostel.id);
                                    return (
                                        <button
                                            key={hostel.id}
                                            onClick={() => handleHostelToggle(hostel.id)}
                                            className={`flex-shrink-0 flex items-center gap-3 px-5 py-3.5 rounded-2xl font-bold text-sm transition-all border ${isSelected
                                                ? 'bg-orange-50 border-orange-200 text-orange-700 shadow-sm'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                                                }`}
                                        >
                                            <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${isSelected ? 'bg-orange-500 text-white' : 'bg-slate-200 text-transparent'}`}>
                                                <CheckCircle2 size={14} className={isSelected ? 'block' : 'hidden'} />
                                            </div>
                                            {hostel.name}
                                        </button>
                                    )
                                })
                            ) : (
                                <p className="text-sm text-slate-500 font-medium px-2">No properties available.</p>
                            )}
                        </div>
                    </div>

                    {/* Step 2: Global Timings (Compact Inline Grid) */}
                    <div className={`transition-opacity duration-300 ${isEditorDisabled ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {MEALS.map(meal => {
                                const MealIcon = meal.icon;
                                return (
                                    <div key={`timing-${meal.id}`} className={`bg-white rounded-[1.5rem] p-4 shadow-sm border ${loadingData ? 'border-orange-200 animate-pulse' : 'border-slate-100'} flex flex-col justify-center relative overflow-hidden group`}>
                                        <div className={`absolute top-0 right-0 w-16 h-16 rounded-bl-full ${meal.bg} flex items-start justify-end p-3 -z-0 opacity-50 group-hover:scale-110 transition-transform`}>
                                            <MealIcon size={18} className={meal.color} />
                                        </div>
                                        <div className="relative z-10 w-full">
                                            <p className="text-[11px] font-bold tracking-widest uppercase text-slate-500 mb-2">{meal.id}</p>
                                            <div className="flex items-center justify-between gap-1 w-full max-w-[200px]">
                                                <input
                                                    type="text"
                                                    value={mealTimings[meal.id]?.start || ''}
                                                    onChange={(e) => handleTimingChange(meal.id, 'start', e.target.value)}
                                                    className={`w-full bg-slate-50 border border-slate-100 rounded-lg py-1.5 px-1 text-center text-xs font-bold text-slate-900 outline-none transition-colors ${meal.border}`}
                                                    placeholder="00:00"
                                                />
                                                <span className="text-slate-300 font-bold px-1 text-[10px]">TO</span>
                                                <input
                                                    type="text"
                                                    value={mealTimings[meal.id]?.end || ''}
                                                    onChange={(e) => handleTimingChange(meal.id, 'end', e.target.value)}
                                                    className={`w-full bg-slate-50 border border-slate-100 rounded-lg py-1.5 px-1 text-center text-xs font-bold text-slate-900 outline-none transition-colors ${meal.border}`}
                                                    placeholder="00:00"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Step 3: The Board Editor (Pillars Layout) */}
                    <div className={`flex flex-col lg:flex-row gap-6 transition-opacity duration-300 ${isEditorDisabled ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>

                        {/* Day Navigator - Vertical on Desktop, Horizontal on Mobile */}
                        <div className="w-full lg:w-48 shrink-0 flex flex-row lg:flex-col gap-2 overflow-x-auto hide-scrollbar">
                            {DAYS.map(day => (
                                <button
                                    key={day}
                                    onClick={() => setActiveDay(day)}
                                    className={`flex-shrink-0 lg:w-full flex items-center justify-between px-5 lg:px-4 py-3.5 rounded-2xl font-bold transition-all ${activeDay === day
                                        ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20'
                                        : 'bg-white text-slate-500 hover:bg-slate-100 border border-transparent'
                                        }`}
                                >
                                    <span className="text-sm">{day}</span>
                                    {activeDay === day && <ChevronRight size={16} className="hidden lg:block text-orange-200" />}
                                </button>
                            ))}
                        </div>

                        {/* Text Editor Core */}
                        <div className="flex-1 bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100">
                            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
                                <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600">
                                    <CalendarDays size={20} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-[1000] text-slate-900">Update {activeDay} Menu</h3>
                                    <p className="text-sm font-bold text-slate-400">Type the food items you will serve for each meal today.</p>
                                </div>
                            </div>

                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={activeDay}
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.98 }}
                                    transition={{ duration: 0.2 }}
                                    className="grid grid-cols-1 md:grid-cols-2 gap-6"
                                >
                                    {MEALS.map(meal => {
                                        const MealIcon = meal.icon;
                                        return (
                                            <div key={`${activeDay}-${meal.id}`} className="group space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <MealIcon size={14} className={meal.color} />
                                                    <label className="text-xs font-bold uppercase tracking-widest text-slate-600 group-focus-within:text-slate-900 transition-colors">
                                                        {meal.id}
                                                    </label>
                                                </div>
                                                <textarea
                                                    rows={3}
                                                    value={menuData[activeDay]?.[meal.id] || ''}
                                                    onChange={(e) => handleMenuChange(activeDay, meal.id, e.target.value)}
                                                    className={`w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 outline-none ${meal.border} focus:bg-white transition-all font-bold text-slate-700 text-sm resize-none custom-scrollbar`}
                                                    placeholder={`Enter ${meal.id.toLowerCase()} menu... e.g Dal, Rice`}
                                                />
                                            </div>
                                        )
                                    })}
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
