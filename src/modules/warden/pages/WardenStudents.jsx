import React, { useState, useEffect } from 'react';
import { Search, ChevronDown, Phone, Calendar, Users, HeartPulse, User, LayoutGrid, List as ListIcon, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';

const StudentCard = ({ student }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div className="bg-white rounded-[1.5rem] border-2 border-slate-100/60 p-3.5 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300 relative group overflow-hidden">
            {/* Top compact view */}
            <div
                className="flex items-center gap-3 sm:gap-4 cursor-pointer"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                {/* Avatar */}
                <div className="w-10 h-10 sm:w-14 sm:h-14 shrink-0 rounded-xl sm:rounded-2xl bg-orange-50 border-2 border-orange-100 flex items-center justify-center text-orange-600 font-black text-lg sm:text-xl uppercase tracking-wider relative overflow-hidden">
                    {student.name.charAt(0)}
                    <div className="absolute inset-x-0 bottom-0 h-3 sm:h-4 bg-orange-100/50"></div>
                </div>

                {/* Main Info */}
                <div className="flex-1 min-w-0">
                    <h3 className="font-[900] text-slate-800 text-base sm:text-lg truncate pr-2 sm:pr-8">{student.name}</h3>
                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-0.5 sm:mt-1">
                        <span className="bg-orange-100 text-orange-700 border border-orange-200/50 px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-black uppercase tracking-wider">
                            {student.av_id}
                        </span>
                        <span className="bg-blue-50 text-blue-600 border border-blue-100/50 px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold tracking-wide">
                            {student.room_no} • {student.floor}
                        </span>
                    </div>
                </div>

                {/* Expand Toggle & Quick Action */}
                <div className="flex flex-col items-center gap-1.5 sm:gap-2">
                    <a
                        href={`tel:${student.mobile}`}
                        onClick={(e) => e.stopPropagation()}
                        className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100 transition-colors shadow-sm"
                    >
                        <Phone size={14} className="fill-current sm:w-[18px] sm:h-[18px]" />
                    </a>
                    <button className="text-slate-400 hover:text-slate-600 transition-colors">
                        <motion.div
                            animate={{ rotate: isExpanded ? 180 : 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            <ChevronDown size={18} className="sm:w-[20px] sm:h-[20px]" />
                        </motion.div>
                    </button>
                </div>
            </div>

            {/* Expanded Detailed View */}
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                    >
                        <div className="pt-3 sm:pt-4 mt-3 sm:mt-4 border-t-2 border-slate-50 grid grid-cols-2 gap-2 sm:gap-4">

                            {/* Joining & Self Mobile */}
                            <div className="space-y-2 sm:space-y-3 p-2 sm:p-3 bg-slate-50/50 rounded-xl sm:rounded-2xl border border-slate-100">
                                <DetailItem icon={Calendar} label="Joined" value={student.join_date} />
                                <DetailItem icon={Phone} label="Mobile" value={student.mobile} phone />
                            </div>

                            {/* Parents */}
                            <div className="space-y-2 sm:space-y-3 p-2 sm:p-3 bg-slate-50/50 rounded-xl sm:rounded-2xl border border-slate-100">
                                <DetailItem icon={Users} label="Father Name" value={student.father_name} />
                                <DetailItem icon={Phone} label="Father No" value={student.father_mobile} phone />
                            </div>

                            <div className="space-y-2 sm:space-y-3 p-2 sm:p-3 bg-slate-50/50 rounded-xl sm:rounded-2xl border border-slate-100">
                                <DetailItem icon={User} label="Mother Name" value={student.mother_name} />
                                <DetailItem icon={Phone} label="Mother No" value={student.mother_mobile} phone />
                            </div>

                            {/* Emergency */}
                            <div className="space-y-2 sm:space-y-3 p-2 sm:p-3 bg-slate-50/50 rounded-xl sm:rounded-2xl border border-slate-100">
                                <DetailItem icon={HeartPulse} label="Emergency Name" value={student.emergency_name} />
                                <DetailItem icon={Phone} label="Emergency No" value={student.emergency_mobile} phone />
                            </div>

                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

// Sub-component for individual expand detail rows
const DetailItem = ({ icon: Icon, label, value, phone }) => (
    <div className="flex items-center gap-2 sm:gap-3">
        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 shadow-sm">
            <Icon size={12} className="sm:w-[14px] sm:h-[14px]" />
        </div>
        <div className="flex-1 min-w-0">
            <div className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</div>
            {phone ? (
                <a href={`tel:${value}`} className="text-[11px] sm:text-sm font-bold text-slate-800 hover:text-orange-600 transition-colors w-min break-all">
                    {value}
                </a>
            ) : (
                <div className="text-[11px] sm:text-sm font-bold text-slate-800 truncate">{value || '–'}</div>
            )}
        </div>
    </div>
);

export default function WardenStudents() {
    const { wardenData } = useWardenAuth();
    const assignedHostelIds = wardenData?.hostels?.map(h => h.id).sort().join(',') || '';

    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('card');
    const [loading, setLoading] = useState(true);
    const [studentsData, setStudentsData] = useState([]);
    const [assignedProperties, setAssignedProperties] = useState([]);
    const [selectedProperty, setSelectedProperty] = useState('');

    useEffect(() => {
        fetchDynamicStudents();

        // 1. Subscribe to Tenant Stays Realtime (Instantly updates when admin adds/removes students)
        const channel = supabase
            .channel('realtime_warden_students_stays')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'tenant_stays' },
                () => {
                    // Refetch whenever there's a change to the stays table globally
                    fetchDynamicStudents(false);
                }
            )
            .subscribe();

        // Mobile focus and visibility tab wakeup listener
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') fetchDynamicStudents(false);
        };
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('focus', () => fetchDynamicStudents(false));

        return () => {
            supabase.removeChannel(channel);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('focus', () => fetchDynamicStudents(false));
        };
    }, [assignedHostelIds]); // 2. React to Warden Dynamic Allocations securely without infinite renders

    const fetchDynamicStudents = async (showLoader = true) => {
        try {
            if (showLoader) setLoading(true);
            const { data, error } = await supabase.rpc('rpc_warden_get_active_students');

            if (error) throw error;

            if (data?.success) {
                setAssignedProperties(data.properties || []);
                setStudentsData(data.students || []);

                // Safely update selectedProperty:
                // If the previously selected property was suddenly revoked by an Admin, fallback to an allowed one.
                setSelectedProperty(prev => {
                    if (data.properties?.length > 0) {
                        const stillAssigned = data.properties.find(p => p.id === prev);
                        return stillAssigned ? prev : data.properties[0].id;
                    }
                    return ''; // No properties assigned
                });
            } else {
                console.error("API error: ", data?.error);
            }
        } catch (error) {
            console.error('Error fetching students:', error.message);
        } finally {
            setLoading(false);
        }
    };

    const filteredStudents = studentsData.filter(s =>
        (s.hostel_id === selectedProperty) &&
        (s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.av_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.mobile?.includes(searchQuery))
    );

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center pb-24 md:pb-12 text-slate-800">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-orange-500/20 border-t-orange-500 rounded-full animate-spin"></div>
                    <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Loading Records...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] pb-24 md:pb-12 text-slate-800">
            {/* Minimal & Modern Header Header */}
            <div className="relative bg-white border-b border-slate-200 w-full mb-6 overflow-hidden shadow-sm">
                <div className="absolute top-0 right-0 w-[400px] h-64 bg-gradient-to-br from-orange-400/10 to-transparent rounded-bl-[150px] pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 pt-8 pb-8 relative z-10">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight leading-none mb-2">
                                Students
                            </h1>
                            <p className="text-slate-500 font-medium">Manage and view tenants residing in your properties.</p>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                            {/* Conditional Hostel Filter */}
                            {assignedProperties.length > 1 && (
                                <div className="relative lg:w-64 w-full shrink-0">
                                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500" size={18} />
                                    <select
                                        value={selectedProperty || ''}
                                        onChange={(e) => setSelectedProperty(e.target.value)}
                                        className="w-full bg-white border-2 border-slate-200 rounded-2xl py-3 pl-10 pr-10 text-slate-800 font-bold focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 appearance-none shadow-sm cursor-pointer truncate"
                                    >
                                        {assignedProperties.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                </div>
                            )}

                            {/* Global Search Bar */}
                            <div className="relative flex-1 min-w-[200px]">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <input
                                    type="text"
                                    placeholder="Search by name, ID, or mobile..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-slate-100 border-2 border-slate-200 rounded-2xl py-3 pl-12 pr-4 text-slate-800 font-medium focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all placeholder:text-slate-400 shadow-inner"
                                />
                            </div>

                            {/* View Toggles */}
                            <div className="flex items-center self-end sm:self-auto shrink-0 bg-slate-100 p-1.5 rounded-2xl w-fit border border-slate-200 shadow-inner">
                                <button
                                    onClick={() => setViewMode('card')}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-300 font-bold text-sm ${viewMode === 'card' ? 'bg-white text-orange-600 shadow-sm border border-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    <LayoutGrid size={16} />
                                    <span className="hidden sm:inline">Card</span>
                                </button>
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-300 font-bold text-sm ${viewMode === 'list' ? 'bg-white text-orange-600 shadow-sm border border-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    <ListIcon size={16} />
                                    <span className="hidden sm:inline">List</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* List Body */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 mt-4 relative z-10">
                {filteredStudents.length > 0 ? (
                    <>
                        {viewMode === 'card' ? (
                            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                                {filteredStudents.map(student => (
                                    <StudentCard key={student.id} student={student} />
                                ))}
                            </div>
                        ) : (
                            <div className="bg-white rounded-[2rem] border-2 border-slate-100 shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse min-w-[800px]">
                                        <thead>
                                            <tr className="bg-slate-50 border-b-2 border-slate-100 text-slate-500 text-[11px] uppercase tracking-widest">
                                                <th className="py-4 px-6 font-black">Student Details</th>
                                                <th className="py-4 px-6 font-black">Placement</th>
                                                <th className="py-4 px-6 font-black">Contact</th>
                                                <th className="py-4 px-6 font-black">Guardian Info</th>
                                                <th className="py-4 px-6 font-black text-center">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredStudents.map((student) => (
                                                <tr key={student.id} className="border-b last:border-b-0 border-slate-100 hover:bg-orange-50/30 transition-colors">
                                                    <td className="py-4 px-6">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 shrink-0 rounded-xl bg-orange-50 text-orange-600 font-black text-lg uppercase flex items-center justify-center border-2 border-orange-100">
                                                                {student.name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <div className="font-bold text-slate-900">{student.name}</div>
                                                                <div className="text-[10px] font-black tracking-wider text-orange-600 bg-orange-50 border border-orange-200/50 px-2 py-0.5 rounded-md inline-block mt-0.5">
                                                                    {student.av_id}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <div className="font-bold text-slate-800">{student.room_no}</div>
                                                        <div className="text-[11px] font-bold text-slate-400 mt-0.5">{student.floor}</div>
                                                        <div className="text-[10px] font-bold text-emerald-600 mt-1">Joined: {student.join_date}</div>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <div className="font-bold text-slate-700 flex items-center gap-1.5 min-w-[120px]">
                                                            <Phone size={12} className="text-slate-400" />
                                                            <a href={`tel:${student.mobile}`} className="hover:text-orange-600">{student.mobile}</a>
                                                        </div>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <div className="text-xs font-bold text-slate-700 truncate">{student.father_name} (F)</div>
                                                        <div className="text-[11px] font-bold text-slate-500 mt-0.5 mb-1">{student.father_mobile}</div>
                                                    </td>
                                                    <td className="py-4 px-6 text-center">
                                                        <a
                                                            href={`tel:${student.mobile}`}
                                                            className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition-colors shadow-sm mx-auto"
                                                        >
                                                            <Phone size={18} className="fill-current" />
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
                    <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-[2rem] border-2 border-slate-100 border-dashed">
                        <Users size={64} className="text-slate-200 mb-4" />
                        <h3 className="text-xl font-bold text-slate-700">No Students Found</h3>
                        <p className="text-slate-400 mt-2">Try adjusting your search criteria.</p>
                    </div>
                )}

                {filteredStudents.length > 0 && (
                    <div className="text-center mt-8">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-200/50 px-4 py-2 rounded-full">
                            All students loaded
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
