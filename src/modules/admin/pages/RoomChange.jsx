import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import Toast from '../components/Toast';
import {
    Search, UserCheck, Building2, Layers, DoorOpen, CreditCard,
    ArrowRight, User, Hash, Loader2, History, X, IndianRupee, Lock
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

                <main className="flex-1 overflow-y-auto p-4 sm:p-8 relative flex items-center justify-center">
                    <div className="absolute top-0 right-0 w-[400px] h-64 bg-gradient-to-br from-orange-400/10 to-transparent rounded-bl-[150px] pointer-events-none" />
                    <div className="bg-white/80 backdrop-blur-xl border border-slate-200 rounded-[2rem] p-12 shadow-sm text-center max-w-lg mx-auto relative z-10 flex flex-col items-center justify-center space-y-6">
                        <div className="w-24 h-24 bg-slate-100/80 rounded-3xl flex items-center justify-center shadow-inner border border-slate-200/50">
                            <Lock size={48} className="text-slate-400" />
                        </div>
                        
                        <div>
                            <h2 className="text-3xl font-[1000] text-slate-900 tracking-tight mb-2">Feature Locked</h2>
                            <p className="text-slate-500 font-medium leading-relaxed text-lg">
                                This page is under construction. We are working on this feature for better compatibility.
                            </p>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
