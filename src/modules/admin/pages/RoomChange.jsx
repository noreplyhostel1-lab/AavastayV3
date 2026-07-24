import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import Toast from '../components/Toast';
import {
    Search, UserCheck, Building2, Layers, DoorOpen, CreditCard,
    ArrowRight, User, Hash, Loader2, History, X, IndianRupee
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomChange } from '../hooks/useRoomChange';
import { HeartbeatAesthetic, DetailRow } from '../utils/roomChangeComponents';

export default function RoomChange() {
    const navigate = useNavigate();
    const { userName, hostels, logout } = useAdminAuth(); // STRCIT ADHERENCE: Use Context

    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        toastConfig, setToastConfig,
        localTenantId, setLocalTenantId,
        isSearching,
        currentStay,
        currentRent,
        selectedHostel, setSelectedHostel,
        floors,
        selectedFloor, setSelectedFloor,
        rooms,
        selectedRoom, setSelectedRoom,
        newRent,
        isTransferring,
        isHistoryOpen, setIsHistoryOpen,
        transferHistory,
        isLoadingHistory,
        isTransferAllowed,
        handleSearch,
        handleTransfer,
        fetchHistory
    } = useRoomChange();

    return (
        <div className="flex h-screen bg-[#F8FAFC] font-body selection:bg-orange-100 selection:text-orange-600 overflow-hidden">
            <AdminSidebar
                onLogout={logout}
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
            />

            <div className="flex-1 flex flex-col min-w-0 lg:pl-[211px] transition-all duration-300">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 overflow-y-auto p-4 sm:p-8 relative">
                    <div className="max-w-7xl mx-auto space-y-8">

                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Room Change</h1>
                                <p className="text-slate-500 mt-1 font-medium">Instantly shift a tenant to a new available room.</p>
                            </div>
                            <button
                                onClick={fetchHistory}
                                className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:text-orange-600 px-4 py-2 rounded-xl text-sm font-bold shadow-sm transition-all hover:border-orange-200"
                            >
                                <History size={16} /> Audit Logs
                            </button>
                        </div>

                        {!isTransferAllowed && (
                            <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-2xl flex items-center shadow-sm">
                                <div>
                                    <h3 className="font-bold text-red-900 flex items-center gap-2"><X size={18} /> Transfer Window Closed</h3>
                                    <p className="text-sm font-medium mt-1">Room transfers are currently disabled to maintain consistent monthly billing. The transfer window opens exclusively from the 28th to the 5th of each month.</p>
                                </div>
                            </div>
                        )}

                        {/* SEARCH SECTION */}
                        <div className="bg-white border border-slate-200 rounded-[2rem] p-8 shadow-sm flex flex-col items-center relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-[211px] h-64 bg-orange-50 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2" />

                            <HeartbeatAesthetic />

                            <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center justify-center gap-2">
                                <Search className="text-orange-500" size={24} />
                                Locate Tenant Profile
                            </h2>

                            <form onSubmit={handleSearch} className="w-full max-w-lg flex flex-col sm:flex-row items-end gap-4 z-10">
                                <div className="flex-1 space-y-2 w-full">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Local Tenant ID</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                            <Hash size={18} strokeWidth={2.5} />
                                        </div>
                                        <input
                                            type="text"
                                            value={localTenantId}
                                            onChange={(e) => setLocalTenantId(e.target.value)}
                                            className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-4 pl-12 pr-4 text-slate-900 font-bold uppercase tracking-wider focus:border-orange-500 focus:bg-white outline-none transition-colors"
                                            placeholder="Ex: AAVAST1"
                                        />
                                    </div>
                                </div>
                                <button
                                    type="submit"
                                    disabled={!localTenantId.trim() || isSearching || !isTransferAllowed}
                                    className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 text-white font-bold h-14 px-8 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[0_4px_14px_0_rgba(234,88,12,0.39)] shrink-0"
                                >
                                    {isSearching ? <Loader2 className="animate-spin" size={20} /> : 'Search'}
                                </button>
                            </form>
                        </div>

                        {/* RESULTS & TRANSFER SECTION */}
                        <AnimatePresence>
                            {currentStay && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="grid grid-cols-1 lg:grid-cols-2 gap-8"
                                >
                                    {/* CURRENT DETAILS */}
                                    <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-8 shadow-xl relative overflow-hidden text-white">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-600/20 rounded-full blur-3xl" />

                                        <div className="flex items-center gap-3 mb-8">
                                            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
                                                <UserCheck className="text-emerald-400" size={24} />
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-bold">Current Allocation</h3>
                                                <p className="text-slate-400 text-sm font-medium">Verify before moving</p>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <DetailRow icon={<User />} label="Tenant Name" value={currentStay.full_name} meta={currentStay.aava_id} />
                                            <DetailRow icon={<Building2 />} label="Hostel" value={currentStay.hostel_name} />
                                            <DetailRow icon={<Layers />} label="Floor" value={currentStay.floor_name} />
                                            <DetailRow icon={<DoorOpen />} label="Room" value={`${currentStay.room_number} (${currentStay.capacity}-Seater ${currentStay.room_type})`} />
                                            <DetailRow icon={<IndianRupee />} label="Current Rent" value={currentRent.toLocaleString('en-IN')} isAccent />
                                        </div>
                                    </div>

                                    {/* NEW ALLOCATION */}
                                    <div className="bg-white border border-slate-200 rounded-[2rem] p-8 shadow-sm flex flex-col">
                                        <div className="flex items-center gap-3 mb-8">
                                            <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
                                                <ArrowRight className="text-orange-600" size={24} />
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-bold text-slate-900">New Allocation</h3>
                                                <p className="text-slate-500 text-sm font-medium">Select target destination</p>
                                            </div>
                                        </div>

                                        <div className="space-y-5 flex-1">
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">New Hostel</label>
                                                <select
                                                    value={selectedHostel}
                                                    onChange={e => setSelectedHostel(e.target.value)}
                                                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-900 font-bold focus:border-orange-500 outline-none"
                                                >
                                                    <option value="">Select Hostel</option>
                                                    {hostels.map(h => (
                                                        <option key={h.id} value={h.id}>{h.name}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">New Floor</label>
                                                <select
                                                    value={selectedFloor}
                                                    onChange={e => setSelectedFloor(e.target.value)}
                                                    disabled={!selectedHostel}
                                                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-900 font-bold focus:border-orange-500 outline-none disabled:opacity-50"
                                                >
                                                    <option value="">Select Floor</option>
                                                    {floors.map(f => (
                                                        <option key={f.id} value={f.id}>{f.name}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Available Rooms</label>
                                                <select
                                                    value={selectedRoom}
                                                    onChange={e => setSelectedRoom(e.target.value)}
                                                    disabled={!selectedFloor || rooms.length === 0}
                                                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-900 font-bold focus:border-orange-500 outline-none disabled:opacity-50"
                                                >
                                                    <option value="">{rooms.length === 0 && selectedFloor ? 'No rooms available' : 'Select Room'}</option>
                                                    {rooms.map(r => (
                                                        <option key={r.id} value={r.id}>
                                                            {r.room_number} ({r.capacity}-Seater {r.room_type})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {newRent !== null && (
                                                <div className="mt-6 flex flex-col gap-3 p-5 bg-orange-50 rounded-xl border border-orange-100">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2 text-orange-800 font-bold">
                                                            <CreditCard size={18} /> New Monthly Rent
                                                        </div>
                                                        <div className="text-xl font-[1000] text-orange-600">
                                                            ₹{newRent.toLocaleString('en-IN')}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between border-t border-orange-200/50 pt-3">
                                                        <div className="flex items-center gap-2 text-slate-600 font-bold text-sm">
                                                            Previous Deposit (Carry Forward)
                                                        </div>
                                                        <div className="text-sm font-[1000] text-slate-700">
                                                            - ₹{currentRent.toLocaleString('en-IN')}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                                                            Deposit Upgrade Needed
                                                        </div>
                                                        <div className="text-sm font-[1000] text-slate-900">
                                                            ₹{Math.max(newRent - currentRent, 0).toLocaleString('en-IN')}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <button
                                            onClick={handleTransfer}
                                            disabled={!selectedRoom || isTransferring || !isTransferAllowed}
                                            className="mt-6 w-full bg-slate-900 hover:bg-orange-600 text-white font-bold h-14 rounded-2xl transition-all disabled:opacity-50 disabled:hover:bg-slate-900 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                        >
                                            {isTransferring ? (
                                                <><Loader2 className="animate-spin" size={20} /> Processing...</>
                                            ) : (
                                                <><ArrowRight size={20} /> Confirm Transfer</>
                                            )}
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                    </div>
                </main>
            </div>

            {/* History Modal */}
            <AnimatePresence>
                {isHistoryOpen && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
                        >
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600">
                                        <History size={20} />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-slate-900">Transfer Audit Logs</h2>
                                        <p className="text-sm text-slate-500 font-medium">Recent room shift tracking</p>
                                    </div>
                                </div>
                                <button onClick={() => setIsHistoryOpen(false)} className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                                {isLoadingHistory ? (
                                    <div className="flex items-center justify-center py-20">
                                        <Loader2 className="animate-spin text-orange-500" size={32} />
                                    </div>
                                ) : transferHistory.length === 0 ? (
                                    <div className="text-center py-20">
                                        <p className="text-slate-500 font-medium">No transfer history found.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {transferHistory.map((log) => (
                                            <div key={log.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between shadow-sm hover:border-orange-200 transition-colors">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                                                        <User className="text-slate-400" size={20} />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-slate-900">{log.tenants?.full_name}</h4>
                                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{log.tenants?.aava_id}</p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-4 flex-1 justify-center min-w-[250px]">
                                                    <div className="text-right">
                                                        <p className="text-sm font-bold text-slate-700">{log.from_room?.room_number}</p>
                                                        <p className="text-xs text-slate-400 font-medium">{log.from_hostel?.name}</p>
                                                    </div>
                                                    <div className="px-3">
                                                        <ArrowRight className="text-orange-400" size={20} />
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="text-sm font-bold text-slate-900">{log.to_room?.room_number}</p>
                                                        <p className="text-xs text-slate-600 font-medium">{log.to_hostel?.name}</p>
                                                    </div>
                                                </div>

                                                <div className="text-right shrink-0">
                                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                                                        {new Date(log.transferred_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                                                    </p>
                                                    <p className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600">
                                                        <UserCheck size={12} /> {log.profiles?.name || 'Admin'}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {toastConfig && <Toast message={toastConfig.message} type={toastConfig.type} onClose={() => setToastConfig(null)} />}
        </div>
    );
}


