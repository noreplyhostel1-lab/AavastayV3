import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Phone, Mail, MapPin, GraduationCap, Users, Shield, Calendar, BookOpen, Save, Camera, ImagePlus, CheckCircle2, Lock, Loader2, Building2, DoorOpen, Banknote, CalendarDays } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import OtpModal from '../../../components/OtpModal';
import Toast from '../../admin/components/Toast';

export default function StudentProfile() {
    const { tenantData, activeStay, isAssigned } = useOutletContext();
    const [aadhaarInput, setAadhaarInput] = useState(tenantData?.aadhaar_number || '');
    const [isGeneratingOtp, setIsGeneratingOtp] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [showOtpModal, setShowOtpModal] = useState(false);

    // Sanitizer helpers for real-time input cleaning
    const sanitizeName = (e) => { e.target.value = e.target.value.replace(/[^a-zA-Z\s.-]/g, ''); };
    const sanitizePhone = (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10); };
    const sanitizeText = (e) => { e.target.value = e.target.value.replace(/[^a-zA-Z0-9\s.,&'-]/g, ''); };
    const sanitizeAddress = (e) => { e.target.value = e.target.value.replace(/[^a-zA-Z0-9\s.,#\-\/()]/g, ''); };
    const [otpReference, setOtpReference] = useState(null);
    const [toast, setToast] = useState({ message: '', type: 'success' });
    const [localVerified, setLocalVerified] = useState(false);
    const [otpError, setOtpError] = useState('');

    const [profilePreview, setProfilePreview] = useState(null);
    const [aadhaarFrontPreview, setAadhaarFrontPreview] = useState(null);
    const [aadhaarBackPreview, setAadhaarBackPreview] = useState(null);
    const [isKycLocked, setIsKycLocked] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState({ profile: null, aadhaarFront: null, aadhaarBack: null });

    const isVerified = tenantData?.kyc_status === 'Verified' || localVerified;

    useEffect(() => {
        const fetchUrls = async () => {
            // Profile photo from public bucket
            if (tenantData?.profile_photo_url) {
                const { data } = await supabase.storage.from('tenant_public').createSignedUrl(tenantData.profile_photo_url, 3600 * 24);
                if (data) setProfilePreview(data.signedUrl);
            }

            // Physical Aadhaar cards from secure RPC context
            if (isVerified) {
                const { data: kycData, error } = await supabase.rpc('get_my_kyc_cards');
                if (!error && kycData) {
                    if (kycData.locked) {
                        setIsKycLocked(true);
                    } else {
                        if (kycData.front_url) {
                            const { data } = await supabase.storage.from('tenant_kyc').createSignedUrl(kycData.front_url, 3600 * 24);
                            if (data) setAadhaarFrontPreview(data.signedUrl);
                        }
                        if (kycData.back_url) {
                            const { data } = await supabase.storage.from('tenant_kyc').createSignedUrl(kycData.back_url, 3600 * 24);
                            if (data) setAadhaarBackPreview(data.signedUrl);
                        }
                    }
                }
            }
        };
        fetchUrls();
    }, [tenantData, isVerified]);

    const handleFileChange = (e, type) => {
        const file = e.target.files[0];
        if (!file) return;

        const previewUrl = URL.createObjectURL(file);
        if (type === 'profile') setProfilePreview(previewUrl);
        if (type === 'front') setAadhaarFrontPreview(previewUrl);
        if (type === 'back') setAadhaarBackPreview(previewUrl);

        if (type === 'front') setSelectedFiles(prev => ({ ...prev, aadhaarFront: file }));
        else if (type === 'back') setSelectedFiles(prev => ({ ...prev, aadhaarBack: file }));
        else setSelectedFiles(prev => ({ ...prev, [type]: file }));
    };

    const handleAadhaarChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '');
        const formatted = raw.match(/.{1,4}/g)?.join(' ') || '';
        setAadhaarInput(formatted);
    };

    const handleGenerateOtp = async () => {
        const cleanAadhaar = aadhaarInput.replace(/\D/g, '');
        if (cleanAadhaar.length !== 12) {
            setToast({ message: "Please enter a valid 12-digit Aadhaar number.", type: "error" });
            return;
        }

        setIsGeneratingOtp(true);
        try {
            // 1. Check for duplicacy via backend RPC first
            const { data: isDuplicate, error: rpcError } = await supabase.rpc('check_aadhaar_exists', { p_aadhaar: cleanAadhaar });

            if (rpcError) throw new Error("Failed to validate Aadhaar status");
            if (isDuplicate) {
                setToast({ message: "Fraud Alert: This Aadhaar is already verified by another student!", type: "error" });
                setIsGeneratingOtp(false);
                return;
            }

            // 2. Generate OTP via Edge Function
            const { data, error } = await supabase.functions.invoke('tenant-aadhaar-generate-otp', {
                body: { aadhaar_number: cleanAadhaar }
            });
            if (error || !data?.success) throw new Error(data?.error || error?.message || 'Failed to send OTP');

            setOtpReference(data.reference_id);
            setOtpError('');
            setShowOtpModal(true);
            setToast({ message: data.message || "OTP sent successfully to registered mobile", type: "success" });
        } catch (err) {
            setToast({ message: err.message, type: "error" });
        } finally {
            setIsGeneratingOtp(false);
        }
    };

    const [isSaving, setIsSaving] = useState(false);

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const formData = new FormData(e.target);
            const payload = Object.fromEntries(formData.entries());

            // Clean empty strings for RPC (optional but safe)
            Object.keys(payload).forEach(key => {
                if (payload[key] === '') payload[key] = null;
            });

            // 1. Upload photos if changed
            if (selectedFiles.profile) {
                const { data: { user } } = await supabase.auth.getUser();
                const fileExt = selectedFiles.profile.name.split('.').pop();
                const filePath = `${tenantData.aava_id}/profile_${Date.now()}.${fileExt}`;
                const { error: uploadErr } = await supabase.storage.from('tenant_public').upload(filePath, selectedFiles.profile, { upsert: true });
                if (uploadErr) throw new Error("Failed to upload profile photo");

                // Update physical photo URLs direct via RLS safely
                const { error } = await supabase.from('tenants').update({ profile_photo_url: filePath }).eq('id', user.id);
                if (error) throw new Error("Failed to link updated photos");
            }

            // 2. Direct Update via secure backend RPC (PREVENTS Mass Assignment Hack)
            const { error: rpcError } = await supabase.rpc('update_tenant_profile', payload);

            if (rpcError) throw new Error(rpcError.message || "Failed to save profile details. Make sure you updated the RPC in Supabase SQL editor.");

            setToast({ message: 'Profile updated successfully! ✅', type: 'success' });

            // Force reload to sync all nested contexts and local storage easily
            setTimeout(() => window.location.reload(), 1500);
        } catch (err) {
            setToast({ message: err.message, type: 'error' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleVerifyOtp = async (otpCode) => {
        setIsVerifyingOtp(true);
        setOtpError('');
        try {
            const cleanAadhaar = aadhaarInput.replace(/\D/g, '');
            const { data, error } = await supabase.functions.invoke('tenant-aadhaar-verify-otp', {
                body: { reference_id: otpReference, otp: otpCode, aadhaar_number: cleanAadhaar }
            });
            if (error || !data?.success) throw new Error(data?.error || error?.message || 'Verification failed');

            setLocalVerified(true);
            setShowOtpModal(false);
            setToast({ message: "Aadhaar Verified Successfully! ✅", type: "success" });
        } catch (err) {
            setOtpError(err.message);
        } finally {
            setIsVerifyingOtp(false);
        }
    };

    const [isSavingAadhaar, setIsSavingAadhaar] = useState(false);

    const convertToWebp = (file) => {
        return new Promise((resolve, reject) => {
            if (file.size > 30 * 1024 * 1024) return reject(new Error("File size cannot exceed 30MB."));

            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement("canvas");
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0);
                    canvas.toBlob((blob) => {
                        if (blob) resolve(new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".webp", { type: "image/webp" }));
                        else reject(new Error("Webp conversion failed"));
                    }, "image/webp", 0.9);
                };
                img.onerror = () => reject(new Error("Invalid image file."));
                img.src = e.target.result;
            };
            reader.onerror = () => reject(new Error("Failed to read file."));
            reader.readAsDataURL(file);
        });
    };

    const handleAadhaarSubmit = async () => {
        if (!selectedFiles.aadhaarFront || !selectedFiles.aadhaarBack) {
            setToast({ message: "Both Front and Back photos are mandatory to upload.", type: "error" });
            return;
        }

        setIsSavingAadhaar(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            const updates = { p_front_url: null, p_back_url: null };

            if (selectedFiles.aadhaarFront) {
                const webpFile = await convertToWebp(selectedFiles.aadhaarFront);
                const filePath = `${tenantData.aava_id}/aadhaar_front.webp`;
                const { error: uploadErr } = await supabase.storage.from('tenant_kyc').upload(filePath, webpFile, { upsert: true });
                if (uploadErr) throw new Error("Failed to upload Aadhaar front photo");
                updates.p_front_url = filePath;
            }

            if (selectedFiles.aadhaarBack) {
                const webpFile = await convertToWebp(selectedFiles.aadhaarBack);
                const filePath = `${tenantData.aava_id}/aadhaar_back.webp`;
                const { error: uploadErr } = await supabase.storage.from('tenant_kyc').upload(filePath, webpFile, { upsert: true });
                if (uploadErr) throw new Error("Failed to upload Aadhaar back photo");
                updates.p_back_url = filePath;
            }

            if (updates.p_front_url || updates.p_back_url) {
                const { error } = await supabase.rpc('save_tenant_kyc_cards', updates);
                if (error) throw new Error("Failed to link Aadhaar photos in secure table");
            }

            setToast({ message: 'Aadhaar Photos saved successfully! ✅', type: 'success' });
            setTimeout(() => window.location.reload(), 1500);
        } catch (err) {
            setToast({ message: err.message, type: 'error' });
        } finally {
            setIsSavingAadhaar(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-[1000] text-slate-900 dark:text-white tracking-tight">My Profile</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Keep your personal and academic details up to date.</p>
                </div>

                {/* Premium Active AAVA ID Badge Card */}
                {tenantData?.aava_id && (
                    <div className="flex items-center gap-4 bg-gradient-to-br from-slate-900 to-slate-800 px-6 py-4 rounded-[1.5rem] shadow-xl shadow-slate-900/10 border border-slate-700 relative overflow-hidden group">
                        {/* Decorative background flare */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-orange-500/30 transition-colors duration-500" />

                        <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-orange-400 border border-white/10 shadow-inner relative z-10">
                            <User size={24} strokeWidth={2.5} />
                        </div>
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                                <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] leading-none">AAVA ID</p>
                            </div>
                            <p className="text-2xl font-[1000] text-white leading-none tracking-widest">{tenantData.aava_id}</p>
                        </div>
                    </div>
                )}
            </div>

            <form className="space-y-8" onSubmit={handleProfileSubmit}>

                {/* 1. PERSONAL INFORMATION */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="w-10 h-10 bg-orange-50 dark:bg-orange-500/10 rounded-xl flex items-center justify-center text-orange-600 dark:text-orange-500">
                            <User size={20} />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Personal Details</h2>
                    </div>

                    {/* Profile Photo Uploader */}
                    <div className="flex flex-col sm:flex-row items-center gap-6 mb-8 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-3xl p-6">
                        <div className="relative group">
                            <label className="w-24 h-24 rounded-full bg-orange-100 dark:bg-orange-900/30 border-4 border-white dark:border-slate-800 shadow-md overflow-hidden flex items-center justify-center relative cursor-pointer">
                                {profilePreview ? (
                                    <img src={profilePreview} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <User size={48} className="text-orange-300 dark:text-orange-500" />
                                )}
                                {/* Hidden overlay for hover */}
                                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                    <Camera size={24} className="text-white" />
                                </div>
                                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'profile')} />
                            </label>
                            <label className="absolute bottom-1 right-1 w-8 h-8 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center shadow-sm text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 hover:border-orange-200 dark:hover:border-orange-500/50 transition-colors cursor-pointer z-10">
                                <Camera size={14} />
                                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'profile')} />
                            </label>
                        </div>
                        <div className="text-center sm:text-left space-y-1 sm:flex-1">
                            <h3 className="font-bold text-slate-800 dark:text-white text-lg">Profile Photo</h3>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 max-w-sm">Upload a clear photo of your face. Asthetic Wale Bhi chalenge </p>
                        </div>
                        <div className="w-full sm:w-auto text-center">
                            <label className="inline-block bg-orange-600 hover:bg-orange-700 text-white font-bold py-2.5 px-6 rounded-xl shadow-sm transition-all cursor-pointer active:scale-95 text-sm">
                                {profilePreview ? 'Change Photo' : 'Upload Photo'}
                                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'profile')} />
                            </label>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    name="p_full_name"
                                    defaultValue={tenantData?.full_name || ''}
                                    onInput={sanitizeName}
                                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                    placeholder="Enter your full name"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Gender</label>
                            <select name="p_gender" defaultValue={tenantData?.gender || ""} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all appearance-none cursor-pointer">
                                <option value="" disabled>Select Gender</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Date of Birth</label>
                            <input
                                type="date"
                                name="p_date_of_birth"
                                defaultValue={tenantData?.date_of_birth || ''}
                                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-text min-h-[52px] dark:[color-scheme:dark]"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Email <span className="text-orange-500 text-[9px]">(Locked)</span></label>
                            <div className="relative">
                                <input type="email" value={tenantData?.email || ''} readOnly className="w-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-500 dark:text-slate-400 font-semibold outline-none cursor-not-allowed" />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mobile Number <span className="text-orange-500 text-[9px]">(Locked)</span></label>
                            <div className="relative">
                                <input type="tel" value={tenantData?.mobile ? (tenantData.mobile.startsWith('+') ? tenantData.mobile : `+91 ${tenantData.mobile}`) : ''} readOnly className="w-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-500 dark:text-slate-400 font-semibold outline-none cursor-not-allowed" />
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* 1.5 ACCOMMODATION DETAILS (Only visible if assigned) */}
                <AnimatePresence>
                    {isAssigned && activeStay && (
                        <motion.div
                            initial={{ opacity: 0, y: 20, height: 0 }}
                            animate={{ opacity: 1, y: 0, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                            className="bg-white dark:bg-slate-900 rounded-[2rem] border border-orange-100 dark:border-orange-500/20 p-6 sm:p-8 shadow-[0_8px_30px_rgb(249,115,22,0.06)] relative overflow-hidden ring-1 ring-orange-500/10"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 dark:bg-orange-500/10 rounded-bl-full -z-0 opacity-50"></div>
                            <div className="flex items-center gap-3 mb-6 border-b border-orange-100/50 dark:border-orange-500/20 pb-4 relative z-10">
                                <div className="w-10 h-10 bg-orange-100 dark:bg-orange-500/10 rounded-xl flex items-center justify-center text-orange-600 dark:text-orange-500 shadow-sm">
                                    <Building2 size={20} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">Accommodation Details</h2>
                                    <p className="text-[11px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-widest mt-0.5">Currently Active</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 relative z-10">
                                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-xl shadow-sm flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0 border border-slate-100 dark:border-slate-700">
                                        <Building2 size={24} />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Hostel Name</p>
                                        <p className="font-bold text-slate-900 dark:text-white text-sm">{activeStay.hostel_name || 'N/A'}</p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-xl shadow-sm flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0 border border-slate-100 dark:border-slate-700">
                                        <DoorOpen size={24} />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Room & Floor</p>
                                        <p className="font-bold text-slate-900 dark:text-white text-sm">
                                            {activeStay.floor_name ? `${activeStay.floor_name} - ` : ''} Room {activeStay.room_number || 'N/A'}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-xl shadow-sm flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0 border border-slate-100 dark:border-slate-700">
                                        <Banknote size={24} />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Monthly Rent</p>
                                        <p className="font-bold text-slate-900 dark:text-white text-sm">
                                            ₹{activeStay.monthly_rent?.toLocaleString() || '0'} <span className="text-slate-400 dark:text-slate-500 font-medium text-xs">/month</span>
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-4">
                                    <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-xl shadow-sm flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0 border border-slate-100 dark:border-slate-700">
                                        <CalendarDays size={24} />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Registration Date</p>
                                        <p className="font-bold text-slate-900 dark:text-white text-sm">
                                            {activeStay.joined_at ? new Date(activeStay.joined_at).toLocaleDateString('en-IN', {
                                                day: '2-digit', month: 'short', year: 'numeric'
                                            }) : 'N/A'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* 2. PARENT DETAILS */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="w-10 h-10 bg-blue-50 dark:bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400">
                            <Users size={20} />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Parent Details</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Father's Name</label>
                            <input type="text" name="p_father_name" onInput={sanitizeName} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Father's full name" defaultValue={tenantData?.father_name || ''} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Father's Mobile</label>
                            <input type="tel" name="p_father_mobile" onInput={sanitizePhone} maxLength="10" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="e.g. 9876543210" defaultValue={tenantData?.father_mobile || ''} />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mother's Name</label>
                            <input type="text" name="p_mother_name" onInput={sanitizeName} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Mother's full name" defaultValue={tenantData?.mother_name || ''} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mother's Mobile</label>
                            <input type="tel" name="p_mother_mobile" onInput={sanitizePhone} maxLength="10" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="e.g. 9876543210" defaultValue={tenantData?.mother_mobile || ''} />
                        </div>
                    </div>
                </motion.div>

                {/* 3. LOCAL GUARDIANS */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                            <Shield size={20} />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Local Guardians</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
                        {/* Guardian 1 */}
                        <div className="space-y-6">
                            <h3 className="font-bold text-slate-700 dark:text-slate-200 underline decoration-slate-200 dark:decoration-slate-700 underline-offset-4">Primary Guardian</h3>
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Guardian 1 Name</label>
                                    <input type="text" name="p_guardian_1_name" defaultValue={tenantData?.guardian_1_name || ''} onInput={sanitizeName} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Full name" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mobile Number</label>
                                    <input type="tel" name="p_guardian_1_mobile" defaultValue={tenantData?.guardian_1_mobile || ''} onInput={sanitizePhone} maxLength="10" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Mobile" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Address</label>
                                    <textarea name="p_guardian_1_address" defaultValue={tenantData?.guardian_1_address || ''} rows="2" onInput={sanitizeAddress} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Complete address of Guardian 1" />
                                </div>
                            </div>
                        </div>

                        {/* Guardian 2 */}
                        <div className="space-y-6">
                            <h3 className="font-bold text-slate-700 dark:text-slate-200 underline decoration-slate-200 dark:decoration-slate-700 underline-offset-4">Secondary Guardian <span className="font-normal text-slate-400 text-sm ml-2">(Optional)</span></h3>
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Guardian 2 Name</label>
                                    <input type="text" name="p_guardian_2_name" defaultValue={tenantData?.guardian_2_name || ''} onInput={sanitizeName} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Full name" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mobile Number</label>
                                    <input type="tel" name="p_guardian_2_mobile" defaultValue={tenantData?.guardian_2_mobile || ''} onInput={sanitizePhone} maxLength="10" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Mobile" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Address</label>
                                    <textarea name="p_guardian_2_address" defaultValue={tenantData?.guardian_2_address || ''} rows="2" onInput={sanitizeAddress} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Complete address of Guardian 2" />
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* 4. RESIDENTIAL ADDRESS */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                            <MapPin size={20} />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Residential Address</h2>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Permanent Address (Home)</label>
                        <textarea name="p_permanent_address" defaultValue={tenantData?.permanent_address || ''} rows="3" onInput={sanitizeAddress} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-4 px-5 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="House No, Street, City, State, PIN Code" />
                    </div>
                </motion.div>

                {/* 5. ACADEMIC DETAILS */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div className="w-10 h-10 bg-purple-50 dark:bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-600 dark:text-purple-400">
                            <GraduationCap size={20} />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Academic Details</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">College / Coaching Name</label>
                            <input type="text" name="p_college_name" defaultValue={tenantData?.college_name || ''} onInput={sanitizeText} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="Name of institution" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Course Name</label>
                            <input type="text" name="p_course_name" defaultValue={tenantData?.course_name || ''} onInput={sanitizeText} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" placeholder="e.g. B.Tech, CA, MBBS" />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Current Year</label>
                            <select name="p_current_year" defaultValue={tenantData?.current_year || ""} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all appearance-none cursor-pointer">
                                <option value="" disabled>Select Year</option>
                                <option value="1">1st Year</option>
                                <option value="2">2nd Year</option>
                                <option value="3">3rd Year</option>
                                <option value="4">4th Year</option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Current Semester</label>
                            <select name="p_current_semester" defaultValue={tenantData?.current_semester || ""} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all appearance-none cursor-pointer">
                                <option value="" disabled>Select Semester</option>
                                <option value="1">1st Semester</option>
                                <option value="2">2nd Semester</option>
                                <option value="3">3rd Semester</option>
                                <option value="4">4th Semester</option>
                                <option value="5">5th Semester</option>
                                <option value="6">6th Semester</option>
                                <option value="7">7th Semester</option>
                                <option value="8">8th Semester</option>
                                <option value="none">Not Applicable</option>
                            </select>
                        </div>
                    </div>
                </motion.div>

                {/* Submit / Action Container */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                    className="flex justify-end pt-4"
                >
                    <button disabled={isSaving} type="submit" className="bg-orange-600 hover:bg-orange-700 disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-4 px-8 rounded-2xl shadow-lg shadow-orange-600/30 transition-all active:scale-[0.98] flex items-center gap-2">
                        {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                        {isSaving ? "Saving details..." : "Save Profile Details"}
                    </button>
                </motion.div>

                {/* 1.5. VERIFY YOURSELF (KYC) - MOVED BELOW SAVE BUTTON AS REQUESTED */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}
                    className="bg-white dark:bg-slate-900 rounded-[2rem] border border-orange-100 dark:border-orange-500/20 p-6 sm:p-8 shadow-[0_8px_30px_rgb(234,88,12,0.05)] relative overflow-hidden ring-1 ring-orange-50 dark:ring-orange-500/10 mt-12 mb-8"
                >
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-orange-50 to-orange-100/50 dark:from-orange-500/10 dark:to-orange-500/5 rounded-bl-full -z-10 opacity-50" />

                    <div className="flex items-center gap-3 mb-6 border-b border-orange-100/50 dark:border-orange-500/20 pb-4">
                        <div className="w-10 h-10 bg-orange-100 dark:bg-orange-500/10 rounded-xl flex items-center justify-center text-orange-600 dark:text-orange-500 shadow-inner">
                            <Shield size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                                Verify Yourself
                                {isVerified ? (
                                    <span className="bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] uppercase font-bold py-1 px-2 rounded-md border border-emerald-200 dark:border-emerald-500/20 flex items-center gap-1"><CheckCircle2 size={12} /> Verified</span>
                                ) : (
                                    <span className="bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] uppercase font-bold py-1 px-2 rounded-md border border-amber-200 dark:border-amber-500/20">KYC Pending</span>
                                )}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Mandatory for your housing records.</p>
                        </div>
                    </div>

                    <div className="space-y-8">
                        {/* Aadhaar Number Input */}
                        <div className="space-y-1.5 w-full flex flex-col sm:flex-row gap-4 items-end">
                            <div className="w-full max-w-sm">
                                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Aadhaar Card Number</label>
                                <input
                                    type="text"
                                    maxLength="14"
                                    value={aadhaarInput}
                                    onChange={handleAadhaarChange}
                                    disabled={isVerified}
                                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-3.5 px-4 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:font-medium placeholder:text-slate-300 dark:placeholder:text-slate-500 tracking-wider disabled:bg-slate-50 dark:disabled:bg-slate-800/50 disabled:text-slate-500 dark:disabled:text-slate-400"
                                    placeholder="XXXX XXXX XXXX"
                                />
                            </div>

                            {!isVerified && (
                                <button
                                    type="button"
                                    onClick={handleGenerateOtp}
                                    disabled={isGeneratingOtp}
                                    className="bg-orange-100 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 hover:bg-orange-200 dark:hover:bg-orange-500/20 hover:text-orange-700 dark:hover:text-orange-300 font-bold py-3.5 px-6 rounded-2xl transition-all active:scale-[0.98] whitespace-nowrap disabled:opacity-50"
                                >
                                    {isGeneratingOtp ? 'Sending OTP...' : 'Verify'}
                                </button>
                            )}
                        </div>

                        {/* Document Upload Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative">
                            {!isVerified && (
                                <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center rounded-2xl pb-4">
                                    <div className="bg-white dark:bg-slate-800 px-4 py-3 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700 flex flex-col items-center">
                                        <Lock size={28} className="text-slate-400 dark:text-slate-500 mb-2" />
                                        <p className="text-sm font-bold text-slate-600 dark:text-slate-300 text-center">Verify Aadhaar First</p>
                                        <p className="text-xs font-medium text-slate-400 dark:text-slate-400 text-center max-w-[200px]">You must successfully verify your Aadhaar with OTP before uploading documents.</p>
                                    </div>
                                </div>
                            )}

                            {isKycLocked ? (
                                <div className="col-span-1 sm:col-span-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
                                    <Shield size={36} className="text-emerald-500 mb-3" />
                                    <h3 className="text-lg font-bold text-slate-800 dark:text-white">Aadhaar Documents Secured</h3>
                                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-2 max-w-sm">
                                        You successfully uploaded your Aadhaar copies. For privacy reasons, the document preview is permanently locked 30 minutes after upload.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    {/* Front Upload */}
                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Aadhaar (Front Side)</label>
                                        <label className="flex flex-col items-center justify-center w-full h-40 bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-orange-400 dark:hover:border-orange-500/50 hover:bg-orange-50/50 dark:hover:bg-orange-500/10 rounded-2xl cursor-pointer transition-all group overflow-hidden relative">
                                            {aadhaarFrontPreview ? (
                                                <>
                                                    <img src={aadhaarFrontPreview} alt="Aadhaar Front" className="w-full h-full object-contain p-2 bg-slate-100/50 dark:bg-slate-800/50 group-hover:opacity-60 transition-opacity" />
                                                    <div className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Camera size={28} className="text-slate-800 dark:text-white mb-1" />
                                                        <span className="text-xs font-bold text-slate-800 dark:text-white bg-white/80 dark:bg-slate-800/80 px-2 py-1 rounded">Change</span>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <ImagePlus size={28} className="text-slate-300 dark:text-slate-600 group-hover:text-orange-500 dark:group-hover:text-orange-400 mb-2 transition-colors" />
                                                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300 group-hover:text-orange-600 dark:group-hover:text-orange-400">Upload Front Image</span>
                                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 max-w-[80%] text-center font-medium">Auto-converts to WebP (Max 30MB)</span>
                                                </>
                                            )}
                                            <input type="file" className="hidden" accept="image/*" disabled={!isVerified} onChange={(e) => handleFileChange(e, 'front')} />
                                        </label>
                                    </div>

                                    {/* Back Upload */}
                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Aadhaar (Back Side)</label>
                                        <label className="flex flex-col items-center justify-center w-full h-40 bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-orange-400 dark:hover:border-orange-500/50 hover:bg-orange-50/50 dark:hover:bg-orange-500/10 rounded-2xl cursor-pointer transition-all group overflow-hidden relative">
                                            {aadhaarBackPreview ? (
                                                <>
                                                    <img src={aadhaarBackPreview} alt="Aadhaar Back" className="w-full h-full object-contain p-2 bg-slate-100/50 dark:bg-slate-800/50 group-hover:opacity-60 transition-opacity" />
                                                    <div className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Camera size={28} className="text-slate-800 dark:text-white mb-1" />
                                                        <span className="text-xs font-bold text-slate-800 dark:text-white bg-white/80 dark:bg-slate-800/80 px-2 py-1 rounded">Change</span>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <ImagePlus size={28} className="text-slate-300 dark:text-slate-600 group-hover:text-orange-500 dark:group-hover:text-orange-400 mb-2 transition-colors" />
                                                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300 group-hover:text-orange-600 dark:group-hover:text-orange-400">Upload Back Image</span>
                                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 max-w-[80%] text-center font-medium">Auto-converts to WebP (Max 30MB)</span>
                                                </>
                                            )}
                                            <input type="file" className="hidden" accept="image/*" disabled={!isVerified} onChange={(e) => handleFileChange(e, 'back')} />
                                        </label>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Save Aadhaar Photos Button */}
                        {isVerified && !isKycLocked && (
                            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={handleAadhaarSubmit}
                                    disabled={isSavingAadhaar || (!selectedFiles.aadhaarFront && !selectedFiles.aadhaarBack)}
                                    className="bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-slate-900/20 transition-all active:scale-[0.98] flex items-center gap-2"
                                >
                                    {isSavingAadhaar ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                                    {isSavingAadhaar ? "Saving photos..." : "Save Aadhaar Photos"}
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>

            </form>

            <OtpModal
                title="Verify your Aadhaar"
                isOpen={showOtpModal}
                onClose={() => setShowOtpModal(false)}
                onSubmit={handleVerifyOtp}
                isLoading={isVerifyingOtp}
                email="registered mobile mapped to your Aadhaar"
                error={otpError}
            />

            <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ message: '', type: 'success' })}
            />
        </div >
    );
}
