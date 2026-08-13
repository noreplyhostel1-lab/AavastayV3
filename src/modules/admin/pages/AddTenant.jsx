import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Phone, Mail, BookOpen, MapPin, Upload, CheckCircle2, ChevronRight, ChevronLeft, Building, FileText, Camera, Loader2, AlertCircle, Eye } from 'lucide-react';
import { supabase } from '@/services/supabase';
import { adminRegisterTenant, getHostelDetails } from '@/services/onboardingService';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import AavaIdCheckInModal from '../../../components/AavaIdCheckInModal';
import ConfirmationModal from '@/components/ConfirmationModal';

import { TENANT_ONBOARDING_STEPS } from '../constants/tenantConstants';
import { useAddTenantForm } from '../hooks/useAddTenantForm';

export default function AddTenant() {
    const { userName, logout, hostels, isOnboardingMode } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [showConfirmRegistrationModal, setShowConfirmRegistrationModal] = useState(false);

    const {
        currentStep,
        showAavaModal,
        enlargedImage,
        setEnlargedImage,
        formData,
        selectedHostelId,
        setSelectedHostelId,
        selectedFloorId,
        setSelectedFloorId,
        selectedRoomId,
        setSelectedRoomId,
        calculatedRent,
        setCalculatedRent,
        shiftingDate,
        setShiftingDate,
        requiresShiftingDateFocus,
        setRequiresShiftingDateFocus,
        hostelDetails,
        isFetchingHostel,
        isSubmitting,
        submitError,
        submitSuccess,
        capacityInfo,
        capacityReached,
        updateField,
        handleAavaSuccess,
        handleSkipAava,
        handleNext,
        handleBack,
        handleFinalSubmit
    } = useAddTenantForm(hostels);

    // UI Content Renderer
    const renderStepContent = () => {
        switch (currentStep) {
            case 0: // Personal
                return (
                    <div className="space-y-4 sm:space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Full Name *</label>
                                <input type="text" value={formData.full_name || ''} onChange={(e) => updateField('full_name', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="E.g. Siddhant" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Mobile Number *</label>
                                <input type="tel" value={formData.mobile || ''} onChange={(e) => updateField('mobile', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="10-digit number" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Gender *</label>
                                <select value={formData.gender || ''} onChange={(e) => updateField('gender', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium">
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Date of Birth *</label>
                                <input type="date" value={formData.date_of_birth || ''} onChange={(e) => updateField('date_of_birth', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Email Address *</label>
                                <input type="email" value={formData.email || ''} onChange={(e) => updateField('email', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="name@domain.com" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Aadhar Number *</label>
                                <input type="text" value={formData.aadhaar_number || ''} onChange={(e) => updateField('aadhaar_number', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="12-digit number" />
                            </div>
                            <div className="space-y-1.5 md:col-span-2">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Permanent Address *</label>
                                <textarea value={formData.permanent_address || ''} onChange={(e) => updateField('permanent_address', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium h-20 sm:h-24 resize-none" placeholder="Provide full address..."></textarea>
                            </div>
                        </div>
                    </div>
                );
            case 1: // Academic
                return (
                    <div className="space-y-4 sm:space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">College / Coaching Name *</label>
                                <input type="text" value={formData.college_name || ''} onChange={(e) => updateField('college_name', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="Institute Name" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Current Year *</label>
                                <select value={formData.current_year || ''} onChange={(e) => updateField('current_year', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium">
                                    <option value="">Select Year</option>
                                    <option value="1">1st Year</option>
                                    <option value="2">2nd Year</option>
                                    <option value="3">3rd Year</option>
                                    <option value="4">4th Year</option>
                                    <option value="5">5th Year</option>
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Course Name *</label>
                                <input type="text" value={formData.course_name || ''} onChange={(e) => updateField('course_name', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="E.g. B.Tech, B.A., Medical" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Semester *</label>
                                <select value={formData.current_semester || ''} onChange={(e) => updateField('current_semester', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium">
                                    <option value="">Select Semester</option>
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => <option key={s} value={s.toString()}>Semester {s}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                );
            case 2: // Guardian
                return (
                    <div className="space-y-6 sm:space-y-8">
                        {/* Parents Details */}
                        <div>
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900 mb-3 sm:mb-4 pb-2 border-b border-slate-100">Parents Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Father's Name *</label>
                                    <input type="text" value={formData.father_name || ''} onChange={(e) => updateField('father_name', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="Full Name" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Father's Mobile *</label>
                                    <input type="tel" value={formData.father_mobile || ''} onChange={(e) => updateField('father_mobile', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="10-digit number" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Mother's Name *</label>
                                    <input type="text" value={formData.mother_name || ''} onChange={(e) => updateField('mother_name', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="Full Name" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Mother's Mobile *</label>
                                    <input type="tel" value={formData.mother_mobile || ''} onChange={(e) => updateField('mother_mobile', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium" placeholder="10-digit number" />
                                </div>
                            </div>
                        </div>

                        {/* Local Guardians Side-by-Side */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                            {/* Local Guardian 1 */}
                            <div className="bg-slate-50/80 p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-100">
                                <h3 className="text-xs sm:text-sm font-bold text-slate-900 mb-3 sm:mb-4 pb-2 border-b border-slate-200">Local Guardian 1 Details *</h3>
                                <div className="space-y-3.5 sm:space-y-5">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Local Guardian Name *</label>
                                        <input type="text" value={formData.guardian_1_name || ''} onChange={(e) => updateField('guardian_1_name', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 transition-all font-medium" placeholder="Full Name" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Mobile Number *</label>
                                        <input type="tel" value={formData.guardian_1_mobile || ''} onChange={(e) => updateField('guardian_1_mobile', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 transition-all font-medium" placeholder="10-digit number" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Complete Address *</label>
                                        <textarea value={formData.guardian_1_address || ''} onChange={(e) => updateField('guardian_1_address', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 transition-all font-medium h-20 sm:h-24 resize-none" placeholder="Provide full address..."></textarea>
                                    </div>
                                </div>
                            </div>

                            {/* Local Guardian 2 */}
                            <div className="bg-slate-50/80 p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-100">
                                <h3 className="text-xs sm:text-sm font-bold text-slate-900 mb-3 sm:mb-4 pb-2 border-b border-slate-200">Local Guardian 2 Details (Optional)</h3>
                                <div className="space-y-3.5 sm:space-y-5">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Local Guardian Name</label>
                                        <input type="text" value={formData.guardian_2_name || ''} onChange={(e) => updateField('guardian_2_name', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 transition-all font-medium" placeholder="Full Name" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Mobile Number</label>
                                        <input type="tel" value={formData.guardian_2_mobile || ''} onChange={(e) => updateField('guardian_2_mobile', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 transition-all font-medium" placeholder="10-digit number" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Complete Address</label>
                                        <textarea value={formData.guardian_2_address || ''} onChange={(e) => updateField('guardian_2_address', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 transition-all font-medium h-20 sm:h-24 resize-none" placeholder="Provide full address..."></textarea>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 3: // Hostel
                return (
                    <div className="space-y-6 sm:space-y-8">
                        {formData.active_pre_booking && (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-emerald-800 font-bold flex items-center gap-2 text-base sm:text-lg mb-1">
                                        <CheckCircle2 size={18} className="text-emerald-500" /> Active Pre-Booking Found!
                                    </h3>
                                    <p className="text-xs sm:text-sm text-emerald-700/90 font-medium">This student has pre-booked a bed at <strong>{formData.active_pre_booking.hostel_name}</strong>. Would you like to auto-fill their reserved room?</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const pb = formData.active_pre_booking;
                                        setSelectedHostelId(pb.hostel_id);
                                        setSelectedFloorId(pb.floor_id);
                                        setSelectedRoomId(pb.room_id);
                                        setCalculatedRent(pb.amount);
                                        if (!shiftingDate) setRequiresShiftingDateFocus(true);
                                    }}
                                    className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl whitespace-nowrap transition-colors shadow-md active:scale-95"
                                >
                                    Yes, Auto-Select Room
                                </button>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mt-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Select Hostel *</label>
                                <select
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium"
                                    value={selectedHostelId}
                                    onChange={(e) => {
                                        setSelectedHostelId(e.target.value);
                                        setSelectedFloorId('');
                                        setSelectedRoomId('');
                                        setCalculatedRent('');
                                    }}
                                >
                                    <option value="">-- Choose Property --</option>
                                    {hostels.map(h => (
                                        <option key={h.id} value={h.id}>{h.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5 relative">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Select Floor *</label>
                                <select
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium disabled:opacity-50"
                                    value={selectedFloorId}
                                    onChange={(e) => {
                                        setSelectedFloorId(e.target.value);
                                        setSelectedRoomId('');
                                        setCalculatedRent('');
                                    }}
                                    disabled={!selectedHostelId || isFetchingHostel}
                                >
                                    <option value="">-- Choose Floor --</option>
                                    {(hostelDetails?.floors || []).map(f => (
                                        <option key={f.id} value={f.id}>{f.name}</option>
                                    ))}
                                </select>
                                {isFetchingHostel && <Loader2 className="absolute right-4 top-9 animate-spin text-orange-500" size={18} />}
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Select Room & Bed *</label>
                                <select
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none focus:border-orange-500 focus:bg-white transition-all font-medium disabled:opacity-50"
                                    value={selectedRoomId}
                                    onChange={(e) => setSelectedRoomId(e.target.value)}
                                    disabled={!selectedFloorId}
                                >
                                    <option value="">-- Choose Room --</option>
                                    {selectedFloorId && (hostelDetails?.floors || []).find(f => f.id === selectedFloorId)?.rooms?.map(r => (
                                        <option key={r.id} value={r.id} disabled={r.available_seats <= 0}>
                                            Room {r.room_number} ({r.room_type}) - {r.available_seats} Beds Avail.
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Base Monthly Rent (Auto-Fetched)</label>
                                <input
                                    type="text"
                                    readOnly
                                    value={calculatedRent ? `₹ ${calculatedRent}` : ''}
                                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none font-bold text-slate-600 placeholder-slate-400"
                                    placeholder="Rent Amount"
                                />
                            </div>

                            <div className="space-y-1.5 md:col-span-2">
                                <label className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-colors ${requiresShiftingDateFocus ? 'text-red-500' : 'text-slate-500'}`}>Shifting Date *</label>
                                <input
                                    type="date"
                                    value={shiftingDate}
                                    onChange={(e) => {
                                        setShiftingDate(e.target.value);
                                        setRequiresShiftingDateFocus(false);
                                    }}
                                    className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm outline-none transition-all font-medium 
                                        ${requiresShiftingDateFocus
                                            ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)] bg-red-50 focus:bg-white'
                                            : 'border-slate-200 focus:border-orange-500 focus:bg-white'}`}
                                />
                            </div>
                        </div>
                    </div>
                );
            case 4: // Combined Photo and Documents Files (REDESIGNED FOR CRISP DESKTOP & MOBILE RESPONSIVENESS)
                return (
                    <div className="space-y-4 sm:space-y-6">
                        <div className="bg-orange-50/70 border border-orange-200 rounded-xl sm:rounded-2xl p-4 sm:p-5 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                                <Camera size={20} />
                            </div>
                            <div>
                                <h3 className="text-orange-950 font-bold text-xs sm:text-sm">Identity & Documents Upload</h3>
                                <p className="text-[11px] sm:text-xs text-orange-700/90 font-medium leading-snug">
                                    Capture directly using webcam or upload clear images of the tenant and their Aadhaar card.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                            {/* Tenant Photo block */}
                            <div className="bg-white border border-slate-200 rounded-xl sm:rounded-2xl p-4 sm:p-5 flex flex-col items-center text-center justify-between shadow-xs hover:border-orange-300 transition-all">
                                <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 self-start mb-3 border-b border-slate-100 w-full pb-2">
                                    Tenant Photo *
                                </h3>

                                {formData.preview_profile_photo ? (
                                    <div className="w-full flex flex-col items-center my-auto">
                                        <div className="w-32 h-32 rounded-2xl overflow-hidden border-2 border-orange-500 shadow-md mb-3 bg-slate-100 relative group">
                                            <img src={formData.preview_profile_photo} alt="Profile" className="w-full h-full object-cover" />
                                            <button 
                                                onClick={() => setEnlargedImage(formData.preview_profile_photo)}
                                                className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                                            >
                                                <Eye size={20} />
                                            </button>
                                        </div>
                                        <button 
                                            type="button" 
                                            onClick={() => setEnlargedImage(formData.preview_profile_photo)} 
                                            className="w-full bg-orange-50 text-orange-600 font-bold py-2 rounded-xl text-xs sm:text-sm hover:bg-orange-100 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <Eye size={14} /> View Full Photo
                                        </button>
                                    </div>
                                ) : (
                                    <div className="w-full flex flex-col items-center justify-between flex-1">
                                        <div className="my-4">
                                            <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-2 border border-slate-200">
                                                <User size={30} />
                                            </div>
                                            <p className="text-[11px] text-slate-400 font-medium">Clear passport size face photo</p>
                                        </div>
                                        <div className="flex flex-col sm:flex-row items-center gap-2 w-full mt-auto">
                                            <button type="button" className="flex-1 w-full flex items-center justify-center gap-1.5 bg-slate-900 text-white font-bold py-2.5 px-3 rounded-xl hover:bg-orange-600 transition-all text-xs shadow-xs active:scale-95 cursor-pointer">
                                                <Camera size={14} /> Camera
                                            </button>
                                            <button type="button" className="flex-1 w-full flex items-center justify-center gap-1.5 bg-slate-50 text-slate-700 font-bold py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-100 transition-colors text-xs active:scale-95 cursor-pointer">
                                                <Upload size={14} /> Upload
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Aadhaar Front block */}
                            <div className="bg-white border border-slate-200 rounded-xl sm:rounded-2xl p-4 sm:p-5 flex flex-col items-center text-center justify-between shadow-xs hover:border-orange-300 transition-all">
                                <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 self-start mb-3 border-b border-slate-100 w-full pb-2">
                                    Aadhaar Front *
                                </h3>

                                {formData.preview_aadhaar_front ? (
                                    <div className="w-full flex flex-col items-center my-auto">
                                        <div className="w-full h-32 rounded-xl overflow-hidden border border-slate-200 mb-3 shadow-md bg-slate-50 relative group">
                                            <img src={formData.preview_aadhaar_front} alt="Aadhaar Front" className="w-full h-full object-cover" />
                                            <button 
                                                onClick={() => setEnlargedImage(formData.preview_aadhaar_front)}
                                                className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                                            >
                                                <Eye size={20} />
                                            </button>
                                        </div>
                                        <button 
                                            type="button" 
                                            onClick={() => setEnlargedImage(formData.preview_aadhaar_front)} 
                                            className="w-full bg-slate-100 text-slate-700 font-bold py-2 rounded-xl text-xs sm:text-sm hover:bg-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <Eye size={14} /> View Document
                                        </button>
                                    </div>
                                ) : (
                                    <div className="w-full flex flex-col items-center justify-between flex-1">
                                        <div className="my-4">
                                            <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-slate-200">
                                                <FileText size={30} />
                                            </div>
                                            <p className="text-[11px] text-slate-400 font-medium">Legible text and photo</p>
                                        </div>
                                        <div className="flex flex-col sm:flex-row items-center gap-2 w-full mt-auto">
                                            <button type="button" className="flex-1 w-full flex items-center justify-center gap-1.5 bg-slate-900 text-white font-bold py-2.5 px-3 rounded-xl hover:bg-orange-600 transition-all text-xs shadow-xs active:scale-95 cursor-pointer">
                                                <Camera size={14} /> Camera
                                            </button>
                                            <button type="button" className="flex-1 w-full flex items-center justify-center gap-1.5 bg-slate-50 text-slate-700 font-bold py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-100 transition-colors text-xs active:scale-95 cursor-pointer">
                                                <Upload size={14} /> Upload
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Aadhaar Back block */}
                            <div className="bg-white border border-slate-200 rounded-xl sm:rounded-2xl p-4 sm:p-5 flex flex-col items-center text-center justify-between shadow-xs hover:border-orange-300 transition-all">
                                <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 self-start mb-3 border-b border-slate-100 w-full pb-2">
                                    Aadhaar Back *
                                </h3>

                                {formData.preview_aadhaar_back ? (
                                    <div className="w-full flex flex-col items-center my-auto">
                                        <div className="w-full h-32 rounded-xl overflow-hidden border border-slate-200 mb-3 shadow-md bg-slate-50 relative group">
                                            <img src={formData.preview_aadhaar_back} alt="Aadhaar Back" className="w-full h-full object-cover" />
                                            <button 
                                                onClick={() => setEnlargedImage(formData.preview_aadhaar_back)}
                                                className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                                            >
                                                <Eye size={20} />
                                            </button>
                                        </div>
                                        <button 
                                            type="button" 
                                            onClick={() => setEnlargedImage(formData.preview_aadhaar_back)} 
                                            className="w-full bg-slate-100 text-slate-700 font-bold py-2 rounded-xl text-xs sm:text-sm hover:bg-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <Eye size={14} /> View Document
                                        </button>
                                    </div>
                                ) : (
                                    <div className="w-full flex flex-col items-center justify-between flex-1">
                                        <div className="my-4">
                                            <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-slate-200">
                                                <FileText size={30} />
                                            </div>
                                            <p className="text-[11px] text-slate-400 font-medium">Clear address details</p>
                                        </div>
                                        <div className="flex flex-col sm:flex-row items-center gap-2 w-full mt-auto">
                                            <button type="button" className="flex-1 w-full flex items-center justify-center gap-1.5 bg-slate-900 text-white font-bold py-2.5 px-3 rounded-xl hover:bg-orange-600 transition-all text-xs shadow-xs active:scale-95 cursor-pointer">
                                                <Camera size={14} /> Camera
                                            </button>
                                            <button type="button" className="flex-1 w-full flex items-center justify-center gap-1.5 bg-slate-50 text-slate-700 font-bold py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-100 transition-colors text-xs active:scale-95 cursor-pointer">
                                                <Upload size={14} /> Upload
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            case 5: // Review Details Section (RESPONSIVE & MOBILE OPTIMIZED)
                const selectedHostelData = hostels.find(h => h.id === selectedHostelId);
                const selectedFloorData = hostelDetails?.floors?.find(f => f.id === selectedFloorId);
                const selectedRoomData = selectedFloorData?.rooms?.find(r => r.id === selectedRoomId);

                return (
                    <div className="py-1 animate-in fade-in zoom-in-95 duration-300">
                        <div className="text-center mb-6">
                            <h2 className="text-xl sm:text-3xl font-black text-slate-900">Review & Submit</h2>
                            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">Verify all details before officially registering the tenant</p>
                        </div>

                        <div className="bg-white border text-left border-slate-200 rounded-xl sm:rounded-2xl p-4 sm:p-8 shadow-xs mb-6 relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-400 to-orange-600"></div>

                            <h3 className="text-sm sm:text-lg font-black text-slate-800 mb-4 sm:mb-6 flex items-center gap-2 border-b border-slate-100 pb-3">
                                <FileText className="text-orange-500 w-4 h-4 sm:w-5 sm:h-5" /> Registration Summary
                            </h3>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8">
                                {/* Tenant Identity Card */}
                                <div className="space-y-3 sm:space-y-4">
                                    <h4 className="font-bold text-slate-400 text-[10px] sm:text-xs uppercase tracking-widest">Tenant Identity</h4>

                                    <div className="flex items-center gap-3 sm:gap-4 bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-100">
                                        <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden bg-slate-200 border-2 border-white shadow-xs flex-shrink-0">
                                            {formData.preview_profile_photo ? (
                                                <img src={formData.preview_profile_photo} alt="Profile" className="w-full h-full object-cover" />
                                            ) : <User className="w-full h-full p-2.5 sm:p-3 text-slate-400" />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-bold text-slate-900 text-sm sm:text-lg truncate">{formData.full_name || 'Not Provided'}</p>
                                            <p className="text-[10px] sm:text-xs font-bold text-orange-600 bg-orange-100 px-2 py-0.5 rounded-md inline-block mt-0.5 break-all">
                                                ID: {formData.aava_id || 'N/A'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 p-3.5 sm:p-5 rounded-xl border border-slate-100 space-y-2.5 sm:space-y-3">
                                        <div className="flex justify-between items-center border-b border-slate-200/60 pb-2.5 text-xs sm:text-sm">
                                            <span className="text-slate-500 font-semibold">Contact Mobile</span>
                                            <span className="font-bold text-slate-800">{formData.mobile || 'N/A'}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs sm:text-sm">
                                            <span className="text-slate-500 font-semibold">Gender</span>
                                            <span className="font-bold text-slate-800">{formData.gender || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Property Allocation Card */}
                                <div className="space-y-3 sm:space-y-4">
                                    <h4 className="font-bold text-slate-400 text-[10px] sm:text-xs uppercase tracking-widest">Property Allocation</h4>

                                    <div className="bg-orange-50/50 p-3.5 sm:p-5 rounded-xl border border-orange-100 space-y-3 sm:space-y-4">
                                        <div className="flex justify-between items-center gap-2 text-xs sm:text-sm">
                                            <span className="text-orange-800/60 font-bold shrink-0">Allocated Hostel</span>
                                            <span className="font-black text-orange-950 text-right break-words">{selectedHostelData?.name || 'Unassigned'}</span>
                                        </div>
                                        <div className="flex justify-between items-center gap-2 text-xs sm:text-sm">
                                            <span className="text-orange-800/60 font-bold shrink-0">Room & Floor</span>
                                            <span className="font-bold text-orange-900 bg-orange-100 px-2 py-0.5 sm:py-1 rounded-lg text-right text-xs">Room {selectedRoomData?.room_number || '-'} ({selectedFloorData?.name || '-'})</span>
                                        </div>
                                        <div className="flex justify-between items-center gap-2 text-xs sm:text-sm">
                                            <span className="text-orange-800/60 font-bold shrink-0">Monthly Rent</span>
                                            <span className="font-black text-emerald-700 bg-emerald-100 px-2.5 py-0.5 sm:py-1 rounded-lg text-xs sm:text-sm">₹ {calculatedRent || '0'}</span>
                                        </div>
                                        <div className="flex justify-between items-center pt-2.5 mt-1 border-t border-orange-200/60 text-xs sm:text-sm">
                                            <span className="text-orange-800/60 font-bold shrink-0">Shifting Date</span>
                                            <span className="font-bold text-slate-900">{shiftingDate ? new Date(shiftingDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Pending'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Submit Button & Success Handler */}
                        <div className="mt-4 sm:mt-6 flex flex-col items-center justify-center w-full">
                            {submitSuccess && (
                                <div className="text-emerald-700 bg-emerald-50 p-4 sm:p-6 rounded-xl sm:rounded-2xl text-sm sm:text-lg font-bold border border-emerald-200 flex flex-col items-center justify-center gap-2 shadow-md animate-in zoom-in-95 w-full md:w-3/4 lg:w-1/2 text-center mb-4">
                                    <CheckCircle2 size={32} className="text-emerald-500" />
                                    {submitSuccess}
                                    <span className="text-xs sm:text-sm text-emerald-600 font-medium bg-emerald-100 px-3 py-1 rounded-full mt-1">Redirecting to Dashboard...</span>
                                </div>
                            )}
                            {!submitSuccess && capacityReached && (
                                <div className="w-full md:w-3/4 lg:w-1/2 mb-4 bg-orange-50 border border-orange-200 rounded-xl sm:rounded-2xl p-4 flex items-start gap-3">
                                    <AlertCircle size={18} className="text-orange-600 shrink-0 mt-0.5" />
                                    <div className="text-left">
                                        <div className="text-sm font-bold text-orange-800">Plan student limit reached</div>
                                        <p className="text-xs text-orange-700 mt-0.5 leading-relaxed">
                                            Your current plan allows up to <strong>{capacityInfo?.limit ?? 5} active students</strong> per hostel
                                            ({capacityInfo?.students ?? 0} active now). Upgrade your subscription to add more students.
                                        </p>
                                    </div>
                                </div>
                            )}
                            {!submitSuccess && (
                                <button 
                                    type="button"
                                    onClick={() => setShowConfirmRegistrationModal(true)} 
                                    disabled={isSubmitting || capacityReached} 
                                    className="bg-orange-600 w-full sm:w-auto min-w-0 sm:min-w-[280px] hover:bg-orange-700 disabled:opacity-50 disabled:bg-slate-400 text-white font-bold px-6 py-3 sm:px-12 sm:py-4 rounded-xl sm:rounded-2xl shadow-lg hover:shadow-orange-600/30 transition-all text-sm sm:text-lg flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    {capacityReached ? 'Student Limit Reached - Upgrade Required' : (isSubmitting ? <><Loader2 className="animate-spin" size={20} /> Registering Stay...</> : 'Complete Registration')}
                                </button>
                            )}
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden relative">
            <AavaIdCheckInModal
                isOpen={showAavaModal}
                onSuccess={handleAavaSuccess}
                onSkip={handleSkipAava}
                isOnboardingMode={isOnboardingMode}
            />

            {/* Confirmation Dialog on Complete Registration */}
            <ConfirmationModal
                isOpen={showConfirmRegistrationModal}
                onClose={() => setShowConfirmRegistrationModal(false)}
                onConfirm={() => {
                    setShowConfirmRegistrationModal(false);
                    handleFinalSubmit();
                }}
                title="Complete Tenant Registration?"
                message={`Are you sure you want to register ${formData.full_name || 'this tenant'}? Stay details and active rent agreement will be officially assigned.`}
                confirmText="Yes, Complete Registration"
                cancelText="Cancel"
                isLoading={isSubmitting}
                isDestructive={false}
            />

            {/* Enlarged Image Viewer */}
            <AnimatePresence>
                {enlargedImage && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[60] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
                        onClick={() => setEnlargedImage(null)}
                    >
                        <motion.img
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            src={enlargedImage}
                            alt="Enlarged Document"
                            className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                        <button
                            className="absolute top-6 right-6 text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors"
                            onClick={() => setEnlargedImage(null)}
                        >
                            ✕
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                <AdminNavbar onToggleSidebar={() => setIsMobileSidebarOpen(true)} userName={userName} />

                <main className={`flex-1 p-3.5 sm:p-8 w-full max-w-7xl mx-auto overflow-x-hidden space-y-4 sm:space-y-6 ${showAavaModal ? 'pointer-events-none select-none blur-[2px] opacity-70' : ''}`}>
                    <fieldset disabled={showAavaModal} className="contents">
                    {/* EXISTING STUDENT ONBOARDING BANNER */}
                    {isOnboardingMode && (
                        <div className="bg-slate-900 rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-800 flex items-center justify-between">
                            <div className="flex items-center gap-3 sm:gap-4">
                                <div className="p-2.5 sm:p-3 bg-slate-800 rounded-xl shrink-0">
                                    <Building size={20} className="text-orange-500 sm:w-6 sm:h-6" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm sm:text-lg tracking-wide text-white">Legacy Onboarding Mode Active</h3>
                                    <p className="text-slate-400 font-medium text-xs sm:text-sm leading-snug max-w-xl">
                                        You are currently registering an existing student. System will automatically bypass security deposit collection and prorated rent calculation.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 sm:gap-4 mb-1 sm:mb-2">
                        <div>
                            <h1 className="text-xl sm:text-3xl font-[1000] text-slate-900 tracking-tight">Tenant Registration</h1>
                            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">Onboard a new student manually into the system.</p>
                        </div>
                    </div>

                    {/* Stepper Header */}
                    <div className="bg-white rounded-2xl sm:rounded-[2rem] border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-3 sm:p-6 overflow-x-auto custom-scrollbar">
                        <div className="flex items-center min-w-max">
                            {TENANT_ONBOARDING_STEPS.map((step, index) => {
                                const iconMap = {
                                    User: User,
                                    BookOpen: BookOpen,
                                    Phone: Phone,
                                    Building: Building,
                                    Camera: Camera,
                                    CheckCircle2: CheckCircle2
                                };
                                const Icon = iconMap[step.iconName];
                                const isActive = index === currentStep;
                                const isPast = index < currentStep;

                                return (
                                    <div key={step.id} className="flex items-center">
                                        <div className={`flex flex-col items-center justify-center w-20 sm:w-24 gap-1.5 sm:gap-2 transition-colors ${isActive ? 'text-orange-600' : isPast ? 'text-emerald-500' : 'text-slate-300'}`}>
                                            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${isActive ? 'bg-orange-100 shadow-inner' : isPast ? 'bg-emerald-50' : 'bg-slate-50'}`}>
                                                <Icon className="w-4 h-4 sm:w-6 sm:h-6" strokeWidth={isActive || isPast ? 2.5 : 2} />
                                            </div>
                                            <span className="text-[10px] sm:text-xs font-bold tracking-wide">{step.title}</span>
                                        </div>
                                        {index !== TENANT_ONBOARDING_STEPS.length - 1 && (
                                            <div className={`w-6 sm:w-16 h-1 rounded-full mx-1 sm:mx-2 transition-colors ${isPast ? 'bg-emerald-200' : 'bg-slate-100'}`} />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Main Form Area */}
                    <div className="bg-white rounded-2xl sm:rounded-[2rem] border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4 sm:p-10 relative min-h-[350px]">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={currentStep}
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                transition={{ duration: 0.2 }}
                            >
                                <h2 className="text-base sm:text-xl font-bold text-slate-900 mb-4 sm:mb-8 border-b border-slate-100 pb-3 sm:pb-4">
                                    {currentStep + 1}. {TENANT_ONBOARDING_STEPS[currentStep].title} Details
                                </h2>
                                {renderStepContent()}
                            </motion.div>
                        </AnimatePresence>

                        {/* Error Message rendering inside the form below the content */}
                        {submitError && (
                            <div className="text-red-600 bg-red-50 p-3.5 sm:p-4 rounded-xl text-xs sm:text-sm font-bold border border-red-100 flex items-center justify-center gap-2 mt-4 sm:mt-6 w-full text-center animate-in fade-in zoom-in-95">
                                <AlertCircle size={16} /> {submitError}
                            </div>
                        )}

                        {/* Footer Controls (ICON ONLY ON MOBILE MODE) */}
                        <div className="flex items-center justify-between gap-3 mt-6 sm:mt-10 pt-4 sm:pt-6 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={handleBack}
                                disabled={currentStep === 0}
                                className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:px-6 sm:py-3 rounded-xl font-bold text-xs sm:text-sm text-slate-600 bg-slate-100 hover:text-slate-900 hover:bg-slate-200 transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                                <span className="hidden sm:inline">Back</span>
                            </button>

                            {currentStep < TENANT_ONBOARDING_STEPS.length - 1 && (
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-orange-600 text-white px-4 py-2.5 sm:px-8 sm:py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md active:scale-95 cursor-pointer"
                                >
                                    <span className="hidden sm:inline">Next Step</span>
                                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                                </button>
                            )}
                        </div>
                    </div>
                    </fieldset>
                </main>
            </div>
        </div>
    );
}
