import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LayoutDashboard, Users, UserCheck, ShieldCheck, LogOut, User, CheckSquare, Megaphone, Building2, CalendarPlus, AlertTriangle, IndianRupee, Receipt, ShieldAlert, ScanFace } from 'lucide-react';
import { supabase } from '@/services/supabase';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import ConfirmationModal from '../../../components/ConfirmationModal';

export default function WardenSidebar({ className = "hidden lg:flex fixed left-0 top-0 z-40" }) {
    const location = useLocation();
    const isDashboard = location.pathname === '/warden';
    const isHostels = location.pathname.startsWith('/warden/hostel');
    const isProfile = location.pathname === '/warden/profile';
    const isComplaints = location.pathname.startsWith('/warden/complaints');
    const isVisitorPasses = location.pathname.startsWith('/warden/visitor-passes');
    const isLeaves = location.pathname.startsWith('/warden/leaves');
    const isAttendance = location.pathname.startsWith('/warden/attendance');
    const isQRLogs = location.pathname.startsWith('/warden/qr-logs');
    const isAnnouncements = location.pathname.startsWith('/warden/announcements');
    const isPrebooking = location.pathname.startsWith('/warden/pre-booking');
    const isEnquiries = location.pathname.startsWith('/warden/enquiries');
    const isStudents = location.pathname.startsWith('/warden/students');
    const isOverdue = location.pathname.startsWith('/warden/overdue');
    const isCash = location.pathname.startsWith('/warden/cash-collection');
    const isPettyCash = location.pathname.startsWith('/warden/petty-cash');
    const isPenalties = location.pathname.startsWith('/warden/penalties');

    const navigate = useNavigate();
    const { hasCashAccess } = useWardenAuth();
    const { moduleBadges } = useNotifications();

    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const getBadgeStyle = (isActive) => {
        return `absolute -top-2 -right-3 text-[14px] font-[1000] tracking-tighter text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]`;
    };

    const handleConfirmLogout = async () => {
        setLoggingOut(true);
        try {
            await supabase.auth.signOut();
            navigate('/login', { replace: true });
        } catch (error) {
            console.error("Error signing out:", error.message);
        } finally {
            setLoggingOut(false);
            setShowLogoutModal(false);
        }
    };

    return (
        <div className={`w-56 bg-white dark:bg-[#09090b] border-r border-slate-200 dark:border-[#27272a] h-[100dvh] flex-col shrink-0 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-30 transition-all ${className}`}>
            <Link to="/warden" className="h-14 sm:h-16 flex items-center px-4 sm:px-6 border-b border-slate-100/60 dark:border-[#27272a] bg-white/50 dark:bg-[#09090b]/50 backdrop-blur-xl relative hover:bg-slate-50 dark:hover:bg-[#18181b] transition-colors">
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg flex items-center justify-center mr-2.5 sm:mr-3 shadow-sm overflow-hidden shrink-0">
                    <img src="/assets/logo.svg" alt="Aavastay Logo" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col">
                    <h1 className="text-base sm:text-lg font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight leading-none">Aavastay</h1>
                    <span className="text-[8px] sm:text-[9px] font-black text-orange-500 uppercase tracking-[0.2em] mt-0.5 sm:mt-1">Warden Portal</span>
                </div>
            </Link>

            <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 sm:py-6 space-y-1 bg-gradient-to-b from-white to-slate-50/50 dark:from-[#09090b] dark:to-[#121215] scrollbar-hide">
                <Link
                    to="/warden"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isDashboard
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <LayoutDashboard size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span>Dashboard</span>
                </Link>

                <Link
                    to="/warden/hostels"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isHostels
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <Building2 size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span>Property Details</span>
                </Link>

                <Link
                    to="/warden/pre-booking"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isPrebooking
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <CalendarPlus size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span className="relative">
                        Pre-Booking
                        {moduleBadges?.prebookings > 0 && (
                            <span className={getBadgeStyle(isPrebooking)}>
                                {moduleBadges.prebookings}
                            </span>
                        )}
                    </span>
                </Link>

                <Link
                    to="/warden/enquiries"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isEnquiries
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <Users size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span className="relative">
                        Enquiries
                        {moduleBadges?.enquiries > 0 && (
                            <span className={getBadgeStyle(isEnquiries)}>
                                {moduleBadges.enquiries}
                            </span>
                        )}
                    </span>
                </Link>

                <Link
                    to="/warden/students"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isStudents
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <Users size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span>Students</span>
                </Link>

                <Link
                    to="/warden/overdue"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isOverdue
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <AlertTriangle size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span className="relative">
                        Overdue Tracker
                        {moduleBadges?.overdue > 0 && (
                            <span className={getBadgeStyle(isOverdue)}>
                                {moduleBadges.overdue}
                            </span>
                        )}
                    </span>
                </Link>

                {hasCashAccess && (
                    <Link
                        to="/warden/cash-collection"
                        className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isCash
                            ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                            : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                            }`}
                    >
                        <IndianRupee size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                        <span>Cash Collection</span>
                    </Link>
                )}

                <Link
                    to="/warden/petty-cash"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isPettyCash
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <Receipt size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span>Petty Cash</span>
                </Link>

                <Link
                    to="/warden/penalties"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isPenalties
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <ShieldAlert size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span>Penalties</span>
                </Link>

                <Link
                    to="/warden/complaints"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isComplaints
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <ShieldCheck size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span className="relative">
                        Complaints
                        {moduleBadges?.complaints > 0 && (
                            <span className={getBadgeStyle(isComplaints)}>
                                {moduleBadges.complaints}
                            </span>
                        )}
                    </span>
                </Link>

                <Link
                    to="/warden/visitor-passes"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isVisitorPasses
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <UserCheck size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span className="relative">
                        Visitor Passes
                        {moduleBadges?.visitors > 0 && (
                            <span className={getBadgeStyle(isVisitorPasses)}>
                                {moduleBadges.visitors}
                            </span>
                        )}
                    </span>
                </Link>

                <Link
                    to="/warden/leaves"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isLeaves
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <Users size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span className="relative">
                        Leave Requests
                        {moduleBadges?.leaves > 0 && (
                            <span className={getBadgeStyle(isLeaves)}>
                                {moduleBadges.leaves}
                            </span>
                        )}
                    </span>
                </Link>

                <Link
                    to="/warden/attendance"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isAttendance
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <CheckSquare size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span>Attendance Log</span>
                </Link>

                <Link
                    to="/warden/qr-logs"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isQRLogs
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <ScanFace size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span>QR Logs</span>
                </Link>

                <Link
                    to="/warden/announcements"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isAnnouncements
                        ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <Megaphone size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span className="relative">
                        Announcements
                        {moduleBadges?.announcements > 0 && (
                            <span className={getBadgeStyle(isAnnouncements)}>
                                {moduleBadges.announcements}
                            </span>
                        )}
                    </span>
                </Link>

                <div className="pt-4 sm:pt-5 pb-1.5 sm:pb-2 px-2">
                    <span className="text-[10px] sm:text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">My Account</span>
                </div>

                <Link
                    to="/warden/profile"
                    className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 ${isProfile
                        ? 'bg-orange-50 text-orange-600 font-bold'
                        : 'text-slate-500 dark:text-zinc-400 font-semibold hover:bg-slate-50 dark:hover:bg-[#18181b] hover:text-slate-900 dark:hover:text-zinc-100'
                        }`}
                >
                    <User size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    <span>My Profile</span>
                </Link>
            </div>

            <div className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-[#27272a]">
                <button
                    onClick={() => setShowLogoutModal(true)}
                    className="flex w-full items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 font-bold transition-colors cursor-pointer"
                >
                    <LogOut size={16} className="sm:w-[18px] sm:h-[18px] shrink-0" />
                    Logout
                </button>
            </div>

            {/* Logout Confirmation Modal */}
            <ConfirmationModal
                isOpen={showLogoutModal}
                onClose={() => setShowLogoutModal(false)}
                onConfirm={handleConfirmLogout}
                title="Confirm Sign Out"
                message="Are you sure you want to sign out from the Warden Portal?"
                confirmText="Sign Out"
                cancelText="Cancel"
                isLoading={loggingOut}
                isDestructive={true}
            />
        </div>
    );
}
