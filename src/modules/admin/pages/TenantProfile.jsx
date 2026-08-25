import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import Toast from '../components/Toast';
import {
    Search, User, Hash, Phone, Mail, Building2, Calendar, BookOpen, Shield, CheckCircle2, History, Contact, Layers, ArrowRight, DoorOpen, ArrowDown, ArrowRightLeft, LogOut, Printer, Download, Edit3, FileText, Image as ImageIcon, Eye, EyeOff, Lock, CreditCard
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmationModal from '../../../components/ConfirmationModal';
import EarlyCheckoutModal from '../components/EarlyCheckoutModal';
import { useTenantProfile } from '../hooks/useTenantProfile';
import { BoxDetail, InfoRow } from '../utils/tenantProfileComponents';
import { useSubscription } from '@/context/SubscriptionContext';

export default function TenantProfile() {
    const navigate = useNavigate();
    const { userName, logout } = useAdminAuth();
    const { subscriptionForHostel, requestUpgrade } = useSubscription();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [showAadhaarFront, setShowAadhaarFront] = useState(false);
    const [showAadhaarBack, setShowAadhaarBack] = useState(false);

    const {
        toastConfig, setToastConfig,
        localTenantId, setLocalTenantId,
        isSearching,
        profileData,
        paymentData,
        profilePhotoUrl,
        aadhaarFrontUrl,
        aadhaarBackUrl,
        isCheckoutModalOpen, setIsCheckoutModalOpen,
        isCheckingOut,
        handleDownloadPDF,
        handleSearch,
        handlePreCheckout,
        handleCheckout,
        earlyCheckoutData,
        isEarlyCheckoutModalOpen, setIsEarlyCheckoutModalOpen
    } = useTenantProfile();

    // Uday (free) plan: Tenant Profile is VIEW-ONLY - edits, transfers and
    // checkout require a paid plan on the tenant's hostel.
    const profileHostelId = profileData?.stay_data?.hostel_id || null;
    const isUdayForProfile = profileHostelId
        ? (subscriptionForHostel(profileHostelId)?.plan?.code || 'uday') === 'uday'
        : false;
    const blockEdit = (actionLabel, messageOverride) => requestUpgrade('tenant_profile', {
        title: `${actionLabel} - Paid Feature`,
        message: messageOverride || 'Tenant Profile editing is view-only on the Uday plan. Upgrade your subscription to manage this tenant.'
    });

    return (
        <div className="flex h-screen print:h-auto bg-[#F8FAFC] print:bg-white font-body selection:bg-orange-100 selection:text-orange-600 overflow-hidden print:overflow-visible">
            <div className="print:hidden">
                <AdminSidebar
                    onLogout={logout}
                    isOpen={isMobileSidebarOpen}
                    setIsOpen={setIsMobileSidebarOpen}
                />
            </div>

            <div className="flex-1 flex flex-col min-w-0 lg:pl-[211px] print:pl-0 transition-all duration-300 print:block">
                <div className="print:hidden">
                    <AdminNavbar
                        userName={userName || 'Admin'}
                        userRole="admin"
                        onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                    />
                </div>

                <main className="flex-1 overflow-y-auto print:overflow-visible print:h-auto p-4 sm:p-8 print:p-0 relative" id="tenant-profile-content">
                    <div className="max-w-7xl mx-auto space-y-8">
                        <div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Tenant Profile</h1>
                            <p className="text-slate-500 mt-1 font-medium">Search and view comprehensive details of an active tenant.</p>
                        </div>

                        {/* SEARCH FIELD */}
                        <div id="admin-search-bar" className="bg-white border border-slate-200 rounded-[2rem] p-8 shadow-sm relative overflow-hidden print:hidden">
                            <div className="absolute top-0 right-0 w-[211px] h-64 bg-orange-50 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2" />
                            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-end gap-4 max-w-2xl">
                                <div className="flex-1 space-y-2 w-full">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">ENTER LOCAL TENANT ID</label>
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
                                    disabled={!localTenantId.trim() || isSearching}
                                    className="w-full sm:w-auto bg-slate-900 hover:bg-orange-600 text-white font-bold h-14 px-8 rounded-2xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isSearching ? <span className="animate-spin text-lg">⚙</span> : <Search size={20} />}
                                    Search
                                </button>
                            </form>
                        </div>

                        {/* PROFILE DISPLAY */}
                        <AnimatePresence>
                            {profileData && profileData.stay_data && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                    className="grid grid-cols-1 xl:grid-cols-3 gap-6"
                                >
                                    {profileData.stay_data.status !== 'Active' && (
                                        <div className="xl:col-span-3 bg-rose-50 border border-rose-200 text-rose-700 px-6 py-4 rounded-2xl flex items-center justify-between shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-rose-100 rounded-full flex items-center justify-center text-rose-600 shrink-0">
                                                    <LogOut size={20} />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-lg leading-tight">Tenant has exited the hostel</h3>
                                                    <p className="text-xs font-semibold text-rose-500/80">
                                                        This stay record is closed. Status: {profileData.stay_data.status}
                                                    </p>
                                                </div>
                                            </div>
                                            {profileData.stay_data.left_at && (
                                                <div className="text-right">
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-rose-400 mb-0.5">Checkout Date</p>
                                                    <p className="font-bold">{new Date(profileData.stay_data.left_at).toLocaleDateString('en-GB')}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* LEFT COL: IDENTIFICATION & STATUS */}
                                    <div className="xl:col-span-1 space-y-6">
                                        {/* Identity Card */}
                                        <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm overflow-hidden relative">
                                            {/* Photo Handling */}
                                            <div className="aspect-square bg-slate-100 rounded-2xl overflow-hidden mb-6 relative group flex items-center justify-center border-2 border-slate-50">
                                                {profilePhotoUrl ? (
                                                    <img src={profilePhotoUrl} alt="Tenant" className="w-full h-full object-cover" />
                                                ) : (
                                                    <User size={64} className="text-slate-300" />
                                                )}
                                                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur text-xs font-bold px-3 py-1.5 rounded-full text-slate-700 shadow-sm">
                                                    {profileData.stay_data.aava_id}
                                                </div>
                                            </div>

                                            <h2 className="text-2xl font-[1000] text-slate-900">{profileData.stay_data.full_name}</h2>
                                            <div className="flex flex-wrap gap-2 mt-3">
                                                {profileData.stay_data.status === 'Active' ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-bold">
                                                        <CheckCircle2 size={14} /> Active Resident
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold">
                                                        <LogOut size={14} /> {profileData.stay_data.status}
                                                    </span>
                                                )}
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold uppercase tracking-wider">
                                                    {profileData.stay_data.local_tenant_id}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Contact Methods */}
                                        <div className="bg-[#ea580c] text-white rounded-[2rem] p-6 shadow-md border border-orange-500 overflow-hidden">
                                            <h3 className="text-sm font-bold tracking-widest uppercase text-white/80 mb-5">Primary Contact</h3>

                                            <div className="space-y-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white shadow-inner">
                                                        <Phone size={18} />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] sm:text-xs font-bold text-orange-100 uppercase tracking-widest mb-0.5">Mobile Number</p>
                                                        <p className="font-semibold text-white tracking-wide">{profileData.stay_data.mobile}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white shadow-inner">
                                                        <Mail size={18} />
                                                    </div>
                                                    <div className="truncate pr-4">
                                                        <p className="text-[10px] sm:text-xs font-bold text-orange-100 uppercase tracking-widest mb-0.5">Email Address</p>
                                                        <p className="font-semibold text-white truncate">{profileData.stay_data.email}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Actions -> Moved to Left Column */}
                                        <div id="admin-actions-bar" className="print:hidden bg-[#ea580c] border border-orange-500 rounded-[2rem] p-6 shadow-md flex flex-col gap-6 overflow-hidden">
                                            <div className="text-center md:text-left z-10 w-full">
                                                <div className="inline-flex items-center justify-center md:justify-start gap-2 px-3 py-1.5 bg-white/20 backdrop-blur-sm rounded-full text-white text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-3">
                                                    <Shield size={14} /> Quick Actions
                                                </div>
                                                <h3 className="text-xl sm:text-2xl font-[1000] text-white tracking-tight leading-none mb-2">Manage Stay Record</h3>
                                                <p className="text-orange-100 text-[10px] sm:text-xs font-semibold">Execute essential operations for this profile.</p>
                                            </div>

                                            <div className="w-full grid grid-cols-2 gap-3 z-10 shrink-0">
                                                <>
                                                    <button
                                                        onClick={() => isUdayForProfile ? blockEdit('Print', 'Printing tenant profiles is available on the Vistaar plan. Upgrade your subscription to unlock it.') : window.print()}
                                                            className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl font-bold transition-all active:scale-95 bg-indigo-400 hover:bg-indigo-500 text-white shadow-[inset_-2px_-3px_6px_rgba(0,0,0,0.2),inset_2px_3px_6px_rgba(255,255,255,0.4),0_4px_8px_rgba(0,0,0,0.15)]"
                                                        >
                                                            <Printer size={16} />
                                                            <span className="text-xs">Print</span>
                                                            {isUdayForProfile && <Lock size={12} className="shrink-0" />}
                                                        </button>

                                                        <button
                                                            onClick={() => isUdayForProfile ? blockEdit('PDF', 'Downloading tenant profile PDFs is available on the Vistaar plan. Upgrade your subscription to unlock it.') : handleDownloadPDF}
                                                            className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl font-bold transition-all active:scale-95 bg-emerald-400 hover:bg-emerald-500 text-white shadow-[inset_-2px_-3px_6px_rgba(0,0,0,0.2),inset_2px_3px_6px_rgba(255,255,255,0.4),0_4px_8px_rgba(0,0,0,0.15)]"
                                                        >
                                                            <Download size={16} />
                                                            <span className="text-xs">PDF</span>
                                                            {isUdayForProfile && <Lock size={12} className="shrink-0" />}
                                                        </button>

                                                        <button
                                                            onClick={() => isUdayForProfile ? blockEdit('Edit Details') : setToastConfig({ message: 'Edit functionalities are coming soon!', type: 'info' })}
                                                            className="col-span-2 flex items-center justify-center gap-2 p-3 rounded-2xl font-bold transition-all active:scale-95 bg-amber-400 hover:bg-amber-500 text-white shadow-[inset_-2px_-3px_6px_rgba(0,0,0,0.2),inset_2px_3px_6px_rgba(255,255,255,0.4),0_4px_8px_rgba(0,0,0,0.15)]"
                                                        >
                                                            <Edit3 size={16} />
                                                            <span className="text-xs">Edit Details</span>
                                                            {isUdayForProfile && <Lock size={12} className="shrink-0" />}
                                                        </button>
                                                    </>

                                                {profileData.stay_data.status === 'Active' && (
                                                    <>
                                                        <button
                                                                onClick={() => isUdayForProfile ? blockEdit('Transfer Room') : navigate(`/admin/room-change?id=${profileData?.stay_data?.local_tenant_id || ''}`)}
                                                                className="col-span-2 flex items-center justify-center gap-2 p-3 rounded-2xl font-black transition-all active:scale-95 bg-sky-400 hover:bg-sky-500 text-white shadow-[inset_-2px_-3px_6px_rgba(0,0,0,0.2),inset_2px_3px_6px_rgba(255,255,255,0.4),0_4px_8px_rgba(0,0,0,0.15)]"
                                                            >
                                                                <ArrowRightLeft size={16} />
                                                                <span className="text-xs">Transfer Room</span>
                                                                {isUdayForProfile && <Lock size={12} className="shrink-0" />}
                                                            </button>

                                                        <button
                                                            onClick={handlePreCheckout}
                                                            className="col-span-2 flex items-center justify-center gap-2 p-3 rounded-2xl font-black transition-all active:scale-95 bg-rose-500 hover:bg-rose-600 text-white shadow-[inset_-2px_-3px_6px_rgba(0,0,0,0.2),inset_2px_3px_6px_rgba(255,255,255,0.4),0_4px_8px_rgba(0,0,0,0.15)]"
                                                        >
                                                            <LogOut size={16} />
                                                            <span className="text-xs">Checkout Tenant</span>
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* MIDDLE & RIGHT COL: DETAILS */}
                                    <div className="xl:col-span-2 space-y-6">

                                        {/* Current Room Allocation */}
                                        <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-8 shadow-sm">
                                            <div className="flex items-center gap-3 mb-6">
                                                <Building2 className="text-orange-500" size={24} />
                                                <h2 className="text-xl font-bold text-slate-900">Current Allocation</h2>
                                            </div>

                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                <BoxDetail label="Hostel" value={profileData.stay_data.hostel_name} icon={<Building2 size={16} />} />
                                                <BoxDetail label="Floor" value={profileData.stay_data.floor_name} icon={<Layers size={16} />} />
                                                <BoxDetail label="Room" value={profileData.stay_data.room_number?.toString()} icon={<DoorOpen size={16} />} isBold />
                                                <BoxDetail label="Type" value={`${profileData.stay_data.capacity}-Seater`} />
                                            </div>
                                            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center text-sm font-semibold text-slate-500">
                                                <Calendar size={16} className="mr-2" />
                                                Checked in on: {new Date(profileData.stay_data.joined_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                                            </div>
                                        </div>

                                        {/* Grid for Academic & Guardians */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {/* Parents & Guardians */}
                                            <div className="bg-white border border-slate-200 rounded-[2rem] p-6">
                                                <div className="flex items-center gap-2 mb-6 text-slate-900">
                                                    <Contact className="text-blue-500" size={20} />
                                                    <h3 className="font-bold">Guardian Details</h3>
                                                </div>
                                                <div className="space-y-4">
                                                    <InfoRow label="Father Name" value={profileData.stay_data.father_name} />
                                                    <InfoRow label="Father Mobile" value={profileData.stay_data.father_mobile} />
                                                    <InfoRow label="Mother Name" value={profileData.stay_data.mother_name} />
                                                    <InfoRow label="Mother Mobile" value={profileData.stay_data.mother_mobile} />

                                                    {profileData.stay_data.guardian_1_name && (
                                                        <>
                                                            <div className="border-t border-slate-100 my-2 pt-2"></div>
                                                            <InfoRow label="Local Guardian" value={profileData.stay_data.guardian_1_name} />
                                                            <InfoRow label="L.G. Mobile" value={profileData.stay_data.guardian_1_mobile} />
                                                            <InfoRow label="L.G. Address" value={profileData.stay_data.guardian_1_address} />
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Academic & Background */}
                                            <div className="bg-white border border-slate-200 rounded-[2rem] p-6">
                                                <div className="flex items-center gap-2 mb-6 text-slate-900">
                                                    <BookOpen className="text-emerald-500" size={20} />
                                                    <h3 className="font-bold">Personal & Academic</h3>
                                                </div>
                                                <div className="space-y-4">
                                                    <InfoRow label="Gender" value={profileData.stay_data.gender} />
                                                    <InfoRow label="Date of Birth" value={profileData.stay_data.date_of_birth ? new Date(profileData.stay_data.date_of_birth).toLocaleDateString() : null} />
                                                    <InfoRow label="College" value={profileData.stay_data.college_name} />
                                                    <InfoRow label="Course" value={profileData.stay_data.course_name} />
                                                    <InfoRow label="Aadhaar" value={profileData.stay_data.aadhaar_number ? '•••• •••• ' + profileData.stay_data.aadhaar_number.slice(-4) : 'N/A'} />
                                                    <InfoRow label="Permanent Addr" value={profileData.stay_data.permanent_address} />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Documents Section */}
                                        {(aadhaarFrontUrl || aadhaarBackUrl) && (
                                            <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm mt-6">
                                                <div className="flex items-center gap-2 mb-6 text-slate-900">
                                                    <FileText className="text-purple-500" size={20} />
                                                    <h3 className="font-bold">Uploaded Documents</h3>
                                                </div>
                                                
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    {aadhaarFrontUrl && (
                                                        <div className="space-y-2">
                                                            <div className="flex items-center justify-between pl-1">
                                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Aadhaar Front</span>
                                                                <button onClick={() => setShowAadhaarFront(!showAadhaarFront)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                                                    {showAadhaarFront ? <EyeOff size={14} /> : <Eye size={14} />}
                                                                </button>
                                                            </div>
                                                            <div className="relative group overflow-hidden rounded-2xl border-2 border-slate-100 bg-slate-50 aspect-[1.6/1] flex items-center justify-center cursor-pointer"
                                                                 onClick={() => {
                                                                     if (showAadhaarFront) {
                                                                         window.open(aadhaarFrontUrl, '_blank');
                                                                     } else {
                                                                         setShowAadhaarFront(true);
                                                                     }
                                                                 }}
                                                            >
                                                                <img 
                                                                    src={aadhaarFrontUrl} 
                                                                    alt="Aadhaar Front" 
                                                                    className={`w-full h-full object-contain p-2 transition-all duration-300 ${!showAadhaarFront ? 'blur-md scale-105' : 'group-hover:scale-105'}`} 
                                                                />
                                                                {!showAadhaarFront ? (
                                                                    <div className="absolute inset-0 bg-slate-900/10 flex flex-col items-center justify-center text-slate-700 transition-colors hover:bg-slate-900/20">
                                                                        <div className="bg-white/90 p-3 rounded-full shadow-sm mb-2">
                                                                            <Lock size={20} className="text-slate-600" />
                                                                        </div>
                                                                        <span className="text-xs font-semibold">Click to Reveal</span>
                                                                    </div>
                                                                ) : (
                                                                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/10 transition-colors flex items-center justify-center">
                                                                        <ImageIcon className="text-white opacity-0 group-hover:opacity-100 drop-shadow-md transition-opacity" size={32} />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {aadhaarBackUrl && (
                                                        <div className="space-y-2">
                                                            <div className="flex items-center justify-between pl-1">
                                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Aadhaar Back</span>
                                                                <button onClick={() => setShowAadhaarBack(!showAadhaarBack)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                                                    {showAadhaarBack ? <EyeOff size={14} /> : <Eye size={14} />}
                                                                </button>
                                                            </div>
                                                            <div className="relative group overflow-hidden rounded-2xl border-2 border-slate-100 bg-slate-50 aspect-[1.6/1] flex items-center justify-center cursor-pointer"
                                                                 onClick={() => {
                                                                     if (showAadhaarBack) {
                                                                         window.open(aadhaarBackUrl, '_blank');
                                                                     } else {
                                                                         setShowAadhaarBack(true);
                                                                     }
                                                                 }}
                                                            >
                                                                <img 
                                                                    src={aadhaarBackUrl} 
                                                                    alt="Aadhaar Back" 
                                                                    className={`w-full h-full object-contain p-2 transition-all duration-300 ${!showAadhaarBack ? 'blur-md scale-105' : 'group-hover:scale-105'}`} 
                                                                />
                                                                {!showAadhaarBack ? (
                                                                    <div className="absolute inset-0 bg-slate-900/10 flex flex-col items-center justify-center text-slate-700 transition-colors hover:bg-slate-900/20">
                                                                        <div className="bg-white/90 p-3 rounded-full shadow-sm mb-2">
                                                                            <Lock size={20} className="text-slate-600" />
                                                                        </div>
                                                                        <span className="text-xs font-semibold">Click to Reveal</span>
                                                                    </div>
                                                                ) : (
                                                                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/10 transition-colors flex items-center justify-center">
                                                                        <ImageIcon className="text-white opacity-0 group-hover:opacity-100 drop-shadow-md transition-opacity" size={32} />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                        {/* Rent Payments Details */}
                                        {paymentData && (
                                            <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm overflow-hidden relative">
                                                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2" />
                                                <div className="flex items-center gap-2 mb-6 text-slate-900">
                                                    <CreditCard className="text-orange-500" size={24} />
                                                    <h3 className="text-xl font-bold">Rent Payments Details</h3>
                                                </div>
                                                
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col justify-center">
                                                        <p className="text-sm text-slate-500 font-medium mb-1">Current Month Status</p>
                                                        <div className="flex items-center gap-2">
                                                            <span className={`px-2.5 py-1 text-xs font-bold rounded-lg uppercase tracking-wider ${
                                                                paymentData.due_data?.payment_required 
                                                                    ? 'bg-rose-100 text-rose-700' 
                                                                    : 'bg-emerald-100 text-emerald-700'
                                                            }`}>
                                                                {paymentData.due_data?.payment_required ? 'Pending' : 'Paid'}
                                                            </span>
                                                            {paymentData.due_data?.payment_required && (
                                                                <span className="text-lg font-bold text-slate-800">
                                                                    ₹{paymentData.due_data?.total_amount}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {paymentData.due_data?.payment_required && (
                                                            <p className="text-xs text-slate-400 mt-2">
                                                                Due for {new Date(paymentData.due_data?.billing_year, paymentData.due_data?.billing_month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col justify-center">
                                                        <p className="text-sm text-slate-500 font-medium mb-1">Monthly Rent Amount</p>
                                                        <p className="text-2xl font-bold text-slate-800">₹{paymentData.monthly_rent || 0}</p>
                                                    </div>
                                                </div>

                                                <div>
                                                    <h4 className="text-sm font-bold text-slate-700 mb-4 uppercase tracking-wider">Payment History</h4>
                                                    {paymentData.payment_history?.length > 0 ? (
                                                        <div className="space-y-3">
                                                            {paymentData.payment_history.map(payment => (
                                                                <div key={payment.payment_id} className="bg-slate-50 p-4 rounded-xl flex items-center justify-between gap-4 border border-slate-100">
                                                                    <div>
                                                                        <p className="font-bold text-slate-800">₹{payment.amount}</p>
                                                                        <p className="text-xs font-medium text-slate-500 mt-0.5">
                                                                            {new Date(payment.billing_year, payment.billing_month - 1).toLocaleString('default', { month: 'short', year: 'numeric' })}
                                                                            {' • '}
                                                                            <span className="uppercase tracking-wider">{payment.payment_method?.replace('_', ' ')}</span>
                                                                        </p>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <span className={`px-2 py-1 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                                                                            payment.status === 'captured' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                                                                        }`}>
                                                                            {payment.status}
                                                                        </span>
                                                                        <p className="text-[10px] text-slate-400 mt-1">{new Date(payment.created_at).toLocaleDateString()}</p>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="text-sm text-slate-500 text-center py-4 bg-slate-50 rounded-xl border border-slate-100">No past payments recorded.</p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Transfer History */}
                                        {profileData.history && profileData.history.length > 0 && (
                                            <div className="bg-slate-50 border border-slate-200 rounded-[2rem] p-6">
                                                <div className="flex items-center gap-2 mb-6 text-slate-900">
                                                    <History className="text-slate-400" size={20} />
                                                    <h3 className="font-bold">Room Shift History</h3>
                                                </div>
                                                <div className="space-y-3">
                                                    {profileData.history.map(hist => (
                                                        <div key={hist.id} className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                                                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                                                                <div className="px-4 py-2 bg-slate-50 rounded-xl text-center border border-slate-100 w-full sm:w-auto">
                                                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide truncate max-w-[200px] mx-auto">{hist.from_hostel}</p>
                                                                    <p className="font-bold text-slate-700">Room {hist.from_room}</p>
                                                                </div>

                                                                <div className="flex justify-center shrink-0 -my-1 sm:my-0">
                                                                    <ArrowRight size={16} className="hidden sm:block text-orange-400" />
                                                                    <ArrowDown size={16} className="block sm:hidden text-orange-400" />
                                                                </div>

                                                                <div className="px-4 py-2 bg-orange-50 rounded-xl text-center border border-orange-100 w-full sm:w-auto">
                                                                    <p className="text-[10px] font-bold text-orange-400 uppercase tracking-wide truncate max-w-[200px] mx-auto">{hist.to_hostel}</p>
                                                                    <p className="font-bold text-orange-700">Room {hist.to_room}</p>
                                                                </div>
                                                            </div>
                                                            <div className="text-left sm:text-right bg-slate-50/50 sm:bg-transparent p-3 sm:p-0 rounded-xl shrink-0">
                                                                <p className="text-xs font-bold text-slate-400 uppercase">{new Date(hist.transferred_at).toLocaleDateString()}</p>
                                                                <p className="text-xs text-slate-500 font-medium mt-1">By {hist.admin_name}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                    </div>

                                </motion.div>
                            )}
                        </AnimatePresence>

                    </div>
                </main>
            </div>

            {toastConfig && <Toast message={toastConfig.message} type={toastConfig.type} onClose={() => setToastConfig(null)} />}

            <ConfirmationModal
                isOpen={isCheckoutModalOpen}
                onClose={() => setIsCheckoutModalOpen(false)}
                onConfirm={() => handleCheckout(0, '')}
                title="Checkout Tenant?"
                message="Are you sure you want to checkout this tenant? This will mark their stay as 'Left' and immediately change room occupancy. This cannot be undone."
                confirmText="Checkout Tenant"
                isLoading={isCheckingOut}
                isDestructive={true}
            />

            <EarlyCheckoutModal
                isOpen={isEarlyCheckoutModalOpen}
                onClose={() => setIsEarlyCheckoutModalOpen(false)}
                checkoutData={earlyCheckoutData}
                isLoading={isCheckingOut}
                onConfirm={({ penaltyAmount, penaltyNote }) => handleCheckout(penaltyAmount, penaltyNote)}
            />
        </div>
    );
}
