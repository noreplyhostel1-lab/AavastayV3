import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { CheckCircle2, UserCheck, Users, Search } from 'lucide-react';
import { useAttendance } from '../hooks/useAttendance';

// Subcomponents
import AttendanceControlCard from '../components/attendance/AttendanceControlCard';
import AttendanceMetricsCard from '../components/attendance/AttendanceMetricsCard';
import AttendanceActionStrip from '../components/attendance/AttendanceActionStrip';
import AttendanceRoomGroup from '../components/attendance/AttendanceRoomGroup';

export default function Attendance() {
    const { user, userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        hostels,
        selectedHostel, setSelectedHostel,
        selectedDate, setSelectedDate,
        students,
        attendance,
        submitMeta,
        hasUnsavedChanges,
        toastConfig, setToastConfig, showToast,
        isMarkAllModalOpen, setIsMarkAllModalOpen,
        loading,
        isSubmitting,
        searchTerm, setSearchTerm,
        hasLoadedOnce,
        page, hasMore, loadingMore,
        fetchAttendanceSheet,
        
        handleLoadAttendance,
        handleStatusChange,
        triggerMarkAllPresent,
        handleSaveAttendance,
        
        filteredStudents,
        groupedStudents,
        metrics
    } = useAttendance(user);

    const observer = useRef();
    const lastElementRef = useCallback(node => {
        if (loading || loadingMore) return;
        if (observer.current) observer.current.disconnect();
        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore) {
                fetchAttendanceSheet(selectedHostel, selectedDate, true, true);
            }
        });
        if (node) observer.current.observe(node);
    }, [loading, loadingMore, hasMore, selectedHostel, selectedDate, fetchAttendanceSheet]);

    return (
        <div className="min-h-screen bg-[#F4F7FB] font-body selection:bg-orange-100 selection:text-[#ea580c] flex overflow-hidden">
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px] h-screen">
                <AdminNavbar userName={userName} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

                <main className="flex-1 overflow-x-hidden overflow-y-auto scroll-smooth">
                    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8 pb-32">

                        {/* 1. Header Area */}
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                                    Attendance <span className="text-[#ea580c]">Log</span>
                                </h1>
                                <p className="text-slate-500 mt-2 font-medium max-w-xl">
                                    Seamlessly orchestrate daily check-ins. Keep track of residents across all your pristine properties effortlessly.
                                </p>
                            </motion.div>

                            {submitMeta && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                                    className="flex items-center gap-4 bg-white px-5 py-4 rounded-2xl shadow-[0_4px_20px_-5px_rgba(0,0,0,0.08)] border border-green-100 ring-1 ring-green-500/10"
                                >
                                    <div className="w-12 h-12 rounded-xl bg-green-500 flex items-center justify-center text-white shadow-inner">
                                        <CheckCircle2 size={24} className="drop-shadow-sm" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Status</p>
                                        <p className="text-sm font-bold text-slate-800">Logs Submitted</p>
                                        <p className="text-xs text-slate-500 mt-0.5">By {submitMeta.wardenName}</p>
                                    </div>
                                </motion.div>
                            )}
                        </div>

                        {/* 2. Control Panel (Filters) */}
                        <AttendanceControlCard 
                            hostels={hostels}
                            selectedHostel={selectedHostel} setSelectedHostel={setSelectedHostel}
                            selectedDate={selectedDate} setSelectedDate={setSelectedDate}
                            handleLoadAttendance={handleLoadAttendance}
                            loading={loading}
                        />

                        {/* 3. Empty State (When no data is loaded yet) */}
                        {!hasLoadedOnce && !loading && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                                className="w-full bg-white/60 backdrop-blur-sm border border-slate-200/60 border-dashed rounded-[2.5rem] p-12 lg:p-20 flex flex-col items-center justify-center text-center"
                            >
                                <div className="w-24 h-24 bg-orange-50 rounded-full flex items-center justify-center mb-6 shadow-inner ring-8 ring-white">
                                    <UserCheck size={40} className="text-[#ea580c]" />
                                </div>
                                <h3 className="text-2xl font-black text-slate-800 mb-2">Ready to take roll?</h3>
                                <p className="text-slate-500 font-medium max-w-sm">
                                    Select your property and a specific date above to load the operational occupancy roster.
                                </p>
                            </motion.div>
                        )}

                        {/* 4. Active Data View */}
                        <AnimatePresence mode='wait'>
                            {hasLoadedOnce && (
                                <motion.div
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                    className="space-y-8"
                                >
                                    {/* Insight Metrics */}
                                    {students.length > 0 && <AttendanceMetricsCard metrics={metrics} />}

                                    {/* Action Header & Search */}
                                    <AttendanceActionStrip 
                                        searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                                        totalActive={metrics.totalActive}
                                        studentsLength={students.length}
                                        isSubmitting={isSubmitting}
                                        hasUnsavedChanges={hasUnsavedChanges}
                                        setIsMarkAllModalOpen={setIsMarkAllModalOpen}
                                        handleSaveAttendance={handleSaveAttendance}
                                    />

                                    {/* Responsive Room Grouped Layout */}
                                    <div className="w-full">
                                        {loading ? (
                                            <div className="py-12 sm:py-20 flex flex-col items-center w-full bg-white rounded-2xl sm:rounded-[2rem] border border-slate-100 shadow-sm">
                                                <div className="w-8 h-8 sm:w-10 sm:h-10 border-4 border-slate-100 border-t-[#ea580c] rounded-full animate-spin mb-3 sm:mb-4"></div>
                                                <span className="text-xs sm:text-sm font-bold text-slate-400 tracking-wider">Syncing Roster...</span>
                                            </div>
                                        ) : students.length === 0 ? (
                                            <div className="py-12 sm:py-16 text-center w-full bg-white rounded-2xl sm:rounded-[2rem] border border-slate-100 shadow-sm">
                                                <Users size={48} className="mx-auto text-slate-200 mb-4" />
                                                <p className="text-sm sm:text-lg font-bold text-slate-400">No Residents Found</p>
                                            </div>
                                        ) : filteredStudents.length === 0 ? (
                                            <div className="py-12 sm:py-16 text-center w-full bg-white rounded-2xl sm:rounded-[2rem] border border-slate-100 shadow-sm">
                                                <Search size={48} className="mx-auto text-slate-200 mb-4" />
                                                <p className="text-sm sm:text-lg font-bold text-slate-400">No matches found.</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-4 sm:space-y-6 w-full">
                                                {groupedStudents.map((group, index) => {
                                                    const isLast = index === groupedStudents.length - 1;
                                                    return (
                                                        <div key={group.room} ref={isLast ? lastElementRef : null}>
                                                            <AttendanceRoomGroup 
                                                                group={group}
                                                                attendance={attendance}
                                                                handleStatusChange={handleStatusChange}
                                                                showToast={showToast}
                                                            />
                                                        </div>
                                                    );
                                                })}
                                                {loadingMore && (
                                                    <div className="py-6 flex flex-col items-center w-full">
                                                        <div className="w-6 h-6 border-2 border-slate-200 border-t-[#ea580c] rounded-full animate-spin mb-2"></div>
                                                        <span className="text-xs font-bold text-slate-400 tracking-wider">Loading more...</span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </main>
            </div>

            {/* Global UI Overlays */}
            <ConfirmationModal
                isOpen={isMarkAllModalOpen}
                onClose={() => setIsMarkAllModalOpen(false)}
                onConfirm={triggerMarkAllPresent}
                title="Mark All Present?"
                message={`You are about to mark all ${metrics.totalActive} active residents as present for ${selectedDate}. You can still adjust individual records afterwards.`}
                confirmText="Yes, Mark All"
                cancelText="Cancel"
                isDestructive={false}
            />

            {toastConfig && (
                <Toast
                    message={toastConfig.message}
                    type={toastConfig.type}
                    onClose={() => setToastConfig(null)}
                />
            )}
        </div>
    );
}
