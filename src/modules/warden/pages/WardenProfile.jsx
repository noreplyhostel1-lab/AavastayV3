import React, { useState, useRef, useEffect } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import {
    User, Mail, Phone, MapPin, Briefcase,
    Calendar, HeartPulse, Building, Shield, Building2,
    QrCode, UploadCloud, Info, CheckCircle2, AlertCircle,
    RefreshCw, ChevronDown, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/services/supabase';
import WardenPaySlips from '../components/WardenPaySlips';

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

export default function WardenProfile() {
    const { wardenData: realWardenData, loading, wardenId } = useWardenAuth();
    
    // Tab State
    const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'payment' | 'qr'
    const [activePayOutTab, setActivePayOutTab] = useState('slips'); // 'slips' | 'setup'
    
    // Upload State
    const [qrFile, setQrFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const [uploadSuccess, setUploadSuccess] = useState(false);
    const [uploadedQrUrl, setUploadedQrUrl] = useState(null);
    const fileInputRef = useRef(null);

    // QR Check-In Settings State
    const [selectedQrHostel, setSelectedQrHostel] = useState('');
    const [qrConfig, setQrConfig] = useState(null);
    const [qrLoading, setQrLoading] = useState(false);
    const [bonrixMac, setBonrixMac] = useState('');
    const [savingMac, setSavingMac] = useState(false);
    const [qrInterval, setQrInterval] = useState('5');
    const [qrClosingTime, setQrClosingTime] = useState('21:30');
    const [savingQrSettings, setSavingQrSettings] = useState(false);
    const [rotatingCode, setRotatingCode] = useState(false);
    const [qrToast, setQrToast] = useState({ message: '', type: 'success' });

    useEffect(() => {
        const fetchExistingQr = async () => {
            if (!realWardenData) return;
            const adminId = realWardenData.admin_id;
            const staffId = realWardenData.id;
            if (!adminId || !staffId) return;

            const filePath = `${adminId}/${staffId}/qr_code.webp`;
            const { data, error } = await supabase.storage
                .from('staff_payment_data')
                .createSignedUrl(filePath, 60 * 60);
            
            if (data?.signedUrl) {
                setUploadedQrUrl(data.signedUrl);
            }
        };
        fetchExistingQr();
    }, [realWardenData]);

    // Auto-select first hostel when warden data loads
    useEffect(() => {
        if (realWardenData?.hostels?.length && !selectedQrHostel) {
            const firstId = realWardenData.hostels[0]?.hostel_id || realWardenData.hostels[0]?.id;
            if (firstId) setSelectedQrHostel(firstId);
        }
    }, [realWardenData, selectedQrHostel]);

    // Fetch QR Check-In config for selected hostel
    useEffect(() => {
        if (!selectedQrHostel) {
            setQrConfig(null);
            return;
        }
        const fetchQrConfig = async () => {
            setQrLoading(true);
            try {
                const { data, error } = await supabase
                    .from('qr_checkin_config')
                    .select('*')
                    .eq('hostel_id', selectedQrHostel)
                    .single();

                if (error && error.code !== 'PGRST116') {
                    console.error('Error fetching QR config:', error);
                } 
                
                if (data) {
                    setQrConfig(data);
                    setBonrixMac(data.bonrix_device_mac || '');
                    setQrInterval(String(data.interval_seconds || 5));
                    setQrClosingTime((data.closing_time || '21:30:00').substring(0, 5));
                } else {
                    setQrConfig(null);
                    setBonrixMac('');
                    setQrInterval('5');
                    setQrClosingTime('21:30');
                }
            } catch (err) {
                console.error('Failed to fetch QR config:', err);
            } finally {
                setQrLoading(false);
            }
        };
        fetchQrConfig();
    }, [selectedQrHostel]);

    const handleRotateCode = async () => {
        if (!selectedQrHostel || !qrConfig) return;
        setRotatingCode(true);
        try {
            const { data, error } = await supabase.rpc('qr_checkin_activate', { p_hostel_id: selectedQrHostel });
            if (error) throw error;
            if (data?.ok) {
                setQrToast({ message: 'Access code rotated successfully!', type: 'success' });
                setQrConfig(prev => prev ? { ...prev, access_code: data.access_code, is_active: true } : prev);
            } else {
                setQrToast({ message: data?.error || 'Failed to rotate code', type: 'error' });
            }
        } catch (err) {
            setQrToast({ message: err.message, type: 'error' });
        } finally {
            setRotatingCode(false);
            setTimeout(() => setQrToast({ message: '', type: 'success' }), 4000);
        }
    };

    const handleSaveMac = async () => {
        if (!selectedQrHostel) return;
        setSavingMac(true);
        try {
            const { data, error } = await supabase.rpc('qr_checkin_update_mac', {
                p_hostel_id: selectedQrHostel,
                p_mac_address: bonrixMac.trim()
            });
            if (error) throw error;
            if (data?.ok) {
                setQrToast({ message: data.message, type: 'success' });
                setQrConfig(prev => prev ? { ...prev, bonrix_device_mac: data.bonrix_device_mac } : prev);
                setBonrixMac(data.bonrix_device_mac || '');
            } else {
                setQrToast({ message: data?.error || 'Failed to save', type: 'error' });
            }
        } catch (err) {
            setQrToast({ message: err.message, type: 'error' });
        } finally {
            setSavingMac(false);
            setTimeout(() => setQrToast({ message: '', type: 'success' }), 4000);
        }
    };

    const handleUnlinkDevice = async () => {
        if (!selectedQrHostel) return;
        setSavingMac(true);
        try {
            const { data, error } = await supabase.rpc('qr_checkin_update_mac', {
                p_hostel_id: selectedQrHostel,
                p_mac_address: ''
            });
            if (error) throw error;
            if (data?.ok) {
                setQrToast({ message: 'Device unlinked successfully', type: 'success' });
                setQrConfig(prev => prev ? { ...prev, bonrix_device_mac: null } : prev);
                setBonrixMac('');
            } else {
                setQrToast({ message: data?.error || 'Failed to unlink', type: 'error' });
            }
        } catch (err) {
            setQrToast({ message: err.message, type: 'error' });
        } finally {
            setSavingMac(false);
            setTimeout(() => setQrToast({ message: '', type: 'success' }), 4000);
        }
    };

    const handleSaveQrSettings = async () => {
        if (!selectedQrHostel) return;
        const interval = parseInt(qrInterval);
        if (interval < 3) {
            setQrToast({ message: 'Interval must be at least 3 seconds', type: 'error' });
            setTimeout(() => setQrToast({ message: '', type: 'success' }), 4000);
            return;
        }
        setSavingQrSettings(true);
        try {
            const { data, error } = await supabase.rpc('qr_checkin_update_settings', {
                p_hostel_id: selectedQrHostel,
                p_interval_seconds: interval,
                p_closing_time: qrClosingTime + ':00'
            });
            if (error) throw error;
            if (data?.ok) {
                setQrToast({ message: 'QR settings saved!', type: 'success' });
                setQrConfig(prev => prev ? { ...prev, interval_seconds: interval, closing_time: qrClosingTime + ':00' } : prev);
            } else {
                setQrToast({ message: data?.error || 'Failed to save settings', type: 'error' });
            }
        } catch (err) {
            setQrToast({ message: err.message, type: 'error' });
        } finally {
            setSavingQrSettings(false);
            setTimeout(() => setQrToast({ message: '', type: 'success' }), 4000);
        }
    };

    if (loading) return null;

    // Hardcoded DEMO data if real data is missing, so UI is always visible for testing!
    const wardenData = realWardenData || {
        full_name: "Amit Singh",
        staff_role: "Senior Warden",
        employment_type: "Full-Time",
        local_staff_id: "AAST101",
        date_of_joining: "2024-01-15",
        mobile: "9876543210",
        email: "amit.warden@aavastay.com",
        blood_group: "O+",
        father_name: "Ramesh Singh",
        medical_conditions: "None",
        permanent_address: "123, Sector 4, Rohini, New Delhi - 110085",
        emergency_contact_name: "Anita Singh",
        emergency_contact_number: "9988776655",
        emergency_contact_relation: "Spouse",
        hostels: { hostel_name: "Aavastay Boys Residency (North)" }
    };

    const initials = wardenData.full_name ? wardenData.full_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'ST';

    // Safely extract hostel names from array
    const assignedProperty = Array.isArray(wardenData.hostels) && wardenData.hostels.length > 0
        ? wardenData.hostels.map(h => h.name || h.hostel_name).join(', ')
        : "Unassigned";

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-12 w-full max-w-7xl mx-auto px-4 md:px-8 mt-6">

            {/* Header section matching Aavastay's standard */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="text-center md:text-left">
                    <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Staff Profile</h1>
                    <p className="text-slate-500 mt-1 font-medium text-sm md:text-base">View your secure staff records and assignments.</p>
                </div>

                {/* Premium Active BADGE */}
                <div className="flex items-center gap-4 bg-gradient-to-br from-slate-900 to-slate-800 px-6 py-4 rounded-[1.5rem] shadow-xl shadow-slate-900/10 border border-slate-700 relative overflow-hidden group w-full md:w-auto">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-orange-500/30 transition-colors duration-500" />

                    <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-orange-400 border border-white/10 shadow-inner relative z-10">
                        <Shield size={24} strokeWidth={2.5} />
                    </div>
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] leading-none">STAFF ID</p>
                        </div>
                        <p className="text-2xl font-[1000] text-white leading-none tracking-widest">{wardenData.local_staff_id || 'N/A'}</p>
                    </div>
                </div>
            </div>

            {/* Basic Info Big Card */}
            <motion.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
            >
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none -mr-4 -mt-4 hidden sm:block">
                    <Briefcase size={160} />
                </div>

                <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-center relative z-10 text-center sm:text-left">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-orange-100 flex items-center justify-center shrink-0 border-4 border-white shadow-xl shadow-orange-900/5 mx-auto sm:mx-0">
                        <span className="text-3xl sm:text-4xl font-[1000] text-orange-600">{initials}</span>
                    </div>

                    <div className="flex-1 w-full">
                        <h2 className="text-2xl sm:text-3xl font-[1000] text-slate-900">{wardenData.full_name}</h2>
                        <span className="inline-block bg-orange-100 text-orange-700 text-[10px] sm:text-xs font-black uppercase tracking-widest py-1.5 px-3 mt-2 sm:mt-3 rounded-lg border border-orange-200">
                            {wardenData.staff_role}
                        </span>
                    </div>
                </div>
            </motion.div>

            {/* Premium Tabs Navigation */}
            <div className="flex p-1.5 bg-slate-100/80 backdrop-blur-md rounded-[1.25rem] w-full max-w-lg mx-auto md:mx-0 relative border border-slate-200/50 shadow-sm mb-4">
                <button
                    onClick={() => setActiveTab('profile')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[13px] sm:text-sm font-bold rounded-xl transition-all relative z-10 ${
                        activeTab === 'profile' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                    <User size={16} />
                    Profile
                </button>
                <button
                    onClick={() => setActiveTab('payment')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[13px] sm:text-sm font-bold rounded-xl transition-all relative z-10 ${
                        activeTab === 'payment' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                    <QrCode size={16} />
                    Pay Out
                </button>
                <button
                    onClick={() => setActiveTab('qr')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[13px] sm:text-sm font-bold rounded-xl transition-all relative z-10 ${
                        activeTab === 'qr' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                    <Shield size={16} />
                    QR Settings
                </button>
                {/* Active Slider */}
                <div 
                    className="absolute top-1.5 bottom-1.5 w-[calc(33.333%-6px)] bg-white rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-transform duration-300 ease-out border border-slate-100"
                    style={{ transform: activeTab === 'profile' ? 'translateX(0)' : activeTab === 'payment' ? 'translateX(100%)' : 'translateX(200%)', left: '6px' }}
                />
            </div>

            {/* Main Sections Content */}
            <div className="space-y-8">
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

                {/* Assigned Property Block - Highlighted Style */}
                <motion.div
                    initial={{ opacity: 0, y: 20, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                    className="bg-white rounded-[2rem] border border-orange-100 p-6 sm:p-8 shadow-[0_8px_30px_rgb(249,115,22,0.06)] relative overflow-hidden ring-1 ring-orange-500/10"
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-bl-full -z-0 opacity-50"></div>
                    <div className="flex items-center gap-3 mb-6 border-b border-orange-100/50 pb-4 relative z-10">
                        <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600 shadow-sm">
                            <Building2 size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Assignment Details</h2>
                            <p className="text-[11px] font-bold text-orange-600 uppercase tracking-widest mt-0.5">Currently Active</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 relative z-10">
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-400 shrink-0 border border-slate-100">
                                <Building size={24} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Assigned Properties</p>
                                <p className="font-bold text-slate-900 text-sm">{assignedProperty}</p>
                            </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-400 shrink-0 border border-slate-100">
                                <Briefcase size={24} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Employment Type</p>
                                <p className="font-bold text-slate-900 text-sm">{wardenData.employment_type || 'N/A'}</p>
                            </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-400 shrink-0 border border-slate-100">
                                <Calendar size={24} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Joined On</p>
                                <p className="font-bold text-slate-900 text-sm">
                                    {wardenData.date_of_joining ? new Date(wardenData.date_of_joining).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                                </p>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Personal Information */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                    className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                            <User size={20} />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900">Contact & Personal Info</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Email <span className="text-orange-500 text-[9px]">(Locked)</span></label>
                            <input type="email" value={wardenData.email || 'N/A'} readOnly className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-3 px-4 text-slate-500 font-semibold outline-none cursor-not-allowed text-sm sm:text-base" />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mobile Number <span className="text-orange-500 text-[9px]">(Locked)</span></label>
                            <input type="tel" value={wardenData.mobile ? (wardenData.mobile.startsWith('+') ? wardenData.mobile : `+91 ${wardenData.mobile}`) : 'N/A'} readOnly className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-3 px-4 text-slate-500 font-semibold outline-none cursor-not-allowed text-sm sm:text-base" />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Blood Group <span className="text-orange-500 text-[9px]">(Locked)</span></label>
                            <input type="text" value={wardenData.blood_group || 'N/A'} readOnly className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-3 px-4 text-red-500 font-bold outline-none cursor-not-allowed text-sm sm:text-base" />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Father's Name <span className="text-orange-500 text-[9px]">(Locked)</span></label>
                            <input type="text" value={wardenData.father_name || 'N/A'} readOnly className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-3 px-4 text-slate-500 font-semibold outline-none cursor-not-allowed text-sm sm:text-base" />
                        </div>
                    </div>
                </motion.div>

                {/* Emergency & Medical Block */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                    className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                        <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center text-red-500">
                            <HeartPulse size={20} />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900">Emergency & Medical</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        <div className="space-y-6">
                            <h3 className="font-bold text-slate-700 underline decoration-slate-200 underline-offset-4">Primary Emergency Contact</h3>
                            <div className="space-y-5">
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Contact Name</label>
                                    <input type="text" value={wardenData.emergency_contact_name || 'N/A'} readOnly className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-3 px-4 text-slate-700 font-semibold outline-none cursor-not-allowed text-sm sm:text-base" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Contact Details & Relation</label>
                                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                                        <input type="text" value={wardenData.emergency_contact_number || 'N/A'} readOnly className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-3 px-4 text-slate-700 font-semibold outline-none cursor-not-allowed text-sm sm:text-base" />
                                        <input type="text" value={wardenData.emergency_contact_relation || 'N/A'} readOnly className="w-full sm:w-32 bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-3 px-4 text-slate-400 font-semibold outline-none cursor-not-allowed text-sm sm:text-base placeholder-slate-400 text-center sm:text-left" placeholder="Relation" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <h3 className="font-bold text-slate-700 underline decoration-slate-200 underline-offset-4">Known Medical Conditions</h3>
                            <div className="space-y-1.5">
                                <textarea value={wardenData.medical_conditions || 'None reported.'} rows="4" readOnly className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-4 px-5 text-slate-700 font-semibold transition-all resize-none cursor-not-allowed text-sm sm:text-base" />
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Address block */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                    className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                        <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                            <MapPin size={20} />
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900">Addresses</h2>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Permanent Address (Home) <span className="text-orange-500 text-[9px]">(Locked)</span></label>
                        <textarea value={wardenData.permanent_address || 'No permanent address recorded.'} rows="3" readOnly className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-4 px-5 text-slate-700 font-semibold cursor-not-allowed transition-all resize-none text-sm sm:text-base" />
                    </div>
                </motion.div>
                <div className="text-center pt-8 pb-4">
                    <p className="text-[11px] font-[1000] text-slate-400 uppercase tracking-widest">
                        Need to update these details? Please contact your Primary Admin.
                    </p>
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
                            {/* Sub-tabs for Pay Out */}
                            <div className="flex gap-2 border-b border-slate-200 pb-px w-full overflow-x-auto hide-scrollbar">
                                <button
                                    onClick={() => setActivePayOutTab('slips')}
                                    className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
                                        activePayOutTab === 'slips' 
                                        ? 'border-orange-500 text-orange-600' 
                                        : 'border-transparent text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    My Pay Slips
                                </button>
                                <button
                                    onClick={() => setActivePayOutTab('setup')}
                                    className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
                                        activePayOutTab === 'setup' 
                                        ? 'border-orange-500 text-orange-600' 
                                        : 'border-transparent text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    QR Code Setup
                                </button>
                            </div>

                            <AnimatePresence mode="wait">
                                {activePayOutTab === 'slips' && (
                                    <motion.div
                                        key="slips"
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 10 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <WardenPaySlips wardenData={wardenData} />
                                    </motion.div>
                                )}

                                {activePayOutTab === 'setup' && (
                                    <motion.div
                                        key="setup"
                                        initial={{ opacity: 0, x: 10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -10 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        {/* Payment Settings Card */}
                                        <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden">
                                            <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                                                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                                                    <QrCode size={20} />
                                                </div>
                                                <div>
                                                    <h2 className="text-xl font-extrabold text-slate-900">UPI Payment QR Code</h2>
                                                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">For Salary Disbursement</p>
                                                </div>
                                            </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                                    <div className="space-y-4 md:space-y-6">
                                        <p className="text-xs md:text-sm font-medium text-slate-600 leading-relaxed">
                                            Please upload your official UPI QR Code. The Admin will use this QR code to process your monthly salary payments directly to your bank account via UPI.
                                        </p>

                                        <div className="bg-orange-50 border border-orange-200/60 rounded-xl md:rounded-2xl p-3 md:p-4 flex gap-2 md:gap-3">
                                            <Info size={20} className="text-orange-500 shrink-0 mt-0.5" />
                                            <div className="text-[11px] md:text-xs font-medium text-orange-800 space-y-1 md:space-y-1.5">
                                                <p><strong>Important Rules:</strong></p>
                                                <ul className="list-disc pl-4 space-y-1">
                                                    <li>Maximum file size allowed is <strong>30 MB</strong>.</li>
                                                    <li>Only valid image files are supported. The system will automatically optimize and secure your file.</li>
                                                    <li>Make sure the QR code is clearly visible and belongs to your registered bank account.</li>
                                                </ul>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Upload Area */}
                                    <div className="w-full">
                                        <input 
                                            type="file" 
                                            accept="image/*" 
                                            className="hidden" 
                                            ref={fileInputRef}
                                            onChange={async (e) => {
                                                const file = e.target.files[0];
                                                if (file) {
                                                    setUploadError('');
                                                    setUploadSuccess(false);
                                                    setUploading(true); // show loader during conversion
                                                    
                                                    if (file.size > 30 * 1024 * 1024) {
                                                        setUploadError('File size exceeds 30MB limit.');
                                                        setUploading(false);
                                                        return;
                                                    }
                                                    if (!file.type.startsWith('image/')) {
                                                        setUploadError('Please select a valid image file.');
                                                        setUploading(false);
                                                        return;
                                                    }
                                                    
                                                    try {
                                                        // Convert to WebP
                                                        const webpFile = await convertToWebp(file);
                                                        setQrFile(webpFile);
                                                    } catch (err) {
                                                        setUploadError(err.message || 'Image conversion failed.');
                                                    } finally {
                                                        setUploading(false);
                                                        if (fileInputRef.current) fileInputRef.current.value = '';
                                                    }
                                                }
                                            }}
                                        />
                                        
                                        <div 
                                            onClick={() => fileInputRef.current?.click()}
                                            className={`relative border-2 border-dashed rounded-2xl md:rounded-3xl p-6 md:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all group w-full ${
                                                qrFile ? 'border-orange-500 bg-orange-50/50' : 'border-slate-300 bg-slate-50 hover:border-orange-400 hover:bg-orange-50/30'
                                            }`}
                                        >
                                            {qrFile ? (
                                                <div className="space-y-3">
                                                    <div className="w-12 h-12 md:w-16 md:h-16 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto text-orange-500">
                                                        <CheckCircle2 size={24} className="md:w-8 md:h-8" />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-900 text-xs md:text-sm break-all px-2">{qrFile.name}</p>
                                                        <p className="text-[10px] md:text-xs font-medium text-slate-500 mt-1">Ready to upload • {(qrFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="space-y-3">
                                                    <div className="w-12 h-12 md:w-16 md:h-16 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto text-slate-400 group-hover:text-orange-500 group-hover:scale-110 transition-all duration-300">
                                                        <UploadCloud size={24} className="md:w-8 md:h-8" />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-700 text-xs md:text-sm">Tap to browse QR Code</p>
                                                        <p className="text-[9px] md:text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1 md:mt-2">Secure auto-optimization</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {uploadError && (
                                            <div className="mt-4 flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-xl text-xs font-bold border border-red-100">
                                                <AlertCircle size={16} />
                                                {uploadError}
                                            </div>
                                        )}
                                        {uploadSuccess && (
                                            <div className="mt-4 flex items-center gap-2 text-emerald-600 bg-emerald-50 p-3 rounded-xl text-xs font-bold border border-emerald-100">
                                                <CheckCircle2 size={16} />
                                                QR Code uploaded successfully!
                                            </div>
                                        )}

                                        <button 
                                            disabled={!qrFile || uploading}
                                            onClick={async () => {
                                                if (!qrFile) return;
                                                setUploading(true);
                                                setUploadError('');
                                                setUploadSuccess(false);

                                                try {
                                                    const adminId = realWardenData?.admin_id || wardenData.admin_id;
                                                    const staffId = realWardenData?.id || wardenData.id;
                                                    
                                                    if (!adminId || !staffId) {
                                                        throw new Error("Missing secure identity context for upload.");
                                                    }

                                                    const filePath = `${adminId}/${staffId}/qr_code.webp`;

                                                    // Upload securely to the private bucket
                                                    const { data, error } = await supabase.storage
                                                        .from('staff_payment_data')
                                                        .upload(filePath, qrFile, { 
                                                            cacheControl: '3600', 
                                                            upsert: true 
                                                        });

                                                    if (error) {
                                                        throw new Error(error.message || "Failed to securely upload QR code.");
                                                    }

                                                    setUploadSuccess(true);
                                                    setQrFile(null);
                                                    
                                                    // Immediately fetch the new signed URL
                                                    const { data: signedData } = await supabase.storage
                                                        .from('staff_payment_data')
                                                        .createSignedUrl(filePath, 60 * 60);
                                                    if (signedData?.signedUrl) {
                                                        setUploadedQrUrl(signedData.signedUrl);
                                                    }
                                                } catch (err) {
                                                    setUploadError(err.message || 'Upload failed. Please try again.');
                                                } finally {
                                                    setUploading(false);
                                                }
                                            }}
                                            className="w-full mt-6 bg-slate-900 hover:bg-slate-800 text-white h-12 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                        >
                                            {uploading ? (
                                                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            ) : (
                                                <>Secure Upload QR</>
                                            )}
                                        </button>
                                        
                                        {/* Display Uploaded QR Code */}
                                        <div className="mt-8 border-t border-slate-100 pt-8">
                                            <h3 className="font-bold text-slate-700 text-sm mb-4">Your Uploaded QR Code</h3>
                                            <div className="flex justify-center">
                                                {uploadedQrUrl ? (
                                                    <img 
                                                        src={uploadedQrUrl}
                                                        alt="Your QR Code"
                                                        className="w-48 h-48 object-contain bg-white rounded-2xl border-2 border-slate-100 p-2 shadow-sm"
                                                        onError={(e) => {
                                                            e.target.style.display = 'none';
                                                            e.target.nextElementSibling.style.display = 'flex';
                                                        }}
                                                    />
                                                ) : null}
                                                <div className={`${uploadedQrUrl ? 'hidden' : 'flex'} flex-col items-center justify-center w-48 h-48 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 p-4 text-center`}>
                                                    <QrCode size={32} className="mb-2 opacity-50" />
                                                    <p className="text-xs font-medium">No active QR code found.</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )}
                    {activeTab === 'qr' && (
                        <motion.div
                            key="qr"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.3 }}
                            className="space-y-6"
                        >
                            {/* Toast */}
                            <AnimatePresence>
                                {qrToast.message && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className={`p-4 rounded-2xl border flex items-center gap-3 ${
                                            qrToast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'
                                        }`}
                                    >
                                        {qrToast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                                        <p className="text-sm font-bold">{qrToast.message}</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Hostel Selector (Multi-Hostel Support) */}
                            {realWardenData?.hostels?.length > 1 && (
                                <div className="bg-white rounded-[2rem] border border-slate-100 p-6 shadow-sm">
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Select Hostel</label>
                                    <div className="relative">
                                        <select
                                            value={selectedQrHostel}
                                            onChange={(e) => setSelectedQrHostel(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 transition-all appearance-none cursor-pointer pr-10"
                                        >
                                            {realWardenData.hostels.map(h => (
                                                <option key={h.hostel_id || h.id} value={h.hostel_id || h.id}>
                                                    {h.hostel_name || h.name}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    </div>
                                </div>
                            )}

                            {qrLoading ? (
                                <div className="flex items-center justify-center py-20">
                                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                                </div>
                            ) : !qrConfig ? (
                                <div className="bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm text-center">
                                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
                                        <QrCode size={28} className="text-slate-400" />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-900 mb-2">QR System Not Configured</h3>
                                    <p className="text-sm text-slate-500 font-medium">The QR check-in system has not been activated for this hostel yet. Please contact your admin to enable it.</p>
                                </div>
                            ) : (
                                <>
                                    {/* System Status Card */}
                                    <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm">
                                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2 mb-6">
                                            <Shield size={16} className="text-orange-600" />
                                            System Status
                                        </h3>
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                            <div className="flex items-center gap-3">
                                                <span className={`h-3 w-3 rounded-full ${qrConfig.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                                                <span className="text-sm font-bold text-slate-900">{qrConfig.is_active ? 'System Active' : 'System Terminated'}</span>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <div className="text-right">
                                                    <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Access Code</p>
                                                    <p className="font-mono text-lg font-bold tracking-[0.2em] text-slate-900">{qrConfig.access_code}</p>
                                                </div>
                                                <button
                                                    onClick={handleRotateCode}
                                                    disabled={rotatingCode}
                                                    className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-50 whitespace-nowrap shadow-sm"
                                                >
                                                    {rotatingCode ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                                                    {rotatingCode ? 'Rotating...' : 'Rotate Code'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Hardware Device Card */}
                                    <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm">
                                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2 mb-2">
                                            <Building2 size={16} className="text-orange-600" />
                                            Hardware Device (Bonrix)
                                        </h3>
                                        <p className="text-xs text-slate-500 font-medium mb-6">Link a physical Bonrix QR display by entering its MAC address (found on the device's setup page).</p>

                                        {qrConfig.bonrix_device_mac ? (
                                            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between mb-4">
                                                <div>
                                                    <p className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">Linked Device</p>
                                                    <p className="font-mono text-lg font-bold text-emerald-800 tracking-[0.15em]">{qrConfig.bonrix_device_mac}</p>
                                                </div>
                                                <button
                                                    onClick={handleUnlinkDevice}
                                                    disabled={savingMac}
                                                    className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-xl transition-colors border border-red-200"
                                                >
                                                    {savingMac ? 'Unlinking...' : 'Unlink'}
                                                </button>
                                            </div>
                                        ) : null}

                                        <div className="flex gap-3">
                                            <input
                                                type="text"
                                                maxLength={17}
                                                value={bonrixMac}
                                                onChange={(e) => setBonrixMac(e.target.value.toUpperCase().replace(/[^A-F0-9]/g, ''))}
                                                placeholder="e.g. 744DBD460F24"
                                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 font-mono font-bold tracking-wider focus:outline-none focus:border-orange-500 transition-all uppercase placeholder:text-slate-300 placeholder:tracking-normal placeholder:font-sans"
                                            />
                                            <button
                                                onClick={handleSaveMac}
                                                disabled={savingMac || !bonrixMac.trim()}
                                                className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                                            >
                                                {savingMac ? 'Saving...' : 'Link Device'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* QR Refresh Settings Card */}
                                    <div className="bg-white rounded-[2rem] border border-slate-100 p-6 sm:p-8 shadow-sm">
                                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2 mb-6">
                                            <Calendar size={16} className="text-orange-600" />
                                            QR Refresh Settings
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Refresh Interval (seconds)</label>
                                                <input
                                                    type="number"
                                                    min="3"
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 transition-all"
                                                    value={qrInterval}
                                                    onChange={(e) => setQrInterval(e.target.value)}
                                                />
                                                <p className="text-xs text-slate-500 mt-2 font-medium">How often the QR code refreshes. Minimum 3s.</p>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Hostel Closing Time</label>
                                                <input
                                                    type="time"
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-slate-900 font-bold focus:outline-none focus:border-orange-500 transition-all"
                                                    value={qrClosingTime}
                                                    onChange={(e) => setQrClosingTime(e.target.value)}
                                                />
                                                <p className="text-xs text-slate-500 mt-2 font-medium">Students not checked in by this time are marked absent.</p>
                                            </div>
                                        </div>
                                        <div className="mt-6">
                                            <button
                                                onClick={handleSaveQrSettings}
                                                disabled={savingQrSettings}
                                                className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-50"
                                            >
                                                {savingQrSettings ? 'Saving...' : 'Save Settings'}
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
