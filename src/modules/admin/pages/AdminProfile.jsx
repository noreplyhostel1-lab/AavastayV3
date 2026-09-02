import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { supabase } from '@/services/supabase';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Toast from '../components/Toast';
import TempPasswordModal from '@/components/TempPasswordModal';
import OtpModal from '@/components/OtpModal';
import { 
    User, Mail, Phone, ShieldCheck, KeyRound, Building, 
    Save, Copy, Check, Clock, RefreshCw, Lock, Eye, EyeOff,
    CheckCircle2, Calendar, MapPin, PhoneCall, Users, XCircle,
    Camera, Edit3, X, Laptop, Smartphone, Tablet, Globe, LogOut,
    ShieldAlert, ChevronRight, AlertCircle
} from 'lucide-react';
import { 
    UserCircle, 
    LockKey, 
    Devices, 
    Buildings as PhBuildings, 
    Stack as PhStack
} from '@phosphor-icons/react';
import { recordCurrentAdminSession } from '../utils/sessionTracker';
import SubscriptionTab from '../components/SubscriptionTab';

export default function AdminProfile() {
    const { user, userName, hostels: contextHostels, refreshAdminData, logout } = useAdminAuth();
    
    // File input ref for photo upload
    const fileInputRef = useRef(null);

    // Mobile Sidebar state
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    // Active Navigation Tab (Supports URL query param e.g. ?tab=security)
    const [activeTab, setActiveTab] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        return params.get('tab') || 'general';
    });

    // Update query parameter when tab changes
    const handleTabChange = (tabKey) => {
        setActiveTab(tabKey);
        const url = new URL(window.location);
        url.searchParams.set('tab', tabKey);
        window.history.replaceState({}, '', url);
    };

    // Edit Mode State for Personal Information section
    const [isEditing, setIsEditing] = useState(false);

    // Admin DB Data, Hostels Data & Sessions Data
    const [adminData, setAdminData] = useState(null);
    const [detailedHostels, setDetailedHostels] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingSessions, setLoadingSessions] = useState(false);
    const [saving, setSaving] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);
    const [revokingId, setRevokingId] = useState(null);

    // Form State (General Profile)
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [secondaryPhone, setSecondaryPhone] = useState('');
    const [tertiaryPhone, setTertiaryPhone] = useState('');
    const [gender, setGender] = useState('');
    const [dob, setDob] = useState('');
    const [emergencyContact, setEmergencyContact] = useState('');
    const [address, setAddress] = useState('');
    const [adminProfileUrl, setAdminProfileUrl] = useState('');

    // Primary Mobile OTP Verification State - null = unknown (show skeleton, not wrong "Verify" flicker)
    const [isPhoneVerified, setIsPhoneVerified] = useState(null);
    const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [verifyingOtp, setVerifyingOtp] = useState(false);
    const [otpError, setOtpError] = useState('');

    // Password State (Security)
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Toast Notification
    const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' });

    // Calculate maximum DOB allowed (Must be 18+ years old)
    const eighteenYearsAgo = new Date();
    eighteenYearsAgo.setFullYear(eighteenYearsAgo.getFullYear() - 18);
    const maxDobDate = eighteenYearsAgo.toISOString().split('T')[0];

    // Helper: Phone Sanitization & Max 10 Digits Input Restrictor
    const sanitizePhoneInput = (text) => {
        if (!text) return '';
        let digits = text.replace(/\D/g, '');
        if (digits.length > 10 && digits.startsWith('91')) {
            digits = digits.slice(2);
        } else if (digits.length > 10 && digits.startsWith('0')) {
            digits = digits.slice(1);
        }
        return digits.slice(0, 10);
    };

    // Helper: Validate exact 10-digit phone format
    const isValid10DigitPhone = (phoneStr) => {
        if (!phoneStr) return true;
        const cleanDigits = phoneStr.replace(/\D/g, '');
        return cleanDigits.length === 10;
    };

    // Helper: Text Sanitization
    const sanitizeText = (text) => {
        if (!text) return '';
        return text.replace(/<[^>]*>?/gm, '').trim();
    };

    // Populate Form fields from DB Data
    const populateFormData = (data, resolvedProfileUrl = '') => {
        if (data) {
            setName(data.name || userName || '');
            setPhone(data.phone || '');
            setSecondaryPhone(data.secondary_phone || '');
            setTertiaryPhone(data.tertiary_phone || '');
            setGender(data.gender || user?.user_metadata?.gender || '');
            setDob(data.dob || user?.user_metadata?.dob || '');
            setEmergencyContact(data.emergency_contact || user?.user_metadata?.emergency_contact || '');
            setAddress(data.address || user?.user_metadata?.address || '');
            setAdminProfileUrl(resolvedProfileUrl);
            setIsPhoneVerified(data.is_phone_verified === true || user?.user_metadata?.is_phone_verified === true);
        } else {
            setName(userName || user?.user_metadata?.name || '');
            setPhone(user?.phone || '');
            setGender(user?.user_metadata?.gender || '');
            setDob(user?.user_metadata?.dob || '');
            setEmergencyContact(user?.user_metadata?.emergency_contact || '');
            setAddress(user?.user_metadata?.address || '');
            setAdminProfileUrl(resolvedProfileUrl);
            setIsPhoneVerified(user?.user_metadata?.is_phone_verified === true);
        }
    };

    // Send OTP via Edge Function send-sms-otp
    const handleSendPhoneOtp = async () => {
        const cleanMobile = sanitizePhoneInput(phone);
        if (!cleanMobile || cleanMobile.length !== 10) {
            setToast({ isOpen: true, message: 'Please enter a valid 10-digit primary mobile number first.', type: 'error' });
            return;
        }

        setSendingOtp(true);
        try {
            const { data, error } = await supabase.functions.invoke('send-sms-otp', {
                body: { mobile: cleanMobile }
            });

            if (error || (data && !data.success)) {
                throw new Error(error?.message || data?.error || 'Failed to send OTP to your mobile.');
            }

            setOtpError('');
            setIsOtpModalOpen(true);
            setToast({ isOpen: true, message: `OTP sent successfully to +91 ${cleanMobile}!`, type: 'success' });
        } catch (err) {
            console.error('Failed to send OTP:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to send OTP.', type: 'error' });
        } finally {
            setSendingOtp(false);
        }
    };

    // Verify OTP via Edge Function verify-sms-otp & save status in DB via rpc_verify_admin_phone
    const handleVerifyPhoneOtp = async (otpValue) => {
        const cleanMobile = sanitizePhoneInput(phone);
        setVerifyingOtp(true);
        setOtpError('');

        try {
            const { data, error } = await supabase.functions.invoke('verify-sms-otp', {
                body: { mobile: cleanMobile, otp: otpValue }
            });

            if (error || (data && !data.success)) {
                setOtpError(error?.message || data?.error || 'Invalid OTP entered. Please try again.');
                setVerifyingOtp(false);
                return;
            }

            // Save verification status permanently in DB and metadata
            const { data: rpcRes, error: rpcErr } = await supabase.rpc('rpc_verify_admin_phone', {
                p_phone: cleanMobile
            });

            if (rpcErr || (rpcRes && !rpcRes.ok)) {
                throw new Error(rpcErr?.message || rpcRes?.error || 'Failed to save verification status.');
            }

            setIsPhoneVerified(true);
            setIsOtpModalOpen(false);
            setToast({ isOpen: true, message: 'Primary mobile number verified successfully!', type: 'success' });

            await refreshAdminData();
            await fetchAdminProfile();
        } catch (err) {
            console.error('OTP Verification Error:', err);
            setOtpError(err.message || 'Failed to verify OTP.');
        } finally {
            setVerifyingOtp(false);
        }
    };

    // Check signed URL validity
    const isSignedUrlValid = (url) => {
        const tokenMatch = String(url).match(/token=([^&]+)/);
        if (!tokenMatch) return false;
        try {
            const payload = JSON.parse(
                atob(tokenMatch[1].split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
            );
            return typeof payload.exp === 'number' && payload.exp > Date.now() / 1000;
        } catch {
            return false;
        }
    };

    // Resolve a stored profile URL to a fresh long-lived signed URL
    const resolveProfileUrl = async (rawUrl) => {
        if (!rawUrl) return '';
        if (isSignedUrlValid(rawUrl)) return rawUrl;

        const pathMatch = String(rawUrl).match(/\/object\/(?:sign|public)\/admin_profiles\/([^?#]+)/);
        const path = pathMatch ? decodeURIComponent(pathMatch[1]) : rawUrl;
        if (!path || path.includes('{') || path.includes('}') || path.includes(' ')) return '';

        const { data: signedData } = await supabase.storage
            .from('admin_profiles')
            .createSignedUrl(path, 315360000); // 10 years

        return signedData?.signedUrl || rawUrl;
    };

    // Fetch Admin Profile, Hostels & Session details
    const fetchAdminProfile = async () => {
        if (!user) return;
        setLoading(true);
        try {
            await recordCurrentAdminSession(user);

            const { data, error } = await supabase
                .from('admins')
                .select('*')
                .eq('id', user.id)
                .maybeSingle();

            if (!error && data) {
                const rawUrl = data.admin_profile_url || user?.user_metadata?.admin_profile_url || '';
                const healedUrl = await resolveProfileUrl(rawUrl);
                if (healedUrl && healedUrl !== rawUrl) {
                    data.admin_profile_url = healedUrl;
                    try {
                        await supabase.from('admins').update({ admin_profile_url: healedUrl }).eq('id', user.id);
                        await supabase.auth.updateUser({ data: { admin_profile_url: healedUrl } });
                    } catch (healErr) {
                        console.error('Failed to persist healed profile URL:', healErr);
                    }
                } else if (!healedUrl && rawUrl) {
                    try {
                        await supabase.from('admins').update({ admin_profile_url: null }).eq('id', user.id);
                        await supabase.auth.updateUser({ data: { admin_profile_url: null } });
                    } catch (clearErr) {
                        console.error('Failed to clear invalid profile URL:', clearErr);
                    }
                }
                setAdminData(data);
                populateFormData(data, healedUrl);
            } else {
                populateFormData(null, await resolveProfileUrl(user?.user_metadata?.admin_profile_url || ''));
            }

            // Fetch detailed hostels for this admin
            const { data: hostelRows } = await supabase
                .from('hostels')
                .select('id, name, address, logo_url')
                .eq('admin_id', user.id);

            if (hostelRows && hostelRows.length > 0) {
                setDetailedHostels(hostelRows);
            } else if (contextHostels) {
                setDetailedHostels(contextHostels.map(h => ({
                    id: h.id,
                    name: h.name || h.hostel_name,
                    address: h.address || h.location || 'Active Property',
                    logo_url: h.logo_url || null
                })));
            }
        } catch (err) {
            console.error('Error loading profile:', err);
        } finally {
            setLoading(false);
        }
    };

    // Fetch Active Sessions via RPC - compute is_current_session on the client
    // from the locally stored admin_session_id (the DB's is_current_session is
    // only "most recently active" and is not per-device). This fixes the bug
    // where terminating the mobile card logged out the desktop.
    const fetchActiveSessions = async () => {
        if (!user) return;
        setLoadingSessions(true);
        try {
            const { data, error } = await supabase.rpc('rpc_get_admin_sessions');
            if (error) throw error;
            let rows = data || [];
            try {
                const myId = localStorage.getItem('admin_session_id');
                if (myId) {
                    rows = rows.map((s) => ({ ...s, is_current_session: s.id === myId }));
                }
            } catch {}
            setSessions(rows);
        } catch (err) {
            console.error('Failed to fetch sessions:', err);
        } finally {
            setLoadingSessions(false);
        }
    };

    useEffect(() => {
        fetchAdminProfile();
        fetchActiveSessions();
    }, [user]);

    // Realtime Subscription for Admin Sessions
    useEffect(() => {
        if (!user) return;

        const channel = supabase.channel('realtime:admin_sessions')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'admin_sessions', filter: `admin_id=eq.${user.id}` },
                () => {
                    fetchActiveSessions();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user]);

    // Revoke Specific Session (Logout Device)
    const handleRevokeSession = async (sessionId, isCurrent) => {
        if (isCurrent) {
            if (!window.confirm('Logging out from the current device will terminate your session. Proceed?')) return;

            try {
                await supabase.rpc('rpc_revoke_admin_session', { p_session_id: sessionId });
            } catch (revokeErr) {
                console.error('Failed to revoke current session:', revokeErr);
            }
            logout();
            return;
        }

        setRevokingId(sessionId);
        try {
            const { data, error } = await supabase.rpc('rpc_revoke_admin_session', {
                p_session_id: sessionId
            });

            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error || 'Failed to revoke session.');

            setToast({ isOpen: true, message: 'Device logged out successfully.', type: 'success' });
            fetchActiveSessions();
        } catch (err) {
            console.error('Failed to revoke session:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to revoke session.', type: 'error' });
        } finally {
            setRevokingId(null);
        }
    };

    // Revoke All Other Sessions - use the locally stored session id as truth
    const handleRevokeAllOther = async () => {
        if (!window.confirm('Are you sure you want to log out from all other devices?')) return;
        
        let currentId = null;
        try { currentId = localStorage.getItem('admin_session_id'); } catch {}
        if (!currentId) {
            const currentSession = sessions.find(s => s.is_current_session);
            currentId = currentSession?.id || null;
        }

        try {
            const { data, error } = await supabase.rpc('rpc_revoke_all_other_sessions', {
                p_current_session_id: currentId
            });

            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error || 'Failed to revoke sessions.');

            setToast({ isOpen: true, message: 'Logged out from all other devices successfully!', type: 'success' });
            fetchActiveSessions();
        } catch (err) {
            console.error('Failed to revoke all sessions:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to revoke sessions.', type: 'error' });
        }
    };

    // Cancel Editing & Revert Form Data
    const handleCancelEdit = () => {
        populateFormData(adminData);
        setIsEditing(false);
    };

    // Client-side WebP Image Conversion
    const convertToWebP = (file) => {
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
                        if (blob) {
                            const webpFile = new File([blob], `profile_${Date.now()}.webp`, { type: 'image/webp' });
                            resolve(webpFile);
                        } else {
                            reject(new Error('Failed to convert image to WebP format.'));
                        }
                    }, 'image/webp', 0.85);
                };
                img.onerror = () => reject(new Error('Invalid image file.'));
                img.src = event.target.result;
            };
            reader.onerror = () => reject(new Error('Failed to read file.'));
            reader.readAsDataURL(file);
        });
    };

    // Handle Profile Photo Upload
    const handlePhotoSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 20 * 1024 * 1024) {
            setToast({ isOpen: true, message: 'Profile photo size must be less than 20 MB.', type: 'error' });
            return;
        }

        if (!file.type.startsWith('image/')) {
            setToast({ isOpen: true, message: 'Please select a valid image file.', type: 'error' });
            return;
        }

        setUploadingPhoto(true);
        try {
            const webpFile = await convertToWebP(file);
            const filePath = `${user.id}/profile.webp`;

            const { error: uploadErr } = await supabase.storage
                .from('admin_profiles')
                .upload(filePath, webpFile, { upsert: true });

            if (uploadErr) throw uploadErr;

            const { data: signedData, error: signedErr } = await supabase.storage
                .from('admin_profiles')
                .createSignedUrl(filePath, 315360000); // 10 years

            if (signedErr) throw signedErr;

            const photoUrl = signedData.signedUrl;

            const { data: rpcRes, error: rpcErr } = await supabase.rpc('rpc_update_admin_profile', {
                p_name: name.trim() || userName || 'Administrator',
                p_phone: phone ? sanitizePhoneInput(phone) : null,
                p_secondary_phone: secondaryPhone ? sanitizePhoneInput(secondaryPhone) : null,
                p_tertiary_phone: tertiaryPhone ? sanitizePhoneInput(tertiaryPhone) : null,
                p_gender: gender || null,
                p_dob: dob || null,
                p_emergency_contact: emergencyContact ? sanitizePhoneInput(emergencyContact) : null,
                p_address: sanitizeText(address) || null,
                p_admin_profile_url: photoUrl
            });

            if (rpcErr) throw rpcErr;

            setAdminProfileUrl(photoUrl);
            window.dispatchEvent(new CustomEvent('admin_profile_photo_updated', { detail: { photoUrl } }));

            await supabase.auth.updateUser({
                data: { admin_profile_url: photoUrl }
            });

            await refreshAdminData();
            setToast({ isOpen: true, message: 'Profile photo updated successfully!', type: 'success' });
        } catch (err) {
            console.error('Failed to upload photo:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to upload photo.', type: 'error' });
        } finally {
            setUploadingPhoto(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // Save Profile Information
    const handleSaveProfile = async (e) => {
        e.preventDefault();
        
        const cleanName = sanitizeText(name);
        const cleanPhone = sanitizePhoneInput(phone);
        const cleanSecondary = sanitizePhoneInput(secondaryPhone);
        const cleanTertiary = sanitizePhoneInput(tertiaryPhone);
        const cleanEmergency = sanitizePhoneInput(emergencyContact);
        const cleanAddress = sanitizeText(address);

        if (!cleanName || cleanName.length < 2) {
            setToast({ isOpen: true, message: 'Please enter a valid full name (minimum 2 characters).', type: 'error' });
            return;
        }

        if (cleanPhone && !isValid10DigitPhone(cleanPhone)) {
            setToast({ isOpen: true, message: 'Primary Phone Number must be exactly 10 digits.', type: 'error' });
            return;
        }

        if (cleanSecondary && !isValid10DigitPhone(cleanSecondary)) {
            setToast({ isOpen: true, message: 'Secondary Phone Number must be exactly 10 digits.', type: 'error' });
            return;
        }

        if (cleanTertiary && !isValid10DigitPhone(cleanTertiary)) {
            setToast({ isOpen: true, message: 'Tertiary Phone Number must be exactly 10 digits.', type: 'error' });
            return;
        }

        if (cleanEmergency && !isValid10DigitPhone(cleanEmergency)) {
            setToast({ isOpen: true, message: 'Emergency Contact Number must be exactly 10 digits.', type: 'error' });
            return;
        }

        if (dob) {
            const birthDate = new Date(dob);
            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }

            if (age < 18) {
                setToast({ isOpen: true, message: 'Admin must be at least 18 years old.', type: 'error' });
                return;
            }
        }

        setSaving(true);
        try {
            const { data: rpcRes, error: rpcErr } = await supabase.rpc('rpc_update_admin_profile', {
                p_name: cleanName,
                p_phone: cleanPhone || null,
                p_secondary_phone: cleanSecondary || null,
                p_tertiary_phone: cleanTertiary || null,
                p_gender: gender || null,
                p_dob: dob || null,
                p_emergency_contact: cleanEmergency || null,
                p_address: cleanAddress || null,
                p_admin_profile_url: adminProfileUrl || null
            });

            if (rpcErr) throw rpcErr;
            
            if (rpcRes && !rpcRes.ok) {
                throw new Error(rpcRes.error || 'Failed to update profile.');
            }

            await supabase.auth.updateUser({
                data: {
                    name: cleanName,
                    phone: cleanPhone,
                    secondary_phone: cleanSecondary,
                    tertiary_phone: cleanTertiary,
                    gender,
                    dob,
                    emergency_contact: cleanEmergency,
                    address: cleanAddress,
                    admin_profile_url: adminProfileUrl
                }
            });

            await refreshAdminData();
            window.dispatchEvent(new CustomEvent('admin_profile_photo_updated', { detail: { photoUrl: adminProfileUrl } }));
            await fetchAdminProfile();

            setIsEditing(false);
            setToast({ isOpen: true, message: rpcRes?.message || 'Profile details saved successfully!', type: 'success' });
        } catch (err) {
            console.error('Failed to update profile:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to update profile.', type: 'error' });
        } finally {
            setSaving(false);
        }
    };

    // Real-time Password Strength Criteria Calculation
    const getPasswordCriteria = (pass) => {
        return {
            length: pass.length >= 8,
            hasUpper: /[A-Z]/.test(pass),
            hasLower: /[a-z]/.test(pass),
            hasNumber: /[0-9]/.test(pass),
            hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(pass),
        };
    };

    const criteria = getPasswordCriteria(newPassword);
    const score = Object.values(criteria).filter(Boolean).length;

    const getStrengthLabel = () => {
        if (!newPassword) return { label: 'Enter Password', color: 'bg-slate-100 text-slate-500 border-slate-200', barColor: 'bg-slate-200', percent: 0, level: 0 };
        if (score <= 2) return { label: 'Weak Password', color: 'bg-rose-50 text-rose-700 border-rose-200', barColor: 'bg-rose-500', percent: 33, level: 1 };
        if (score <= 4) return { label: 'Moderate Strength', color: 'bg-amber-50 text-amber-700 border-amber-200', barColor: 'bg-amber-500', percent: 66, level: 2 };
        return { label: 'Strong Password', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', barColor: 'bg-emerald-500', percent: 100, level: 3 };
    };

    const strengthInfo = getStrengthLabel();

    // Secure Update Password Function
    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        if (!currentPassword) {
            setToast({ isOpen: true, message: 'Please enter your current password.', type: 'error' });
            return;
        }
        if (!newPassword) {
            setToast({ isOpen: true, message: 'Please enter a new password.', type: 'error' });
            return;
        }
        if (score < 3) {
            setToast({ isOpen: true, message: 'Please satisfy at least 3 password strength requirements.', type: 'error' });
            return;
        }
        if (newPassword !== confirmPassword) {
            setToast({ isOpen: true, message: 'New passwords do not match.', type: 'error' });
            return;
        }

        setSavingPassword(true);
        try {
            const { error: signInErr } = await supabase.auth.signInWithPassword({
                email: user.email,
                password: currentPassword
            });

            if (signInErr) {
                throw new Error('Current password is incorrect. Please verify and try again.');
            }

            const { error: updateErr } = await supabase.auth.updateUser({
                password: newPassword,
                data: {
                    is_temp_password: false,
                    is_temporary_password: false,
                    must_change_password: false,
                    password_changed: true
                }
            });

            if (updateErr) throw updateErr;

            await supabase.rpc('rpc_mark_password_as_changed');
            localStorage.setItem('password_changed_permanently', 'true');
            localStorage.removeItem('temp_password_reminder_dismissed_at');

            // Revoke all other sessions for safety on password change
            const currentSession = sessions.find(s => s.is_current_session);
            await supabase.rpc('rpc_revoke_all_other_sessions', { p_current_session_id: currentSession?.id || null });

            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');

            setToast({ isOpen: true, message: 'Password updated securely. Other sessions terminated.', type: 'success' });
            fetchActiveSessions();
        } catch (err) {
            console.error('Password update error:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to update password.', type: 'error' });
        } finally {
            setSavingPassword(false);
        }
    };

    const copyAdminCode = () => {
        if (!adminData?.admin_code) return;
        navigator.clipboard.writeText(adminData.admin_code);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
    };

    // Navigation Tab Definitions
    const tabItems = [
        { id: 'general', label: 'Personal Information', icon: UserCircle, badge: null },
        { id: 'security', label: 'Security & Password', icon: LockKey, badge: null },
        { id: 'sessions', label: 'Active Sessions', icon: Devices, badge: sessions.length },
        { id: 'hostels', label: 'Assigned Hostels', icon: PhBuildings, badge: detailedHostels?.length || 0 },
        { id: 'subscription', label: 'Subscription & Plan', icon: PhStack, badge: null },
    ];

    return (
        <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-orange-100 selection:text-orange-700 antialiased overflow-x-hidden">
            {/* Sidebar */}
            <AdminSidebar 
                onLogout={logout} 
                isOpen={isMobileSidebarOpen} 
                setIsOpen={setIsMobileSidebarOpen} 
            />

            {/* Password Security Reminder Modal */}
            <TempPasswordModal onNavigateToSecurity={() => handleTabChange('security')} />

            {/* Hidden File Input for Photo Upload */}
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handlePhotoSelect} 
                accept="image/*" 
                className="hidden" 
            />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col lg:ml-[211px] w-full min-w-0">
                {/* Navbar */}
                <AdminNavbar 
                    userName={userName || 'Admin'} 
                    userRole="admin" 
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)} 
                />

                {/* Page Container - Ultra clean padding across xs, sm, lg */}
                <main className="flex-1 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8 w-full max-w-[1320px] mx-auto space-y-4 sm:space-y-6">
                    
                    {/* Header Section: Breadcrumbs + Title + Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
                        <div className="space-y-1">
                            <nav className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-500">
                                <span>Admin Portal</span>
                                <ChevronRight size={12} className="text-slate-400 shrink-0" />
                                <span>Account</span>
                                <ChevronRight size={12} className="text-slate-400 shrink-0" />
                                <span className="text-slate-900 font-bold">Profile</span>
                            </nav>
                            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
                                Administrator Profile
                            </h1>
                            <p className="text-xs sm:text-sm font-medium text-slate-500 hidden sm:block">
                                Manage your personal credentials, contact numbers, security settings, and assigned hostels.
                            </p>
                        </div>

                        {/* Account Status Badge (Desktop Header) */}
                        <div className="hidden md:flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-xs self-center">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                            <span className="text-xs font-bold text-slate-700">Account Active & Synced</span>
                        </div>
                    </div>

                    {/* ========================================================================= */}
                    {/* 1. HERO IDENTITY CARD - MOBILE MODE ONLY (Luxury Centered Redesign)       */}
                    {/* ========================================================================= */}
                    <div className="block md:hidden bg-[#1a1a2e] text-white rounded-2xl p-6 shadow-lg border border-slate-800 space-y-4">
                        <div className="flex flex-col items-center text-center">
                            {/* Centered Admin Avatar with Rounded Frame */}
                            <div className="relative">
                                <div className="w-20 h-20 rounded-full border-4 border-[#ea580c] overflow-hidden bg-slate-800 flex items-center justify-center shadow-md">
                                    {adminProfileUrl ? (
                                        <img 
                                            src={adminProfileUrl} 
                                            alt={name || 'Admin Avatar'} 
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-slate-800 text-white font-extrabold text-2xl flex items-center justify-center">
                                            {(adminData?.name || userName || 'A').charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploadingPhoto}
                                    className="absolute -bottom-1 -right-1 p-1.5 bg-[#ea580c] hover:bg-[#ea580c]/90 text-white rounded-full shadow-md border-2 border-[#1a1a2e] transition-colors disabled:opacity-50 cursor-pointer"
                                    title="Upload Profile Picture"
                                    aria-label="Upload profile photo"
                                >
                                    {uploadingPhoto ? <RefreshCw className="animate-spin" size={13} /> : <Camera size={13} />}
                                </button>
                            </div>

                            {/* Admin Name & Email */}
                            <h2 className="mt-3.5 text-xl font-bold text-white tracking-tight">
                                {adminData?.name || userName || 'Administrator'}
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-300 font-medium flex items-center justify-center gap-1.5">
                                <Mail size={13} className="text-slate-400" />
                                <span>{user?.email || 'No email associated'}</span>
                            </p>

                            {/* Status Badge Styled with Aavastay Orange */}
                            <span className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-bold rounded-full bg-[#ea580c] text-white shadow-xs">
                                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                                Account Active & Synced
                            </span>

                            {/* Admin Code Box */}
                            {adminData?.admin_code && (
                                <div className="mt-4 pt-3 border-t border-slate-700/60 w-full flex items-center justify-between bg-slate-800/60 px-3.5 py-2 rounded-xl text-xs">
                                    <div className="text-left">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                            Admin Identifier Code
                                        </span>
                                        <span className="font-mono font-bold text-white text-xs tracking-wider">
                                            {adminData.admin_code}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={copyAdminCode}
                                        className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-200 transition-colors cursor-pointer"
                                        title="Copy Admin Code"
                                    >
                                        {copiedCode ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Mobile Tab Navigation */}
                        <div className="pt-3 border-t border-slate-700/60">
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
                                {tabItems.map((tab) => {
                                    const IconComponent = tab.icon;
                                    const isActive = activeTab === tab.id;

                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => handleTabChange(tab.id)}
                                            className={`relative px-3 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                                                isActive
                                                    ? 'bg-[#ea580c] text-white shadow-xs'
                                                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700'
                                            }`}
                                        >
                                            <IconComponent size={14} weight={isActive ? "bold" : "duotone"} className="shrink-0" />
                                            <span>{tab.label}</span>
                                            {tab.badge !== null && tab.badge !== undefined && (
                                                <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-md ${
                                                    isActive ? 'bg-[#c2410c] text-white' : 'bg-slate-700 text-slate-200'
                                                }`}>
                                                    {tab.badge}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* ========================================================================= */}
                    {/* 2. HERO IDENTITY CARD - DESKTOP & TABLET MODE (Untouched Original)        */}
                    {/* ========================================================================= */}
                    <div className="hidden md:block bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 lg:p-7 shadow-xs">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
                            
                            {/* Left: Avatar + Identity Info */}
                            <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
                                
                                {/* Avatar with Photo Upload */}
                                <div className="relative shrink-0">
                                    <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-22 md:h-22 rounded-2xl border-2 border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shadow-xs">
                                        {adminProfileUrl ? (
                                            <img 
                                                src={adminProfileUrl} 
                                                alt={name || 'Admin Profile'} 
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-slate-900 text-white font-extrabold text-xl sm:text-2xl md:text-3xl flex items-center justify-center">
                                                {(adminData?.name || userName || 'A').charAt(0).toUpperCase()}
                                            </div>
                                        )}
                                    </div>

                                    {/* Camera Upload Button */}
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={uploadingPhoto}
                                        className="absolute -bottom-1 -right-1 p-1.5 sm:p-2 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white rounded-xl shadow-xs border-2 border-white transition-colors disabled:opacity-50 cursor-pointer"
                                        title="Upload Profile Picture"
                                        aria-label="Upload profile photo"
                                    >
                                        {uploadingPhoto ? <RefreshCw className="animate-spin" size={13} /> : <Camera size={13} />}
                                    </button>
                                </div>

                                {/* Details */}
                                <div className="space-y-1 min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight truncate max-w-[200px] xs:max-w-[260px] sm:max-w-none">
                                            {adminData?.name || userName || 'Administrator'}
                                        </h2>
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-slate-900 text-white uppercase tracking-wider">
                                            Admin
                                        </span>
                                    </div>

                                    {/* Email */}
                                    <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 truncate">
                                        <Mail size={14} className="text-slate-400 shrink-0" />
                                        <span className="truncate">{user?.email || 'No email associated'}</span>
                                    </div>

                                    {/* Status Pill */}
                                    <div className="pt-0.5">
                                        {isPhoneVerified ? (
                                            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                                <CheckCircle2 size={12} />
                                                <span>Primary Phone Verified</span>
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                                <AlertCircle size={12} />
                                                <span>Primary Phone Unverified</span>
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Right: Admin Code Box (Clean on Desktop & Mobile) */}
                            {adminData?.admin_code && (
                                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:px-4 sm:py-3 flex items-center justify-between gap-3 shrink-0 self-stretch md:self-center">
                                    <div className="min-w-0">
                                        <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                            Admin Identifier Code
                                        </span>
                                        <span className="text-sm sm:text-base font-extrabold text-slate-900 font-mono tracking-wider truncate block">
                                            {adminData.admin_code}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={copyAdminCode}
                                        className="p-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-200 rounded-lg text-slate-700 transition-colors shrink-0 cursor-pointer shadow-2xs"
                                        title="Copy Admin Code"
                                        aria-label="Copy admin code"
                                    >
                                        {copiedCode ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* RESPONSIVE TAB NAVIGATION BAR */}
                        <div className="mt-5 pt-3.5 sm:pt-4 border-t border-slate-200">
                            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
                                {tabItems.map((tab) => {
                                    const IconComponent = tab.icon;
                                    const isActive = activeTab === tab.id;

                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => handleTabChange(tab.id)}
                                            className={`relative px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                                                isActive
                                                    ? 'text-white'
                                                    : 'bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
                                            }`}
                                        >
                                            {isActive && (
                                                <motion.div
                                                    layoutId="activeAdminProfileTabIndicator"
                                                    className="absolute inset-0 bg-orange-500 rounded-xl shadow-xs"
                                                    transition={{ type: 'spring', bounce: 0.15, duration: 0.35 }}
                                                />
                                            )}
                                            <span className="relative z-10 flex items-center gap-1.5 sm:gap-2">
                                                <IconComponent size={16} weight={isActive ? "bold" : "duotone"} className="shrink-0" />
                                                <span>{tab.label}</span>
                                                {tab.badge !== null && tab.badge !== undefined && (
                                                    <span className={`text-[10px] sm:text-[11px] font-black px-1.5 py-0.2 rounded-md ${
                                                        isActive ? 'bg-orange-700 text-white' : 'bg-slate-100 text-slate-800'
                                                    }`}>
                                                        {tab.badge}
                                                    </span>
                                                )}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* MAIN TAB CONTENT CONTAINER */}
                    <div className="w-full">
                        <AnimatePresence mode="wait">
                            {/* ============================================================== */}
                            {/* TAB 1: PERSONAL INFORMATION & MULTI-PHONE MANAGEMENT */}
                            {/* ============================================================== */}
                            {activeTab === 'general' && (
                                <motion.div
                                    key="general"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    {/* ============================================================== */}
                                    {/* MOBILE MODE: LUXURY PERSONAL INFORMATION SECTION               */}
                                    {/* ============================================================== */}
                                    <div className="block md:hidden">
                                        {!isEditing ? (
                                            /* Mobile View Mode: Clean Stacked Vertical Layout */
                                            <div className="bg-white rounded-2xl shadow-md p-5 space-y-4 border border-slate-200/80">
                                                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                                                    <h3 className="text-lg font-bold text-gray-800">Personal Information</h3>
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsEditing(true)}
                                                        className="px-4 py-1.5 bg-[#ea580c] hover:bg-[#ea580c]/90 text-white rounded-full text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                                                    >
                                                        <Edit3 size={13} />
                                                        <span>Edit Profile</span>
                                                    </button>
                                                </div>

                                                <div className="space-y-4 pt-1">
                                                    <div>
                                                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Full Name</p>
                                                        <p className="font-bold text-gray-900 text-sm sm:text-base mt-0.5">{name || 'Not provided'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Gender</p>
                                                        <p className="font-bold text-gray-900 text-sm sm:text-base mt-0.5">{gender || 'Not specified'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Date of Birth</p>
                                                        <p className="font-bold text-gray-900 text-sm sm:text-base mt-0.5">{dob ? new Date(dob).toLocaleDateString('en-GB') : 'Not specified'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Primary Phone</p>
                                                        <div className="flex items-center justify-between gap-2 mt-0.5">
                                                            <p className="font-bold text-gray-900 text-sm sm:text-base font-mono">
                                                                {phone ? `${phone} ${isPhoneVerified ? '(Verified)' : '(Unverified)'}` : 'Not provided'}
                                                            </p>
                                                            {!isPhoneVerified && phone && phone.length === 10 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={handleSendPhoneOtp}
                                                                    disabled={sendingOtp}
                                                                    className="text-[11px] font-bold text-white bg-[#ea580c] hover:bg-[#ea580c]/90 px-3 py-1 rounded-full shadow-2xs cursor-pointer transition-colors"
                                                                >
                                                                    {sendingOtp ? 'Sending...' : 'Verify OTP'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {secondaryPhone && (
                                                        <div>
                                                            <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Secondary Phone</p>
                                                            <p className="font-bold text-gray-900 text-sm sm:text-base font-mono mt-0.5">{secondaryPhone}</p>
                                                        </div>
                                                    )}
                                                    {tertiaryPhone && (
                                                        <div>
                                                            <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Tertiary Phone</p>
                                                            <p className="font-bold text-gray-900 text-sm font-mono mt-0.5">{tertiaryPhone}</p>
                                                        </div>
                                                    )}
                                                    {emergencyContact && (
                                                        <div>
                                                            <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Emergency Contact</p>
                                                            <p className="font-bold text-gray-900 text-sm font-mono mt-0.5">{emergencyContact}</p>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">City / Residential Address</p>
                                                        <p className="font-bold text-gray-900 text-sm sm:text-base mt-0.5">{address || 'Not provided'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Primary Login Email</p>
                                                        <p className="font-bold text-gray-900 text-sm sm:text-base mt-0.5">{user?.email || '—'}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            /* Mobile Edit Mode Form */
                                            <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl shadow-md p-5 space-y-4 border border-slate-200">
                                                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                                                    <h3 className="text-lg font-bold text-gray-800">Edit Personal Details</h3>
                                                    <button
                                                        type="button"
                                                        onClick={handleCancelEdit}
                                                        disabled={saving}
                                                        className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                                                    >
                                                        <X size={18} />
                                                    </button>
                                                </div>

                                                <div className="space-y-3.5">
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                                            Full Name <span className="text-rose-500">*</span>
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={name}
                                                            onChange={(e) => setName(e.target.value)}
                                                            placeholder="Your Full Name"
                                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#ea580c] outline-none"
                                                            required
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                                            Gender
                                                        </label>
                                                        <select
                                                            value={gender}
                                                            onChange={(e) => setGender(e.target.value)}
                                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#ea580c] outline-none"
                                                        >
                                                            <option value="">Select Gender</option>
                                                            <option value="Male">Male</option>
                                                            <option value="Female">Female</option>
                                                            <option value="Other">Other</option>
                                                            <option value="Prefer not to say">Prefer not to say</option>
                                                        </select>
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                                            Date of Birth <span className="text-[10px] font-normal text-slate-400">(18+ Only)</span>
                                                        </label>
                                                        <input
                                                            type="date"
                                                            value={dob}
                                                            max={maxDobDate}
                                                            onChange={(e) => setDob(e.target.value)}
                                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#ea580c] outline-none"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                                            Primary Phone <span className="text-rose-500">*</span>
                                                        </label>
                                                        <input
                                                            type="tel"
                                                            value={phone}
                                                            maxLength={10}
                                                            onChange={(e) => {
                                                                setPhone(sanitizePhoneInput(e.target.value));
                                                                if (isPhoneVerified) setIsPhoneVerified(false);
                                                            }}
                                                            placeholder="10 Digits Primary Mobile"
                                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#ea580c] outline-none font-mono"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                                            Secondary Phone (Optional)
                                                        </label>
                                                        <input
                                                            type="tel"
                                                            value={secondaryPhone}
                                                            maxLength={10}
                                                            onChange={(e) => setSecondaryPhone(sanitizePhoneInput(e.target.value))}
                                                            placeholder="10 Digits"
                                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#ea580c] outline-none font-mono"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                                            Tertiary Phone (Optional)
                                                        </label>
                                                        <input
                                                            type="tel"
                                                            value={tertiaryPhone}
                                                            maxLength={10}
                                                            onChange={(e) => setTertiaryPhone(sanitizePhoneInput(e.target.value))}
                                                            placeholder="10 Digits"
                                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#ea580c] outline-none font-mono"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                                            Emergency Contact (10 Digits)
                                                        </label>
                                                        <input
                                                            type="tel"
                                                            value={emergencyContact}
                                                            maxLength={10}
                                                            onChange={(e) => setEmergencyContact(sanitizePhoneInput(e.target.value))}
                                                            placeholder="Emergency Contact"
                                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#ea580c] outline-none font-mono"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                                            City / Residential Address
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={address}
                                                            onChange={(e) => setAddress(e.target.value)}
                                                            placeholder="City, State, Country"
                                                            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#ea580c] outline-none"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="pt-3 flex items-center gap-2.5 border-t border-slate-200">
                                                    <button
                                                        type="button"
                                                        onClick={handleCancelEdit}
                                                        disabled={saving}
                                                        className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                                                    >
                                                        Cancel
                                                    </button>
                                                    <button
                                                        type="submit"
                                                        disabled={saving}
                                                        className="flex-1 py-2.5 bg-[#ea580c] hover:bg-[#ea580c]/90 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                                                    >
                                                        {saving ? <RefreshCw className="animate-spin" size={13} /> : <Save size={13} />}
                                                        <span>Save Changes</span>
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </div>

                                    {/* ============================================================== */}
                                    {/* DESKTOP & TABLET MODE: ORIGINAL UNTOUCHED LAYOUT               */}
                                    {/* ============================================================== */}
                                    <div className="hidden md:block bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-xs space-y-5 sm:space-y-6">
                                        {/* Card Header */}
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                                                    <User size={18} />
                                                </div>
                                                <div>
                                                    <h3 className="text-base sm:text-lg font-black text-slate-900">
                                                        Personal Information
                                                    </h3>
                                                    <p className="text-xs sm:text-sm font-semibold text-slate-500">
                                                        Update your basic details, registered contact numbers, and address.
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Edit Mode Toggle Buttons */}
                                            {!isEditing ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setIsEditing(true)}
                                                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 self-stretch sm:self-auto cursor-pointer"
                                                >
                                                    <Edit3 size={14} />
                                                    <span>Edit Profile</span>
                                                </button>
                                            ) : (
                                                <div className="flex items-center gap-2 self-stretch sm:self-auto">
                                                    <button
                                                        type="button"
                                                        onClick={handleCancelEdit}
                                                        disabled={saving}
                                                        className="flex-1 sm:flex-initial px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                                    >
                                                        <X size={14} />
                                                        <span>Cancel</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={handleSaveProfile}
                                                        disabled={saving}
                                                        className="flex-1 sm:flex-initial px-4 py-2 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                                    >
                                                        {saving ? <RefreshCw className="animate-spin" size={14} /> : <Save size={14} />}
                                                        <span>Save</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        <form onSubmit={handleSaveProfile} className="space-y-5 sm:space-y-6">
                                            
                                            {/* Group 1: Basic Identity */}
                                            <div className="space-y-3 sm:space-y-4">
                                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                                    Basic Details
                                                </h4>
                                                
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                                                    {/* Full Name */}
                                                    <div className="sm:col-span-1">
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                            Full Name <span className="text-rose-500">*</span>
                                                        </label>
                                                        <div className="relative">
                                                            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                                            <input
                                                                type="text"
                                                                value={name}
                                                                onChange={(e) => setName(e.target.value)}
                                                                disabled={!isEditing}
                                                                placeholder="Your Full Name"
                                                                className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold transition-colors ${
                                                                    !isEditing 
                                                                        ? 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed' 
                                                                        : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
                                                                }`}
                                                                required
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Gender */}
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                            Gender
                                                        </label>
                                                        <div className="relative">
                                                            <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                                            <select
                                                                value={gender}
                                                                disabled={!isEditing}
                                                                onChange={(e) => setGender(e.target.value)}
                                                                className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold transition-colors appearance-none ${
                                                                    !isEditing 
                                                                        ? 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed' 
                                                                        : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
                                                                }`}
                                                            >
                                                                <option value="">Select Gender</option>
                                                                <option value="Male">Male</option>
                                                                <option value="Female">Female</option>
                                                                <option value="Other">Other</option>
                                                                <option value="Prefer not to say">Prefer not to say</option>
                                                            </select>
                                                        </div>
                                                    </div>

                                                    {/* Date of Birth */}
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                            Date of Birth <span className="text-[10px] sm:text-[11px] font-normal text-slate-400">(18+ Only)</span>
                                                        </label>
                                                        <div className="relative">
                                                            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                                            <input
                                                                type="date"
                                                                value={dob}
                                                                max={maxDobDate}
                                                                disabled={!isEditing}
                                                                onChange={(e) => setDob(e.target.value)}
                                                                className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold transition-colors ${
                                                                    !isEditing 
                                                                        ? 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed' 
                                                                        : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
                                                                }`}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Group 2: Contact Numbers (Strict 10-Digit Inputs) */}
                                            <div className="space-y-3 sm:space-y-4 pt-1">
                                                <div className="flex items-center justify-between">
                                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                                        Phone Contact Numbers
                                                    </h4>
                                                    <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400">
                                                        10 Digits Required
                                                    </span>
                                                </div>

                                                <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3.5 sm:space-y-4">
                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                                                        
                                                        {/* Primary Phone */}
                                                        <div>
                                                            <div className="flex items-center justify-between mb-1.5 gap-2">
                                                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider truncate">
                                                                    Primary Phone <span className="text-rose-500">*</span>
                                                                </label>
                                                                {isPhoneVerified ? (
                                                                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded shrink-0">
                                                                        <CheckCircle2 size={10} /> Verified
                                                                    </span>
                                                                ) : (
                                                                    <button
                                                                        type="button"
                                                                        onClick={handleSendPhoneOtp}
                                                                        disabled={sendingOtp || !phone || phone.length !== 10}
                                                                        className="text-[10px] sm:text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-200 hover:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed px-1.5 py-0.5 rounded transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                                                                        title="Verify primary phone via SMS OTP"
                                                                    >
                                                                        {sendingOtp ? <RefreshCw className="animate-spin" size={10} /> : null}
                                                                        <span>Verify OTP</span>
                                                                    </button>
                                                                )}
                                                            </div>
                                                            <div className="relative">
                                                                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                                                <input
                                                                    type="tel"
                                                                    value={phone}
                                                                    maxLength={10}
                                                                    disabled={!isEditing}
                                                                    onChange={(e) => {
                                                                        setPhone(sanitizePhoneInput(e.target.value));
                                                                        if (isPhoneVerified) setIsPhoneVerified(false);
                                                                    }}
                                                                    placeholder="10 Digits"
                                                                    className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold transition-colors ${
                                                                        !isEditing 
                                                                            ? 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed' 
                                                                            : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
                                                                    }`}
                                                                />
                                                            </div>
                                                        </div>

                                                        {/* Secondary Phone */}
                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 truncate">
                                                                Secondary Phone <span className="text-[10px] font-normal text-slate-400">(Optional)</span>
                                                            </label>
                                                            <div className="relative">
                                                                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                                                <input
                                                                    type="tel"
                                                                    value={secondaryPhone}
                                                                    maxLength={10}
                                                                    disabled={!isEditing}
                                                                    onChange={(e) => setSecondaryPhone(sanitizePhoneInput(e.target.value))}
                                                                    placeholder="10 Digits"
                                                                    className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold transition-colors ${
                                                                        !isEditing 
                                                                            ? 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed' 
                                                                            : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
                                                                    }`}
                                                                />
                                                            </div>
                                                        </div>

                                                        {/* Tertiary Phone */}
                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 truncate">
                                                                Tertiary Phone <span className="text-[10px] font-normal text-slate-400">(Optional)</span>
                                                            </label>
                                                            <div className="relative">
                                                                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                                                <input
                                                                    type="tel"
                                                                    value={tertiaryPhone}
                                                                    maxLength={10}
                                                                    disabled={!isEditing}
                                                                    onChange={(e) => setTertiaryPhone(sanitizePhoneInput(e.target.value))}
                                                                    placeholder="10 Digits"
                                                                    className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold transition-colors ${
                                                                        !isEditing 
                                                                            ? 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed' 
                                                                            : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
                                                                    }`}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Emergency Contact */}
                                                    <div className="pt-2 border-t border-slate-200">
                                                        <div className="max-w-md">
                                                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                                Emergency Contact Number <span className="text-[10px] font-normal text-slate-400">(10 Digits)</span>
                                                            </label>
                                                            <div className="relative">
                                                                <PhoneCall className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                                                <input
                                                                    type="tel"
                                                                    value={emergencyContact}
                                                                    maxLength={10}
                                                                    disabled={!isEditing}
                                                                    onChange={(e) => setEmergencyContact(sanitizePhoneInput(e.target.value))}
                                                                    placeholder="10 Digits Emergency Phone"
                                                                    className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold transition-colors ${
                                                                        !isEditing 
                                                                            ? 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed' 
                                                                            : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
                                                                    }`}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Group 3: Location & Account Identity */}
                                            <div className="space-y-3 sm:space-y-4 pt-1">
                                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                                    Location & Account Details
                                                </h4>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                                                    {/* Address */}
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                            City / Residential Address
                                                        </label>
                                                        <div className="relative">
                                                            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                                            <input
                                                                type="text"
                                                                value={address}
                                                                disabled={!isEditing}
                                                                onChange={(e) => setAddress(e.target.value)}
                                                                placeholder="City, State, Country"
                                                                className={`w-full pl-10 pr-3.5 py-2.5 border rounded-xl text-sm font-semibold transition-colors ${
                                                                    !isEditing 
                                                                        ? 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed' 
                                                                        : 'bg-white border-slate-300 text-slate-900 focus:border-orange-500'
                                                                }`}
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Primary Email */}
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                            Primary Login Email <span className="text-[10px] font-normal text-slate-400">(Read-Only)</span>
                                                        </label>
                                                        <div className="relative">
                                                            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                                            <input
                                                                type="email"
                                                                value={user?.email || ''}
                                                                disabled
                                                                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 cursor-not-allowed"
                                                            />
                                                        </div>
                                                        <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 mt-1">
                                                            Email is permanently linked to your authentication credentials.
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Action Buttons in Edit Mode (Full-width on mobile) */}
                                            {isEditing && (
                                                <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 border-t border-slate-200">
                                                    <button
                                                        type="button"
                                                        onClick={handleCancelEdit}
                                                        disabled={saving}
                                                        className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold rounded-xl transition-colors text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                                                    >
                                                        <X size={15} />
                                                        <span>Cancel</span>
                                                    </button>

                                                    <button
                                                        type="submit"
                                                        disabled={saving}
                                                        className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold rounded-xl transition-colors text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                                    >
                                                        {saving ? <RefreshCw className="animate-spin" size={15} /> : <Save size={15} />}
                                                        <span>Save Profile Details</span>
                                                    </button>
                                                </div>
                                            )}
                                        </form>
                                    </div>
                                </motion.div>
                            )}

                        {/* ============================================================== */}
                        {/* TAB 2: SECURITY & PASSWORD MANAGEMENT */}
                        {/* ============================================================== */}
                        {activeTab === 'security' && (
                            <motion.div
                                key="security"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.2 }}
                                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 lg:p-8 shadow-xs space-y-5 sm:space-y-6"
                            >
                                
                                {/* Card Header */}
                                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                                    <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                                        <KeyRound size={18} />
                                    </div>
                                    <div>
                                        <h3 className="text-base sm:text-lg font-black text-slate-900">
                                            Change Account Password
                                        </h3>
                                        <p className="text-xs sm:text-sm font-semibold text-slate-500">
                                            Verify your current password and establish a new strong password to secure your admin account.
                                        </p>
                                    </div>
                                </div>

                                <form onSubmit={handleUpdatePassword} className="space-y-5 sm:space-y-6 max-w-2xl">
                                    
                                    {/* Current Password */}
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                            Current Password <span className="text-rose-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                            <input
                                                type={showCurrentPassword ? "text" : "password"}
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                placeholder="Enter current password"
                                                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-orange-500 transition-colors"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                                                aria-label={showCurrentPassword ? "Hide password" : "Show password"}
                                            >
                                                {showCurrentPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* New Password & Confirm Password Grid */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                                        
                                        {/* New Password */}
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                New Password <span className="text-rose-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                                <input
                                                    type={showNewPassword ? "text" : "password"}
                                                    value={newPassword}
                                                    onChange={(e) => setNewPassword(e.target.value)}
                                                    placeholder="Min. 8 characters"
                                                    className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-orange-500 transition-colors"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                                                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                                                >
                                                    {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Confirm Password */}
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                                Confirm New Password <span className="text-rose-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                                <input
                                                    type={showConfirmPassword ? "text" : "password"}
                                                    value={confirmPassword}
                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                    placeholder="Re-enter password"
                                                    className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:border-orange-500 transition-colors"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                                >
                                                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Mismatch Alert */}
                                    {confirmPassword && newPassword !== confirmPassword && (
                                        <p className="text-xs font-bold text-rose-600 flex items-center gap-1.5">
                                            <XCircle size={14} /> Passwords do not match.
                                        </p>
                                    )}

                                    {/* Live Password Strength Meter & Checklist */}
                                    {newPassword && (
                                        <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 sm:space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                                                    Password Strength
                                                </span>
                                                <span className={`text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded-md border ${strengthInfo.color}`}>
                                                    {strengthInfo.label}
                                                </span>
                                            </div>

                                            {/* Segmented Strength Bar */}
                                            <div className="grid grid-cols-3 gap-1.5">
                                                <div className={`h-1.5 rounded-full transition-colors ${
                                                    strengthInfo.level >= 1 ? (strengthInfo.level === 1 ? 'bg-rose-500' : strengthInfo.level === 2 ? 'bg-amber-500' : 'bg-emerald-500') : 'bg-slate-200'
                                                }`} />
                                                <div className={`h-1.5 rounded-full transition-colors ${
                                                    strengthInfo.level >= 2 ? (strengthInfo.level === 2 ? 'bg-amber-500' : 'bg-emerald-500') : 'bg-slate-200'
                                                }`} />
                                                <div className={`h-1.5 rounded-full transition-colors ${
                                                    strengthInfo.level >= 3 ? 'bg-emerald-500' : 'bg-slate-200'
                                                }`} />
                                            </div>

                                            {/* Criteria Checklist */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 pt-1">
                                                <div className={`text-xs font-semibold flex items-center gap-1.5 ${criteria.length ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                    {criteria.length ? <CheckCircle2 size={13} className="text-emerald-600 shrink-0" /> : <XCircle size={13} className="text-slate-300 shrink-0" />}
                                                    <span>Minimum 8 characters</span>
                                                </div>

                                                <div className={`text-xs font-semibold flex items-center gap-1.5 ${criteria.hasUpper ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                    {criteria.hasUpper ? <CheckCircle2 size={13} className="text-emerald-600 shrink-0" /> : <XCircle size={13} className="text-slate-300 shrink-0" />}
                                                    <span>Uppercase letter (A-Z)</span>
                                                </div>

                                                <div className={`text-xs font-semibold flex items-center gap-1.5 ${criteria.hasLower ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                    {criteria.hasLower ? <CheckCircle2 size={13} className="text-emerald-600 shrink-0" /> : <XCircle size={13} className="text-slate-300 shrink-0" />}
                                                    <span>Lowercase letter (a-z)</span>
                                                </div>

                                                <div className={`text-xs font-semibold flex items-center gap-1.5 ${criteria.hasNumber ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                    {criteria.hasNumber ? <CheckCircle2 size={13} className="text-emerald-600 shrink-0" /> : <XCircle size={13} className="text-slate-300 shrink-0" />}
                                                    <span>Number (0-9)</span>
                                                </div>

                                                <div className={`text-xs font-semibold flex items-center gap-1.5 ${criteria.hasSpecial ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                    {criteria.hasSpecial ? <CheckCircle2 size={13} className="text-emerald-600 shrink-0" /> : <XCircle size={13} className="text-slate-300 shrink-0" />}
                                                    <span>Special character (!@#$%^&*)</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Security Note */}
                                    <div className="flex items-start gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-600">
                                        <ShieldCheck size={15} className="text-slate-500 shrink-0 mt-0.5" />
                                        <span>
                                            Updating your password will automatically terminate all other logged-in device sessions.
                                        </span>
                                    </div>

                                    {/* Submit Button (Full-width on mobile) */}
                                    <div className="pt-1">
                                        <button
                                            type="submit"
                                            disabled={savingPassword || (newPassword && score < 3)}
                                            className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                                        >
                                            {savingPassword ? <RefreshCw className="animate-spin" size={15} /> : <ShieldCheck size={15} />}
                                            <span>Update Password & Secure Sessions</span>
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        )}

                        {/* ============================================================== */}
                        {/* TAB 3: ACTIVE SESSIONS & LOGGED-IN DEVICES                     */}
                        {/* ============================================================== */}
                        {activeTab === 'sessions' && (() => {
                            const currentLocalSessionId = typeof window !== 'undefined' ? localStorage.getItem('admin_session_id') : null;
                            const hasMatchingLocalId = currentLocalSessionId && sessions.some(s => s.id === currentLocalSessionId);
                            const firstCurrentIndex = sessions.findIndex(s => s.is_current_session);

                            return (
                                <motion.div
                                    key="sessions"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.25 }}
                                    className="space-y-5 sm:space-y-6"
                                >
                                    {/* Main Card Container */}
                                    <div className="bg-transparent sm:bg-white border-0 sm:border border-slate-200/90 rounded-2xl p-0 sm:p-6 lg:p-8 shadow-none sm:shadow-xs space-y-4 sm:space-y-6">
                                        
                                        {/* Header: Title + Remote Logout Action */}
                                        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-0 sm:border-0 sm:bg-transparent shadow-xs sm:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 sm:border-b sm:border-slate-100">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#ea580c] border border-orange-100 flex items-center justify-center shrink-0 shadow-2xs">
                                                    <Laptop size={18} />
                                                </div>
                                                <div>
                                                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                                                        Active Devices & Sessions
                                                    </h3>
                                                    <p className="text-xs sm:text-sm font-semibold text-slate-500">
                                                        Monitor active logins in real time and revoke sessions remotely.
                                                    </p>
                                                </div>
                                            </div>

                                            {sessions.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={handleRevokeAllOther}
                                                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border border-rose-200 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 self-stretch sm:self-auto cursor-pointer shadow-2xs"
                                                >
                                                    <ShieldAlert size={14} />
                                                    <span>Logout All Other Devices</span>
                                                </button>
                                            )}
                                        </div>

                                        {/* Loading / Empty States */}
                                        {loadingSessions ? (
                                            <div className="bg-white border border-slate-200/90 rounded-2xl p-10 text-center shadow-xs">
                                                <RefreshCw className="animate-spin w-7 h-7 text-[#ea580c] mx-auto mb-2.5" />
                                                <p className="text-xs sm:text-sm font-bold text-slate-600">Loading active sessions...</p>
                                            </div>
                                        ) : sessions.length === 0 ? (
                                            <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center shadow-xs">
                                                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto mb-3 shadow-2xs text-slate-400">
                                                    <Laptop size={22} />
                                                </div>
                                                <p className="text-sm font-bold text-slate-800">No Active Sessions Recorded</p>
                                                <p className="text-xs text-slate-400 mt-1">Logged-in devices will appear here automatically.</p>
                                            </div>
                                        ) : (
                                            <>
                                                {/* ============================================================== */}
                                                {/* MOBILE MODE (<768px): SPACIOUS LUXURY CARDS WITH CLEAR HIERARCHY*/}
                                                {/* ============================================================== */}
                                                <div className="block md:hidden space-y-4">
                                                    {sessions.map((session, idx) => {
                                                        const isCurrent = hasMatchingLocalId 
                                                            ? session.id === currentLocalSessionId 
                                                            : (firstCurrentIndex !== -1 ? idx === firstCurrentIndex : idx === 0);
                                                        const isMobileDevice = session.device_type === 'Mobile';
                                                        const isTabletDevice = session.device_type === 'Tablet';

                                                        return (
                                                            <div
                                                                key={session.id}
                                                                className={`bg-white rounded-2xl p-5 border shadow-xs transition-all duration-200 space-y-4 ${
                                                                    isCurrent 
                                                                        ? 'border-orange-300 ring-1 ring-orange-400/25' 
                                                                        : 'border-slate-200/90'
                                                                }`}
                                                            >
                                                                {/* 1. Header: Device info + Badge */}
                                                                <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                                                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                                                                            isCurrent ? 'bg-[#ea580c] text-white' : 'bg-slate-900 text-white'
                                                                        }`}>
                                                                            {isMobileDevice ? <Smartphone size={18} /> : isTabletDevice ? <Tablet size={18} /> : <Laptop size={18} />}
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <h4 className="font-bold text-slate-900 text-sm leading-tight truncate">
                                                                                {session.browser || 'Browser'} on {session.os || 'Device'}
                                                                            </h4>
                                                                            <p className="text-xs text-slate-500 font-medium mt-0.5">
                                                                                {session.device_type || 'Desktop'} Device
                                                                            </p>
                                                                        </div>
                                                                    </div>

                                                                    {isCurrent ? (
                                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-[#ea580c] border border-orange-200 shrink-0">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c] animate-pulse" />
                                                                            Current Device
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                                                                            Active
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {/* 2. Metadata Section: Clear key-value rows */}
                                                                <div className="space-y-2.5 text-xs">
                                                                    {session.location && (
                                                                        <div className="flex items-center justify-between gap-3">
                                                                            <span className="text-slate-500 font-medium flex items-center gap-1.5 shrink-0">
                                                                                <MapPin size={13} className="text-[#ea580c]" /> Location
                                                                            </span>
                                                                            <span className="font-semibold text-slate-800 text-right truncate">
                                                                                {session.location}
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                    <div className="flex items-center justify-between gap-3">
                                                                        <span className="text-slate-500 font-medium flex items-center gap-1.5 shrink-0">
                                                                            <Globe size={13} className="text-slate-400" /> IP Address
                                                                        </span>
                                                                        <code className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md break-all select-all text-right">
                                                                            {session.ip_address || '127.0.0.1'}
                                                                        </code>
                                                                    </div>
                                                                    <div className="flex items-center justify-between gap-3">
                                                                        <span className="text-slate-500 font-medium flex items-center gap-1.5 shrink-0">
                                                                            <Clock size={13} className="text-slate-400" /> Last Active
                                                                        </span>
                                                                        <span className="font-semibold text-slate-700 text-right">
                                                                            {session.last_active_at ? new Date(session.last_active_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                {/* 3. Action Button: Distinct row with full padding separation */}
                                                                <div className="pt-3 border-t border-slate-100">
                                                                    {isCurrent ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleRevokeSession(session.id, true)}
                                                                            disabled={revokingId === session.id}
                                                                            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-[#ea580c] hover:bg-[#ea580c]/90 active:bg-orange-700 text-white shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                                                        >
                                                                            {revokingId === session.id ? (
                                                                                <RefreshCw className="animate-spin" size={13} />
                                                                            ) : (
                                                                                <LogOut size={13} />
                                                                            )}
                                                                            <span>Logout Current Device</span>
                                                                        </button>
                                                                    ) : (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleRevokeSession(session.id, false)}
                                                                            disabled={revokingId === session.id}
                                                                            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-600 active:bg-rose-100 border border-slate-200 hover:border-rose-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                                                        >
                                                                            {revokingId === session.id ? (
                                                                                <RefreshCw className="animate-spin" size={13} />
                                                                            ) : (
                                                                                <LogOut size={13} />
                                                                            )}
                                                                            <span>Terminate Session</span>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                {/* ============================================================== */}
                                                {/* TABLET MODE (768px - 1024px): 2 CARDS PER ROW                  */}
                                                {/* ============================================================== */}
                                                <div className="hidden md:grid lg:hidden grid-cols-2 gap-4.5">
                                                    {sessions.map((session, idx) => {
                                                        const isCurrent = hasMatchingLocalId 
                                                            ? session.id === currentLocalSessionId 
                                                            : (firstCurrentIndex !== -1 ? idx === firstCurrentIndex : idx === 0);
                                                        const isMobileDevice = session.device_type === 'Mobile';
                                                        const isTabletDevice = session.device_type === 'Tablet';

                                                        return (
                                                            <div
                                                                key={session.id}
                                                                className={`bg-white rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between space-y-4 shadow-sm ${
                                                                    isCurrent 
                                                                        ? 'border-orange-300 ring-1 ring-orange-400/25' 
                                                                        : 'border-slate-200 hover:border-slate-300'
                                                                }`}
                                                            >
                                                                {/* Top Row: Device info + Badge */}
                                                                <div className="flex items-start justify-between gap-3">
                                                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                                                                            isCurrent ? 'bg-[#ea580c] text-white' : 'bg-slate-800 text-white'
                                                                        }`}>
                                                                            {isMobileDevice ? <Smartphone size={18} /> : isTabletDevice ? <Tablet size={18} /> : <Laptop size={18} />}
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <h4 className="font-bold text-slate-900 text-sm leading-tight">
                                                                                {session.browser || 'Browser'} on {session.os || 'Device'}
                                                                            </h4>
                                                                            <p className="text-xs font-medium text-slate-400 mt-0.5">
                                                                                {session.device_type || 'Desktop'} Device
                                                                            </p>
                                                                        </div>
                                                                    </div>

                                                                    {isCurrent ? (
                                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-[#ea580c] border border-orange-200 shrink-0">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c] animate-pulse" />
                                                                            Current
                                                                        </span>
                                                                    ) : (
                                                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 shrink-0 whitespace-nowrap">
                                                                            Active
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {/* Middle Section: Location + IP */}
                                                                <div className="space-y-2 text-xs">
                                                                    {session.location && (
                                                                        <div className="flex items-center justify-between gap-2">
                                                                            <span className="text-slate-500 font-medium flex items-center gap-1">
                                                                                <MapPin size={12} className="text-[#ea580c]" /> Location
                                                                            </span>
                                                                            <span className="font-semibold text-slate-800 text-right truncate">
                                                                                {session.location}
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <span className="text-slate-500 font-medium flex items-center gap-1">
                                                                            <Globe size={12} className="text-slate-400" /> IP Address
                                                                        </span>
                                                                        <code className="font-mono text-[11px] font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded break-all select-all text-right">
                                                                            {session.ip_address || '127.0.0.1'}
                                                                        </code>
                                                                    </div>
                                                                </div>

                                                                {/* Bottom: Time + Action Button */}
                                                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                                                    <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
                                                                        <Clock size={12} className="text-slate-400" />
                                                                        <span>{session.last_active_at ? new Date(session.last_active_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}</span>
                                                                    </div>

                                                                    {isCurrent ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleRevokeSession(session.id, true)}
                                                                            disabled={revokingId === session.id}
                                                                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#ea580c] hover:bg-[#ea580c]/90 text-white transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                                                                        >
                                                                            {revokingId === session.id ? <RefreshCw className="animate-spin" size={12} /> : <LogOut size={12} />}
                                                                            <span>Logout Current</span>
                                                                        </button>
                                                                    ) : (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleRevokeSession(session.id, false)}
                                                                            disabled={revokingId === session.id}
                                                                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                                                        >
                                                                            {revokingId === session.id ? <RefreshCw className="animate-spin" size={12} /> : <LogOut size={12} />}
                                                                            <span>Terminate</span>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                {/* ============================================================== */}
                                                {/* DESKTOP MODE (≥1024px): 3 CARDS PER ROW LUXURY DASHBOARD       */}
                                                {/* ============================================================== */}
                                                <div className="hidden lg:grid grid-cols-3 gap-5">
                                                    {sessions.map((session, idx) => {
                                                        const isCurrent = hasMatchingLocalId 
                                                            ? session.id === currentLocalSessionId 
                                                            : (firstCurrentIndex !== -1 ? idx === firstCurrentIndex : idx === 0);
                                                        const isMobileDevice = session.device_type === 'Mobile';
                                                        const isTabletDevice = session.device_type === 'Tablet';

                                                        return (
                                                            <div
                                                                key={session.id}
                                                                className={`bg-white rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between space-y-4 shadow-sm hover:shadow-md ${
                                                                    isCurrent 
                                                                        ? 'border-orange-300 ring-1 ring-orange-400/25' 
                                                                        : 'border-slate-200 hover:border-slate-300'
                                                                }`}
                                                            >
                                                                {/* Top Row: Left Browser/OS Icon + Device Name, Right Badge */}
                                                                <div className="flex items-start justify-between gap-3">
                                                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                                                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                                                                            isCurrent ? 'bg-[#ea580c] text-white' : 'bg-slate-800 text-white'
                                                                        }`}>
                                                                            {isMobileDevice ? <Smartphone size={20} /> : isTabletDevice ? <Tablet size={20} /> : <Laptop size={20} />}
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <h4 className="font-bold text-slate-900 text-sm leading-tight">
                                                                                {session.browser || 'Browser'} on {session.os || 'Device'}
                                                                            </h4>
                                                                            <p className="text-xs font-medium text-slate-400 mt-0.5">
                                                                                {session.device_type || 'Desktop'} Device
                                                                            </p>
                                                                        </div>
                                                                    </div>

                                                                    {isCurrent ? (
                                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-[#ea580c] border border-orange-200 shrink-0">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c] animate-pulse" />
                                                                            Current
                                                                        </span>
                                                                    ) : (
                                                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 shrink-0 whitespace-nowrap">
                                                                            Active
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {/* Middle Section: Location + IP Address */}
                                                                <div className="space-y-2 text-xs">
                                                                    {session.location && (
                                                                        <div className="flex items-start justify-between gap-2">
                                                                            <span className="text-slate-500 font-medium flex items-center gap-1 shrink-0">
                                                                                <MapPin size={12} className="text-[#ea580c]" /> Location
                                                                            </span>
                                                                            <span className="font-semibold text-slate-800 break-words text-right">
                                                                                {session.location}
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                    <div className="flex items-start justify-between gap-2">
                                                                        <span className="text-slate-500 font-medium flex items-center gap-1 shrink-0">
                                                                            <Globe size={12} className="text-slate-400" /> IP Address
                                                                        </span>
                                                                        <code className="font-mono text-[11px] font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded break-all select-all text-right">
                                                                            {session.ip_address || '127.0.0.1'}
                                                                        </code>
                                                                    </div>
                                                                </div>

                                                                {/* Bottom Row: Time of Login + Logout Action Pill */}
                                                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                                                    <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
                                                                        <Clock size={13} className="text-slate-400" />
                                                                        <span className="font-semibold text-slate-700">
                                                                            {session.last_active_at ? new Date(session.last_active_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                                                                        </span>
                                                                    </div>

                                                                    {isCurrent ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleRevokeSession(session.id, true)}
                                                                            disabled={revokingId === session.id}
                                                                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#ea580c] hover:bg-[#ea580c]/90 text-white transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                                                                        >
                                                                            {revokingId === session.id ? <RefreshCw className="animate-spin" size={12} /> : <LogOut size={12} />}
                                                                            <span>Logout Current</span>
                                                                        </button>
                                                                    ) : (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleRevokeSession(session.id, false)}
                                                                            disabled={revokingId === session.id}
                                                                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                                                        >
                                                                            {revokingId === session.id ? <RefreshCw className="animate-spin" size={12} /> : <LogOut size={12} />}
                                                                            <span>Terminate</span>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </motion.div>
                            );
                        })()}

                        {/* ============================================================== */}
                        {/* TAB 4: ASSIGNED HOSTEL PROPERTIES */}
                        {/* ============================================================== */}
                        {activeTab === 'hostels' && (
                            <motion.div
                                key="hostels"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.2 }}
                                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 lg:p-8 shadow-xs space-y-5 sm:space-y-6"
                            >
                                
                                {/* Card Header */}
                                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center shrink-0">
                                            <Building size={18} />
                                        </div>
                                        <div>
                                            <h3 className="text-base sm:text-lg font-black text-slate-900">
                                                Assigned Properties
                                            </h3>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-500">
                                                Hostel branches and properties assigned under your administrator account.
                                            </p>
                                        </div>
                                    </div>
                                    <span className="bg-orange-50 text-orange-700 border border-orange-200 text-xs font-extrabold px-2.5 py-1 rounded-lg">
                                        {detailedHostels?.length || 0} Total
                                    </span>
                                </div>

                                {detailedHostels && detailedHostels.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                                        {detailedHostels.map((h, i) => (
                                            <div 
                                                key={h.id || i}
                                                className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between hover:border-slate-300 transition-colors gap-3"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    {/* Hostel Logo Display */}
                                                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                                                        {h.logo_url ? (
                                                            <img 
                                                                src={h.logo_url} 
                                                                alt={h.name || 'Hostel Logo'} 
                                                                className="w-full h-full object-contain p-0.5"
                                                            />
                                                        ) : (
                                                            <Building className="w-5 h-5 text-slate-400" />
                                                        )}
                                                    </div>

                                                    <div className="min-w-0">
                                                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                                                            {h.name || h.hostel_name || 'Hostel Property'}
                                                        </h4>
                                                        <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate flex items-center gap-1 mt-0.5">
                                                            <MapPin size={12} className="text-slate-400 shrink-0" />
                                                            <span className="truncate">{h.address || h.location || 'Address not specified'}</span>
                                                        </p>
                                                    </div>
                                                </div>

                                                <span className="bg-emerald-100 text-emerald-800 text-[10px] sm:text-[11px] font-extrabold uppercase px-2 py-0.5 rounded shrink-0">
                                                    Active
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-6 sm:p-8 bg-slate-50 border border-slate-200 rounded-xl text-center">
                                        <Building className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                        <p className="text-sm font-bold text-slate-800">No Hostels Assigned</p>
                                        <p className="text-xs text-slate-400 mt-0.5">Properties linked to your account will be listed here.</p>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* ============================================================== */}
                        {/* TAB 5: SUBSCRIPTION & BILLING */}
                        {/* ============================================================== */}
                        {activeTab === 'subscription' && (
                            <motion.div
                                key="subscription"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.2 }}
                            >
                                <SubscriptionTab detailedHostels={detailedHostels} />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
                </main>
            </div>

            {/* Toast Notification */}
            {toast.isOpen && (
                <Toast
                    isOpen={toast.isOpen}
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast({ ...toast, isOpen: false })}
                />
            )}

            {/* Primary Mobile OTP Verification Modal */}
            <OtpModal
                isOpen={isOtpModalOpen}
                onClose={() => setIsOtpModalOpen(false)}
                onSubmit={handleVerifyPhoneOtp}
                isLoading={verifyingOtp}
                email={phone ? `+91 ${sanitizePhoneInput(phone)}` : ''}
                error={otpError}
                title="Verify Primary Mobile Number"
            />
        </div>
    );
}
