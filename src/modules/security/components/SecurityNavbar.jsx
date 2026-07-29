import React, { useState, useEffect } from 'react';
import { Shield, LogOut, User, Sun, Moon } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useSecurityAuth } from '../../../context/SecurityAuthContext';
import { supabase } from '@/services/supabase';

export default function SecurityNavbar({ setSidebarOpen }) {
    const navigate = useNavigate();
    const { user, securityData } = useSecurityAuth();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark');

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.documentElement.classList.add('dark');
            setIsDark(true);
        } else if (savedTheme === 'light') {
            document.documentElement.classList.remove('dark');
            setIsDark(false);
        }
    }, []);

    const toggleTheme = () => {
        const nextDark = !isDark;
        setIsDark(nextDark);

        const applyTheme = () => {
            if (nextDark) {
                document.documentElement.classList.add('dark');
                localStorage.setItem('theme', 'dark');
            } else {
                document.documentElement.classList.remove('dark');
                localStorage.setItem('theme', 'light');
            }
        };

        if (document.startViewTransition) {
            document.startViewTransition(applyTheme);
        } else {
            applyTheme();
        }
    };

    const handleLogout = async () => {
        try {
            await supabase.auth.signOut();
            navigate('/login', { replace: true });
        } catch (err) {
            console.error("Logout failed:", err);
        }
    };

    return (
        <header className="fixed top-0 right-0 left-0 lg:left-56 h-16 bg-white/80 dark:bg-[#09090b]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#27272a] z-50 flex items-center justify-between px-4 lg:px-8 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
            {/* LEFT (Mobile: ONLY Logo | Desktop: Security Desk Title) */}
            <div className="flex items-center gap-2.5">
                {/* Mobile View: ONLY Logo */}
                <Link to="/security" className="lg:hidden flex items-center">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm border border-slate-100 dark:border-slate-800">
                        <img src="/assets/logo.svg" alt="Aavastay Logo" className="w-full h-full object-cover" />
                    </div>
                </Link>

                {/* Desktop View: Security Desk Title */}
                <div className="hidden lg:block">
                    <Link to="/security">
                        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 leading-tight hover:text-orange-600 transition-colors cursor-pointer flex items-center gap-2">
                            <Shield size={20} className="text-orange-600" /> Security Desk
                        </h2>
                    </Link>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Gate Control & Entry Monitoring
                    </p>
                </div>
            </div>

            {/* RIGHT (Desktop: Assigned Hostel & Profile Dropdown | Mobile: Theme Toggle & Avatar Link) */}
            <div className="flex items-center gap-2.5">
                {/* Assigned Hostel Badge */}
                {securityData?.hostels?.[0]?.name && (
                    <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 rounded-xl border border-orange-100 dark:border-orange-900/50 text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                        {securityData.hostels[0].name}
                    </div>
                )}

                {/* Dark / Light Mode Toggle */}
                <button
                    onClick={toggleTheme}
                    className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-amber-400 flex items-center justify-center transition-colors cursor-pointer border border-slate-200 dark:border-slate-700 active:scale-95"
                    title="Toggle Dark/Light Mode"
                >
                    {isDark ? <Sun size={16} /> : <Moon size={16} />}
                </button>

                {/* Mobile View: Quick Profile Link Avatar */}
                <Link 
                    to="/security/profile" 
                    className="lg:hidden w-8 h-8 rounded-xl bg-orange-600 text-white font-black flex items-center justify-center text-xs shadow-sm uppercase cursor-pointer overflow-hidden border border-white dark:border-slate-800"
                >
                    {securityData?.profile_photo_url ? (
                        <img src={securityData.profile_photo_url} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                        securityData?.full_name ? securityData.full_name.substring(0, 2) : 'SC'
                    )}
                </Link>

                {/* Profile Dropdown (Desktop Mode Only) */}
                <div className="relative hidden lg:block">
                    <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <div className="w-9 h-9 rounded-xl bg-orange-600 text-white font-bold flex items-center justify-center text-sm shadow-sm uppercase overflow-hidden border border-slate-100">
                            {securityData?.profile_photo_url ? (
                                <img src={securityData.profile_photo_url} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                securityData?.full_name ? securityData.full_name.substring(0, 2) : 'SC'
                            )}
                        </div>
                        <div className="text-left pr-1">
                            <div className="text-xs font-extrabold text-slate-900 leading-tight">
                                {securityData?.full_name || 'Security Personnel'}
                            </div>
                            <div className="text-[10px] font-bold text-orange-600 uppercase tracking-wider">
                                Gate Duty
                            </div>
                        </div>
                    </button>

                    {dropdownOpen && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                            <div className="px-4 py-2 border-b border-slate-100">
                                <div className="text-xs font-bold text-slate-900 truncate">{securityData?.full_name}</div>
                                <div className="text-[10px] text-slate-400 truncate">{user?.email}</div>
                            </div>
                            <Link
                                to="/security/profile"
                                onClick={() => setDropdownOpen(false)}
                                className="w-full text-left px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition-colors cursor-pointer border-b border-slate-100"
                            >
                                <User size={14} className="text-orange-600" /> My Profile
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="w-full text-left px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors cursor-pointer"
                            >
                                <LogOut size={14} /> Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
