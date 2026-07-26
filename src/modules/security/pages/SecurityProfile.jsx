import React, { useState, useRef, useEffect } from 'react';
import { useSecurityAuth } from '../../../context/SecurityAuthContext';
import {
    User, Mail, Phone, MapPin, Briefcase,
    Calendar, HeartPulse, Building, Shield, Building2,
    QrCode, UploadCloud, Info, CheckCircle2, AlertCircle,
    RefreshCw, ChevronDown, Loader2, Key, ShieldCheck, LogOut, FileText, BadgeCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import SecuritySidebar from '../components/SecuritySidebar';
import SecurityNavbar from '../components/SecurityNavbar';
import SecurityBottomNav from '../components/SecurityBottomNav';
import WardenPaySlips from '../../warden/components/WardenPaySlips';
import ConfirmationModal from '../../../components/ConfirmationModal';

// Helper to convert any image file to WebP format
const convertToWebp = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                canvas.toBlob((blob) => {
                    if (!blob) {
                        reject(new Error('Image conversion failed.'));
                        return;
                    }
                    const originalName = file.name.substring(0, file.name.lastIndexOf('.'));
                    const fallbackName = originalName || 'qrcode';
                    const webpFile = new File([blob], `${fallbackName}.webp`, {
                        type: 'image/webp',
                        lastModified: Date.now(),
                    });
                    resolve(webpFile);
                }, 'image/webp', 0.9);
            };
            img.onerror = () => reject(new Error('Failed to read image.'));
            img.src = event.target.result;
        };
        reader.onerror = () => reject(new Error('Failed to load file.'));
        reader.readAsDataURL(file);
    });
};

