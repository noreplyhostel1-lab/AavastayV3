import React, { useState, useEffect, useRef } from 'react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useSubscription } from '@/context/SubscriptionContext';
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
    Camera, Upload, Edit3, X, Laptop, Smartphone, Tablet, Globe, LogOut, Trash2, ShieldAlert,
    Sparkles, ArrowRight, Crown
} from 'lucide-react';
import { recordCurrentAdminSession } from '../utils/sessionTracker';


export default function AdminProfile() {
    const { user, userName, hostels: contextHostels, refreshAdminData, logout } = useAdminAuth();
    const { subscription: subscriptionData, loading: subscriptionLoading, refresh: refreshSubscription, requestUpgrade } = useSubscription();
    
    // File input ref for photo upload
    const fileInputRef = useRef(null);

    // Mobile Sidebar state
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    // Active Navigation Tab (Supports URL query param e.g. ?tab=security)
    const [activeTab, setActiveTab] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        return params.get('tab') || 'general';
    });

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

    // Primary Mobile OTP Verification State
    const [isPhoneVerified, setIsPhoneVerified] = useState(false);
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

    // Helper: Reset password fields after save
    const resetPasswordFields = () => {
        if (!text) return '';
        return text.replace(/<[^>]*>?/gm, '').trim();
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


    // True if a signed URL still has a valid (unexpired) token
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

    // Resolve a stored profile URL to a fresh long-lived signed URL (10 years).
    // The bucket is PRIVATE (multitenant-safe: admins can only ever access their
    // own folder), so <img> tags need a signed URL. Old 365-day signed URLs
    // (and the short-lived public URLs from the intermediate build) are
    // regenerated from the stored path, so images never break.
    const resolveProfileUrl = async (rawUrl) => {
        if (!rawUrl) return '';
        if (isSignedUrlValid(rawUrl)) return rawUrl;

        const pathMatch = String(rawUrl).match(/\/object\/(?:sign|public)\/admin_profiles\/([^?#]+)/);
        const path = pathMatch ? decodeURIComponent(pathMatch[1]) : rawUrl;
        // Reject garbage values (e.g. '{}' stored by an old build) so we never
        // hit the storage API with an invalid path
        if (!path || path.includes('{') || path.includes('}') || path.includes(' ')) return '';

        const { data: signedData } = await supabase.storage
            .from('admin_profiles')
            .createSignedUrl(path, 315360000); // 10 years - same as admin_signatures

        return signedData?.signedUrl || rawUrl;
    };

    // Fetch Admin Profile, Hostels (with Logo & Address) & Session details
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
                // Self-heal: regenerate expired/stale profile URL (old 365-day
                // signed URLs or public URLs) into a fresh 10-year signed URL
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
                    // Stored value is invalid garbage (e.g. '{}'): clear it once
                    // so it stops hitting the storage API on every load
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

            // Fetch detailed hostels (logo_url, name, address) for this admin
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

    // Fetch Active Sessions via RPC
    const fetchActiveSessions = async () => {
        if (!user) return;
        setLoadingSessions(true);
        try {
            const { data, error } = await supabase.rpc('rpc_get_admin_sessions');
            if (error) throw error;
            setSessions(data || []);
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

            // Revoke this device's session row FIRST so other devices see it
            // disappear in real time, then sign out locally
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

            setToast({ isOpen: true, message: 'Device logged out in real time!', type: 'success' });
            fetchActiveSessions();
        } catch (err) {
            console.error('Failed to revoke session:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to revoke session.', type: 'error' });
        } finally {
            setRevokingId(null);
        }
    };

    // Revoke All Other Sessions
    const handleRevokeAllOther = async () => {
        if (!window.confirm('Are you sure you want to log out from all other devices?')) return;
        
        const currentSession = sessions.find(s => s.is_current_session);
        const currentId = currentSession?.id || null;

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

            // Bucket is PRIVATE (multitenant-safe): <img> tags need a signed URL.
            // 10-year expiry (same as admin_signatures) means it never breaks,
            // and expired URLs are self-healed on profile load.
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

            await supabase.auth.updateUser({
                data: { admin_profile_url: photoUrl }
            });

            await refreshAdminData();
            setToast({ isOpen: true, message: 'Profile photo updated and saved as WebP!', type: 'success' });
        } catch (err) {
            console.error('Failed to upload photo:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to upload photo.', type: 'error' });
        } finally {
            setUploadingPhoto(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // Save Profile Information with STRICT 10-DIGIT MOBILE NUMBER VALIDATION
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
        if (!newPassword) return { label: 'Not Entered', color: 'bg-slate-200 text-slate-500', barColor: 'bg-slate-200', percent: 0 };
        if (score <= 2) return { label: 'Weak Password', color: 'bg-red-100 text-red-700 border-red-200', barColor: 'bg-red-500', percent: 30 };
        if (score <= 4) return { label: 'Medium Strength', color: 'bg-amber-100 text-amber-800 border-amber-200', barColor: 'bg-amber-500', percent: 70 };
        return { label: 'Strong Password', color: 'bg-emerald-100 text-emerald-800 border-emerald-200', barColor: 'bg-emerald-500', percent: 100 };
    };

    const strengthInfo = getStrengthLabel();

    // Secure Update Password Function with Strict Current Password Verification & Option to revoke other sessions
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
            setToast({ isOpen: true, message: 'Please make your password stronger before saving.', type: 'error' });
            return;
        }
        if (newPassword !== confirmPassword) {
            setToast({ isOpen: true, message: 'New passwords do not match.', type: 'error' });
            return;
        }

        setSavingPassword(true);
        try {
            // Re-authenticate current password for maximum security
            const { error: signInErr } = await supabase.auth.signInWithPassword({
                email: user.email,
                password: currentPassword
            });

            if (signInErr) {
                throw new Error('Current password is incorrect. Please verify and try again.');
            }

            // Update user password in auth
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

            // Mark password as changed permanently in database and localStorage
            await supabase.rpc('rpc_mark_password_as_changed');
            localStorage.setItem('password_changed_permanently', 'true');
            localStorage.removeItem('temp_password_reminder_dismissed_at');



            // Revoke all other sessions for safety on password change
            const currentSession = sessions.find(s => s.is_current_session);
            await supabase.rpc('rpc_revoke_all_other_sessions', { p_current_session_id: currentSession?.id || null });

            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');

            setToast({ isOpen: true, message: 'Password updated securely! Temporary password modal will never show again.', type: 'success' });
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

    return (
        <div className="flex min-h-screen bg-[#F8FAFC] font-body text-slate-900 selection:bg-orange-100 selection:text-orange-600 overflow-x-hidden">
            {/* Sidebar */}
            <AdminSidebar 
                onLogout={logout} 
                isOpen={isMobileSidebarOpen} 
                setIsOpen={setIsMobileSidebarOpen} 
            />

            {/* Password Security Reminder Modal */}
            <TempPasswordModal onNavigateToSecurity={() => setActiveTab('security')} />

            {/* Hidden File Input for Photo Upload */}
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handlePhotoSelect} 
                accept="image/*" 
                className="hidden" 
            />

            <div className="flex-1 flex flex-col lg:ml-[211px] w-full max-w-[100vw]">
                {/* Navbar */}
                <AdminNavbar 
                    userName={userName || 'Admin'} 
                    userRole="admin" 
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)} 
                />

                {/* Main Body */}
                <main className="flex-1 p-6 sm:p-8 lg:p-10 w-full max-w-[1350px] mx-auto space-y-8">
                    
                    {/* Hero Header Card with Photo Display & Upload */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                            <div className="flex items-center gap-6">
                                
                                {/* Hero Profile Photo Display */}
                                <div className="relative group shrink-0">
                                    {adminProfileUrl ? (
                                        <img 
                                            src={adminProfileUrl} 
                                            alt={name || 'Admin Profile'} 
                                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-slate-900 shadow-lg"
                                        />
                                    ) : (
                                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-900 text-white font-[1000] text-2xl sm:text-3xl flex items-center justify-center shadow-lg">
                                            {(adminData?.name || userName || 'A').charAt(0).toUpperCase()}
                                        </div>
                                    )}

                                    {/* Upload Camera Overlay Button */}
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={uploadingPhoto}
                                        className="absolute -bottom-2 -right-2 p-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl shadow-md transition-transform hover:scale-105 disabled:opacity-50"
                                        title="Upload Profile Photo (Auto WebP Conversion, Max 20MB)"
                                    >
                                        {uploadingPhoto ? <RefreshCw className="animate-spin" size={16} /> : <Camera size={16} />}
                                    </button>
                                </div>

                                <div className="space-y-1">
                                    <div className="flex items-center gap-3">
                                        <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 tracking-tight">
                                            {adminData?.name || userName || 'Administrator'}
                                        </h1>
                                        <span className="bg-slate-900 text-white text-xs font-black uppercase px-3 py-1 rounded-lg">
                                            Admin
                                        </span>
                                    </div>
                                    <p className="text-sm sm:text-base font-semibold text-slate-500">
                                        {user?.email || 'N/A'}
                                    </p>
                                </div>
                            </div>

                            {adminData?.admin_code && (
                                <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 self-start sm:self-auto shadow-sm">
                                    <div className="text-left">
                                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Admin Code</span>
                                        <span className="text-lg font-[1000] text-slate-900 font-mono tracking-wider">
                                            {adminData.admin_code}
                                        </span>
                                    </div>
                                    <button
                                        onClick={copyAdminCode}
                                        className="p-2 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors ml-3 border border-slate-200 bg-white"
                                        title="Copy Admin Code"
                                    >
                                        {copiedCode ? <Check size={18} className="text-emerald-600" /> : <Copy size={18} />}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Clean Tab Buttons */}
                        <div className="flex items-center gap-3 border-t border-slate-100 pt-6 mt-8 overflow-x-auto">
                            <button
                                onClick={() => setActiveTab('general')}
                                className={`px-6 py-3 rounded-2xl text-sm font-bold transition-all flex items-center gap-2.5 whitespace-nowrap ${
                                    activeTab === 'general'
                                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                                        : 'text-slate-600 hover:bg-slate-100 font-semibold'
                                }`}
                            >
                                <User size={18} /> General Profile
                            </button>

                            <button
                                onClick={() => setActiveTab('security')}
                                className={`px-6 py-3 rounded-2xl text-sm font-bold transition-all flex items-center gap-2.5 whitespace-nowrap ${
                                    activeTab === 'security'
                                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                                        : 'text-slate-600 hover:bg-slate-100 font-semibold'
                                }`}
                            >
                                <Lock size={18} /> Security & Password
                            </button>

                            <button
                                onClick={() => setActiveTab('sessions')}
                                className={`px-6 py-3 rounded-2xl text-sm font-bold transition-all flex items-center gap-2.5 whitespace-nowrap ${
                                    activeTab === 'sessions'
                                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                                        : 'text-slate-600 hover:bg-slate-100 font-semibold'
                                }`}
                            >
                                <Laptop size={18} /> Active Sessions ({sessions.length})
                            </button>

                            <button
                                onClick={() => setActiveTab('hostels')}
                                className={`px-6 py-3 rounded-2xl text-sm font-bold transition-all flex items-center gap-2.5 whitespace-nowrap ${
                                    activeTab === 'hostels'
                                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                                        : 'text-slate-600 hover:bg-slate-100 font-semibold'
                                }`}
                            >
                                <Building size={18} /> Managed Hostels ({detailedHostels?.length || 0})
                            </button>

                            <button
                                onClick={() => setActiveTab('subscription')}
                                className={`px-6 py-3 rounded-2xl text-sm font-bold transition-all flex items-center gap-2.5 whitespace-nowrap ${
                                    activeTab === 'subscription'
                                        ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                                        : 'text-slate-600 hover:bg-slate-100 font-semibold'
                                }`}
                            >
                                <Sparkles size={18} /> Subscription
                            </button>
                        </div>
                    </div>

                    {/* Layout Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* Main Content Area (2 Cols or 3 Cols if no sidebar) */}
                        <div className="space-y-8 lg:col-span-2">
                            
                            {/* GENERAL TAB */}
                            {activeTab === 'general' && (
                                <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-8">
                                    <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-md">
                                                <User size={22} />
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-[1000] text-slate-900">Personal Information</h2>
                                                <p className="text-sm font-semibold text-slate-500 mt-0.5">Manage your details, up to 3 10-digit phone numbers, and emergency contact</p>
                                            </div>
                                        </div>

                                        {!isEditing ? (
                                            <button
                                                type="button"
                                                onClick={() => setIsEditing(true)}
                                                className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl shadow-sm shadow-orange-500/20 transition-all flex items-center gap-2 text-sm"
                                            >
                                                <Edit3 size={16} />
                                                <span>Edit Profile</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={handleCancelEdit}
                                                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl border border-slate-200 transition-all flex items-center gap-2 text-sm"
                                            >
                                                <X size={16} />
                                                <span>Cancel Editing</span>
                                            </button>
                                        )}
                                    </div>

                                    <form onSubmit={handleSaveProfile} className="space-y-6">
                                        <div>
                                            <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                Full Name <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                <input
                                                    type="text"
                                                    value={name}
                                                    onChange={(e) => setName(e.target.value)}
                                                    disabled={!isEditing}
                                                    placeholder="Your full name"
                                                    className={`w-full pl-12 pr-5 py-3.5 border rounded-2xl font-bold text-base transition-all shadow-xs ${
                                                        !isEditing 
                                                            ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' 
                                                            : 'bg-slate-50 border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white'
                                                    }`}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-4 p-5 bg-slate-50 border border-slate-200 rounded-2xl">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-black uppercase text-slate-500 tracking-wider block">
                                                    Phone Contact Numbers (Exactly 10 Digits)
                                                </span>
                                                <span className="text-[11px] font-bold text-slate-400">Up to 3 Phones</span>
                                            </div>

                                             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                <div>
                                                    <div className="flex items-center justify-between mb-2">
                                                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                                                            Primary Phone
                                                        </label>
                                                        {isPhoneVerified ? (
                                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md">
                                                                <CheckCircle2 size={12} /> Verified
                                                            </span>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={handleSendPhoneOtp}
                                                                disabled={sendingOtp || !phone || phone.length !== 10}
                                                                className="text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-200 hover:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed px-2.5 py-0.5 rounded-md transition-colors shadow-2xs cursor-pointer flex items-center gap-1"
                                                                title="Verify primary phone via SMS OTP"
                                                            >
                                                                {sendingOtp ? <RefreshCw className="animate-spin" size={12} /> : null}
                                                                <span>Verify OTP</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                    <div className="relative">
                                                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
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
                                                            className={`w-full pl-10 pr-3 py-3 border rounded-xl font-bold text-sm transition-all ${
                                                                !isEditing 
                                                                    ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' 
                                                                    : 'bg-white border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500'
                                                            }`}
                                                        />
                                                    </div>
                                                </div>


                                                <div>
                                                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                                                        Secondary Phone
                                                    </label>
                                                    <div className="relative">
                                                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="tel"
                                                            value={secondaryPhone}
                                                            maxLength={10}
                                                            disabled={!isEditing}
                                                            onChange={(e) => setSecondaryPhone(sanitizePhoneInput(e.target.value))}
                                                            placeholder="10 Digits"
                                                            className={`w-full pl-10 pr-3 py-3 border rounded-xl font-bold text-sm transition-all ${
                                                                !isEditing 
                                                                    ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' 
                                                                    : 'bg-white border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500'
                                                            }`}
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                                                        Tertiary Phone
                                                    </label>
                                                    <div className="relative">
                                                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                        <input
                                                            type="tel"
                                                            value={tertiaryPhone}
                                                            maxLength={10}
                                                            disabled={!isEditing}
                                                            onChange={(e) => setTertiaryPhone(sanitizePhoneInput(e.target.value))}
                                                            placeholder="10 Digits"
                                                            className={`w-full pl-10 pr-3 py-3 border rounded-xl font-bold text-sm transition-all ${
                                                                !isEditing 
                                                                    ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' 
                                                                    : 'bg-white border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500'
                                                            }`}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                    Gender
                                                </label>
                                                <div className="relative">
                                                    <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                    <select
                                                        value={gender}
                                                        disabled={!isEditing}
                                                        onChange={(e) => setGender(e.target.value)}
                                                        className={`w-full pl-12 pr-5 py-3.5 border rounded-2xl font-bold text-base transition-all shadow-xs appearance-none ${
                                                            !isEditing 
                                                                ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' 
                                                                : 'bg-slate-50 border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white'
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

                                            <div>
                                                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                    Date of Birth <span className="text-slate-400 text-xs font-semibold">(18+ Required)</span>
                                                </label>
                                                <div className="relative">
                                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                    <input
                                                        type="date"
                                                        value={dob}
                                                        max={maxDobDate}
                                                        disabled={!isEditing}
                                                        onChange={(e) => setDob(e.target.value)}
                                                        className={`w-full pl-12 pr-5 py-3.5 border rounded-2xl font-bold text-base transition-all shadow-xs ${
                                                            !isEditing 
                                                                ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' 
                                                                : 'bg-slate-50 border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white'
                                                        }`}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                    Emergency Contact Number (10 Digits)
                                                </label>
                                                <div className="relative">
                                                    <PhoneCall className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                    <input
                                                        type="tel"
                                                        value={emergencyContact}
                                                        maxLength={10}
                                                        disabled={!isEditing}
                                                        onChange={(e) => setEmergencyContact(sanitizePhoneInput(e.target.value))}
                                                        placeholder="10 Digits Number"
                                                        className={`w-full pl-12 pr-5 py-3.5 border rounded-2xl font-bold text-base transition-all shadow-xs ${
                                                            !isEditing 
                                                                ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' 
                                                                : 'bg-slate-50 border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white'
                                                        }`}
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                    City / Address Location
                                                </label>
                                                <div className="relative">
                                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                    <input
                                                        type="text"
                                                        value={address}
                                                        disabled={!isEditing}
                                                        onChange={(e) => setAddress(e.target.value)}
                                                        placeholder="City, State"
                                                        className={`w-full pl-12 pr-5 py-3.5 border rounded-2xl font-bold text-base transition-all shadow-xs ${
                                                            !isEditing 
                                                                ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' 
                                                                : 'bg-slate-50 border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white'
                                                        }`}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                Email Address (Primary Login)
                                            </label>
                                            <div className="relative">
                                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                <input
                                                    type="email"
                                                    value={user?.email || ''}
                                                    disabled
                                                    className="w-full pl-12 pr-5 py-3.5 bg-slate-100 border border-slate-200 rounded-2xl font-bold text-slate-500 text-base cursor-not-allowed"
                                                />
                                            </div>
                                            <p className="text-xs font-semibold text-slate-400 mt-2">
                                                Email is linked to your login credentials and cannot be changed directly.
                                            </p>
                                        </div>

                                        {isEditing && (
                                            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 animate-in fade-in duration-300">
                                                <button
                                                    type="button"
                                                    onClick={handleCancelEdit}
                                                    disabled={saving}
                                                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-3.5 rounded-2xl border border-slate-200 transition-all text-base flex items-center gap-2"
                                                >
                                                    <X size={18} />
                                                    <span>Cancel</span>
                                                </button>

                                                <button
                                                    type="submit"
                                                    disabled={saving}
                                                    className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold px-8 py-3.5 rounded-2xl transition-all shadow-md shadow-orange-500/25 active:scale-95 flex items-center gap-2.5 text-base"
                                                >
                                                    {saving ? <RefreshCw className="animate-spin" size={18} /> : <Save size={18} />}
                                                    <span>Save Profile Details</span>
                                                </button>
                                            </div>
                                        )}
                                    </form>
                                </div>
                            )}

                            {/* SECURITY TAB (WITH AIRTIGHT RE-AUTH & STRENGTH METER) */}
                            {activeTab === 'security' && (
                                <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-8">
                                    <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-md">
                                            <KeyRound size={22} />
                                        </div>
                                        <div>
                                            <h2 className="text-xl font-[1000] text-slate-900">Change Security Password</h2>
                                            <p className="text-sm font-semibold text-slate-500 mt-0.5">Verify current password strictly and analyze new password strength</p>
                                        </div>
                                    </div>

                                    <form onSubmit={handleUpdatePassword} className="space-y-6">
                                        <div>
                                            <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                Current Password <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                <input
                                                    type={showCurrentPassword ? "text" : "password"}
                                                    value={currentPassword}
                                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                                    placeholder="Enter your current password"
                                                    className="w-full pl-12 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all shadow-xs"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                                >
                                                    {showCurrentPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                    New Password <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                    <input
                                                        type={showNewPassword ? "text" : "password"}
                                                        value={newPassword}
                                                        onChange={(e) => setNewPassword(e.target.value)}
                                                        placeholder="At least 8 characters"
                                                        className="w-full pl-12 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all shadow-xs"
                                                        required
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                                    >
                                                        {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                                    </button>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                                                    Confirm New Password <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                                    <input
                                                        type={showNewPassword ? "text" : "password"}
                                                        value={confirmPassword}
                                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                                        placeholder="Re-enter new password"
                                                        className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all shadow-xs"
                                                        required
                                                    />
                                                </div>
                                                {confirmPassword && newPassword !== confirmPassword && (
                                                    <p className="text-xs font-bold text-red-500 mt-1.5 flex items-center gap-1">
                                                        <XCircle size={14} /> Passwords do not match
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {newPassword && (
                                            <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 animate-in fade-in duration-300">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                                        Password Strength Analysis
                                                    </span>
                                                    <span className={`text-xs font-black uppercase px-3 py-1 rounded-lg border ${strengthInfo.color}`}>
                                                        {strengthInfo.label}
                                                    </span>
                                                </div>

                                                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                                                    <div 
                                                        className={`h-full transition-all duration-300 ${strengthInfo.barColor}`} 
                                                        style={{ width: `${strengthInfo.percent}%` }}
                                                    />
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                                                    <div className={`text-xs font-bold flex items-center gap-2 ${criteria.length ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                        {criteria.length ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-slate-400" />}
                                                        <span>Minimum 8 characters</span>
                                                    </div>

                                                    <div className={`text-xs font-bold flex items-center gap-2 ${criteria.hasUpper ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                        {criteria.hasUpper ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-slate-400" />}
                                                        <span>Uppercase letter (A-Z)</span>
                                                    </div>

                                                    <div className={`text-xs font-bold flex items-center gap-2 ${criteria.hasLower ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                        {criteria.hasLower ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-slate-400" />}
                                                        <span>Lowercase letter (a-z)</span>
                                                    </div>

                                                    <div className={`text-xs font-bold flex items-center gap-2 ${criteria.hasNumber ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                        {criteria.hasNumber ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-slate-400" />}
                                                        <span>At least 1 number (0-9)</span>
                                                    </div>

                                                    <div className={`text-xs font-bold flex items-center gap-2 ${criteria.hasSpecial ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                        {criteria.hasSpecial ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-slate-400" />}
                                                        <span>Special character (!@#$)</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        <div className="pt-4 flex justify-end">
                                            <button
                                                type="submit"
                                                disabled={savingPassword || (newPassword && score < 3)}
                                                className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold px-8 py-3.5 rounded-2xl transition-all shadow-md shadow-slate-900/10 active:scale-95 flex items-center gap-2.5 text-base"
                                            >
                                                {savingPassword ? <RefreshCw className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
                                                <span>Update Password & Terminate Other Sessions</span>
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {/* ACTIVE SESSIONS TAB */}
                            {activeTab === 'sessions' && (
                                <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-6">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-md">
                                                <Laptop size={22} />
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-[1000] text-slate-900">Active Sessions & Logged-In Devices</h2>
                                                <p className="text-sm font-semibold text-slate-500 mt-0.5">Real-time device tracking, location, and remote session termination</p>
                                            </div>
                                        </div>

                                        {sessions.filter(s => !s.is_current_session).length > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleRevokeAllOther}
                                                className="px-5 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold rounded-2xl transition-all flex items-center gap-2 text-sm self-start sm:self-auto"
                                            >
                                                <ShieldAlert size={16} />
                                                <span>Logout All Other Devices</span>
                                            </button>
                                        )}
                                    </div>

                                    {loadingSessions ? (
                                        <div className="py-12 text-center">
                                            <RefreshCw className="animate-spin w-8 h-8 text-orange-500 mx-auto mb-2" />
                                            <p className="text-sm font-bold text-slate-600">Loading active sessions...</p>
                                        </div>
                                    ) : sessions.length === 0 ? (
                                        <div className="p-10 bg-slate-50 border border-slate-200 rounded-2xl text-center">
                                            <Laptop className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                                            <p className="text-base font-bold text-slate-800">No Active Sessions Recorded</p>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-400 mt-1">Logged-in devices will appear here in real-time.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {sessions.map((session) => {
                                                const isCurrent = session.is_current_session;
                                                const isMobileDevice = session.device_type === 'Mobile';
                                                
                                                return (
                                                    <div 
                                                        key={session.id}
                                                        className={`p-6 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                                                            isCurrent 
                                                                ? 'bg-emerald-50/50 border-emerald-200 shadow-xs' 
                                                                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                                                        }`}
                                                    >
                                                        <div className="flex items-start gap-4">
                                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                                                                isCurrent ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'
                                                            }`}>
                                                                {isMobileDevice ? <Smartphone size={22} /> : <Laptop size={22} />}
                                                            </div>

                                                            <div className="space-y-1">
                                                                <div className="flex items-center gap-3 flex-wrap">
                                                                    <h3 className="font-extrabold text-slate-900 text-base">
                                                                        {session.browser || 'Browser'} on {session.os || 'OS'} ({session.device_type || 'Desktop'})
                                                                    </h3>

                                                                    {isCurrent ? (
                                                                        <span className="bg-emerald-600 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider">
                                                                            Current Device
                                                                        </span>
                                                                    ) : (
                                                                        <span className="bg-slate-200 text-slate-700 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md">
                                                                            Active Session
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <div className="flex items-center gap-4 text-xs font-semibold text-slate-500 flex-wrap pt-1">
                                                                    <span className="flex items-center gap-1.5 text-slate-700 font-bold">
                                                                        <Globe size={14} className="text-slate-400" />
                                                                        {session.location || 'India'}
                                                                    </span>

                                                                    <span className="text-slate-400">
                                                                        IP: <code className="bg-slate-200/60 px-1.5 py-0.5 rounded font-mono text-[11px] text-slate-800">{session.ip_address || '127.0.0.1'}</code>
                                                                    </span>

                                                                    <span className="flex items-center gap-1 text-slate-400">
                                                                        <Clock size={14} />
                                                                        {session.last_active_at ? new Date(session.last_active_at).toLocaleString() : 'Recently'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="self-end sm:self-center shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRevokeSession(session.id, isCurrent)}
                                                                disabled={revokingId === session.id}
                                                                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                                                                    isCurrent
                                                                        ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                                                        : 'bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 shadow-xs'
                                                                }`}
                                                            >
                                                                {revokingId === session.id ? (
                                                                    <RefreshCw className="animate-spin" size={14} />
                                                                ) : (
                                                                    <LogOut size={14} />
                                                                )}
                                                                <span>{isCurrent ? 'Logout Current' : 'Logout Device'}</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* HOSTELS TAB WITH LOGO DISPLAY & ADDRESS DETAILS */}
                            {activeTab === 'hostels' && (
                                <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-6">
                                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-md">
                                                <Building size={22} />
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-[1000] text-slate-900">Assigned Properties</h2>
                                                <p className="text-sm font-semibold text-slate-500 mt-0.5">Hostel properties, logos, and addresses managed by your account</p>
                                            </div>
                                        </div>
                                        <span className="bg-slate-900 text-white text-sm font-extrabold px-4 py-1.5 rounded-xl">
                                            {detailedHostels?.length || 0} Total
                                        </span>
                                    </div>

                                    {detailedHostels && detailedHostels.length > 0 ? (
                                        <div className="space-y-4">
                                            {detailedHostels.map((h, i) => (
                                                <div 
                                                    key={h.id || i}
                                                    className="p-5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between hover:border-slate-300 transition-all shadow-xs gap-4"
                                                >
                                                    <div className="flex items-center gap-4">
                                                        {/* HOSTEL LOGO DISPLAY */}
                                                        <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                                                            {h.logo_url ? (
                                                                <img 
                                                                    src={h.logo_url} 
                                                                    alt={h.name || 'Hostel Logo'} 
                                                                    className="w-full h-full object-contain p-1"
                                                                />
                                                            ) : (
                                                                <Building className="w-6 h-6 text-slate-400" />
                                                            )}
                                                        </div>

                                                        <div>
                                                            <h3 className="font-extrabold text-slate-900 text-base">
                                                                {h.name || h.hostel_name || 'Hostel Property'}
                                                            </h3>
                                                            <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-0.5 flex items-center gap-1.5">
                                                                <MapPin size={14} className="text-slate-400 shrink-0" />
                                                                <span>{h.address || h.location || 'Address not provided'}</span>
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <span className="bg-emerald-100 text-emerald-800 text-xs font-black uppercase px-3 py-1.5 rounded-lg shrink-0">
                                                        Active
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-10 bg-slate-50 border border-slate-200 rounded-2xl text-center">
                                            <Building className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                                            <p className="text-base font-bold text-slate-800">No Hostels Assigned</p>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-400 mt-1">Properties assigned to your account will appear here.</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* SUBSCRIPTION TAB */}
                            {activeTab === 'subscription' && (
                                <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-6">
                                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-md">
                                                <Sparkles size={22} />
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-[1000] text-slate-900">Plan & Subscription</h2>
                                                <p className="text-sm font-semibold text-slate-500 mt-0.5">Your current plan, usage limits, and upgrade options</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => refreshSubscription({ force: true })}
                                            className="p-2.5 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-xl border border-slate-200 bg-white transition-colors"
                                            title="Refresh plan & usage"
                                        >
                                            <RefreshCw size={16} className={subscriptionLoading ? 'animate-spin' : ''} />
                                        </button>
                                    </div>

                                    {subscriptionLoading && !subscriptionData ? (
                                        <div className="p-10 bg-slate-50 border border-slate-200 rounded-2xl text-center">
                                            <RefreshCw className="w-10 h-10 text-slate-300 mx-auto mb-3 animate-spin" />
                                            <p className="text-base font-bold text-slate-600">Loading your subscription...</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-6">
                                            {subscriptionData?.is_master || subscriptionData?.unlimited ? (
                                                /* MASTER ADMIN */
                                                <div className="p-6 bg-gradient-to-br from-slate-900 to-slate-700 rounded-2xl text-white">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <Crown size={22} className="text-amber-400" />
                                                        <h3 className="text-2xl font-[1000]">Master Admin Access</h3>
                                                    </div>
                                                    <p className="text-sm text-slate-300 font-semibold leading-relaxed">
                                                        You have full access to every feature with unlimited capacity. No subscription or renewal required.
                                                    </p>
                                                </div>
                                            ) : (
                                                <>
                                                    {/* PLAN CARD */}
                                                    <div className={`p-6 rounded-2xl border ${
                                                        subscriptionData?.plan?.code === 'vistaar'
                                                            ? 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200'
                                                            : 'bg-slate-50 border-slate-200'
                                                    }`}>
                                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                            <div className="flex items-center gap-4">
                                                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                                                                    subscriptionData?.plan?.code === 'vistaar'
                                                                        ? 'bg-orange-500 text-white'
                                                                        : 'bg-slate-900 text-white'
                                                                }`}>
                                                                    <Sparkles size={24} />
                                                                </div>
                                                                <div>
                                                                    <div className="flex items-center gap-2.5 flex-wrap">
                                                                        <h3 className="text-2xl font-[1000] text-slate-900 tracking-tight">
                                                                            {subscriptionData?.plan?.name || 'Uday'} Plan
                                                                        </h3>
                                                                        {subscriptionData?.plan?.code === 'vistaar' ? (
                                                                            <span className="bg-orange-500 text-white text-[11px] font-black uppercase px-2.5 py-1 rounded-lg">
                                                                                Active
                                                                            </span>
                                                                        ) : (
                                                                            <span className="bg-slate-200 text-slate-600 text-[11px] font-black uppercase px-2.5 py-1 rounded-lg">
                                                                                Free
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-sm font-semibold text-slate-500 mt-1">
                                                                        {subscriptionData?.plan?.code === 'vistaar'
                                                                            ? `₹${(subscriptionData?.plan?.price_inr ?? 2499).toLocaleString('en-IN')} / ${subscriptionData?.plan?.billing_period_days ?? 30} days`
                                                                            : 'Free to start - upgrade anytime to unlock everything'}
                                                                    </p>
                                                                    {subscriptionData?.plan?.code === 'vistaar' && subscriptionData?.plan?.expires_at && (
                                                                        <p className="text-[11px] font-bold text-orange-600 mt-0.5 flex items-center gap-1">
                                                                            <Calendar size={12} />
                                                                            Renews on {new Date(`${subscriptionData.plan.expires_at}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {subscriptionData?.plan?.code !== 'vistaar' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => requestUpgrade('vistaar', {
                                                                        title: 'Upgrade to Vistaar',
                                                                        message: 'Unlock unlimited hostels, digital rent agreements, warden app access, and much more with the Vistaar plan.'
                                                                    })}
                                                                    className="px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl shadow-lg shadow-orange-600/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-sm cursor-pointer"
                                                                >
                                                                    Upgrade to Vistaar <ArrowRight size={16} />
                                                                </button>
                                                            )}
                                                            {subscriptionData?.plan?.code === 'vistaar' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => requestUpgrade('vistaar', {
                                                                        title: 'Vistaar Plan',
                                                                        message: 'You are on the Vistaar plan with all features unlocked. Renewal & payment management will appear here soon.'
                                                                    })}
                                                                    className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl border border-slate-200 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                                                                >
                                                                    <Check size={16} className="text-emerald-600" /> Current Plan
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* USAGE BARS */}
                                                    {(() => {
                                                        const limits = subscriptionData?.plan?.limits || {};
                                                        const usage = subscriptionData?.usage || {};
                                                        const rows = [
                                                            { key: 'hostels', label: 'Hostels', used: Number(usage.hostels ?? 0), max: Number(limits.max_hostels ?? 0) },
                                                            { key: 'announcements', label: 'Announcements', used: Number(usage.announcements ?? 0), max: Number(limits.max_announcements ?? 0) },
                                                            { key: 'staff', label: 'Staff', used: Number(usage.staff ?? 0), max: Number(limits.max_staff ?? 0) },
                                                        ].filter((r) => r.max > 0 || r.used > 0);
                                                        return (
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                                {rows.map((r) => {
                                                                    const pct = r.max > 0 ? Math.min(100, Math.round((r.used / r.max) * 100)) : 0;
                                                                    const nearLimit = r.max > 0 && r.used >= r.max;
                                                                    return (
                                                                        <div key={r.key} className="p-5 bg-slate-50 border border-slate-200 rounded-2xl">
                                                                            <div className="flex items-center justify-between mb-2.5">
                                                                                <span className="text-sm font-bold text-slate-700">{r.label}</span>
                                                                                <span className={`text-xs font-black ${nearLimit ? 'text-red-600' : 'text-slate-500'}`}>
                                                                                    {r.used} / {r.max}
                                                                                </span>
                                                                            </div>
                                                                            <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                                                                                <div
                                                                                    className={`h-full rounded-full transition-all ${
                                                                                        nearLimit ? 'bg-red-500' : pct >= 75 ? 'bg-amber-500' : 'bg-orange-500'
                                                                                    }`}
                                                                                    style={{ width: `${pct}%` }}
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        );
                                                    })()}

                                                    {/* STUDENTS NOTE */}
                                                    <div className="p-4 bg-orange-50/60 border border-orange-100 rounded-2xl flex items-start gap-3">
                                                        <Users size={18} className="text-orange-600 shrink-0 mt-0.5" />
                                                        <p className="text-xs sm:text-sm font-semibold text-slate-600 leading-relaxed">
                                                            Students are capped at{' '}
                                                            <strong>{subscriptionData?.plan?.limits?.max_students_per_hostel ?? 5} beds per hostel</strong>
                                                            {' '}on your current plan. Vistaar raises this to <strong>60 per hostel</strong>.
                                                        </p>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                        </div>

                        {/* Right Sidebar (1 Col): Account Summary Only */}
                        <div className="space-y-8">
                            <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-6">
                                <h2 className="text-sm font-[1000] text-slate-900 uppercase tracking-widest pb-4 border-b border-slate-100">
                                    Account Summary
                                </h2>

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-bold text-slate-400 uppercase tracking-wider">Role</span>
                                        <span className="font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg">Administrator</span>
                                    </div>

                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-bold text-slate-400 uppercase tracking-wider">Admin Code</span>
                                        <span className="font-bold text-slate-900 font-mono bg-slate-100 px-3 py-1.5 rounded-lg">
                                            {adminData?.admin_code || 'A1A'}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-bold text-slate-400 uppercase tracking-wider">Status</span>
                                        <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg flex items-center gap-1.5">
                                            <CheckCircle2 size={14} /> Verified
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-bold text-slate-400 uppercase tracking-wider">Active Devices</span>
                                        <span className="font-bold text-orange-600 bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-lg">
                                            {sessions.length || 1} Device(s)
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-bold text-slate-400 uppercase tracking-wider">Hostels</span>
                                        <span className="font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg">
                                            {detailedHostels?.length || 0}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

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

