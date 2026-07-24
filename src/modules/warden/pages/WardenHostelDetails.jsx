import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader2, Wind, Snowflake, MapPin, Building2, Grid2X2 } from 'lucide-react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';

export default function WardenHostelDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const { wardenData } = useWardenAuth();
    const hostels = wardenData?.hostels || [];

    const [hostel, setHostel] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isFetching, setIsFetching] = useState(false);

    useEffect(() => {
        const fetchHostelData = async () => {
            try {
                setIsFetching(true);

                if (id) {
                    // Try to fetch real data using the existing backend RPC.
                    // If it fails (due to RLS or missing data), we fall back to mock UI data for now as per user instruction.
                    const { data, error } = await supabase.rpc('rpc_get_hostel_details', { p_hostel_id: id });

                    if (!error && data) {
                        const sortedFloors = (data.floors || [])
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map(floor => {
                                const sortedRooms = (floor.rooms || []).sort((a, b) => {
                                    const numA = parseInt(a.room_number.replace(/\D/g, ''), 10) || 0;
                                    const numB = parseInt(b.room_number.replace(/\D/g, ''), 10) || 0;
                                    return numA - numB;
                                });
                                return { ...floor, rooms: sortedRooms };
                            });
                        data.floors = sortedFloors;
                        setHostel(data);
                    } else {
                        throw new Error('Hostel data not found or unauthorized');
                    }
                } else {
                    setHostel(null);
                }
            } catch (err) {
                console.error("Error fetching hostel:", id ? err : null);
            } finally {
                setLoading(false);
                setIsFetching(false);
            }
        };
        fetchHostelData();
    }, [id]);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
            </div>
        );
    }

    const handleHostelChange = (e) => {
        const selectedId = e.target.value;
        if (selectedId) {
            navigate(`/warden/hostel/${selectedId}`);
        } else {
            navigate('/warden/hostels');
        }
    };

    // Calculations
    const totalCapacity = hostel?.floors?.reduce((acc, f) => acc + (f.rooms?.reduce((roomAcc, r) => roomAcc + (r.capacity || 0), 0) || 0), 0) || 0;
    const totalPrebooked = hostel?.floors?.reduce((acc, f) => acc + (f.rooms?.reduce((roomAcc, r) => roomAcc + (r.pre_booked_seats || 0), 0) || 0), 0) || 0;
    const totalOccupied = hostel?.floors?.reduce((acc, f) => acc + (f.rooms?.reduce((roomAcc, r) => roomAcc + (r.active_occupied_seats || 0), 0) || 0), 0) || 0;
    const totalAvailable = hostel?.floors?.reduce((acc, f) => acc + (f.rooms?.reduce((roomAcc, r) => roomAcc + (r.available_seats || 0), 0) || 0), 0) || 0;

    return (
        <div className="min-h-screen bg-[#F8FAFC] pb-24 md:pb-12 text-slate-800">
            <main className="w-full">
                {/* Header Area */}
                <div className="relative bg-white border-b border-slate-200 w-full mb-10 overflow-hidden shadow-sm">
                    <div className="absolute top-0 right-0 w-[500px] h-64 bg-gradient-to-br from-orange-400/10 to-transparent rounded-bl-[150px] pointer-events-none" />

                    <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8 pt-6 pb-10">
                        {/* Top action row */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4 relative z-10 w-full">
                            <div className="space-y-4">
                                <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight leading-none mb-1">
                                    Hostel Detail Page
                                </h1>
                            </div>

                            <div className="relative group w-full sm:w-auto min-w-[280px]">
                                <div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-2xl flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors pointer-events-none z-10">
                                    <Building2 size={18} />
                                </div>
                                <select
                                    value={id || ''}
                                    onChange={handleHostelChange}
                                    disabled={isFetching}
                                    className={`w-full pl-14 pr-10 py-3.5 rounded-2xl bg-white text-slate-700 focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all font-bold shadow-sm appearance-none border-2 border-slate-200 ${isFetching ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                                >
                                    <option value="" disabled>Select assigned property...</option>
                                    {hostels.map(h => (
                                        <option key={h.id} value={h.id}>{h.name}</option>
                                    ))}
                                </select>
                                <div className="absolute right-0 top-0 bottom-0 w-12 flex items-center justify-center pointer-events-none text-slate-400">
                                    {isFetching ? (
                                        <Loader2 size={18} className="animate-spin text-orange-500" />
                                    ) : (
                                        <i className="fas fa-chevron-down text-sm"></i>
                                    )}
                                </div>
                            </div>
                        </div>

                        {!hostel ? (
                            <div className="py-12 flex flex-col items-center justify-center text-slate-400 relative z-10 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] mx-2">
                                <Building2 className="w-16 h-16 text-slate-300 mb-4" />
                                <h2 className="text-2xl font-bold text-slate-800">Select a Property</h2>
                                <p className="mt-2 font-medium">Use the dropdown menu to view property infrastructure details.</p>
                            </div>
                        ) : (
                            <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 relative z-10 w-full mt-4">
                                <div className="flex-1">
                                    <h1 className="text-4xl md:text-5xl font-[1000] text-slate-900 tracking-tight leading-none mb-3">
                                        {hostel.name}
                                    </h1>
                                    <p className="text-slate-500 font-medium flex items-center max-w-2xl text-sm md:text-base">
                                        <MapPin className="w-5 h-5 text-orange-500 mr-2 flex-shrink-0" />
                                        {hostel.address}
                                    </p>
                                </div>

                                {/* Quick Stats */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 border-2 border-slate-100 p-3 rounded-3xl md:rounded-full shadow-sm w-full xl:w-auto overflow-hidden relative">
                                    <div className="text-center py-3 px-3 md:px-5 bg-white rounded-2xl md:rounded-full shadow-sm border border-slate-100 relative overflow-hidden group hover:border-slate-300 transition-colors">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 relative z-10">Total Beds</p>
                                        <p className="text-2xl font-extrabold text-slate-900 relative z-10">{totalCapacity}</p>
                                    </div>
                                    <div className="text-center py-3 px-3 md:px-5 bg-white rounded-2xl md:rounded-full shadow-sm border border-slate-100 relative overflow-hidden group hover:border-blue-200 transition-colors">
                                        <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1 relative z-10">Prebooked</p>
                                        <p className="text-2xl font-extrabold text-blue-600 relative z-10">{totalPrebooked}</p>
                                    </div>
                                    <div className="text-center py-3 px-3 md:px-5 bg-white rounded-2xl md:rounded-full shadow-sm border border-slate-100 relative overflow-hidden group hover:border-emerald-200 transition-colors">
                                        <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1 relative z-10">Occupied</p>
                                        <p className="text-2xl font-extrabold text-emerald-600 relative z-10">{totalOccupied}</p>
                                    </div>
                                    <div className="text-center py-3 px-3 md:px-5 bg-emerald-50 rounded-2xl md:rounded-full shadow-sm border border-emerald-200 relative overflow-hidden group hover:bg-emerald-100 transition-colors">
                                        <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1 relative z-10">Available</p>
                                        <p className="text-2xl font-extrabold text-emerald-700 relative z-10">{totalAvailable}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Floor Planning Area */}
                {hostel && (
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 xl:px-8">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-4 w-full">
                            <div>
                                <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                    <Grid2X2 className="text-orange-500 w-8 h-8 p-1.5 bg-orange-100 rounded-xl" />
                                    Property Infrastructure
                                </h2>
                                <p className="text-slate-500 font-medium mt-1 pl-11">Review detailed room distribution and capacity</p>
                            </div>

                            <div className="w-full lg:w-auto flex items-center justify-between lg:justify-center gap-4 bg-white px-5 py-3 rounded-2xl border-2 border-slate-200 shadow-sm text-xs font-bold text-slate-600 relative overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-r from-orange-400/0 via-orange-400/5 to-orange-400/0 animate-[pulse_3s_ease-in-out_infinite] pointer-events-none" />

                                <div className="flex items-center gap-2 pr-4 border-r-2 border-slate-100 relative z-10 hidden sm:flex">
                                    <span className="relative flex h-2.5 w-2.5">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500"></span>
                                    </span>
                                    <span className="text-orange-600 font-extrabold uppercase tracking-widest text-[10px]">Guide</span>
                                </div>

                                <div className="flex items-center gap-4 sm:gap-5 relative z-10 w-full sm:w-auto justify-between px-2 sm:px-0">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-slate-200 border border-slate-300" />
                                        <span>Empty</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                                        <span>Reserved</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                                        <span>Occupied</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {hostel.floors?.length === 0 ? (
                            <div className="bg-white border text-center border-slate-200 rounded-[2rem] p-16 shadow-sm">
                                <Grid2X2 className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                                <h3 className="text-xl font-bold text-slate-900 mb-2">No infrastructure defined</h3>
                                <p className="text-slate-500">The administrator has not configured any floors for this property yet.</p>
                            </div>
                        ) : (
                            <div className="space-y-12">
                                {hostel.floors?.map((floor) => (
                                    <div key={floor.id} className="relative w-full">
                                        <div className="sticky top-0 z-20 bg-[#F8FAFC]/95 backdrop-blur-xl pb-4 pt-2 flex items-center justify-between border-b-2 border-slate-200 mb-6">
                                            <h3 className="text-xl md:text-2xl font-extrabold text-slate-900 flex items-center gap-3">
                                                <div className="w-2 h-8 rounded-full bg-orange-500 shadow-sm"></div>
                                                {floor.name}
                                            </h3>
                                            <span className="bg-white border-2 border-slate-200 px-4 py-1.5 rounded-full text-xs font-bold text-slate-600 shadow-sm">
                                                {floor.rooms?.length || 0} Rooms
                                            </span>
                                        </div>

                                        {(!floor.rooms || floor.rooms.length === 0) ? (
                                            <div className="py-8 text-center text-slate-400 font-bold border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50">
                                                No rooms configured on this floor yet.
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                                {floor.rooms.map((room) => (
                                                    <div
                                                        key={room.id}
                                                        className={`rounded-3xl border-2 p-6 shadow-sm transition-all duration-300 group ${room.available_seats === 0 ? 'bg-red-50 text-red-900 border-red-200 hover:border-red-400 hover:shadow-xl hover:shadow-red-500/10' : 'bg-white border-slate-200 hover:border-orange-400 hover:shadow-xl hover:shadow-orange-500/10'}`}
                                                    >
                                                        <div className="flex justify-between items-start mb-6">
                                                            <div>
                                                                <p className={`text-[10px] font-black tracking-widest uppercase mb-1 ${room.available_seats === 0 ? 'text-red-400' : 'text-slate-400'}`}>Room</p>
                                                                <h4 className={`text-4xl font-black tracking-tighter leading-none transition-colors ${room.available_seats === 0 ? 'text-red-800' : 'text-slate-800 group-hover:text-orange-600'}`}>
                                                                    {room.room_number}
                                                                </h4>
                                                            </div>

                                                            <div className="flex flex-col items-end gap-2">
                                                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-widest font-black shadow-inner ${room.room_type === 'AC'
                                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                                                    : 'bg-orange-50 text-orange-700 border border-orange-100'
                                                                    }`}>
                                                                    {room.room_type === 'AC' ? (
                                                                        <Snowflake className="w-3.5 h-3.5 text-emerald-500" />
                                                                    ) : (
                                                                        <Wind className="w-3.5 h-3.5 text-orange-500" />
                                                                    )}
                                                                    {room.room_type === 'NON_AC' ? 'Non-AC' : 'AC'}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {/* Seater Representation */}
                                                        <div className={`rounded-2xl p-4 border-2 ${room.available_seats === 0 ? 'bg-red-100/50 border-red-300' : 'bg-slate-50 border-slate-100'}`}>
                                                            <div className="flex items-center justify-between mb-3">
                                                                <span className={`text-[10px] font-bold uppercase tracking-wider ${room.available_seats === 0 ? 'text-red-600' : 'text-slate-500'}`}>
                                                                    {room.available_seats === 0 ? 'Fully Booked' : `${room.available_seats} Available`}
                                                                </span>
                                                                <span className={`text-[10px] font-black bg-white px-2 py-0.5 rounded-md shadow-sm border ${room.available_seats === 0 ? 'text-red-700 border-red-300' : 'text-slate-700 border-slate-200'}`}>
                                                                    {room.capacity} Bed{room.capacity > 1 ? 's' : ''}
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center gap-2">
                                                                {Array.from({ length: room.capacity }).map((_, i) => {
                                                                    const act_occ = room.active_occupied_seats || 0;
                                                                    const pre_occ = room.pre_booked_seats || 0;

                                                                    let dotClass = "bg-white border-2 border-slate-200 shadow-inner";

                                                                    if (i < act_occ) {
                                                                        dotClass = "bg-emerald-500 border-emerald-600 shadow-[0_0_12px_rgba(16,185,129,0.4)]";
                                                                    } else if (i < act_occ + pre_occ) {
                                                                        dotClass = "bg-blue-500 border-blue-600 shadow-[0_0_12px_rgba(59,130,246,0.4)]";
                                                                    } else if (room.available_seats === 0) {
                                                                        dotClass = "bg-red-300 border-red-400";
                                                                    }

                                                                    return (
                                                                        <div
                                                                            key={i}
                                                                            className={`flex-1 h-3.5 rounded-full transition-all duration-300 ${dotClass}`}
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
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}
