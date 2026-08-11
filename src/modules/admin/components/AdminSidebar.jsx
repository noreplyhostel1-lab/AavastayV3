import { Home, Users, Building, Settings, LogOut, X, UserPlus, ArrowRightLeft, Contact, NotebookText, CreditCard, BellRing, ClipboardCheck, Plane, AlertTriangle, UtensilsCrossed, UserCheck, Wifi, Briefcase, IndianRupee, Network, Wallet, Scale, ScanFace, User, Lock, Construction } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import { usePushNotifications } from '../../../hooks/usePushNotifications';
import { useSubscription } from '../../../context/SubscriptionContext';

export default function AdminSidebar({ onLogout, isOpen, setIsOpen }) {
    usePushNotifications();
    const location = useLocation();
    const { unreadCount, moduleBadges } = useAdminNotifications();
    const { can, loading } = useSubscription();
    const isLocked = (feature) => !loading && !can(feature);
    const isDashboard = location.pathname === '/admin';
    const isProfile = location.pathname === '/admin/profile';
    const isHostels = location.pathname.startsWith('/admin/hostel');
    const isPrebooking = location.pathname.startsWith('/admin/prebooking');
    const isEnquiries = location.pathname.startsWith('/admin/enquiries');
    const isTenantList = location.pathname === '/admin/tenants';
    const isAddTenant = location.pathname === '/admin/add-tenant';
    const isStaffDirectory = location.pathname === '/admin/staff' || location.pathname.startsWith('/admin/staff/');
    const isAddStaff = location.pathname === '/admin/add-staff';
    const isVisualStaff = location.pathname === '/admin/staff-flow';
    const isStaffSalary = location.pathname === '/admin/staff-salary';
    const isRoomChange = location.pathname === '/admin/room-change';
    const isTenantProfile = location.pathname === '/admin/tenant-profile';
    const isCashPayment = location.pathname === '/admin/cash-payment';
    const isPettyCash = location.pathname === '/admin/petty-cash';
    const isLedger = location.pathname === '/admin/ledger';
    const isAnnouncements = location.pathname === '/admin/announcements';
    const isAttendance = location.pathname === '/admin/attendance';
    const isLeaveRequests = location.pathname === '/admin/leaves';
    const isOverduePayment = location.pathname === '/admin/overdue-payments';
    const isMessMenu = location.pathname === '/admin/mess-menu';
    const isComplaints = location.pathname === '/admin/complaints';
    const isVisitorPasses = location.pathname === '/admin/visitor-passes';
    const isSettings = location.pathname.startsWith('/admin/settings');
    const isRentAgreement = location.pathname.startsWith('/admin/rent-agreement');
    const isQRLogs = location.pathname === '/admin/qr-logs';

    const getBadgeStyle = (isActive) => {
        return `absolute -top-2 -right-3 text-[14px] font-[1000] tracking-tighter text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]`;
    };

    return (
        <>
            {/* Mobile Backdrop Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[55] lg:hidden"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`w-[211px] h-[100dvh] bg-white flex flex-col font-body fixed top-0 z-[60] transition-transform duration-300 ease-in-out right-0 border-l border-slate-200 lg:right-auto lg:left-0 lg:border-l-0 lg:border-r lg:translate-x-0 ${isOpen ? 'translate-x-0 shadow-[-20px_0_50px_rgba(0,0,0,0.1)]' : 'translate-x-full'}`}
            >
                <div className="h-16 border-b border-slate-200 flex items-center justify-between px-6 shrink-0 bg-white">
                    <Link to="/admin" onClick={() => setIsOpen(false)} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                        <img
                            src="/assets/logo.svg"
                            alt="Aavastay Logo"
                            className="w-8 h-8 object-cover rounded-lg"
                        />
                        <span className="text-xl font-[1000] text-slate-900 tracking-tight">
                            Aavastay
                        </span>
                    </Link>

                    {/* Mobile Close Button */}
                    <button
                        className="lg:hidden text-slate-400 hover:text-red-500 transition-colors"
                        onClick={() => setIsOpen(false)}
                    >
                        <X size={18} className="stroke-[3]" />
                    </button>
                </div>

                <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                    <Link
                        to="/admin"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isDashboard ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <Home size={18} />
                        Dashboard
                    </Link>

                    <Link
                        to="/admin/notifications"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${location.pathname === '/admin/notifications' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <BellRing size={18} />
                        <span className="relative">
                            Notifications
                            {unreadCount > 0 && (
                                <span className={getBadgeStyle(location.pathname === '/admin/notifications')}>
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </span>
                    </Link>

                    <Link
                        to="/admin/profile"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isProfile ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <User size={18} />
                        My Profile
                    </Link>

                    {/* PROPERTY & SETTINGS */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Property</span>
                    </div>
                    <Link
                        to="/admin/hostels"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isHostels ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <Building size={18} />
                        Hostels
                    </Link>
                    <Link
                        to="/admin/utilities"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${location.pathname.includes('/admin/utilities') ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Wifi size={18} />
                            Utilities
                        </div>
                        {isLocked('student_app') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/settings"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isSettings ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <Settings size={18} />
                        Settings
                    </Link>
                    <Link
                        to="/admin/rent-agreement"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isRentAgreement ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Scale size={18} />
                            Rent Agreement
                        </div>
                        {isLocked('rent_agreement') && <Lock size={14} className="text-slate-400" />}
                    </Link>

                    {/* TENANTS */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Tenants</span>
                    </div>
                    <Link
                        to="/admin/prebooking"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isPrebooking ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <UserPlus size={18} />
                            <span className="relative">
                                Pre-Booking
                                {moduleBadges?.prebookings > 0 && (
                                    <span className={getBadgeStyle(isPrebooking)}>
                                        {moduleBadges.prebookings > 99 ? '99+' : moduleBadges.prebookings}
                                    </span>
                                )}
                            </span>
                        </div>
                        {isLocked('pre_booking') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/enquiries"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isEnquiries ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <Users size={18} />
                        <span className="relative">
                            Enquiries
                            {moduleBadges?.enquiries > 0 && (
                                <span className={getBadgeStyle(isEnquiries)}>
                                    {moduleBadges.enquiries > 99 ? '99+' : moduleBadges.enquiries}
                                </span>
                            )}
                        </span>
                    </Link>
                    <Link
                        to="/admin/tenants"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isTenantList ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <NotebookText size={18} />
                        Tenant Profile
                    </Link>
                    <Link
                        to="/admin/add-tenant"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isAddTenant ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <UserCheck size={18} />
                        Add Tenant
                    </Link>
                    <Link
                        to="/admin/room-change"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isRoomChange ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <ArrowRightLeft size={18} />
                            Room Change
                        </div>
                        <Construction size={14} className="text-slate-400" />
                    </Link>
                    <Link
                        to="/admin/attendance"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isAttendance ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <ClipboardCheck size={18} />
                        Attendance
                    </Link>
                    <Link
                        to="/admin/leaves"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isLeaveRequests ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Plane size={18} className="-rotate-45" />
                            <span className="relative">
                                Leave Requests
                                {moduleBadges?.leaves > 0 && (
                                    <span className={getBadgeStyle(isLeaveRequests)}>
                                        {moduleBadges.leaves > 99 ? '99+' : moduleBadges.leaves}
                                    </span>
                                )}
                            </span>
                        </div>
                        {isLocked('student_app') && <Lock size={14} className="text-slate-400" />}
                    </Link>

                    {/* STAFF */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Staff</span>
                    </div>
                    <Link
                        to="/admin/staff"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isStaffDirectory ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Users size={18} />
                            Staff Profile
                        </div>
                        {isLocked('staff_management') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/add-staff"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isAddStaff ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Briefcase size={18} />
                            Add Staff
                        </div>
                        {isLocked('staff_management') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/staff-flow"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isVisualStaff ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Network size={18} />
                            Staff Shift Flow
                        </div>
                        {isLocked('staff_management') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/staff-salary"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isStaffSalary ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <IndianRupee size={18} />
                            Staff Salary
                        </div>
                        {isLocked('salary') && <Lock size={14} className="text-slate-400" />}
                    </Link>

                    {/* OPERATIONS & FINANCE */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Operations</span>
                    </div>
                    <Link
                        to="/admin/qr-logs"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isQRLogs ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <ScanFace size={18} />
                            QR Logs
                        </div>
                        {isLocked('qr_checkin') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/announcements"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isAnnouncements ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <BellRing size={18} />
                        <span className="relative">
                            Announcements
                            {moduleBadges?.announcements > 0 && (
                                <span className={getBadgeStyle(isAnnouncements)}>
                                    {moduleBadges.announcements > 99 ? '99+' : moduleBadges.announcements}
                                </span>
                            )}
                        </span>
                    </Link>
                    <Link
                        to="/admin/complaints"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isComplaints ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <AlertTriangle size={18} />
                            <span className="relative">
                                Complaints
                                {moduleBadges?.complaints > 0 && (
                                    <span className={getBadgeStyle(isComplaints)}>
                                        {moduleBadges.complaints > 99 ? '99+' : moduleBadges.complaints}
                                    </span>
                                )}
                            </span>
                        </div>
                        {isLocked('student_app') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/penalties"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${location.pathname === '/admin/penalties' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <AlertTriangle size={18} />
                            <span className="relative">
                                Penalties
                                {moduleBadges?.penalties > 0 && (
                                    <span className={getBadgeStyle(location.pathname === '/admin/penalties')}>
                                        {moduleBadges.penalties > 99 ? '99+' : moduleBadges.penalties}
                                    </span>
                                )}
                            </span>
                        </div>
                        {isLocked('financial_controls') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/visitor-passes"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isVisitorPasses ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Contact size={18} />
                            <span className="relative">
                                Visitor Passes
                                {moduleBadges?.visitors > 0 && (
                                    <span className={getBadgeStyle(isVisitorPasses)}>
                                        {moduleBadges.visitors > 99 ? '99+' : moduleBadges.visitors}
                                    </span>
                                )}
                            </span>
                        </div>
                        {isLocked('visitor_passes') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/mess-menu"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isMessMenu ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <UtensilsCrossed size={18} />
                            Mess Menu
                        </div>
                        {isLocked('student_app') && <Lock size={14} className="text-slate-400" />}
                    </Link>

                    {/* FINANCE */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Finance</span>
                    </div>
                    <Link
                        to="/admin/cash-payment"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isCashPayment ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <CreditCard size={18} />
                        Cash Payment
                    </Link>
                    <Link
                        to="/admin/petty-cash"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isPettyCash ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Wallet size={18} />
                            Petty Cash
                        </div>
                        {isLocked('petty_cash') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/ledger"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${isLedger ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <NotebookText size={18} />
                            General Ledger
                        </div>
                        {isLocked('financial_controls') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                    <Link
                        to="/admin/overdue-payments"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${isOverduePayment ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <IndianRupee size={18} />
                        <span className="relative">
                            Due Payments
                            {moduleBadges?.overdue > 0 && (
                                <span className={getBadgeStyle(isOverduePayment)}>
                                    {moduleBadges.overdue > 99 ? '99+' : moduleBadges.overdue}
                                </span>
                            )}
                        </span>
                    </Link>
                    <Link
                        to="/admin/payment-settings"
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm rounded-xl transition-all ${location.pathname.startsWith('/admin/payment-settings') ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'}`}
                    >
                        <div className="flex items-center gap-3">
                            <Settings size={18} />
                            Payment Gateways
                        </div>
                        {isLocked('financial_controls') && <Lock size={14} className="text-slate-400" />}
                    </Link>
                </nav>

                <div className="p-4 border-t border-slate-100">
                    <button
                        onClick={onLogout}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm rounded-xl text-red-600 hover:bg-red-50 font-bold transition-colors cursor-pointer"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </aside>
        </>
    );
}