export default function SecurityProfile() {
    const { user, securityData: realSecurityData, loading } = useSecurityAuth();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Tab State
    const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'payment'
    const [activePayOutTab, setActivePayOutTab] = useState('slips'); // 'slips' | 'setup'

    // Upload & Payout QR State
    const [qrFile, setQrFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const [uploadSuccess, setUploadSuccess] = useState(false);
    const [uploadedQrUrl, setUploadedQrUrl] = useState(null);
    const fileInputRef = useRef(null);

    // Fetch existing payment QR safely without 400 console errors
    useEffect(() => {
        const fetchExistingQr = async () => {
            if (!realSecurityData) return;
            const adminId = realSecurityData.admin_id;
            const staffId = realSecurityData.id;
            if (!adminId || !staffId) return;

            try {
                // 1. Check if folder exists and contains qr_code.webp
                const { data: listData, error: listError } = await supabase.storage
                    .from('staff_payment_data')
                    .list(`${adminId}/${staffId}`);

                if (listError || !listData || listData.length === 0) return;

                const hasQr = listData.some(f => f.name === 'qr_code.webp');
                if (!hasQr) return;

                // 2. Safely create signed URL
                const filePath = `${adminId}/${staffId}/qr_code.webp`;
                const { data, error } = await supabase.storage
                    .from('staff_payment_data')
                    .createSignedUrl(filePath, 60 * 60);

                if (!error && data?.signedUrl) {
                    setUploadedQrUrl(data.signedUrl);
                }
            } catch (err) {
                // Ignore if file doesn't exist
            }
        };
        fetchExistingQr();
    }, [realSecurityData]);

    // Logout Modal State
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    // Profile Photo State & Handlers
    const [securityPhotoUrl, setSecurityPhotoUrl] = useState(null);
    const [photoUploading, setPhotoUploading] = useState(false);
    const photoInputRef = useRef(null);

    useEffect(() => {
        const loadPhoto = async () => {
            if (realSecurityData?.profile_photo_url) {
                setSecurityPhotoUrl(realSecurityData.profile_photo_url);
                return;
            }

            const adminId = realSecurityData?.admin_id;
            const staffId = realSecurityData?.id;
            if (!adminId || !staffId) return;

            try {
                // 1. Check staff_documents table
                const { data: docData } = await supabase
                    .from('staff_documents')
                    .select('profile_photo_url')
                    .eq('staff_id', staffId)
                    .order('created_at', { ascending: false })
                    .limit(1);

                let rawUrl = docData?.[0]?.profile_photo_url;
                if (rawUrl) {
                    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
                        setSecurityPhotoUrl(rawUrl);
                        return;
                    }
                    const { data: sData } = await supabase.storage
                        .from('staff_documents')
                        .createSignedUrl(rawUrl, 3600 * 24);
                    if (sData?.signedUrl) {
                        setSecurityPhotoUrl(sData.signedUrl);
                        return;
                    }
                }

                // 2. Safe check storage bucket file list
                const { data: fileList } = await supabase.storage
                    .from('staff_documents')
                    .list(`${adminId}/${staffId}`);

                if (fileList && fileList.length > 0) {
                    const photoFile = fileList.find(f => f.name.toLowerCase().includes('profile_photo') || f.name.toLowerCase().includes('photo'));
                    if (photoFile) {
                        const filePath = `${adminId}/${staffId}/${photoFile.name}`;
                        const { data: signedData } = await supabase.storage
                            .from('staff_documents')
                            .createSignedUrl(filePath, 3600 * 24);
                        if (signedData?.signedUrl) {
                            setSecurityPhotoUrl(signedData.signedUrl);
                        }
                    }
                }
            } catch (err) {
                console.error("Error loading profile photo:", err);
            }
        };

        if (realSecurityData) {
            loadPhoto();
        }
    }, [realSecurityData]);

    const handlePhotoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file || !realSecurityData) return;

        const adminId = realSecurityData.admin_id;
        const staffId = realSecurityData.id;
        if (!adminId || !staffId) return;

        setPhotoUploading(true);
        try {
            const webpFile = await convertToWebp(file);
            const filePath = `${adminId}/${staffId}/profile_photo.webp`;

            const { error: uploadErr } = await supabase.storage
                .from('staff_documents')
                .upload(filePath, webpFile, {
                    contentType: 'image/webp',
                    upsert: true
                });

            if (uploadErr) throw uploadErr;

            const { data: signedData } = await supabase.storage
                .from('staff_documents')
                .createSignedUrl(filePath, 3600 * 24);

            const newPhotoUrl = signedData?.signedUrl || filePath;

            // Upsert staff_documents
            const { data: existingDoc } = await supabase
                .from('staff_documents')
                .select('id')
                .eq('staff_id', staffId)
                .maybeSingle();

            if (existingDoc?.id) {
                await supabase
                    .from('staff_documents')
                    .update({ profile_photo_url: filePath })
                    .eq('id', existingDoc.id);
            } else {
                await supabase
                    .from('staff_documents')
                    .insert({ staff_id: staffId, profile_photo_url: filePath });
            }

            setSecurityPhotoUrl(newPhotoUrl);
        } catch (err) {
            console.error("Error uploading profile photo:", err);
        } finally {
            setPhotoUploading(false);
        }
    };

    const handleConfirmLogout = async () => {
        setLoggingOut(true);
        try {
            await supabase.auth.signOut();
            navigate('/login', { replace: true });
        } catch (error) {
            console.error("Sign out error:", error);
        } finally {
            setLoggingOut(false);
            setShowLogoutModal(false);
        }
    };

    const handleFileChange = async (e) => {
        const selectedFile = e.target.files[0];
        if (!selectedFile) return;

        if (!selectedFile.type.startsWith('image/')) {
            setUploadError('Please select a valid image file.');
            return;
        }

        try {
            setUploadError('');
            const webpFile = await convertToWebp(selectedFile);
            setQrFile(webpFile);
        } catch (err) {
            setUploadError('Failed to convert image to WebP format.');
        }
    };

    const handleUploadQr = async () => {
        if (!qrFile || !realSecurityData) return;

        const adminId = realSecurityData.admin_id;
        const staffId = realSecurityData.id;

        if (!adminId || !staffId) {
            setUploadError('Missing admin or staff identifier.');
            return;
        }

        setUploading(true);
        setUploadError('');
        setUploadSuccess(false);

        try {
            const filePath = `${adminId}/${staffId}/qr_code.webp`;

            const { error: uploadErr } = await supabase.storage
                .from('staff_payment_data')
                .upload(filePath, qrFile, {
                    contentType: 'image/webp',
                    upsert: true
                });

            if (uploadErr) throw uploadErr;

            const { data: urlData } = await supabase.storage
                .from('staff_payment_data')
                .createSignedUrl(filePath, 60 * 60);

            if (urlData?.signedUrl) {
                setUploadedQrUrl(urlData.signedUrl);
            }

            setUploadSuccess(true);
            setQrFile(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (err) {
            console.error('Error uploading payment QR:', err);
            setUploadError(err.message || 'Failed to upload QR code.');
        } finally {
            setUploading(false);
        }
    };

    if (loading && !realSecurityData) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] flex flex-col items-center justify-center p-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-600/10 text-orange-600 flex items-center justify-center mb-3">
                    <Loader2 size={26} className="animate-spin" />
                </div>
                <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 animate-pulse">Loading Security Officer Profile...</p>
            </div>
        );
    }

    // Security Data Fallbacks
    const securityData = realSecurityData || {
        full_name: "Ramesh Sharma",
        staff_role: "Gate Security Officer",
        employment_type: "Full-Time Duty",
        local_staff_id: "SEC101",
        date_of_joining: "2024-01-10",
        mobile: "9876543210",
        email: user?.email || "ramesh.guard@aavastay.com",
        blood_group: "B+",
        father_name: "Sohan Lal Sharma",
        medical_conditions: "None",
        permanent_address: "Flat 204, Green Park, New Delhi - 110016",
        emergency_contact_name: "Sunita Sharma",
        emergency_contact_number: "9811223344",
        emergency_contact_relation: "Spouse",
        hostels: [{ name: "Aavastay Gate Control Station" }]
    };

    const initials = securityData.full_name ? securityData.full_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'SC';

    // Extract assigned hostel names
    const assignedProperty = Array.isArray(securityData.hostels) && securityData.hostels.length > 0
        ? securityData.hostels.map(h => h.name || h.hostel_name).join(', ')
        : "Main Gate Station";

    return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 font-body selection:bg-orange-100 selection:text-orange-600 flex transition-colors duration-200">
            {/* Sidebar */}
            <SecuritySidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 lg:pl-56">
                <SecurityNavbar setSidebarOpen={setSidebarOpen} />

                <main className="flex-1 overflow-y-auto pt-20 pb-32 md:pb-12 px-4 md:px-8">
                    <div className="w-full max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">

                        {/* Page Header Bar */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
                            <div className="text-center md:text-left">
                                <h1 className="text-2xl sm:text-3xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight flex items-center gap-2 justify-center md:justify-start">
                                    <Shield size={28} className="text-orange-600 dark:text-orange-400 shrink-0" /> Security Guard Profile
                                </h1>
                                <p className="text-slate-500 dark:text-zinc-400 mt-1 font-medium text-xs sm:text-sm md:text-base">
                                    View your official security officer credentials, duty stationing & pay slips.
                                </p>
                            </div>

                            {/* Staff ID Dark Badge */}
                            <div className="flex items-center justify-between md:justify-start gap-4 bg-slate-900 dark:bg-[#121215] px-5 sm:px-6 py-3.5 sm:py-4 rounded-[1.5rem] shadow-xl border border-slate-700 dark:border-[#27272a] relative overflow-hidden group w-full md:w-auto">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-orange-400 border border-white/10 shadow-inner relative z-10 shrink-0">
                                    <Shield size={22} strokeWidth={2.5} />
                                </div>
                                <div className="relative z-10 text-right md:text-left">
                                    <div className="flex items-center justify-end md:justify-start gap-2 mb-0.5 sm:mb-1">
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                                        <p className="text-[10px] font-black text-slate-300 dark:text-zinc-400 uppercase tracking-[0.2em] leading-none">STAFF ID</p>
                                    </div>
                                    <p className="text-xl sm:text-2xl font-[1000] text-white leading-none tracking-widest">{securityData.local_staff_id || securityData.staff_code || 'SEC101'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Basic Info Big Hero Card */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-white dark:bg-[#121215] rounded-[1.5rem] sm:rounded-[2rem] border border-slate-100 dark:border-[#27272a] p-5 sm:p-8 shadow-sm relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 p-8 opacity-5 dark:opacity-10 pointer-events-none -mr-4 -mt-4 hidden sm:block text-slate-900 dark:text-zinc-100">
                                <Briefcase size={160} />
                            </div>

                            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-center sm:items-center relative z-10 text-center sm:text-left">
                                <div className="relative group cursor-pointer" onClick={() => photoInputRef.current?.click()}>
                                    <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-full bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center shrink-0 border-4 border-white dark:border-[#18181b] shadow-xl mx-auto sm:mx-0 overflow-hidden relative">
                                        {photoUploading ? (
                                            <Loader2 className="animate-spin text-orange-600 dark:text-orange-400" size={28} />
                                        ) : (securityPhotoUrl || securityData.profile_photo_url) ? (
                                            <img 
                                                src={securityPhotoUrl || securityData.profile_photo_url} 
                                                alt={securityData.full_name || "Security Officer"} 
                                                className="w-full h-full object-cover" 
                                            />
                                        ) : (
                                            <span className="text-2xl sm:text-4xl font-[1000] text-orange-600 dark:text-orange-400">{initials}</span>
                                        )}
                                    </div>
                                    <input 
                                        type="file" 
                                        ref={photoInputRef} 
                                        onChange={handlePhotoUpload} 
                                        accept="image/*" 
                                        className="hidden" 
                                    />
                                </div>

                                <div className="flex-1 w-full min-w-0">
                                    <h2 className="text-xl sm:text-3xl font-[1000] text-slate-900 dark:text-zinc-100 truncate">{securityData.full_name}</h2>
                                    <span className="inline-block bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-[10px] sm:text-xs font-black uppercase tracking-widest py-1 sm:py-1.5 px-3 mt-1.5 sm:mt-3 rounded-lg border border-orange-200 dark:border-orange-900/50">
                                        {securityData.staff_role || securityData.role || 'Gate Security Officer'}
                                    </span>
                                </div>

                                <button
                                    onClick={() => setShowLogoutModal(true)}
                                    className="w-full sm:w-auto px-4 py-2.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 border border-rose-200 dark:border-rose-900/50 cursor-pointer shrink-0"
                                >
                                    <LogOut size={16} /> Sign Out
                                </button>
                            </div>
                        </motion.div>

                        {/* Premium Tabs Navigation */}
                        <div className="flex p-1.5 bg-slate-100/80 dark:bg-[#18181b] backdrop-blur-md rounded-[1.25rem] w-full max-w-md mx-auto md:mx-0 relative border border-slate-200/50 dark:border-[#27272a] shadow-sm mb-4">
                            <button
                                onClick={() => setActiveTab('profile')}
                                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all relative z-10 cursor-pointer ${
                                    activeTab === 'profile' ? 'text-slate-900 dark:text-zinc-100' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200'
                                }`}
                            >
                                <User size={15} />
                                Profile Details
                            </button>
                            <button
                                onClick={() => setActiveTab('payment')}
                                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all relative z-10 cursor-pointer ${
                                    activeTab === 'payment' ? 'text-slate-900 dark:text-zinc-100' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200'
                                }`}
                            >
                                <FileText size={15} />
                                Pay Out & Slips
                            </button>

                            {/* Active Tab Slider Animation */}
                            <div 
                                className="absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white dark:bg-[#09090b] rounded-xl shadow-sm transition-transform duration-300 ease-out border border-slate-100 dark:border-[#27272a]"
                                style={{ transform: activeTab === 'profile' ? 'translateX(0)' : 'translateX(100%)', left: '6px' }}
                            />
                        </div>

                        {/* Main Tab Content */}
                        <AnimatePresence mode="wait">
                            {activeTab === 'profile' && (
                                <motion.div
                                    key="profile"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.3 }}
                                    className="space-y-8"
                                >
                                    {/* Assignment Details Highlighted Block */}
                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="bg-white dark:bg-[#121215] rounded-[2rem] border border-orange-100 dark:border-[#27272a] p-6 sm:p-8 shadow-sm relative overflow-hidden"
                                    >
                                        <div className="flex items-center gap-3 mb-6 border-b border-orange-100/50 dark:border-zinc-800 pb-4 relative z-10">
                                            <div className="w-10 h-10 bg-orange-100 dark:bg-orange-950/40 rounded-xl flex items-center justify-center text-orange-600 dark:text-orange-400 shadow-sm">
                                                <Building2 size={20} />
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-extrabold text-slate-900 dark:text-zinc-100 tracking-tight">Gate Duty Assignment</h2>
                                                <p className="text-[11px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-widest mt-0.5">Currently Active Station</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 relative z-10">
                                            <div className="bg-slate-50 dark:bg-[#18181b] border border-slate-100 dark:border-[#27272a] rounded-2xl p-4 flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white dark:bg-[#09090b] rounded-xl shadow-sm flex items-center justify-center text-slate-400 dark:text-zinc-500 shrink-0 border border-slate-100 dark:border-[#27272a]">
                                                    <Building size={24} />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-0.5">Assigned Property</p>
                                                    <p className="font-bold text-slate-900 dark:text-zinc-100 text-sm">{assignedProperty}</p>
                                                </div>
                                            </div>

                                            <div className="bg-slate-50 dark:bg-[#18181b] border border-slate-100 dark:border-[#27272a] rounded-2xl p-4 flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white dark:bg-[#09090b] rounded-xl shadow-sm flex items-center justify-center text-slate-400 dark:text-zinc-500 shrink-0 border border-slate-100 dark:border-[#27272a]">
                                                    <Briefcase size={24} />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-0.5">Duty Shift Type</p>
                                                    <p className="font-bold text-slate-900 dark:text-zinc-100 text-sm">{securityData.employment_type || 'Full-Time Duty'}</p>
                                                </div>
                                            </div>

                                            <div className="bg-slate-50 dark:bg-[#18181b] border border-slate-100 dark:border-[#27272a] rounded-2xl p-4 flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white dark:bg-[#09090b] rounded-xl shadow-sm flex items-center justify-center text-slate-400 dark:text-zinc-500 shrink-0 border border-slate-100 dark:border-[#27272a]">
                                                    <Calendar size={24} />
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-0.5">Date of Joining</p>
                                                    <p className="font-bold text-slate-900 dark:text-zinc-100 text-sm">{securityData.date_of_joining || '2024-01-10'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>

                                    {/* Detailed Record Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        {/* Contact Details */}
                                        <div className="bg-white dark:bg-[#121215] rounded-[2rem] border border-slate-100 dark:border-[#27272a] p-6 sm:p-8 shadow-sm space-y-6">
                                            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
                                                <div className="w-10 h-10 bg-slate-100 dark:bg-[#18181b] rounded-xl flex items-center justify-center text-slate-600 dark:text-zinc-400">
                                                    <Phone size={20} />
                                                </div>
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100">Contact Information</h3>
                                            </div>

                                            <div className="space-y-4">
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1">Mobile Phone</p>
                                                    <p className="font-extrabold text-slate-900 dark:text-zinc-100 font-mono text-sm">{securityData.mobile || securityData.phone_number || '9876543210'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1">Email Address</p>
                                                    <p className="font-extrabold text-slate-900 dark:text-zinc-100 text-sm">{securityData.email || user?.email || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1">Permanent Address</p>
                                                    <p className="font-semibold text-slate-700 dark:text-zinc-300 text-xs sm:text-sm">{securityData.permanent_address || 'Flat 204, Green Park, New Delhi'}</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Emergency Contacts & Medical */}
                                        <div className="bg-white dark:bg-[#121215] rounded-[2rem] border border-slate-100 dark:border-[#27272a] p-6 sm:p-8 shadow-sm space-y-6">
                                            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
                                                <div className="w-10 h-10 bg-rose-50 dark:bg-rose-950/40 rounded-xl flex items-center justify-center text-rose-600 dark:text-rose-400">
                                                    <HeartPulse size={20} />
                                                </div>
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100">Emergency & Health</h3>
                                            </div>

                                            <div className="space-y-4">
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1">Emergency Contact Person</p>
                                                    <p className="font-extrabold text-slate-900 dark:text-zinc-100 text-sm">
                                                        {securityData.emergency_contact_name || 'Sunita Sharma'} ({securityData.emergency_contact_relation || 'Spouse'})
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1">Emergency Phone Number</p>
                                                    <p className="font-extrabold text-slate-900 dark:text-zinc-100 font-mono text-sm">{securityData.emergency_contact_number || '9811223344'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-zinc-500 mb-1">Blood Group</p>
                                                    <p className="font-extrabold text-rose-600 dark:text-rose-400 text-sm">{securityData.blood_group || 'B+'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                </motion.div>
                            )}

                            {activeTab === 'payment' && (
                                <motion.div
                                    key="payment"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.3 }}
                                    className="space-y-6"
                                >
                                    {/* Payout Sub-navigation */}
                                    <div className="flex border-b border-slate-200 dark:border-zinc-800 gap-6">
                                        <button
                                            onClick={() => setActivePayOutTab('slips')}
                                            className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                                                activePayOutTab === 'slips'
                                                    ? 'border-orange-600 text-orange-600 dark:text-orange-400'
                                                    : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                                            }`}
                                        >
                                            Salary Pay Slips
                                        </button>
                                        <button
                                            onClick={() => setActivePayOutTab('setup')}
                                            className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                                                activePayOutTab === 'setup'
                                                    ? 'border-orange-600 text-orange-600 dark:text-orange-400'
                                                    : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                                            }`}
                                        >
                                            Payout QR / Account Setup
                                        </button>
                                    </div>

                                    {activePayOutTab === 'slips' && (
                                        <WardenPaySlips wardenData={securityData} qrUrl={uploadedQrUrl} />
                                    )}

                                    {activePayOutTab === 'setup' && (
                                        <div className="bg-white dark:bg-[#121215] rounded-[2rem] border border-slate-100 dark:border-[#27272a] p-6 sm:p-8 shadow-sm space-y-6">
                                            <div>
                                                <h3 className="text-xl font-extrabold text-slate-900 dark:text-zinc-100 tracking-tight">Upload Payout QR Code</h3>
                                                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-1">
                                                    Upload your UPI payment QR code (automatically converted to WebP format) for receiving salary & expense reimbursements.
                                                </p>
                                            </div>

                                            {/* Existing Uploaded QR Code Preview */}
                                            {uploadedQrUrl && (
                                                <div className="p-4 bg-slate-50 dark:bg-[#18181b] rounded-2xl border border-slate-200 dark:border-[#27272a] flex flex-col sm:flex-row items-center gap-4">
                                                    <img src={uploadedQrUrl} alt="Payment QR Code" className="w-32 h-32 object-contain rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#09090b] p-2" />
                                                    <div className="space-y-1 text-center sm:text-left">
                                                        <span className="px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 rounded font-bold text-[11px] uppercase border border-emerald-200 dark:border-emerald-900/50">
                                                            Active Payout QR
                                                        </span>
                                                        <p className="text-xs text-slate-600 dark:text-zinc-300 font-medium">Your payment QR code is verified and on file.</p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Form Inputs */}
                                            <div className="space-y-4 max-w-md">
                                                <div>
                                                    <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1.5">
                                                        Select QR Image (PNG, JPG, WebP)
                                                    </label>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        ref={fileInputRef}
                                                        onChange={handleFileChange}
                                                        className="w-full text-xs text-slate-600 dark:text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-50 dark:file:bg-orange-950/40 file:text-orange-700 dark:file:text-orange-300 hover:file:bg-orange-100 cursor-pointer"
                                                    />
                                                </div>

                                                {uploadError && (
                                                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs font-bold flex items-center gap-2">
                                                        <AlertCircle size={16} /> {uploadError}
                                                    </div>
                                                )}

                                                {uploadSuccess && (
                                                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-xs font-bold flex items-center gap-2">
                                                        <CheckCircle2 size={16} /> QR Code uploaded successfully!
                                                    </div>
                                                )}

                                                <button
                                                    onClick={handleUploadQr}
                                                    disabled={!qrFile || uploading}
                                                    className="w-full py-3 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md shadow-orange-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                                                >
                                                    {uploading ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}
                                                    Upload Payout QR
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>

                    </div>
                </main>
            </div>
            {/* Logout Confirmation Modal */}
            <ConfirmationModal
                isOpen={showLogoutModal}
                onClose={() => setShowLogoutModal(false)}
                onConfirm={handleConfirmLogout}
                title="Confirm Sign Out"
                message="Are you sure you want to sign out from your security gate station?"
                confirmText="Sign Out"
                cancelText="Cancel"
                isLoading={loggingOut}
                isDestructive={true}
            />

            {/* Mobile Bottom Navigation */}
            <SecurityBottomNav />
        </div>
    );
}
