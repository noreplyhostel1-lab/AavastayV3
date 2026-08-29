import React, { useState } from 'react';
import { Home, Users, Building, Settings, LogOut, X, UserPlus, ArrowRightLeft, Contact, NotebookText, CreditCard, BellRing, ClipboardCheck, Plane, AlertTriangle, UtensilsCrossed, UserCheck, Wifi, Briefcase, IndianRupee, Network, Wallet, Scale, ScanFace, User, Construction, Lock } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import { usePushNotifications } from '../../../hooks/usePushNotifications';
import { useSubscription } from '@/context/SubscriptionContext';
import { useAdminAuth } from '@/context/AdminAuthContext';
import ConfirmationModal from '@/components/ConfirmationModal';

// Sidebar item that turns into a lock button when the plan does not unlock
// its feature (Uday -> Vistaar gating).
function SidebarItem({ to, feature, icon, label, badge = null, active, onNavigate, className = '' }) {
    const { can, requestUpgrade } = useSubscription();
    const locked = !!feature && !can(feature);

    const inner = (
        <>
            <div className="flex items-center gap-3">
                {icon}
                <span className="relative flex items-center gap-1.5">
                    {label}
                    {badge}
                    {locked && <Lock size={13} className="text-orange-500 shrink-0" />}
                </span>
            </div>
        </>
    );

    const baseClass = `flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all ${active ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'} ${className}`;

    if (locked) {
        return (
            <button
                type="button"
                onClick={() => { onNavigate(); requestUpgrade(feature); }}
                className={`${baseClass} w-full text-orange-500 hover:bg-orange-50 justify-between cursor-pointer`}
            >
                {inner}
            </button>
        );
    }

    return (
        <Link to={to} onClick={() => onNavigate()} className={baseClass}>
            {inner}
        </Link>
    );
}

