import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, WalletCards, AlertTriangle, User, Settings, LogOut, Home,
  CalendarDays, Bell, Navigation, UtensilsCrossed, UserCheck } from 'lucide-react';
import { supabase } from '@/services/supabase';
import { useNavigate } from 'react-router-dom';
import LogoSection from '../../../components/LogoSection';

export default function StudentSidebar({ className = "hidden lg:flex fixed left-0 top-0 z-40", isAssigned }) {
    const navigate = useNavigate();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/login', { replace: true });
    };

    const navItems = [
        { name: 'Dashboard', path: '/student', icon: <LayoutDashboard size={20} />, requiresStay: false },
        { name: 'My Bookings', path: '/student/bookings', icon: <CalendarDays size={20} />, requiresStay: false },
        { name: 'Payments', path: '/student/payment', icon: <WalletCards size={20} />, requiresStay: true },
        { name: 'Leave Application', path: '/student/leave', icon: <Navigation size={20} />, requiresStay: true },
        { name: 'Visitor Pass', path: '/student/visitor-pass', icon: <UserCheck size={20} />, requiresStay: true },
        { name: 'Mess Menu', path: '/student/mess-menu', icon: <UtensilsCrossed size={20} />, requiresStay: true },
        { name: 'Complaints', path: '/student/complaints', icon: <AlertTriangle size={20} />, requiresStay: true },
        { name: 'My Profile', path: '/student/profile', icon: <User size={20} />, requiresStay: false },
        { name: 'Notifications', path: '/student/notifications', icon: <Bell size={20} />, requiresStay: true },
        { name: 'Settings', path: '/student/settings', icon: <Settings size={20} />, requiresStay: false },
    ].filter(item => !item.requiresStay || isAssigned);

    return (
        <aside className={`w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-[100dvh] flex-col transition-colors duration-200 ${className}`}>
            {/* Logo Area */}
            <div className="h-16 flex items-center px-6 border-b border-slate-100 dark:border-slate-800">
                <LogoSection size="sm" showTagline={false} extraContent={
                    <span className="text-[10px] font-bold tracking-widest uppercase text-slate-500 dark:text-slate-400 block relative translate-y-[2px]">
                        Tenant Portal
                    </span>
                } />
            </div>

            {/* Nav Links */}
            <nav className="flex-1 px-4 py-8 space-y-2 overflow-y-auto custom-scrollbar">
                {navItems.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        end={item.path === '/student'}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-sm transition-all duration-200 group ${isActive
                                ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <div className={`${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-orange-500 dark:group-hover:text-orange-400'} transition-colors`}>
                                    {item.icon}
                                </div>
                                {item.name}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* Logout */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-700 dark:hover:text-red-300 w-full transition-colors group"
                >
                    <LogOut size={20} className="text-red-500 dark:text-red-400 group-hover:text-red-600 dark:group-hover:text-red-300 transition-colors" />
                    Logout
                </button>
            </div>
        </aside>
    );
}
