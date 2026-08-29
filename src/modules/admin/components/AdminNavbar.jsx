import React, { useState, useRef, useEffect } from 'react';
import { 
    Bell, 
    MagnifyingGlass, 
    List, 
    BellSlash, 
    User, 
    CreditCard, 
    ShieldCheck, 
    Gear, 
    SignOut, 
    Buildings, 
    CaretRight, 
    LockKey, 
    Devices, 
    CheckCircle
} from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import NotificationItem from '../../../components/NotificationItem';
import TempPasswordModal from '../../../components/TempPasswordModal';
import ConfirmationModal from '@/components/ConfirmationModal';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useSubscription } from '@/context/SubscriptionContext';
import { supabase } from '@/services/supabase';

export default function AdminNavbar({ userName: propUserName, userRole = 'admin', onToggleSidebar }) {
    const { user, userName: authUserName, hostels, logout } = useAdminAuth();
    const { subscription, selectedHostelId } = useSubscription();

    const effectiveUserName = propUserName && propUserName !== 'Admin' ? propUserName : (authUserName || propUserName || 'Admin');
    const displayRole = userRole.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const planName = (subscription?.plan?.name || subscription?.plan?.code || 'Uday').toUpperCase();
    const isPlanPaid = subscription?.plan?.code === 'vistaar';

    // Active property / hostel
    const currentHostel = hostels?.find(h => h.id === selectedHostelId) || hostels?.[0] || null;
    const hostelName = currentHostel?.name || currentHostel?.hostel_name || 'Primary Property';
    const totalBranches = hostels?.length || 1;

    const navigate = useNavigate();
    const dropdownRef = useRef(null);
    const profileDropdownRef = useRef(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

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
            <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between pl-4 pr-3 lg:px-8 font-body fixed top-0 right-0 left-0 lg:left-[211px] z-50">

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
                        <MagnifyingGlass className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={17} weight="bold" />
                        <input
                            type="text"
                            placeholder="Search complaints, finance, IDs..."
                            className="w-full pl-11 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-[13px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all hover:bg-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)]"
                        />
                    </div>
                </div>

                {/* Right Flow - tightened to reduce toggle's right padding */}
                <div className="flex items-center gap-3 lg:gap-6">

                    {/* Notification Bell Dropdown */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="relative text-slate-500 hover:text-orange-600 transition-colors p-1 cursor-pointer"
                        >
                            <Bell size={21} weight="duotone" />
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
                                                    <BellSlash className="text-slate-300" size={24} weight="duotone" />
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
                                            className="w-full py-2 text-sm font-bold text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded-xl transition-colors cursor-pointer"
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
                        className="lg:hidden text-slate-500 hover:text-orange-600 p-1 -mr-1 -ml-1 cursor-pointer"
                    >
                        <List size={24} weight="bold" />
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
                            <div className="relative shrink-0">
                                {profilePhotoUrl && !imgError ? (
                                    <img
                                        src={profilePhotoUrl}
                                        alt={effectiveUserName}
                                        onError={() => setImgError(true)}
                                        className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-sm shrink-0 group-hover:ring-2 group-hover:ring-orange-500/30 transition-all"
                                    />
                                ) : (
                                    <div className="w-9 h-9 rounded-full bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600 shadow-sm shrink-0 group-hover:bg-orange-100 transition-colors font-black text-xs">
                                        {effectiveUserName.slice(0, 2).toUpperCase()}
                                    </div>
                                )}
                                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                            </div>
                            <div className="hidden lg:block">
                                <p className="text-sm font-bold text-slate-900 leading-none group-hover:text-orange-600 transition-colors">{effectiveUserName}</p>
                                <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-bold">{displayRole}</p>
                            </div>
                        </button>

                        {/* Floating Profile Modal (High-Value Redesign with Phosphor Icons & No Crown) */}
                        <AnimatePresence>
                            {profileMenuOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                                    transition={{ duration: 0.16, ease: "easeOut" }}
                                    className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[72px] sm:top-full sm:mt-3 sm:w-[370px] bg-white rounded-3xl shadow-[0_25px_60px_-15px_rgba(15,23,42,0.18)] border border-slate-200/90 p-4 sm:p-5 z-[100] origin-top-right flex flex-col gap-3.5 font-body"
                                >
                                    {/* Top User Info Card */}
                                    <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
                                        <div className="relative shrink-0">
                                            {profilePhotoUrl && !imgError ? (
                                                <img
                                                    src={profilePhotoUrl}
                                                    alt={effectiveUserName}
                                                    onError={() => setImgError(true)}
                                                    className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-sm"
                                                />
                                            ) : (
                                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 flex items-center justify-center text-orange-600 font-black text-base shadow-xs">
                                                    {effectiveUserName.slice(0, 2).toUpperCase()}
                                                </div>
                                            )}
                                            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full shadow-2xs" />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <h4 className="text-[14px] font-black text-slate-900 truncate leading-tight">
                                                    {effectiveUserName}
                                                </h4>
                                                <CheckCircle size={14} weight="fill" className="text-emerald-600 shrink-0" />
                                            </div>
                                            <p className="text-[11px] text-slate-500 font-semibold truncate mt-0.5">
                                                {user?.email || 'admin@aavastay.com'}
                                            </p>
                                            
                                            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                                <span className="px-2 py-0.5 bg-slate-900 text-white rounded-md text-[9px] font-black uppercase tracking-wider">
                                                    {displayRole}
                                                </span>
                                                <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${
                                                    isPlanPaid 
                                                        ? 'bg-orange-50 text-orange-700 border-orange-200' 
                                                        : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                                }`}>
                                                    {planName} PLAN
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Active Property Card (Verified Route to All Hostels) */}
                                    <div 
                                        onClick={() => handleNavigate('/admin/hostels')}
                                        className="bg-slate-50 hover:bg-orange-50/50 border border-slate-200/80 hover:border-orange-200 rounded-2xl p-3 flex items-center justify-between cursor-pointer transition-all group shadow-2xs"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 shadow-2xs group-hover:border-orange-200 group-hover:text-orange-600 transition-colors">
                                                <Buildings size={16} weight="duotone" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">
                                                        Active Property
                                                    </span>
                                                    <span className="text-[8px] font-black px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800">
                                                        LIVE
                                                    </span>
                                                </div>
                                                <p className="text-xs font-black text-slate-900 truncate leading-tight mt-0.5">
                                                    {hostelName}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0 ml-2">
                                            <span className="text-[10px] font-bold text-slate-400 font-mono">
                                                {totalBranches} {totalBranches === 1 ? 'branch' : 'branches'}
                                            </span>
                                            <CaretRight size={13} weight="bold" className="text-slate-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition-all" />
                                        </div>
                                    </div>

                                    {/* Verified Functional Navigation Links */}
                                    <div className="flex flex-col gap-0.5 pt-0.5">
                                        {/* 1. Account & Profile */}
                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/profile?tab=general')}
                                            className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-600 transition-colors shrink-0">
                                                    <User size={14} weight="duotone" />
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="text-xs font-black text-slate-800 group-hover:text-slate-900 block leading-snug">
                                                        Account & Profile
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-semibold block leading-none">
                                                        Personal credentials & contact
                                                    </span>
                                                </div>
                                            </div>
                                            <CaretRight size={13} weight="bold" className="text-slate-300 group-hover:text-slate-600 transition-colors shrink-0" />
                                        </button>

                                        {/* 2. Subscription & Licensing */}
                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/profile?tab=subscription')}
                                            className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-600 transition-colors shrink-0">
                                                    <CreditCard size={14} weight="duotone" />
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="text-xs font-black text-slate-800 group-hover:text-slate-900 block leading-snug">
                                                        Subscription & Licenses
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-semibold block leading-none">
                                                        Entitlements, renewal & ledger
                                                    </span>
                                                </div>
                                            </div>
                                            <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-orange-100 text-orange-700 rounded-md font-mono shrink-0">
                                                {planName}
                                            </span>
                                        </button>

                                        {/* 3. Security & Password */}
                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/profile?tab=security')}
                                            className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-600 transition-colors shrink-0">
                                                    <LockKey size={14} weight="duotone" />
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="text-xs font-black text-slate-800 group-hover:text-slate-900 block leading-snug">
                                                        Security & Credentials
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-semibold block leading-none">
                                                        Password & recovery access
                                                    </span>
                                                </div>
                                            </div>
                                            <CaretRight size={13} weight="bold" className="text-slate-300 group-hover:text-slate-600 transition-colors shrink-0" />
                                        </button>

                                        {/* 4. Active Sessions */}
                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/profile?tab=sessions')}
                                            className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-600 transition-colors shrink-0">
                                                    <Devices size={14} weight="duotone" />
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="text-xs font-black text-slate-800 group-hover:text-slate-900 block leading-snug">
                                                        Login Sessions & Devices
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-semibold block leading-none">
                                                        Authorized browsers & tokens
                                                    </span>
                                                </div>
                                            </div>
                                            <CaretRight size={13} weight="bold" className="text-slate-300 group-hover:text-slate-600 transition-colors shrink-0" />
                                        </button>

                                        {/* 5. System & Branch Settings */}
                                        <button
                                            type="button"
                                            onClick={() => handleNavigate('/admin/settings')}
                                            className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition-colors group text-left cursor-pointer"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 flex items-center justify-center text-slate-600 transition-colors shrink-0">
                                                    <Gear size={14} weight="duotone" />
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="text-xs font-black text-slate-800 group-hover:text-slate-900 block leading-snug">
                                                        Hostel System Settings
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-semibold block leading-none">
                                                        Rules, notifications & config
                                                    </span>
                                                </div>
                                            </div>
                                            <CaretRight size={13} weight="bold" className="text-slate-300 group-hover:text-slate-600 transition-colors shrink-0" />
                                        </button>
                                    </div>

                                    {/* Logout Action */}
                                    <div className="pt-2 border-t border-slate-100">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setProfileMenuOpen(false);
                                                setIsLogoutModalOpen(true);
                                            }}
                                            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 text-xs font-black transition-all active:scale-[0.99] cursor-pointer shadow-2xs border border-rose-100"
                                        >
                                            <SignOut size={15} weight="bold" />
                                            <span>Sign Out of Account</span>
                                        </button>
                                    </div>

                                    {/* Footer / Version Number 1.0.1 */}
                                    <div className="pt-1 flex items-center justify-between text-[10px] font-bold text-slate-400 border-t border-slate-100">
                                        <span className="flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                                            <span>Systems Operational</span>
                                        </span>
                                        <span className="font-mono text-slate-500 font-extrabold">
                                            v1.0.1
                                        </span>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </header>

            {/* Logout Confirmation Modal */}
            <ConfirmationModal
                isOpen={isLogoutModalOpen}
                onClose={() => setIsLogoutModalOpen(false)}
                onConfirm={async () => {
                    setIsLogoutModalOpen(false);
                    await logout();
                }}
                title="Log out of Aavastay?"
                message="You will be safely logged out and your active session will be securely cleared."
                confirmText="Yes, Log Out"
                cancelText="Cancel"
                isDestructive={true}
            />

            {/* Transparent spacer to prevent content from sliding under the newly fixed navbar */}
            <div className="h-16 shrink-0 w-full pointer-events-none" />
        </>
    );
}