export default function AdminSidebar({ onLogout, isOpen, setIsOpen }) {
    const { logout: authLogout } = useAdminAuth();
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    usePushNotifications();
    const location = useLocation();
    const { unreadCount, moduleBadges } = useAdminNotifications();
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

    const close = () => setIsOpen(false);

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
                    <Link to="/admin" onClick={close} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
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
                    <SidebarItem
                        to="/admin"
                        icon={<Home size={18} />}
                        label="Dashboard"
                        active={isDashboard}
                        onNavigate={close}
                        className={isDashboard ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20 hover:bg-orange-500 hover:text-white' : ''}
                    />

                    <SidebarItem
                        to="/admin/notifications"
                        icon={<BellRing size={18} />}
                        label="Notifications"
                        badge={unreadCount > 0 && (
                            <span className={getBadgeStyle(location.pathname === '/admin/notifications')}>
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                        active={location.pathname === '/admin/notifications'}
                        onNavigate={close}
                    />

                    <SidebarItem
                        to="/admin/profile"
                        icon={<User size={18} />}
                        label="My Profile"
                        active={isProfile}
                        onNavigate={close}
                    />

                    {/* PROPERTY & SETTINGS */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Property</span>
                    </div>
                    <SidebarItem
                        to="/admin/hostels"
                        icon={<Building size={18} />}
                        label="Hostels"
                        active={isHostels}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/utilities"
                        icon={<Wifi size={18} />}
                        label="Utilities"
                        active={location.pathname.includes('/admin/utilities')}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/settings"
                        icon={<Settings size={18} />}
                        label="Settings"
                        active={isSettings}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/rent-agreement"
                        feature="rent_agreement"
                        icon={<Scale size={18} />}
                        label="Rent Agreement"
                        active={isRentAgreement}
                        onNavigate={close}
                    />

                    {/* TENANTS */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Tenants</span>
                    </div>
                    <SidebarItem
                        to="/admin/prebooking"
                        feature="pre_booking"
                        icon={<UserPlus size={18} />}
                        label="Pre-Booking"
                        badge={moduleBadges?.prebookings > 0 && (
                            <span className={getBadgeStyle(isPrebooking)}>
                                {moduleBadges.prebookings > 99 ? '99+' : moduleBadges.prebookings}
                            </span>
                        )}
                        active={isPrebooking}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/enquiries"
                        icon={<Users size={18} />}
                        label="Enquiries"
                        badge={moduleBadges?.enquiries > 0 && (
                            <span className={getBadgeStyle(isEnquiries)}>
                                {moduleBadges.enquiries > 99 ? '99+' : moduleBadges.enquiries}
                            </span>
                        )}
                        active={isEnquiries}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/tenants"
                        icon={<NotebookText size={18} />}
                        label="Tenant Profile"
                        active={isTenantList}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/add-tenant"
                        icon={<UserCheck size={18} />}
                        label="Add Tenant"
                        active={isAddTenant}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/room-change"
                        icon={<ArrowRightLeft size={18} />}
                        label="Room Change"
                        active={isRoomChange}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/attendance"
                        icon={<ClipboardCheck size={18} />}
                        label="Attendance"
                        active={isAttendance}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/leaves"
                        feature="leave_requests"
                        icon={<Plane size={18} className="-rotate-45" />}
                        label="Leave Requests"
                        badge={moduleBadges?.leaves > 0 && (
                            <span className={getBadgeStyle(isLeaveRequests)}>
                                {moduleBadges.leaves > 99 ? '99+' : moduleBadges.leaves}
                            </span>
                        )}
                        active={isLeaveRequests}
                        onNavigate={close}
                    />

                    {/* STAFF */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Staff</span>
                    </div>
                    <SidebarItem
                        to="/admin/staff"
                        feature="staff_management"
                        icon={<Users size={18} />}
                        label="Staff Profile"
                        active={isStaffDirectory}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/add-staff"
                        feature="staff_management"
                        icon={<Briefcase size={18} />}
                        label="Add Staff"
                        active={isAddStaff}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/staff-flow"
                        feature="staff_management"
                        icon={<Network size={18} />}
                        label="Staff Shift Flow"
                        active={isVisualStaff}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/staff-salary"
                        feature="salary"
                        icon={<IndianRupee size={18} />}
                        label="Staff Salary"
                        active={isStaffSalary}
                        onNavigate={close}
                    />

                    {/* OPERATIONS & FINANCE */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Operations</span>
                    </div>
                    <SidebarItem
                        to="/admin/qr-logs"
                        feature="qr_logs"
                        icon={<ScanFace size={18} />}
                        label="QR Logs"
                        active={isQRLogs}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/announcements"
                        feature="announcements"
                        icon={<BellRing size={18} />}
                        label="Announcements"
                        badge={moduleBadges?.announcements > 0 && (
                            <span className={getBadgeStyle(isAnnouncements)}>
                                {moduleBadges.announcements > 99 ? '99+' : moduleBadges.announcements}
                            </span>
                        )}
                        active={isAnnouncements}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/complaints"
                        feature="complaints"
                        icon={<AlertTriangle size={18} />}
                        label="Complaints"
                        badge={moduleBadges?.complaints > 0 && (
                            <span className={getBadgeStyle(isComplaints)}>
                                {moduleBadges.complaints > 99 ? '99+' : moduleBadges.complaints}
                            </span>
                        )}
                        active={isComplaints}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/penalties"
                        feature="penalties"
                        icon={<AlertTriangle size={18} />}
                        label="Penalties"
                        badge={moduleBadges?.penalties > 0 && (
                            <span className={getBadgeStyle(location.pathname === '/admin/penalties')}>
                                {moduleBadges.penalties > 99 ? '99+' : moduleBadges.penalties}
                            </span>
                        )}
                        active={location.pathname === '/admin/penalties'}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/visitor-passes"
                        feature="visitor_passes"
                        icon={<Contact size={18} />}
                        label="Visitor Passes"
                        badge={moduleBadges?.visitors > 0 && (
                            <span className={getBadgeStyle(isVisitorPasses)}>
                                {moduleBadges.visitors > 99 ? '99+' : moduleBadges.visitors}
                            </span>
                        )}
                        active={isVisitorPasses}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/mess-menu"
                        feature="mess_menu"
                        icon={<UtensilsCrossed size={18} />}
                        label="Mess Menu"
                        active={isMessMenu}
                        onNavigate={close}
                    />

                    {/* FINANCE */}
                    <div className="pt-5 pb-2 px-4">
                        <span className="text-[11px] font-[1000] tracking-widest text-slate-400 uppercase">Finance</span>
                    </div>
                    <SidebarItem
                        to="/admin/cash-payment"
                        icon={<CreditCard size={18} />}
                        label="Cash Payment"
                        active={isCashPayment}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/petty-cash"
                        feature="petty_cash"
                        icon={<Wallet size={18} />}
                        label="Petty Cash"
                        active={isPettyCash}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/ledger"
                        icon={<NotebookText size={18} />}
                        label="General Ledger"
                        active={isLedger}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/overdue-payments"
                        icon={<IndianRupee size={18} />}
                        label="Due Payments"
                        badge={moduleBadges?.overdue > 0 && (
                            <span className={getBadgeStyle(isOverduePayment)}>
                                {moduleBadges.overdue > 99 ? '99+' : moduleBadges.overdue}
                            </span>
                        )}
                        active={isOverduePayment}
                        onNavigate={close}
                    />
                    <SidebarItem
                        to="/admin/payment-settings"
                        feature="financial_controls"
                        icon={<Settings size={18} />}
                        label="Payment Gateways"
                        active={location.pathname.startsWith('/admin/payment-settings')}
                        onNavigate={close}
                    />
                </nav>

                <div className="p-4 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={() => setIsLogoutModalOpen(true)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm rounded-xl text-red-600 hover:bg-red-50 font-bold transition-colors cursor-pointer"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Logout Confirmation Modal */}
            <ConfirmationModal
                isOpen={isLogoutModalOpen}
                onClose={() => setIsLogoutModalOpen(false)}
                onConfirm={async () => {
                    setIsLogoutModalOpen(false);
                    if (typeof onLogout === 'function') {
                        await onLogout();
                    } else if (authLogout) {
                        await authLogout();
                    }
                }}
                title="Log out of Aavastay?"
                message="You will be safely logged out and your active session will be securely cleared."
                confirmText="Yes, Log Out"
                cancelText="Cancel"
                isDestructive={true}
            />
        </>
    );
}