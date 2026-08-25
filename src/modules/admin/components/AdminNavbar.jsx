import React, { useState, useRef, useEffect } from 'react';
import { 
    Bell, Search, Menu, BellOff, User, CreditCard, 
    ShieldCheck, Settings, LogOut, Building2, ChevronRight, Crown 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import NotificationItem from '../../../components/NotificationItem';
import TempPasswordModal from '../../../components/TempPasswordModal';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useSubscription } from '@/context/SubscriptionContext';
import { supabase } from '@/services/supabase';

export default function AdminNavbar({ userName: propUserName, userRole = 'admin', onToggleSidebar }) {
    const { user, userName: authUserName, hostels, logout } = useAdminAuth();
    const { subscription, selectedHostelId } = useSubscription();

    const effectiveUserName = propUserName && propUserName !== 'Admin' ? propUserName : (authUserName || propUserName || 'Admin');
    const displayRole = userRole.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const planName = (subscription?.plan?.name || subscription?.plan?.code || 'Uday').toUpperCase();

    // Active property / hostel
    const currentHostel = hostels?.find(h => h.id === selectedHostelId) || hostels?.[0] || null;
    const hostelName = currentHostel?.name || currentHostel?.hostel_name || 'Primary Property';

    const navigate = useNavigate();
    const dropdownRef = useRef(null);
    const profileDropdownRef = useRef(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    // Profile photo state with fallback
    const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
    const [imgError, setImgError] = useState(false);

    const {
        unreadCount, notifications, loading,
        markAsRead, removeNotification, refresh
    } = useAdminNotifications();

    // Fetch and resolve Admin Profile Photo URL
    useEffect(() => {
        let isMounted = true;

        const loadPhoto = async (overrideUrl) => {
            if (overrideUrl) {
                if (isMounted) {
                    setProfilePhotoUrl(overrideUrl);
                    setImgError(false);
                }
                return;
            }

            if (!user) return;

            try {
                // Check metadata first
                const metaUrl = user?.user_metadata?.admin_profile_url;

                // Also check database for the most up-to-date photo URL
                const { data } = await supabase
                    .from('admins')
                    .select('admin_profile_url')
                    .eq('id', user.id)
                    .maybeSingle();

                const rawUrl = data?.admin_profile_url || metaUrl || '';

                if (!rawUrl) {
                    if (isMounted) setProfilePhotoUrl(null);
                    return;
                }

                // If already a valid signed/public URL
                if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
                    const tokenMatch = String(rawUrl).match(/token=([^&]+)/);
                    if (tokenMatch) {
                        try {
                            const payload = JSON.parse(
                                atob(tokenMatch[1].split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
                            );
                            if (typeof payload.exp === 'number' && payload.exp > Date.now() / 1000) {
                                if (isMounted) {
                                    setProfilePhotoUrl(rawUrl);
                                    setImgError(false);
                                }
                                return;
                            }
                        } catch (e) {
                            // ignore token parse failure
                        }
                    } else {
                        if (isMounted) {
                            setProfilePhotoUrl(rawUrl);
                            setImgError(false);
                        }
                        return;
                    }
                }

                // Extract path from bucket URL
                const pathMatch = String(rawUrl).match(/\/object\/(?:sign|public)\/admin_profiles\/([^?#]+)/);
                const path = pathMatch ? decodeURIComponent(pathMatch[1]) : rawUrl;

                if (path && !path.includes('{') && !path.includes('}') && !path.includes(' ')) {
                    const { data: signedData } = await supabase.storage
                        .from('admin_profiles')
                        .createSignedUrl(path, 315360000); // 10 years

                    if (signedData?.signedUrl && isMounted) {
                        setProfilePhotoUrl(signedData.signedUrl);
                        setImgError(false);
                        return;
                    }
                }

                if (isMounted) {
                    setProfilePhotoUrl(rawUrl || null);
                    setImgError(false);
                }
            } catch (err) {
                console.error('Failed to load admin navbar photo:', err);
                if (isMounted) setProfilePhotoUrl(null);
            }
        };

        loadPhoto();

        // Listen for realtime photo updates from AdminProfile
        const handleProfileUpdate = (e) => {
            if (e.detail?.photoUrl) {
                loadPhoto(e.detail.photoUrl);
            } else {
                loadPhoto();
            }
        };

        window.addEventListener('admin_profile_photo_updated', handleProfileUpdate);
        return () => {
            isMounted = false;
            window.removeEventListener('admin_profile_photo_updated', handleProfileUpdate);
        };
    }, [user]);

    // Refresh dropdown contents when opened
    useEffect(() => {
        if (dropdownOpen && refresh) refresh();
    }, [dropdownOpen, refresh]);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
            if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
                setProfileMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleNavigate = (path) => {
        setProfileMenuOpen(false);
        navigate(path);
    };

    return (
        <>
            <TempPasswordModal onNavigateToSecurity={() => navigate('/admin/profile?tab=security')} />
            <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 font-body fixed top-0 right-0 left-0 lg:left-[211px] z-50">

                {/* Mobile Left: Aavastay Logo */}
                <div className="flex lg:hidden items-center gap-2">
                    <img
                        src="/assets/logo.svg"
                        alt="Aavastay Logo"
                        className="w-8 h-8 object-cover rounded-lg"
                    />
                    <span className="text-lg font-[1000] text-slate-900 tracking-tight">
                        Aavastay
                    </span>
                </div>

                {/* Desktop Center: Search Bar */}
                <div className="hidden lg:flex flex-1 justify-center">
                    <div className="relative w-full max-w-lg">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            placeholder="Search complaints, finance, IDs..."
                            className="w-full pl-11 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-[13px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all hover:bg-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)]"
                        />
                    </div>
                </div>

                {/* Right Flow */}
                <div className="flex items-center gap-4 lg:gap-6">

                    {/* Notification Bell Dropdown */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="relative text-slate-500 hover:text-orange-600 transition-colors p-1"
                        >
                            <Bell size={20} />
                            {unreadCount > 0 && (
                                <span className="absolute top-0 right-0 flex items-center justify-center min-w-[16px] h-4 bg-red-500 text-white text-[9px] font-bold rounded-full translate-x-1/3 -translate-y-1/3 border-2 border-white px-1 leading-none">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>

                        <AnimatePresence>
                            {dropdownOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    transition={{ duration: 0.2 }}
                                    className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[72px] sm:top-full sm:mt-3 sm:w-96 bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden flex flex-col z-[100] origin-top-right"
                                >
                                    {/* Header */}
                                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                                        <div className="flex items-center gap-2">
                                            <span className="font-black text-slate-900 text-base">Notifications</span>
                                            {unreadCount > 0 && (
                                                <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded-md text-xs font-bold">
                                                    {unreadCount} new
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Body */}
                                    <div className="max-h-[60vh] overflow-y-auto">
                                        {loading && notifications.length === 0 ? (
                                            <div className="flex items-center justify-center py-10">
                                                <div className="w-5 h-5 border-2 border-slate-200 border-t-orange-500 rounded-full animate-spin" />
                                            </div>
                                        ) : notifications.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                                                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                                                    <BellOff className="text-slate-300" size={24} />
                                                </div>
                                                <p className="text-sm font-bold text-slate-900">No notifications yet</p>
                                                <p className="text-xs font-medium text-slate-500 mt-1">We'll let you know when there's an update.</p>
                                            </div>
                                        ) : (
                                            notifications.map(n => (
                                                <NotificationItem
                                                    key={n.id}
                                                    n={n}
                                                    onRead={markAsRead}
                                                    onDelete={removeNotification}
                                                />
                                            ))
                                        )}
                                    </div>

                                    {/* Footer */}
                                    <div className="p-2 border-t border-slate-100 bg-slate-50/50">
                                        <button
                                            onClick={() => { setDropdownOpen(false); navigate('/admin/notifications'); }}
                                            className="w-full py-2 text-sm font-bold text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded-xl transition-colors"
                                        >
                                            See all notifications
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Mobile Hamburger Menu */}
                    <button
                        onClick={onToggleSidebar}
                        className="lg:hidden text-slate-500 hover:text-orange-600"
                    >
                        <Menu size={24} />
                    </button>

                    {/* Desktop User Profile Block / Trigger & Floating Modal */}
                    <div className="relative" ref={profileDropdownRef}>
                        <button
                            type="button"
                            onClick={() => {
                                setProfileMenuOpen(prev => !prev);
                                setDropdownOpen(false);
                            }}
                            className="hidden lg:flex items-center gap-3 border-l border-slate-200 pl-6 cursor-pointer group focus:outline-none select-none text-left"
                        >
                            {profilePhotoUrl && !imgError ? (
                                <img
                                    src={profilePhotoUrl}
                                    alt={effectiveUserName}
                                    onError={() => setImgError(true)}
                                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-sm shrink-0 group-hover:ring-2 group-hover:ring-orange-500/30 transition-all"
                                />
                            ) : (
                                <div className="w-9 h-9 rounded-full bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600 shadow-sm shrink-0 group-hover:bg-orange-100 transition-colors">
                                    <svg 
                                        className="w-5 h-5 text-orange-600" 
                                        viewBox="0 0 24 24" 
                                        fill="none" 
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path 
                                            d="M12 12C14.2091 12 16 10.2091 16 8C16 5.79086 14.2091 4 12 4C9.79086 4 8 5.79086 8 8C8 10.2091 9.79086 12 12 12Z" 
                                            fill="currentColor" 
                                        />
                                        <path 
                                            d="M12 14C7.58172 14 4 17.5817 4 22H20C20 17.5817 16.4183 14 12 14Z" 
                                            fill="currentColor" 
                                            opacity="0.8"
                                        />
                                    </svg>
                                </div>
                            )}
                            <div className="hidden lg:block">
                                <p className="text-sm font-bold text-slate-900 leading-none group-hover:text-orange-600 transition-colors">{effectiveUserName}</p>
                                <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-bold">{displayRole}</p>
                            </div>
                        </button>

                        {/* Floating Profile Modal */}
                        <AnimatePresence>
                            {profileMenuOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.96 }}
                                    transition={{ duration: 0.18, ease: "easeOut" }}
                                    className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[72px] sm:top-full sm:mt-3 sm:w-[350px] bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.12)] border border-slate-100 p-5 z-[100] origin-top-right flex flex-col gap-4 font-body"
                                >
                                    {/* Top User Info Card */}
                                    <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                                        {profilePhotoUrl && !imgError ? (
                                            <img
                                                src={profilePhotoUrl}
                                                alt={effectiveUserName}
                                                onError={() => setImgError(true)}
                                                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-sm shrink-0"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600 shadow-sm shrink-0">
                                                <svg className="w-6 h-6 text-orange-600" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M12 12C14.2091 12 16 10.2091 16 8C16 5.79086 14.2091 4 12 4C9.79086 4 8 5.79086 8 8C8 10.2091 9.79086 12 12 12Z" fill="currentColor" />
                                                    <path d="M12 14C7.58172 14 4 17.5817 4 22H20C20 17.5817 16.4183 14 12 14Z" fill="currentColor" opacity="0.8" />
                                                </svg>
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <h4 className="text-[15px] font-black text-slate-900 truncate leading-tight">
                                                {effectiveUserName}
                                            </h4>
                                            <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                                                {user?.email || 'admin@aavastay.com'}
                                            </p>
                                            <div className="flex items-center gap-2 mt-2">
                                                <span className="px-2 py-0.5 bg-slate-900 text-white rounded-md text-[10px] font-black uppercase tracking-wider">
                                                    {displayRole}
                                                </span>
                                                <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                                                    <Crown size={10} className="text-orange-600" />
                                                    {planName}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Current Property Card */}
                                    <div 
                                        onClick={() => handleNavigate('/admin/hostel-details')}
                                        className="bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 rounded-2xl p-3 flex items-center justify-between cursor-pointer transition-all group"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shrink-0 shadow-xs group-hover:border-orange-200 group-hover:text-orange-600 transition-colors">
                                                <Building2 size={16} />
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block leading-none mb-1">
                                                    Current Property
                                                </span>
                                                <p className="text-xs font-bold text-slate-800 truncate leading-tight">
                                                    {hostelName}
                                                </p>
                                            </div>
                                        </div>
                                        <ChevronRight size={14} className="text-slate-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                                    </div>

                                    {/* Menu Links */}
                                    <div className="flex flex-col gap-1">
                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/profile?tab=general')}
                                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-500 transition-colors">
                                                    <User size={14} />
                                                </div>
                                                <span className="text-[13px] font-bold">Account & Profile</span>
                                            </div>
                                            <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-600 transition-colors" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/profile?tab=subscription')}
                                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-500 transition-colors">
                                                    <CreditCard size={14} />
                                                </div>
                                                <span className="text-[13px] font-bold">Subscription & Billing</span>
                                            </div>
                                            <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-orange-50 text-orange-600 rounded-md">
                                                {planName}
                                            </span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/profile?tab=security')}
                                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-500 transition-colors">
                                                    <ShieldCheck size={14} />
                                                </div>
                                                <span className="text-[13px] font-bold">Security & Password</span>
                                            </div>
                                            <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-600 transition-colors" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/settings')}
                                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-500 transition-colors">
                                                    <Settings size={14} />
                                                </div>
                                                <span className="text-[13px] font-bold">Hostel Settings</span>
                                            </div>
                                            <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-600 transition-colors" />
                                        </button>
                                    </div>

                                    {/* Logout Action */}
                                    <div className="pt-2 border-t border-slate-100">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setProfileMenuOpen(false);
                                                logout();
                                            }}
                                            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 text-xs font-black transition-all active:scale-[0.99]"
                                        >
                                            <LogOut size={14} />
                                            <span>Log Out</span>
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </header>
            {/* Transparent spacer to prevent content from sliding under the newly fixed navbar */}
            <div className="h-16 shrink-0 w-full pointer-events-none" />
        </>
    );
}

