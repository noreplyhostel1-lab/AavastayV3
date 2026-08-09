import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader2, Wind, Snowflake, MapPin, Building2, Grid2X2 } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useHostelDetails } from '../hooks/useHostelDetails';
import RenewSubscriptionModal from '../../../components/RenewSubscriptionModal';

export default function HostelDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { userName, hostels, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        hostel,
        loading,
        isFetching,
        subscriptionExpired,
        handleHostelChange,
        stats,
        visibleFloors,
        totalFloorsCount,
        hasMoreFloors,
        observerTargetRef
    } = useHostelDetails(id, hostels);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-50 min-h-screen">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
            </div>
        );
    }

    const { totalCapacity, totalPrebooked, totalOccupied, totalAvailable } = stats;

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            <AdminSidebar
                onLogout={logout}
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
            />

            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                <AdminNavbar
                    userName={userName}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 pb-20 w-full">
                    <div className="relative bg-white border-b border-slate-200 w-full mb-10 overflow-hidden">
                        <div className="absolute top-0 right-0 w-[211px] h-64 bg-gradient-to-br from-orange-400/20 to-transparent rounded-bl-[100px] pointer-events-none" />

                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4 relative z-10">
                                <div className="space-y-4">
                                    <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight leading-none mb-1">
                                        Hostel Details Page
                                    </h1>
                                </div>

                                <div className="relative group w-full sm:w-auto min-w-[250px]">
                                    <div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors pointer-events-none z-10">
                                        <Building2 size={16} />
                                    </div>
                                    <select
                                        value={id || ''}
                                        onChange={handleHostelChange}
                                        disabled={isFetching}
                                        className={`w-full pl-14 pr-10 py-2.5 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all font-bold shadow-sm appearance-none ${isFetching ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                                        style={{ border: '2px solid #e2e8f0' }}
                                    >
                                        <option value="" disabled>Select a hostel to view...</option>
                                        {hostels.map(h => (
                                            <option key={h.id} value={h.id}>{h.name}</option>
                                        ))}
                                    </select>
                                    <div className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center pointer-events-none text-slate-500">
                                        {isFetching ? (
                                            <Loader2 size={16} className="animate-spin text-orange-500" />
                                        ) : (
                                            <i className="fas fa-chevron-down text-xs"></i>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {!hostel ? (
                                <div className="py-12 flex flex-col items-center justify-center text-slate-400 relative z-10">
                                    <Building2 className="w-20 h-20 text-slate-200 mb-4" />
                                    <h2 className="text-2xl font-bold text-slate-800">Select a Hostel</h2>
                                    <p className="mt-2 font-medium">Please use the dropdown menu above to select a hostel and view its details.</p>
                                </div>
                            ) : (
                                <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 relative z-10">
                                    <div className="flex-1 min-w-0">
                                        <h1 className="text-3xl sm:text-4xl xl:text-5xl font-[1000] text-slate-900 tracking-tight leading-snug mb-3 break-words">
                                            {hostel.name}
                                        </h1>
                                        <p className="text-slate-500 font-medium flex items-center text-sm sm:text-base">
                                            <MapPin className="w-5 h-5 text-orange-500 mr-2 flex-shrink-0" />
                                            <span>{hostel.address}</span>
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 gap-3 bg-slate-50 border border-slate-100 p-3 rounded-[2rem] shadow-sm w-full xl:w-auto shrink-0">
                                        <div className="text-center py-3 px-3 sm:px-4 bg-white rounded-2xl shadow-sm border border-slate-100/50">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Beds</p>
                                            <p className="text-2xl font-extrabold text-slate-900">{totalCapacity}</p>
                                        </div>
                                        <div className="text-center py-3 px-3 sm:px-4 bg-white rounded-2xl shadow-sm border border-slate-100/50">
                                            <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1">Prebooked</p>
                                            <p className="text-2xl font-extrabold text-blue-500">{totalPrebooked}</p>
                                        </div>
                                        <div className="text-center py-3 px-3 sm:px-4 bg-white rounded-2xl shadow-sm border border-slate-100/50">
                                            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Occupied</p>
                                            <p className="text-2xl font-extrabold text-emerald-500">{totalOccupied}</p>
                                        </div>
                                        <div className="text-center py-3 px-3 sm:px-4 bg-white rounded-2xl shadow-sm border border-slate-100/50 relative overflow-hidden">
                                            <div className="absolute top-0 right-0 w-12 h-12 bg-green-50 rounded-bl-full -z-0"></div>
                                            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1 relative z-10">Available</p>
                                            <p className="text-2xl font-extrabold text-emerald-500 relative z-10">{totalAvailable}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {hostel && (
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                        <Grid2X2 className="text-orange-500 w-7 h-7" />
                                        Floor Planning & Capacity
                                    </h2>
                                    <p className="text-slate-500 font-medium mt-1">Detailed visualization of room distribution</p>
                                </div>
                                <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 bg-white/90 backdrop-blur-md px-4 py-3 sm:px-4 sm:py-2.5 rounded-2xl sm:rounded-full border border-orange-200 shadow-[0_0_15px_rgba(249,115,22,0.15)] text-[11px] sm:text-xs font-bold text-slate-600 relative overflow-hidden group transition-all">
                                    <div className="absolute inset-0 bg-gradient-to-r from-orange-400/0 via-orange-400/5 to-orange-400/0 animate-[pulse_3s_ease-in-out_infinite] pointer-events-none" />

                                    <div className="flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 pb-2 sm:pb-0 border-b sm:border-b-0 sm:border-r border-orange-100 sm:border-slate-200 sm:pr-2 relative z-10">
                                        <span className="relative flex h-2.5 w-2.5">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500"></span>
                                        </span>
                                        <span className="text-orange-600 font-extrabold uppercase tracking-widest text-[10px]">Guide</span>
                                    </div>

                                    <div className="grid grid-cols-3 sm:flex items-center justify-between sm:justify-center gap-2 sm:gap-4 w-full sm:w-auto relative z-10">
                                        <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2">
                                            <div className="w-3 h-3 sm:w-2.5 sm:h-2.5 shrink-0 rounded-full bg-slate-200" />
                                            <span className="truncate text-center">Empty</span>
                                        </div>
                                        <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 sm:border-l border-slate-100 sm:pl-2">
                                            <div className="w-3 h-3 sm:w-2.5 sm:h-2.5 shrink-0 rounded-full bg-blue-500 shadow-sm shadow-blue-500/30" />
                                            <span className="truncate text-center">Pre-booked</span>
                                        </div>
                                        <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 sm:border-l border-slate-100 sm:pl-2">
                                            <div className="w-3 h-3 sm:w-2.5 sm:h-2.5 shrink-0 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/30" />
                                            <span className="truncate text-center">Occupied</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {totalFloorsCount === 0 ? (
                                <div className="bg-white border border-slate-200 rounded-[2rem] p-16 text-center shadow-sm">
                                    <Grid2X2 className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                                    <h3 className="text-xl font-bold text-slate-900 mb-2">No infrastructure defined</h3>
                                    <p className="text-slate-500">Go back to the admin dashboard to configure floors and rooms.</p>
                                </div>
                            ) : (
                                <div className="space-y-12">
                                    {visibleFloors?.map((floor) => (
                                        <div key={floor.id} className="relative">
                                            <div className="sticky top-0 z-10 bg-slate-50/90 backdrop-blur-md pb-4 pt-2 -mx-2 px-2 flex items-center justify-between border-b-2 border-slate-200/60 mb-6">
                                                <h3 className="text-xl md:text-2xl font-extrabold text-slate-800 flex items-center gap-2">
                                                    <div className="w-2 h-8 rounded-full bg-orange-500"></div>
                                                    {floor.name}
                                                </h3>
                                                <span className="bg-white border border-slate-200 px-3 py-1 rounded-full text-xs font-bold text-slate-500 shadow-sm">
                                                    {floor.rooms?.length || 0} Rooms
                                                </span>
                                            </div>

                                            {(!floor.rooms || floor.rooms.length === 0) ? (
                                                <div className="py-8 text-center text-slate-400 font-medium border-2 border-dashed border-slate-200 rounded-3xl mx-4">
                                                    No rooms configured on this floor yet.
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                                    {floor.rooms.map((room) => (
                                                        <div
                                                            key={room.id}
                                                            className={`rounded-3xl border p-6 shadow-sm transition-all duration-300 group ${room.available_seats === 0 ? 'bg-red-50/70 border-red-200 hover:border-red-300 hover:shadow-xl hover:shadow-red-500/10' : 'bg-white border-slate-200 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-500/10'}`}
                                                        >
                                                            <div className="flex justify-between items-start mb-6">
                                                                <div>
                                                                    <p className={`text-[10px] font-black tracking-widest uppercase mb-1 ${room.available_seats === 0 ? 'text-red-400' : 'text-slate-400'}`}>Room</p>
                                                                    <h4 className={`text-3xl font-black tracking-tighter leading-none transition-colors ${room.available_seats === 0 ? 'text-red-900 group-hover:text-red-700' : 'text-slate-800 group-hover:text-orange-600'}`}>
                                                                        {room.room_number}
                                                                    </h4>
                                                                </div>

                                                                <div className="flex flex-col items-end gap-2">
                                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold shadow-inner ${room.room_type === 'AC'
                                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                                                        : 'bg-orange-50 text-orange-700 border border-orange-100'
                                                                        }`}>
                                                                        {room.room_type === 'AC' ? (
                                                                            <Snowflake className="w-3 h-3 text-emerald-500" />
                                                                        ) : (
                                                                            <Wind className="w-3 h-3 text-orange-500" />
                                                                        )}
                                                                        {room.room_type === 'NON_AC' ? 'Non-AC' : 'AC'}
                                                                    </span>

                                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.3)]">
                                                                        {room.monthly_rent ? `₹${room.monthly_rent.toLocaleString('en-IN')}/mo` : <span className="text-orange-500/80">Not Set</span>}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div className={`rounded-2xl p-4 border ${room.available_seats === 0 ? 'bg-red-100/50 border-red-200' : 'bg-slate-50 border-slate-100'}`}>
                                                                <div className="flex items-center justify-between mb-3">
                                                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${room.available_seats === 0 ? 'text-red-600' : 'text-slate-500'}`}>
                                                                        {room.available_seats === 0 ? 'Fully Booked' : `${room.available_seats} Available`}
                                                                    </span>
                                                                    <span className={`text-[10px] font-black bg-white px-2 py-0.5 rounded shadow-sm border ${room.available_seats === 0 ? 'text-red-700 border-red-200' : 'text-slate-700 border-slate-200'}`}>
                                                                        {room.capacity} Bed{room.capacity > 1 ? 's' : ''}
                                                                    </span>
                                                                </div>

                                                                <div className="flex items-center gap-2">
                                                                    {Array.from({ length: room.capacity }).map((_, i) => {
                                                                        const act_occ = room.active_occupied_seats || 0;
                                                                        const pre_occ = room.pre_booked_seats || 0;

                                                                        let dotClass = "bg-slate-200";

                                                                        if (i < act_occ) {
                                                                            dotClass = "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]";
                                                                        } else if (i < act_occ + pre_occ) {
                                                                            dotClass = "bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]";
                                                                        } else if (room.available_seats === 0) {
                                                                            dotClass = "bg-red-200";
                                                                        }

                                                                        return (
                                                                            <div
                                                                                key={i}
                                                                                className={`flex-1 h-3 rounded-full transition-all duration-300 ${dotClass}`}
                                                                            />
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    {/* Infinite Scroll Loader Sentinel */}
                                    {hasMoreFloors && (
                                        <div ref={observerTargetRef} className="py-8 flex flex-col items-center justify-center gap-2">
                                            <div className="flex items-center gap-2.5 bg-white px-6 py-3 rounded-full border border-slate-200 shadow-md text-xs font-bold text-slate-600 animate-pulse">
                                                <Loader2 className="w-4 h-4 text-orange-500 animate-spin" />
                                                <span>Loading more floors ({visibleFloors.length} of {totalFloorsCount} loaded)...</span>
                                            </div>
                                        </div>
                                    )}

                                    {!hasMoreFloors && totalFloorsCount > 2 && (
                                        <div className="py-6 text-center text-xs font-bold text-slate-400 uppercase tracking-widest">
                                            All {totalFloorsCount} floors loaded
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </main>
            </div>

            <RenewSubscriptionModal
                isOpen={subscriptionExpired}
                hostelName={hostels.find(h => String(h.id) === String(id))?.name || ''}
                onClose={() => navigate('/admin/hostels')}
            />
        </div>
    );
}
