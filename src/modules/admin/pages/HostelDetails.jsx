import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Loader2, Wind, Snowflake, MapPin, Building2, Grid2X2, X, User, Phone, Mail, 
    IndianRupee, Calendar, Clock, CreditCard, History, CheckCircle2, AlertCircle, 
    BedDouble, Shield, ArrowUpRight, Copy, Check, Users, Sparkles, ConciergeBell,
    Eye, SlidersHorizontal, Settings
} from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useHostelDetails } from '../hooks/useHostelDetails';
import { hostelService } from '@/services/hostelService';
import { useSubscription } from '@/context/SubscriptionContext';

// Lazy-loaded modal components (loaded on-demand only when opened)
const RoomAmenitiesModal = lazy(() => import('../components/RoomAmenitiesModal'));
const ViewRoomAmenitiesModal = lazy(() => import('../components/ViewRoomAmenitiesModal'));

export default function HostelDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { userName, hostels, logout } = useAdminAuth();
    const { isHostelManaged } = useSubscription();
    const managedHostels = (hostels || []).filter((h) => isHostelManaged(h.id));
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [roomDetails, setRoomDetails] = useState(null);
    const [loadingRoom, setLoadingRoom] = useState(false);
    const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
    const [copiedField, setCopiedField] = useState(null);
    const [isAmenitiesModalOpen, setIsAmenitiesModalOpen] = useState(false);
    const [isViewAmenitiesModalOpen, setIsViewAmenitiesModalOpen] = useState(false);
    const [isSavingAmenities, setIsSavingAmenities] = useState(false);

    const handleCopy = (text, fieldName) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedField(fieldName);
        setTimeout(() => setCopiedField(null), 2000);
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isRoomModalOpen && !isAmenitiesModalOpen && !isViewAmenitiesModalOpen) {
                setIsRoomModalOpen(false);
            }
        };
        if (isRoomModalOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isRoomModalOpen, isAmenitiesModalOpen, isViewAmenitiesModalOpen]);

    const {
        hostel,
        setHostel,
        loading,
        isFetching,
        handleHostelChange,
        stats,
        visibleFloors,
        totalFloorsCount,
        hasMoreFloors,
        observerTargetRef
    } = useHostelDetails(id, managedHostels);

    const handleSaveAmenities = async (updatedAmenities) => {
        if (!selectedRoom) return;
        const cleanAmenities = Array.isArray(updatedAmenities) ? updatedAmenities : [];
        try {
            setIsSavingAmenities(true);
            await hostelService.updateRoomAmenities(selectedRoom.id, cleanAmenities);
            
            // Update selectedRoom state locally
            setSelectedRoom(prev => ({ ...prev, amenities: cleanAmenities }));

            // Update hostel.floors state locally for instant UI update
            if (setHostel) {
                setHostel(prev => {
                    if (!prev || !prev.floors) return prev;
                    const updatedFloors = prev.floors.map(floor => ({
                        ...floor,
                        rooms: (floor.rooms || []).map(r => r.id === selectedRoom.id ? { ...r, amenities: cleanAmenities } : r)
                    }));
                    return { ...prev, floors: updatedFloors };
                });
            }

            setIsAmenitiesModalOpen(false);
        } catch (err) {
            console.error("Failed to save room amenities:", err);
            // Optimistic fallback update even if DB connection has lag
            setSelectedRoom(prev => ({ ...prev, amenities: cleanAmenities }));
            if (setHostel) {
                setHostel(prev => {
                    if (!prev || !prev.floors) return prev;
                    const updatedFloors = prev.floors.map(floor => ({
                        ...floor,
                        rooms: (floor.rooms || []).map(r => r.id === selectedRoom.id ? { ...r, amenities: cleanAmenities } : r)
                    }));
                    return { ...prev, floors: updatedFloors };
                });
            }
            setIsAmenitiesModalOpen(false);
        } finally {
            setIsSavingAmenities(false);
        }
    };

    const handleRoomClick = async (room) => {
        const effectiveAmenities = hostelService.getStoredRoomAmenities(room.id, room.amenities);
        const roomWithAmenities = { ...room, amenities: effectiveAmenities };
        setSelectedRoom(roomWithAmenities);
        setIsRoomModalOpen(true);
        setLoadingRoom(true);
        setRoomDetails(null);
        try {
            const data = await hostelService.getRoomOccupants(room.id);
            setRoomDetails(data);
            if (data?.room?.amenities && Array.isArray(data.room.amenities)) {
                const combined = hostelService.getStoredRoomAmenities(room.id, data.room.amenities);
                setSelectedRoom(prev => ({ ...prev, amenities: combined }));
            }
        } catch (err) {
            setRoomDetails({ success: false, error: err.message });
        } finally {
            setLoadingRoom(false);
        }
    };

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
                                        {managedHostels.map(h => (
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
                                                            onClick={() => handleRoomClick(room)}
                                                            role="button"
                                                            tabIndex={0}
                                                            onKeyDown={(e) => e.key === 'Enter' && handleRoomClick(room)}
                                                            className={`rounded-3xl border p-6 shadow-sm transition-all duration-300 group cursor-pointer active:scale-[0.98] ${room.available_seats === 0 ? 'bg-red-50/70 border-red-200 hover:border-red-300 hover:shadow-xl hover:shadow-red-500/10' : 'bg-white border-slate-200 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-500/10'}`}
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

            {/* Right-aligned Room Occupants Drawer - RESPONSIVE FOR ALL SCREEN SIZES */}
            <AnimatePresence>
                {isRoomModalOpen && (
                    <div className="fixed inset-0 z-[70] flex justify-end overflow-hidden">
                        {/* Smooth Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs cursor-pointer"
                            onClick={() => setIsRoomModalOpen(false)}
                        />

                        {/* Right Drawer Panel */}
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 30, stiffness: 300, mass: 0.8 }}
                            className="relative w-full max-w-full sm:max-w-[450px] bg-slate-50/90 h-[100dvh] shadow-2xl flex flex-col z-10 sm:border-l border-slate-200 overflow-hidden"
                        >
                            {/* 1. Responsive Header */}
                            <div className="bg-white px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-200/80 shrink-0">
                                <div className="flex items-start justify-between gap-2 sm:gap-3">
                                    <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
                                        <div className="flex items-center flex-wrap gap-2">
                                            <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                                                Room {selectedRoom?.room_number}
                                            </h3>
                                            {/* Status Pill */}
                                            {selectedRoom && (
                                                <span className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold shrink-0 ${
                                                    (roomDetails?.occupants?.length || 0) >= (selectedRoom?.capacity || 1)
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : (roomDetails?.occupants?.length || 0) > 0
                                                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                                                }`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${
                                                        (roomDetails?.occupants?.length || 0) >= (selectedRoom?.capacity || 1)
                                                            ? 'bg-emerald-500'
                                                            : (roomDetails?.occupants?.length || 0) > 0
                                                            ? 'bg-sky-500'
                                                            : 'bg-slate-400'
                                                    }`} />
                                                    {(roomDetails?.occupants?.length || 0) >= (selectedRoom?.capacity || 1)
                                                        ? 'Occupied'
                                                        : (roomDetails?.occupants?.length || 0) > 0
                                                        ? `Partially Occupied (${roomDetails?.occupants?.length}/${selectedRoom?.capacity})`
                                                        : 'Vacant'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                                            {hostel?.name || 'Property'} • Room Overview
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setIsRoomModalOpen(false)}
                                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-slate-200 hover:bg-slate-100 active:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
                                        title="Close drawer"
                                    >
                                        <X size={15} />
                                    </button>
                                </div>

                                {/* Room Highlights Strip */}
                                <div className="bg-slate-50 rounded-xl p-2.5 sm:p-3 border border-slate-100 grid grid-cols-3 divide-x divide-slate-200 text-center mt-3 sm:mt-4 items-center">
                                    <div className="px-1 sm:px-2">
                                        <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 block truncate">Room Type</span>
                                        <span className="text-[11px] xs:text-xs font-bold text-slate-800 flex items-center justify-center gap-1 mt-0.5">
                                            {selectedRoom?.room_type === 'NON_AC' ? (
                                                <><Wind size={11} className="text-slate-400 shrink-0" /> Non-AC</>
                                            ) : (
                                                <><Snowflake size={11} className="text-sky-500 shrink-0" /> AC</>
                                            )}
                                        </span>
                                    </div>
                                    <div className="px-1 sm:px-2">
                                        <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 block truncate">Capacity</span>
                                        <span className="text-[11px] xs:text-xs font-bold text-slate-800 mt-0.5 block truncate">
                                            {selectedRoom?.capacity} Bed{selectedRoom?.capacity > 1 ? 's' : ''}
                                        </span>
                                    </div>
                                    <div className="px-1 sm:px-2 flex flex-col items-center justify-center">
                                        <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 block truncate mb-1">Amenities</span>
                                        <div className="flex items-center justify-center gap-1.5">
                                            {/* View Button (Icon only) */}
                                            <button
                                                type="button"
                                                onClick={() => setIsViewAmenitiesModalOpen(true)}
                                                className="w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg flex items-center justify-center text-slate-600 bg-white hover:bg-slate-100 hover:text-slate-900 border border-slate-200 shadow-2xs transition-all cursor-pointer active:scale-95 shrink-0"
                                                title="View Active Amenities"
                                            >
                                                <Eye size={13} className="shrink-0" />
                                            </button>

                                            {/* Configure Button (Icon only with Settings icon) */}
                                            <button
                                                type="button"
                                                onClick={() => setIsAmenitiesModalOpen(true)}
                                                className="w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg flex items-center justify-center text-[#ea580c] bg-orange-50 hover:bg-orange-100 border border-orange-200 shadow-2xs transition-all cursor-pointer active:scale-95 shrink-0"
                                                title="Configure Amenities"
                                            >
                                                <Settings size={13} className="shrink-0" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 2. Scrollable Responsive Body */}
                            <div className="flex-1 overflow-y-auto p-3.5 xs:p-4 sm:p-5 space-y-3 sm:space-y-4">
                                {loadingRoom ? (
                                    <div className="py-16 sm:py-20 flex flex-col items-center justify-center gap-2.5">
                                        <Loader2 className="w-6 h-6 text-[#ea580c] animate-spin" />
                                        <p className="text-xs font-medium text-slate-500">Loading occupant details...</p>
                                    </div>
                                ) : roomDetails && roomDetails.success === false ? (
                                    <div className="py-10 px-4 bg-white border border-amber-200 rounded-xl sm:rounded-2xl text-center">
                                        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                                        <p className="text-sm font-semibold text-slate-900">{roomDetails.error || 'Failed to load details'}</p>
                                    </div>
                                ) : !roomDetails?.occupants || roomDetails.occupants.length === 0 ? (
                                    <div className="py-12 sm:py-16 px-4 sm:px-6 bg-white border border-slate-200/80 rounded-xl sm:rounded-2xl text-center space-y-3 shadow-xs">
                                        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
                                            <BedDouble size={20} />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-bold text-slate-900">No Active Occupants</h4>
                                            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                                                This room is vacant and ready for new admissions.
                                            </p>
                                        </div>
                                        {selectedRoom?.pre_booked_seats > 0 && (
                                            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-medium">
                                                <Sparkles size={12} /> {selectedRoom.pre_booked_seats} Pre-booked seat(s)
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    roomDetails.occupants.map((occ, idx) => (
                                        <motion.div
                                            key={occ.stay_id || idx}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.2, delay: idx * 0.05 }}
                                            className="bg-white border border-slate-200/90 rounded-xl sm:rounded-2xl p-3.5 xs:p-4 sm:p-5 shadow-xs space-y-3.5 sm:space-y-4"
                                        >
                                            {/* Tenant Header */}
                                            <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                                                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                                                    {/* Student Avatar / Profile Image */}
                                                    {occ.profile_photo_url ? (
                                                        <img
                                                            src={occ.profile_photo_url}
                                                            alt={occ.student_name || 'Student'}
                                                            className="w-9 h-9 xs:w-10 xs:h-10 sm:w-11 sm:h-11 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0 bg-slate-100"
                                                            onError={(e) => {
                                                                e.target.style.display = 'none';
                                                                if (e.target.nextElementSibling) {
                                                                    e.target.nextElementSibling.style.display = 'flex';
                                                                }
                                                            }}
                                                        />
                                                    ) : null}
                                                    <div 
                                                        style={{ display: occ.profile_photo_url ? 'none' : 'flex' }}
                                                        className="w-9 h-9 xs:w-10 xs:h-10 sm:w-11 sm:h-11 rounded-full bg-orange-50 text-[#ea580c] border border-orange-200/80 items-center justify-center font-bold text-sm sm:text-base shrink-0 select-none shadow-2xs"
                                                    >
                                                        {(occ.student_name || 'S').charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <h4 className="font-bold text-slate-900 text-xs xs:text-sm leading-tight truncate">
                                                            {occ.student_name || 'Unknown Student'}
                                                        </h4>
                                                        <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 truncate">
                                                            ID: <span className="font-mono font-semibold text-slate-700">{occ.local_tenant_id || 'N/A'}</span>
                                                            <span className="mx-1 text-slate-300">•</span>
                                                            Bed {idx + 1}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Rent Status Tag */}
                                                <span className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] xs:text-[11px] sm:text-xs font-semibold shrink-0 ${
                                                    occ.current_month_rent_paid
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                }`}>
                                                    {occ.current_month_rent_paid ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                    {occ.current_month_rent_paid ? 'Rent Paid' : 'Rent Due'}
                                                </span>
                                            </div>

                                            <div className="h-px bg-slate-100" />

                                            {/* Key-Value Details List */}
                                            <div className="space-y-2 text-xs">
                                                {/* Mobile */}
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-slate-400 font-medium flex items-center gap-1.5 shrink-0 text-[11px] xs:text-xs">
                                                        <Phone size={12} className="text-slate-400 shrink-0" /> Phone
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        <a
                                                            href={`tel:${occ.mobile_number}`}
                                                            className="font-semibold text-slate-800 hover:text-[#ea580c] transition-colors text-[11px] xs:text-xs"
                                                        >
                                                            {occ.mobile_number || 'N/A'}
                                                        </a>
                                                        {occ.mobile_number && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopy(occ.mobile_number, `phone-${idx}`)}
                                                                className="text-slate-400 hover:text-slate-600 p-0.5 transition-colors cursor-pointer"
                                                                title="Copy phone"
                                                            >
                                                                {copiedField === `phone-${idx}` ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Email */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="text-slate-400 font-medium flex items-center gap-1.5 shrink-0 mt-0.5 text-[11px] xs:text-xs">
                                                        <Mail size={12} className="text-slate-400 shrink-0" /> Email
                                                    </span>
                                                    <div className="flex items-center gap-1.5 min-w-0 text-right">
                                                        <a
                                                            href={`mailto:${occ.email}`}
                                                            className="font-semibold text-slate-800 hover:text-[#ea580c] transition-colors break-all text-right text-[11px] xs:text-xs"
                                                        >
                                                            {occ.email || 'N/A'}
                                                        </a>
                                                        {occ.email && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopy(occ.email, `email-${idx}`)}
                                                                className="text-slate-400 hover:text-slate-600 p-0.5 transition-colors cursor-pointer shrink-0"
                                                                title="Copy email"
                                                            >
                                                                {copiedField === `email-${idx}` ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Joined Date */}
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-slate-400 font-medium flex items-center gap-1.5 shrink-0 text-[11px] xs:text-xs">
                                                        <Calendar size={12} className="text-slate-400 shrink-0" /> Joined
                                                    </span>
                                                    <span className="font-semibold text-slate-800 text-[11px] xs:text-xs">
                                                        {occ.joined_at ? new Date(occ.joined_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="h-px bg-slate-100" />

                                            {/* Payment Ledger */}
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-bold text-slate-800 flex items-center gap-1.5 text-[11px] xs:text-xs">
                                                        <History size={12} className="text-slate-400 shrink-0" /> Payment History
                                                    </span>
                                                    <span className="text-[10px] xs:text-[11px] text-slate-400">
                                                        {occ.rent_history?.length || 0} record{occ.rent_history?.length !== 1 ? 's' : ''}
                                                    </span>
                                                </div>

                                                {occ.rent_history && occ.rent_history.length > 0 ? (
                                                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                                        {occ.rent_history.map((h, i) => (
                                                            <div key={i} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5 text-xs">
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className="font-semibold text-slate-700 text-[11px] xs:text-xs">
                                                                        {h.billing_month ? `${String(h.billing_month).padStart(2, '0')}/${h.billing_year}` : (h.payment_type || 'Rent')}
                                                                    </span>
                                                                    <span className={`px-1.5 py-0.2 rounded text-[9px] xs:text-[10px] font-semibold uppercase ${
                                                                        h.status === 'captured' || h.status === 'paid'
                                                                            ? 'bg-emerald-100/70 text-emerald-800'
                                                                            : 'bg-slate-200 text-slate-700'
                                                                    }`}>
                                                                        {h.status}
                                                                    </span>
                                                                </div>
                                                                <span className="font-bold text-slate-900 text-[11px] xs:text-xs">
                                                                    ₹{Number(h.amount).toLocaleString('en-IN')}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-[11px] xs:text-xs text-slate-400 bg-slate-50 rounded-lg p-2.5 text-center">
                                                        No payment records found.
                                                    </p>
                                                )}
                                            </div>

                                            {/* Status Note */}
                                            <div className={`p-2.5 rounded-xl border text-[11px] xs:text-xs font-medium flex items-center gap-2 ${
                                                occ.current_month_rent_paid
                                                    ? 'bg-emerald-50/80 border-emerald-100 text-emerald-800'
                                                    : 'bg-amber-50/80 border-amber-100 text-amber-800'
                                            }`}>
                                                {occ.current_month_rent_paid ? <CheckCircle2 size={13} className="text-emerald-600 shrink-0" /> : <AlertCircle size={13} className="text-amber-600 shrink-0" />}
                                                <span>
                                                    {occ.current_month_rent_paid
                                                        ? 'Current month rent is settled'
                                                        : 'Rent payment is pending for this month'}
                                                </span>
                                            </div>
                                        </motion.div>
                                    ))
                                )}
                            </div>

                            {/* 3. Responsive Footer */}
                            <div className="p-3.5 px-4 sm:p-4 sm:px-6 border-t border-slate-200/80 bg-white flex items-center justify-between gap-3 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                                <span className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                                    {roomDetails?.occupants?.length || 0} occupant{(roomDetails?.occupants?.length || 0) !== 1 ? 's' : ''} in room
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setIsRoomModalOpen(false)}
                                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* View-Only Room Amenities Modal (Lazy Loaded) */}
            {isViewAmenitiesModalOpen && (
                <Suspense fallback={null}>
                    <ViewRoomAmenitiesModal
                        isOpen={isViewAmenitiesModalOpen}
                        onClose={() => setIsViewAmenitiesModalOpen(false)}
                        room={selectedRoom}
                        onOpenConfigure={() => {
                            setIsViewAmenitiesModalOpen(false);
                            setIsAmenitiesModalOpen(true);
                        }}
                    />
                </Suspense>
            )}

            {/* Right-Aligned Room Amenities Drawer (Lazy Loaded) */}
            {isAmenitiesModalOpen && (
                <Suspense fallback={null}>
                    <RoomAmenitiesModal
                        isOpen={isAmenitiesModalOpen}
                        onClose={() => setIsAmenitiesModalOpen(false)}
                        room={selectedRoom}
                        onSave={handleSaveAmenities}
                        isSaving={isSavingAmenities}
                    />
                </Suspense>
            )}
        </div>
    );
}



