import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Search, 
    ChevronDown, 
    ChevronRight,
    Phone, 
    Calendar, 
    Users, 
    HeartPulse, 
    User, 
    LayoutGrid, 
    List as ListIcon, 
    Building2, 
    Loader2, 
    X, 
    MessageSquare, 
    ArrowUpRight, 
    ShieldAlert, 
    DoorOpen,
    MapPin
} from 'lucide-react';
import { useWardenStudents } from '../hooks/useWardenStudents';

/**
 * Single Student Card Component with layered luxury hierarchy and solid flat styling (no gradients)
 */
const StudentCard = ({ student, onOpenDetails }) => {
    const [isContactsExpanded, setIsContactsExpanded] = useState(false);
    const initial = (student.name || 'S').charAt(0).toUpperCase();

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="bg-white dark:bg-[#121215] rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-[#27272a] p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-200 relative group flex flex-col justify-between"
        >
            <div>
                {/* Top Row: Student Name + ID Badge + Quick Phone Action */}
                <div 
                    className="flex items-start justify-between gap-3 cursor-pointer"
                    onClick={() => onOpenDetails(student)}
                >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        {/* Avatar box in solid flat tone */}
                        <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] flex items-center justify-center text-slate-800 dark:text-zinc-100 font-black text-base sm:text-lg shadow-2xs">
                            {initial}
                        </div>

                        {/* Name & Local ID */}
                        <div className="min-w-0 flex-1">
                            <h3 className="font-extrabold text-slate-900 dark:text-zinc-100 text-sm sm:text-base truncate leading-snug">
                                {student.name}
                            </h3>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="bg-slate-100 dark:bg-[#18181b] text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 font-mono px-1.5 py-0.2 rounded text-[10px] font-bold">
                                    {student.av_id || 'ID N/A'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Quick Call Button */}
                    {student.mobile && (
                        <a
                            href={`tel:${student.mobile}`}
                            onClick={(e) => e.stopPropagation()}
                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50 flex items-center justify-center hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 dark:hover:text-white transition-all shadow-2xs shrink-0 cursor-pointer active:scale-95"
                            title={`Call ${student.name}`}
                        >
                            <Phone size={14} className="fill-current" />
                        </a>
                    )}
                </div>

                {/* Middle Row: Room & Joined Date */}
                <div 
                    className="mt-3.5 pt-3 border-t border-slate-100 dark:border-[#27272a]/60 grid grid-cols-2 gap-2 cursor-pointer"
                    onClick={() => onOpenDetails(student)}
                >
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400">
                        <DoorOpen size={14} className="text-slate-400 dark:text-zinc-500 shrink-0" />
                        <span className="font-bold text-slate-800 dark:text-zinc-200 truncate">
                            Room {student.room_no || 'N/A'}
                        </span>
                        {student.floor && (
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 truncate">
                                • {student.floor}
                            </span>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-1.5 text-xs text-slate-500 dark:text-zinc-400 text-right">
                        <Calendar size={13} className="text-slate-400 dark:text-zinc-500 shrink-0" />
                        <span className="text-[11px] font-semibold truncate">
                            {student.join_date || 'Enrolled'}
                        </span>
                    </div>
                </div>

                {/* Contact Section: Collapsible Quick Contacts */}
                <div className="mt-3">
                    <button
                        type="button"
                        onClick={() => setIsContactsExpanded(!isContactsExpanded)}
                        className="w-full py-1.5 px-2.5 rounded-xl bg-slate-50 dark:bg-[#18181b] border border-slate-200/80 dark:border-[#27272a] text-[11px] font-bold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 flex items-center justify-between transition-colors cursor-pointer"
                    >
                        <span className="flex items-center gap-1.5">
                            <Users size={12} className="text-slate-400" />
                            <span>Family & Emergency Contacts</span>
                        </span>
                        <motion.div
                            animate={{ rotate: isContactsExpanded ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                        >
                            <ChevronDown size={14} />
                        </motion.div>
                    </button>

                    <AnimatePresence>
                        {isContactsExpanded && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                            >
                                <div className="pt-2.5 space-y-2">
                                    {/* Father */}
                                    <div className="p-2 rounded-xl bg-slate-50/60 dark:bg-[#18181b]/50 border border-slate-100 dark:border-[#27272a] flex items-center justify-between text-xs">
                                        <div className="min-w-0 flex-1 pr-2">
                                            <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Father</p>
                                            <p className="font-bold text-slate-800 dark:text-zinc-200 truncate">{student.father_name || 'Not provided'}</p>
                                        </div>
                                        {student.father_mobile ? (
                                            <a href={`tel:${student.father_mobile}`} className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0">
                                                {student.father_mobile}
                                            </a>
                                        ) : (
                                            <span className="text-[11px] text-slate-400">—</span>
                                        )}
                                    </div>

                                    {/* Mother */}
                                    <div className="p-2 rounded-xl bg-slate-50/60 dark:bg-[#18181b]/50 border border-slate-100 dark:border-[#27272a] flex items-center justify-between text-xs">
                                        <div className="min-w-0 flex-1 pr-2">
                                            <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Mother</p>
                                            <p className="font-bold text-slate-800 dark:text-zinc-200 truncate">{student.mother_name || 'Not provided'}</p>
                                        </div>
                                        {student.mother_mobile ? (
                                            <a href={`tel:${student.mother_mobile}`} className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0">
                                                {student.mother_mobile}
                                            </a>
                                        ) : (
                                            <span className="text-[11px] text-slate-400">—</span>
                                        )}
                                    </div>

                                    {/* Emergency */}
                                    <div className="p-2 rounded-xl bg-slate-50/60 dark:bg-[#18181b]/50 border border-slate-100 dark:border-[#27272a] flex items-center justify-between text-xs">
                                        <div className="min-w-0 flex-1 pr-2">
                                            <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Emergency</p>
                                            <p className="font-bold text-slate-800 dark:text-zinc-200 truncate">{student.emergency_name || 'Not provided'}</p>
                                        </div>
                                        {student.emergency_mobile ? (
                                            <a href={`tel:${student.emergency_mobile}`} className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline shrink-0">
                                                {student.emergency_mobile}
                                            </a>
                                        ) : (
                                            <span className="text-[11px] text-slate-400">—</span>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Bottom Row Action to View Full Details */}
            <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-[#27272a]/60 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500">
                    Primary: <span className="font-mono text-slate-700 dark:text-zinc-300 font-bold">{student.mobile || 'No mobile'}</span>
                </span>
                <button
                    type="button"
                    onClick={() => onOpenDetails(student)}
                    className="text-xs font-bold text-slate-800 dark:text-zinc-200 hover:text-orange-600 dark:hover:text-orange-400 flex items-center gap-1 transition-colors cursor-pointer"
                >
                    <span>Full Profile</span>
                    <ArrowUpRight size={13} />
                </button>
            </div>
        </motion.div>
    );
};

export default function WardenStudents() {
    const {
        loading,
        assignedProperties,
        selectedProperty,
        setSelectedProperty,
        searchQuery,
        setSearchQuery,
        viewMode,
        setViewMode,
        filteredStudents,
    } = useWardenStudents();

    const [selectedStudentForDrawer, setSelectedStudentForDrawer] = useState(null);

    if (loading) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center text-slate-800 dark:text-zinc-100">
                <div className="w-10 h-10 border-4 border-slate-800 dark:border-white border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl animate-in fade-in duration-500 pb-20 mx-auto px-3 sm:px-6 md:px-8 mt-3 sm:mt-6 text-slate-800 dark:text-slate-100">
            {/* Header Section - Mobile Mode (Centered, luxury typography, subtle lines) */}
            <div className="block sm:hidden text-center py-2 px-1 space-y-2">
                <div className="flex items-center justify-center gap-2">
                    <div className="h-[1px] w-6 bg-slate-300 dark:bg-slate-700" />
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                        Tenant Directory
                    </span>
                    <div className="h-[1px] w-6 bg-slate-300 dark:bg-slate-700" />
                </div>

                <h1 className="text-2xl font-[1000] text-slate-900 dark:text-white tracking-tight">
                    Students
                </h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                    Manage and view tenants residing in your properties
                </p>

                {/* Mobile Mini Stat Badges (Solid Flat Tones - Zero Gradients) */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="bg-slate-100 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-center shadow-2xs">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Enrolled Students</p>
                        <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">{filteredStudents.length}</p>
                    </div>
                    <div className="bg-slate-100 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-center shadow-2xs">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Assigned Hostels</p>
                        <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">{assignedProperties.length || 1}</p>
                    </div>
                </div>
            </div>

            {/* Header Section - Desktop / Tablet Mode */}
            <div className="hidden sm:block bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden transition-colors mb-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs uppercase tracking-wider mb-3 border border-slate-200 dark:border-slate-700">
                            <Users size={14} />
                            Tenant Directory
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 dark:text-white tracking-tight leading-none mb-2">
                            Students
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 font-medium max-w-2xl text-sm sm:text-base">
                            Manage and view tenants residing in your properties with complete emergency and guardian contacts.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <div className="bg-slate-50 dark:bg-slate-950 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 min-w-[120px] text-center">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Total Tenants</p>
                            <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">{filteredStudents.length}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search & Filters Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-3 transition-colors mb-6">
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    {/* Search Input */}
                    <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
                        <input
                            type="text"
                            placeholder="Search by student name, ID, room, or mobile..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-slate-800 dark:focus:border-slate-300 transition-colors"
                        />
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
                        {/* Hostel Selector if multiple assigned */}
                        {assignedProperties.length > 1 && (
                            <div className="relative flex-1 sm:w-56 shrink-0">
                                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
                                <select
                                    value={selectedProperty || ''}
                                    onChange={(e) => setSelectedProperty(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-9 pr-8 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-slate-800 dark:focus:border-slate-300 cursor-pointer appearance-none truncate"
                                >
                                    {assignedProperties.map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" size={14} />
                            </div>
                        )}

                        {/* View Mode Toggle: Card vs List (Pill Buttons with Solid Active Fill) */}
                        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
                            <button
                                type="button"
                                onClick={() => setViewMode('card')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                    viewMode === 'card'
                                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                <LayoutGrid size={14} />
                                <span>Card</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                    viewMode === 'list'
                                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                <ListIcon size={14} />
                                <span>List</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Students Content Area */}
            {filteredStudents.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800">
                    <Users size={48} className="text-slate-300 dark:text-slate-700 mx-auto mb-3 opacity-60" />
                    <h3 className="text-lg font-black text-slate-800 dark:text-white">No Students Found</h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto font-medium">
                        {searchQuery ? 'No student records match your search query.' : 'There are no active students in this property.'}
                    </p>
                </div>
            ) : viewMode === 'card' ? (
                /* Grid View: Mobile 1 card, Tablet (md) 2 cards, Desktop (xl) 3 cards */
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                    {filteredStudents.map(student => (
                        <StudentCard 
                            key={student.id} 
                            student={student} 
                            onOpenDetails={(s) => setSelectedStudentForDrawer(s)}
                        />
                    ))}
                </div>
            ) : (
                /* List / Table View: Clean high-density responsive table */
                <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[700px]">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-extrabold uppercase tracking-wider">
                                    <th className="py-4 px-6">Student</th>
                                    <th className="py-4 px-6">Placement</th>
                                    <th className="py-4 px-6">Primary Mobile</th>
                                    <th className="py-4 px-6">Family Info</th>
                                    <th className="py-4 px-6 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs font-semibold">
                                {filteredStudents.map((student) => (
                                    <tr 
                                        key={student.id} 
                                        onClick={() => setSelectedStudentForDrawer(student)}
                                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                                    >
                                        <td className="py-4 px-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-black text-sm flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0">
                                                    {(student.name || 'S').charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                                                        {student.name}
                                                    </div>
                                                    <div className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {student.av_id}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="font-bold text-slate-900 dark:text-white">
                                                Room {student.room_no || 'N/A'}
                                            </div>
                                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {student.floor || 'Standard floor'}
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            {student.mobile ? (
                                                <a
                                                    href={`tel:${student.mobile}`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="font-mono font-bold text-slate-800 dark:text-zinc-200 hover:text-orange-600 dark:hover:text-orange-400 flex items-center gap-1.5"
                                                >
                                                    <Phone size={12} className="text-emerald-600" />
                                                    <span>{student.mobile}</span>
                                                </a>
                                            ) : (
                                                <span className="text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="text-slate-800 dark:text-zinc-200 font-bold truncate max-w-[180px]">
                                                {student.father_name ? `${student.father_name} (Father)` : 'No Guardian Listed'}
                                            </div>
                                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {student.father_mobile || '—'}
                                            </div>
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedStudentForDrawer(student);
                                                }}
                                                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-900 hover:text-white dark:hover:bg-white dark:hover:text-slate-900 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                                            >
                                                <span>Profile</span>
                                                <ArrowUpRight size={13} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Student Full Detail Drawer / Modal (Slide from bottom on mobile, slide from right on desktop/tablet) */}
            <AnimatePresence>
                {selectedStudentForDrawer && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end p-0 bg-black/60 backdrop-blur-xs">
                        <motion.div
                            initial={{ opacity: 0, x: 100 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 100 }}
                            transition={{ duration: 0.25, ease: 'easeOut' }}
                            className="bg-white dark:bg-slate-900 w-full sm:max-w-md h-full sm:h-screen border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-y-auto flex flex-col justify-between"
                        >
                            <div>
                                {/* Drawer Header */}
                                <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 sticky top-0 z-10">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-lg flex items-center justify-center shrink-0 shadow-sm">
                                            {(selectedStudentForDrawer.name || 'S').charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                                                {selectedStudentForDrawer.name}
                                            </h3>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <span className="font-mono font-bold text-xs bg-slate-200 dark:bg-slate-800 px-1.5 py-0.2 rounded text-slate-700 dark:text-slate-300">
                                                    {selectedStudentForDrawer.av_id}
                                                </span>
                                                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                                    • Active Tenant
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedStudentForDrawer(null)}
                                        className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>

                                {/* Drawer Body Content */}
                                <div className="p-5 sm:p-6 space-y-5 text-xs">
                                    {/* Action Buttons Row */}
                                    <div className="grid grid-cols-2 gap-2.5">
                                        {selectedStudentForDrawer.mobile && (
                                            <a
                                                href={`tel:${selectedStudentForDrawer.mobile}`}
                                                className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors shadow-2xs cursor-pointer"
                                            >
                                                <Phone size={14} className="fill-current" />
                                                <span>Call Student</span>
                                            </a>
                                        )}
                                        {selectedStudentForDrawer.mobile && (
                                            <a
                                                href={`https://wa.me/${selectedStudentForDrawer.mobile.replace(/\D/g, '')}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors shadow-2xs cursor-pointer"
                                            >
                                                <MessageSquare size={14} />
                                                <span>WhatsApp</span>
                                            </a>
                                        )}
                                    </div>

                                    {/* Placement Card */}
                                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                            Placement & Room Allocation
                                        </span>
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500 dark:text-slate-400 font-semibold">Assigned Room</span>
                                            <span className="font-extrabold text-slate-900 dark:text-white">
                                                Room {selectedStudentForDrawer.room_no || 'N/A'}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800/60 pt-2">
                                            <span className="text-slate-500 dark:text-slate-400 font-semibold">Floor Level</span>
                                            <span className="font-bold text-slate-900 dark:text-white">
                                                {selectedStudentForDrawer.floor || 'Standard Floor'}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800/60 pt-2">
                                            <span className="text-slate-500 dark:text-slate-400 font-semibold">Joined Property</span>
                                            <span className="font-bold text-slate-900 dark:text-white">
                                                {selectedStudentForDrawer.join_date || 'Enrolled'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Primary Student Contact */}
                                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                            Personal Phone Contact
                                        </span>
                                        <div className="flex items-center justify-between">
                                            <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                                                {selectedStudentForDrawer.mobile || 'No contact on file'}
                                            </span>
                                            {selectedStudentForDrawer.mobile && (
                                                <a href={`tel:${selectedStudentForDrawer.mobile}`} className="text-emerald-600 font-bold hover:underline">
                                                    Call Now
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* Parents & Guardians Section */}
                                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                                            Parents & Guardians
                                        </span>

                                        {/* Father */}
                                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                                            <div>
                                                <p className="text-[9px] font-extrabold uppercase text-slate-400">Father</p>
                                                <p className="font-bold text-slate-900 dark:text-white text-xs">{selectedStudentForDrawer.father_name || 'Not provided'}</p>
                                                <p className="font-mono text-[11px] text-slate-500 mt-0.5">{selectedStudentForDrawer.father_mobile || '—'}</p>
                                            </div>
                                            {selectedStudentForDrawer.father_mobile && (
                                                <a 
                                                    href={`tel:${selectedStudentForDrawer.father_mobile}`}
                                                    className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center border border-emerald-200 dark:border-emerald-900"
                                                >
                                                    <Phone size={13} className="fill-current" />
                                                </a>
                                            )}
                                        </div>

                                        {/* Mother */}
                                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                                            <div>
                                                <p className="text-[9px] font-extrabold uppercase text-slate-400">Mother</p>
                                                <p className="font-bold text-slate-900 dark:text-white text-xs">{selectedStudentForDrawer.mother_name || 'Not provided'}</p>
                                                <p className="font-mono text-[11px] text-slate-500 mt-0.5">{selectedStudentForDrawer.mother_mobile || '—'}</p>
                                            </div>
                                            {selectedStudentForDrawer.mother_mobile && (
                                                <a 
                                                    href={`tel:${selectedStudentForDrawer.mother_mobile}`}
                                                    className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center border border-emerald-200 dark:border-emerald-900"
                                                >
                                                    <Phone size={13} className="fill-current" />
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* Emergency Contact */}
                                    <div className="bg-rose-50/50 dark:bg-rose-950/20 p-4 rounded-2xl border border-rose-200 dark:border-rose-900/40 space-y-2">
                                        <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-black text-[10px] uppercase tracking-wider">
                                            <HeartPulse size={14} />
                                            <span>Emergency Contact</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="font-bold text-slate-900 dark:text-white text-xs">{selectedStudentForDrawer.emergency_name || 'No contact named'}</p>
                                                <p className="font-mono text-[11px] text-rose-600 dark:text-rose-400 font-bold mt-0.5">{selectedStudentForDrawer.emergency_mobile || '—'}</p>
                                            </div>
                                            {selectedStudentForDrawer.emergency_mobile && (
                                                <a 
                                                    href={`tel:${selectedStudentForDrawer.emergency_mobile}`}
                                                    className="py-1.5 px-3 rounded-lg bg-rose-600 text-white font-bold text-xs flex items-center gap-1 shadow-2xs"
                                                >
                                                    <Phone size={12} className="fill-current" />
                                                    <span>Call</span>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Drawer Footer */}
                            <div className="p-4 sm:p-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky bottom-0">
                                <button
                                    type="button"
                                    onClick={() => setSelectedStudentForDrawer(null)}
                                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                                >
                                    Close Profile
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
