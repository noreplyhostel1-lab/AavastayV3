import React from 'react';
import { Search, MapPin, Phone, Building2, AlertTriangle, LayoutGrid, List as ListIcon, CheckCircle2, ChevronDown, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useWardenOverdueRecords } from '../hooks/useWardenOverdueRecords';
import { buildWhatsAppReminderUrl } from '../constants/wardenOverdueConstants';

export default function WardenOverdueRecords() {
    const {
        loading,
        assignedProperties,
        selectedProperty,
        setSelectedProperty,
        searchQuery,
        setSearchQuery,
        viewMode,
        setViewMode,
        filteredRecords,
        totalDueValue,
    } = useWardenOverdueRecords();

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] flex items-center justify-center pb-24 md:pb-12 text-slate-800 dark:text-zinc-100">
                <Loader2 className="w-8 h-8 animate-spin text-orange-500 dark:text-orange-400" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] pb-24 md:pb-12 text-slate-800 dark:text-zinc-100 transition-colors duration-200">
            {/* Minimal & Modern Header */}
            <div className="relative bg-white dark:bg-[#121215] border-b border-slate-200 dark:border-[#27272a] w-full mb-6 overflow-hidden shadow-sm">
                <div className="absolute top-0 right-0 w-[400px] h-64 bg-gradient-to-br from-red-400/10 dark:from-red-500/5 to-transparent rounded-bl-[150px] pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 pt-8 pb-8 relative z-10">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h1 className="text-3xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight leading-none">
                                    Overdue Dues
                                </h1>
                                <span className="bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                                    <AlertTriangle size={14} /> Action Required
                                </span>
                            </div>
                            <p className="text-slate-500 dark:text-zinc-400 font-medium">Follow up with tenants who have pending rent clearances directly delegated by management.</p>
                        </div>

                        {/* Summary Block */}
                        <div className="bg-slate-900 dark:bg-[#18181b] p-4 rounded-2xl flex items-center gap-6 shadow-md border border-slate-700 dark:border-[#27272a] w-full md:w-auto">
                            <div>
                                <p className="text-slate-400 dark:text-zinc-400 text-[10px] font-bold uppercase tracking-widest mb-1">Target Deficit</p>
                                <p className="text-xl font-black text-white dark:text-zinc-100">₹{totalDueValue.toLocaleString()}</p>
                            </div>
                            <div className="w-px h-10 bg-slate-700/50 dark:bg-zinc-800"></div>
                            <div>
                                <p className="text-slate-400 dark:text-zinc-400 text-[10px] font-bold uppercase tracking-widest mb-1">Pending Students</p>
                                <p className="text-xl font-black text-red-400 dark:text-red-400">{filteredRecords.length}</p>
                            </div>
                        </div>
                    </div>

                    {/* Filters Row */}
                    <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                        {/* Conditional Hostel Filter */}
                        {assignedProperties.length > 1 && (
                            <div className="relative lg:w-64 w-full shrink-0">
                                <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={18} />
                                <select
                                    value={selectedProperty || ''}
                                    onChange={(e) => setSelectedProperty(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3 pl-10 pr-10 text-slate-800 dark:text-zinc-100 font-bold focus:outline-none focus:ring-4 focus:ring-red-500/10 focus:border-red-500 appearance-none shadow-sm cursor-pointer truncate"
                                >
                                    <option value="all" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">All Properties</option>
                                    {assignedProperties.map(p => (
                                        <option key={p.id} value={p.name} className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">{p.name}</option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" size={18} />
                            </div>
                        )}

                        {/* Global Search Bar */}
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={20} />
                            <input
                                type="text"
                                placeholder="Search student name, ID, or phone..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl py-3 pl-12 pr-4 text-slate-800 dark:text-zinc-100 font-medium focus:outline-none focus:ring-4 focus:ring-red-500/10 focus:border-red-500 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                            />
                        </div>

                        {/* View Toggles */}
                        <div className="flex items-center self-end sm:self-auto shrink-0 bg-slate-100 dark:bg-[#18181b] p-1.5 rounded-2xl w-fit border border-slate-200 dark:border-[#27272a]">
                            <button
                                onClick={() => setViewMode('card')}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-300 font-bold text-sm cursor-pointer ${viewMode === 'card' ? 'bg-white dark:bg-[#27272a] text-red-600 dark:text-red-400 shadow-sm border border-slate-200/50 dark:border-zinc-700' : 'text-slate-400 dark:text-zinc-400 hover:text-slate-600 dark:hover:text-zinc-200'}`}
                            >
                                <LayoutGrid size={16} />
                                <span className="hidden sm:inline">Card</span>
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-300 font-bold text-sm cursor-pointer ${viewMode === 'list' ? 'bg-white dark:bg-[#27272a] text-red-600 dark:text-red-400 shadow-sm border border-slate-200/50 dark:border-zinc-700' : 'text-slate-400 dark:text-zinc-400 hover:text-slate-600 dark:hover:text-zinc-200'}`}
                            >
                                <ListIcon size={16} />
                                <span className="hidden sm:inline">List</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* List Body */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 mt-4 relative z-10">
                {filteredRecords.length > 0 ? (
                    <>
                        {viewMode === 'card' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                                {filteredRecords.map(record => (
                                    <div key={record.stay_id} className="bg-white dark:bg-[#121215] rounded-[1.5rem] border-2 border-slate-100 dark:border-[#27272a] p-5 shadow-sm hover:border-red-200 dark:hover:border-red-900/50 transition-all group flex flex-col relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-red-50 dark:from-red-950/20 to-transparent rounded-bl-full pointer-events-none opacity-50"></div>

                                        <div className="flex justify-between items-start mb-4 relative z-10">
                                            <div>
                                                <h3 className="text-lg font-black text-slate-800 dark:text-zinc-100 line-clamp-1 group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">{record.name}</h3>
                                                <p className="text-sm font-bold text-slate-400 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                                                    <MapPin size={14} /> {record.hostel} • Room {record.roomNumber}
                                                </p>
                                            </div>
                                            <span className="bg-slate-100 dark:bg-[#18181b] text-slate-600 dark:text-zinc-400 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest shrink-0 border dark:border-[#27272a]">
                                                {record.student_id}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 mb-5 relative z-10">
                                            <div className="bg-slate-50 dark:bg-[#18181b] p-3 rounded-2xl border border-slate-100 dark:border-[#27272a]">
                                                <p className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-1 flex items-center gap-1"><Phone size={10} /> Contact</p>
                                                <a href={`tel:${record.mobile}`} className="text-sm font-bold text-slate-700 dark:text-zinc-200 hover:text-red-600 dark:hover:text-red-400 transition-colors">
                                                    {record.mobile}
                                                </a>
                                            </div>
                                            <div className="bg-red-50 dark:bg-red-950/30 p-3 rounded-2xl border border-red-100 dark:border-red-900/50">
                                                <p className="text-[9px] font-bold text-red-400 uppercase tracking-widest mb-1 flex items-center gap-1"><AlertTriangle size={10} /> Pending</p>
                                                <p className="text-base font-black text-red-700 dark:text-red-400">₹{record.totalDue.toLocaleString()}</p>
                                            </div>
                                        </div>

                                        <div className="mt-auto relative z-10">
                                            <a
                                                href={buildWhatsAppReminderUrl(record.name, record.hostel, record.roomNumber, record.totalDue, record.mobile)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-zinc-800 text-white font-bold py-3 rounded-xl hover:bg-emerald-600 dark:hover:bg-emerald-600 transition-colors text-sm shadow-sm"
                                            >
                                                <Phone size={16} /> Send Reminder
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-[#121215] rounded-[2rem] border-2 border-slate-100 dark:border-[#27272a] shadow-sm overflow-hidden">
                                <div className="overflow-x-auto custom-scrollbar">
                                    <table className="w-full text-left min-w-[800px]">
                                        <thead className="bg-slate-50 dark:bg-[#18181b] border-b-2 border-slate-100 dark:border-[#27272a]">
                                            <tr>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-widest">Student</th>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-widest">Property</th>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-widest">Contact</th>
                                                <th className="px-6 py-4 text-xs font-bold text-red-400 uppercase tracking-widest">Total Due</th>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-widest text-center">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-[#27272a]">
                                            {filteredRecords.map(record => (
                                                <tr key={record.stay_id} className="hover:bg-red-50/30 dark:hover:bg-red-950/10 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">{record.name}</span>
                                                            <span className="text-xs font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider">{record.student_id}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-bold text-slate-700 dark:text-zinc-200">{record.hostel}</span>
                                                            <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">Room {record.roomNumber}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 font-bold text-slate-700 dark:text-zinc-200">{record.mobile}</td>
                                                    <td className="px-6 py-4 font-black text-red-600 dark:text-red-400">₹{record.totalDue.toLocaleString()}</td>
                                                    <td className="px-6 py-4 text-center">
                                                        <a
                                                            href={buildWhatsAppReminderUrl(record.name, record.hostel, record.roomNumber, record.totalDue, record.mobile)}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center justify-center bg-slate-100 dark:bg-[#18181b] text-slate-700 dark:text-zinc-200 hover:bg-emerald-600 dark:hover:bg-emerald-600 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm border dark:border-[#27272a]"
                                                        >
                                                            Notify
                                                        </a>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white dark:bg-[#121215] rounded-[2rem] border-2 border-slate-100 dark:border-[#27272a] p-12 sm:p-20 flex flex-col items-center justify-center text-center shadow-sm"
                    >
                        <div className="w-24 h-24 bg-emerald-50 dark:bg-emerald-950/30 rounded-full flex items-center justify-center mb-6 border-4 border-emerald-100 dark:border-emerald-900/50">
                            <CheckCircle2 size={40} className="text-emerald-500 dark:text-emerald-400" />
                        </div>
                        <h2 className="text-2xl font-[1000] text-slate-800 dark:text-zinc-100 tracking-tight mb-2">No Overdue Records!</h2>
                        <p className="text-slate-500 dark:text-zinc-400 font-medium max-w-sm mx-auto">
                            Awesome job! Either the admin hasn't delegated any reports to you, or all delegated students have successfully cleared their dues.
                        </p>
                    </motion.div>
                )}
            </div>
        </div>
    );
}
