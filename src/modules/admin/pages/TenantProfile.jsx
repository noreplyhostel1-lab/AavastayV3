import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import Toast from '../components/Toast';
import {
    Search, User, Hash, Phone, Mail, Building2, Calendar, BookOpen, Shield, CheckCircle2, History, Contact, Layers, ArrowRight, DoorOpen, ArrowDown, ArrowRightLeft, LogOut, Printer, Download, Edit3
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmationModal from '../../../components/ConfirmationModal';
import EarlyCheckoutModal from '../components/EarlyCheckoutModal';
import { useTenantProfile } from '../hooks/useTenantProfile';
import { BoxDetail, InfoRow } from '../utils/tenantProfileComponents';

export default function TenantProfile() {
    const navigate = useNavigate();
    const { userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        toastConfig, setToastConfig,
        localTenantId, setLocalTenantId,
        isSearching,
        profileData,
        profilePhotoUrl,
        isCheckoutModalOpen, setIsCheckoutModalOpen,
        isCheckingOut,
        handleDownloadPDF,
        handleSearch,
        handlePreCheckout,
        handleCheckout,
        earlyCheckoutData,
        isEarlyCheckoutModalOpen, setIsEarlyCheckoutModalOpen
    } = useTenantProfile();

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

                                    {/* BOTTOM FULL-WIDTH: ACTIONS */}
                                    <div className="xl:col-span-3 mt-4">
                                        <div id="admin-actions-bar" className="print:hidden bg-[#ea580c] border border-orange-500 rounded-[2rem] p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden">
                                            <div className="text-center md:text-left z-10 w-full md:w-auto">
                                                <div className="inline-flex items-center justify-center md:justify-start gap-2 px-3 py-1.5 bg-white/20 backdrop-blur-sm rounded-full text-white text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-3">
                                                    <Shield size={14} /> Quick Actions
                                                </div>
                                                <h3 className="text-xl sm:text-3xl font-[1000] text-white tracking-tight leading-none mb-2">Manage Stay Record</h3>
                                                <p className="text-orange-100 text-sm font-semibold max-w-sm mx-auto md:mx-0">Execute essential administrative operations instantly for this profile.</p>
                                            </div>

                                            <div className="w-full md:w-auto grid grid-cols-2 md:flex flex-wrap items-center justify-center md:justify-end gap-3 md:gap-4 z-10 shrink-0">
                                                <button
                                                    onClick={() => { window.print(); }}
                                                    className="flex flex-col sm:flex-row items-center justify-center gap-2 px-4 py-3 sm:px-5 sm:py-3.5 bg-white/10 hover:bg-white/20 text-white rounded-xl sm:rounded-2xl font-bold transition-all border border-white/20 active:scale-95"
                                                >
                                                    <Printer size={18} />
                                                    <span className="text-sm">Print</span>
                                                </button>

                                                <button
                                                    onClick={handleDownloadPDF}
                                                    className="flex flex-col sm:flex-row items-center justify-center gap-2 px-4 py-3 sm:px-5 sm:py-3.5 bg-white/10 hover:bg-white/20 text-white rounded-xl sm:rounded-2xl font-bold transition-all border border-white/20 active:scale-95"
                                                >
                                                    <Download size={18} />
                                                    <span className="text-sm">PDF</span>
                                                </button>

                                                <button
                                                    onClick={() => setToastConfig({ message: 'Edit functionalities are coming soon!', type: 'info' })}
                                                    className="col-span-2 md:col-span-1 flex flex-col sm:flex-row items-center justify-center gap-2 px-4 py-3 sm:px-5 sm:py-3.5 bg-white/10 hover:bg-white/20 text-white rounded-xl sm:rounded-2xl font-bold transition-all border border-white/20 active:scale-95"
                                                >
                                                    <Edit3 size={18} />
                                                    <span className="text-sm">Edit Details</span>
                                                </button>

                                                {profileData.stay_data.status === 'Active' && (
                                                    <>
                                                        <button
                                                            onClick={() => navigate(`/admin/room-change?id=${profileData?.stay_data?.local_tenant_id || ''}`)}
                                                            className="col-span-2 md:col-span-1 flex items-center justify-center gap-2 px-5 py-3.5 bg-white hover:bg-orange-50 text-orange-600 rounded-xl sm:rounded-2xl font-black transition-all shadow-lg active:scale-95"
                                                        >
                                                            <ArrowRightLeft size={18} />
                                                            <span className="text-sm">Transfer Room</span>
                                                        </button>

                                                        <button
                                                            onClick={handlePreCheckout}
                                                            className="col-span-2 md:col-span-1 flex items-center justify-center gap-2 px-5 py-3.5 bg-red-500 hover:bg-red-600 text-white rounded-xl sm:rounded-2xl font-black transition-all shadow-md active:scale-95 border border-red-500"
                                                        >
                                                            <LogOut size={18} />
                                                            <span className="text-sm">Checkout Tenant</span>
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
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
