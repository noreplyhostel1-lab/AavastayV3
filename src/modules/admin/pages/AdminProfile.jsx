import React, { useState, useEffect, useRef, useCallback } from 'react';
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
    Camera, Upload, Edit3, X, Laptop, Smartphone, Tablet, Globe, LogOut, Trash2, ShieldAlert, Crown, Receipt, Wrench, IndianRupee, ChevronDown, ChevronUp
} from 'lucide-react';
import { recordCurrentAdminSession } from '../utils/sessionTracker';
import SubscriptionInvoiceModal from '@/components/SubscriptionInvoiceModal';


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

    // Edit Mode State for Personal Information section
    const [isEditing, setIsEditing] = useState(false);
    const [invoiceModal, setInvoiceModal] = useState({ isOpen: false, orderId: null, manualData: null });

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

    // Subscription Tab State
    const [activeSubTab, setActiveSubTab] = useState('overview'); // 'overview' | 'pricing'
    const [subSettings, setSubSettings] = useState(null);
    const [subLoading, setSubLoading] = useState(false);
    // Per-hostel plan selection: { [hostelId]: { included: boolean, months: 1|3|6|12 } }
    // The admin picks WHICH properties to cover and a duration per property
    // (e.g. 12 months for hostel A + 3 months for hostel B).
    const [hostelPlans, setHostelPlans] = useState({});

    const PLAN_OPTIONS = [
        { months: 1, label: '1 Month' },
        { months: 3, label: '3 Months' },
        { months: 6, label: '6 Months' },
        { months: 12, label: '12 Months' }
    ];

    // Server-accurate money helpers: all amounts are NUMERIC(12,2) rounded to 2 decimals
    const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
    const fmtINR = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Plan catalog (master-controlled durations), live per-property subscription state
    // and the in-flight order created via the secure purchase RPC.
    const [plans, setPlans] = useState([]);
    const [subDetails, setSubDetails] = useState(null);
    const [pendingOrder, setPendingOrder] = useState(null);
    const [ordering, setOrdering] = useState(false);
    const [paying, setPaying] = useState(false);
    // Expanded per-hostel row in the overview tab (purchase history)
    const [expandedHostel, setExpandedHostel] = useState(null);

    // Overview stats (My Subscription informational cards)
    const subHostels = (subDetails && subDetails.hostels) || [];
    const totalProperties = detailedHostels?.length || subHostels.length || 0;
    const activeCoverage = subHostels.filter(h => h.subscription && h.subscription.status === 'active' && new Date(h.subscription.end_date) > new Date()).length;
    const expiringSoon = subHostels.filter(h => {
        if (!h.subscription || h.subscription.status !== 'active') return false;
        const days = Math.ceil((new Date(h.subscription.end_date) - new Date()) / 86400000);
        return days > 0 && days <= 30;
    }).length;
    const totalPurchases = subHostels.reduce((sum, h) => sum + (h.history || []).filter(e => e.order_status === 'completed').length, 0);
    const totalSpent = subHostels.reduce((sum, h) => sum + (h.history || []).reduce((s, e) => s + (e.order_status === 'completed' ? Number(e.net_amount) || 0 : 0), 0), 0);

    // Razorpay checkout script loader (cached)
    const loadRazorpay = useCallback(() => {
        return new Promise((resolve) => {
            if (window.Razorpay) return resolve(true);
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    }, []);

    // Initialize plans when hostels load (default: all included, 12-month plan)
    useEffect(() => {
        if (detailedHostels && detailedHostels.length > 0) {
            setHostelPlans(prev => {
                const next = { ...prev };
                detailedHostels.forEach(h => {
                    if (!next[h.id]) next[h.id] = { included: true, months: 12 };
                });
                return next;
            });
        }
    }, [detailedHostels]);

    const toggleHostelIncluded = (hostelId) => {
        setHostelPlans(prev => ({
            ...prev,
            [hostelId]: {
                ...(prev[hostelId] || { included: true, months: 12 }),
                included: !(prev[hostelId]?.included ?? true)
            }
        }));
    };

    const setHostelPlanMonths = (hostelId, months) => {
        setHostelPlans(prev => ({
            ...prev,
            [hostelId]: { ...(prev[hostelId] || { included: true, months: 12 }), months }
        }));
    };

    // Create a PENDING order - prices are computed and validated SERVER-SIDE by the
    // RPC (plan must be active, hostels must belong to this admin). Nothing activates
    // until the admin confirms the order (payment step).
    const handlePayAndRenew = async () => {
        const included = (detailedHostels || []).filter(h => (hostelPlans[h.id]?.included ?? true));
        if (included.length === 0) return;

        const missingPlan = included.find(h => {
            const months = hostelPlans[h.id]?.months ?? 12;
            return !(plans || []).some(p => p.months === months && p.is_active);
        });
        if (missingPlan) {
            setToast({ isOpen: true, message: `No active plan available for "${missingPlan.name || missingPlan.hostel_name}".`, type: 'error' });
            return;
        }

        const items = included.map(h => {
            const months = hostelPlans[h.id]?.months ?? 12;
            const plan = plans.find(p => p.months === months && p.is_active);
            return { hostel_id: h.id, plan_id: plan.id };
        });

        setOrdering(true);
        try {
            const { data, error } = await supabase.rpc('rpc_admin_create_subscription_order', { p_items: items });
            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error);
            setPendingOrder(data);
            setToast({ isOpen: true, message: `Order created - ${fmtINR(data.grand_total)} payable. Confirm payment to activate.`, type: 'success' });
        } catch (err) {
            console.error('Order creation failed:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to create order. Please try again.', type: 'error' });
        } finally {
            setOrdering(false);
        }
    };

    // Real payment flow: create a Razorpay order via the edge function (amount comes
    // from the DB server-side), open the Razorpay checkout, then verify + activate
    // via the capture edge function. The single Aavastay super-admin gateway key is
    // used for every admin - it lives in Supabase secrets, never in the browser.
    const handlePayNow = async () => {
        if (!pendingOrder) return;
        setPaying(true);
        try {
            const [loaded, { data: { session } }] = await Promise.all([
                loadRazorpay(),
                supabase.auth.getSession()
            ]);
            if (!loaded) throw new Error('Payment gateway failed to load. Check your internet connection.');
            if (!session) throw new Error('Authentication session missing.');

            // Create Razorpay order (server reads grand_total from the DB)
            const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-subscription-payment`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ orderId: pendingOrder.order_id })
            });
            const orderData = await res.json();
            if (!res.ok) throw new Error(orderData.error || 'Failed to create payment order.');

            const options = {
                key: orderData.keyId,
                amount: orderData.amount,
                currency: orderData.currency,
                name: 'Aavastay',
                description: 'Subscription Payment',
                order_id: orderData.orderId,
                prefill: { name: userName || '' },
                theme: { color: '#ea580c' },
                handler: async (response) => {
                    try {
                        const captureRes = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/capture-subscription-payment`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${session.access_token}`
                            },
                            body: JSON.stringify({
                                orderId: pendingOrder.order_id,
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature
                            })
                        });
                        const captureData = await captureRes.json();
                        if (!captureRes.ok) throw new Error(captureData.error);

                        setPendingOrder(null);
                        setPaying(false);
                        setToast({ isOpen: true, message: 'Payment successful - your subscription is now active!', type: 'success' });
                        fetchSubDetails();
                    } catch (captureErr) {
                        console.error('Capture failed:', captureErr);
                        setPaying(false);
                        setToast({ isOpen: true, message: `Payment received but confirmation failed: ${captureErr.message}`, type: 'error' });
                    }
                },
                modal: {
                    ondismiss: () => setPaying(false)
                }
            };

            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', async (response) => {
                setPaying(false);
                setToast({ isOpen: true, message: `Payment failed: ${response.error?.description || 'Please try again.'}`, type: 'error' });
                // Record the failed attempt - it shows in the purchase history
                try {
                    await supabase.rpc('rpc_admin_mark_subscription_order_failed', {
                        p_order_id: pendingOrder.order_id
                    });
                } catch (err) {
                    console.error('Failed to mark order as failed:', err);
                }
                setPendingOrder(null);
                fetchSubDetails();
            });
            rzp.open();
        } catch (err) {
            console.error('Payment flow error:', err);
            setPaying(false);
            setToast({ isOpen: true, message: err.message || 'An unexpected error occurred.', type: 'error' });
        }
    };

    const handleCancelOrder = async () => {
        if (!pendingOrder) return;
        try {
            const { data, error } = await supabase.rpc('rpc_admin_cancel_subscription_order', {
                p_order_id: pendingOrder.order_id
            });
            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error);
            setToast({ isOpen: true, message: 'Order cancelled.', type: 'success' });
            setPendingOrder(null);
        } catch (err) {
            console.error('Order cancellation failed:', err);
            setToast({ isOpen: true, message: err.message || 'Failed to cancel the order.', type: 'error' });
        }
    };

    // Maintenance Mode State (global switch controlled by master admin)
    const [maintenanceMode, setMaintenanceMode] = useState(false);
    const [maintenanceLoading, setMaintenanceLoading] = useState(false);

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

    // Fetch subscription settings and listen for live updates
    useEffect(() => {
        let settingsChannel, plansChannel, subChangesChannel;
        if (activeTab === 'subscription') {
            fetchSubSettings();
            fetchPlans();
            fetchSubDetails();
            
            // Listen for new pricing/discount/GST changes pushed by master admin
            settingsChannel = supabase
                .channel(`admin_sub_settings_${Date.now()}`)
                .on(
                    'postgres_changes',
                    { event: 'INSERT', schema: 'public', table: 'master_subscription_settings' },
                    (payload) => {
                        if (payload.new) {
                            setSubSettings(payload.new);
                        }
                    }
                )
                .subscribe();

            // Realtime: master admin's plan catalog changes reflect instantly
            plansChannel = supabase
                .channel(`admin_plans_${Date.now()}`)
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'subscription_plans' },
                    () => fetchPlans()
                )
                .subscribe();

            // Realtime: per-hostel coverage refreshes instantly when the master
            // admin grants/revokes manual access or confirms a paid plan -
            // no manual page refresh required. Filtered to own hostels only.
            const hostelIds = (contextHostels || []).map(h => h.id).filter(Boolean);
            if (hostelIds.length > 0) {
                subChangesChannel = supabase
                    .channel(`admin_sub_changes_${Date.now()}`)
                    .on(
                        'postgres_changes',
                        { event: '*', schema: 'public', table: 'admin_subscriptions', filter: `hostel_id=in.(${hostelIds.join(',')})` },
                        () => fetchSubDetails()
                    )
                    .subscribe();
            }
        }
        
        return () => {
            if (settingsChannel) supabase.removeChannel(settingsChannel);
            if (plansChannel) supabase.removeChannel(plansChannel);
            if (subChangesChannel) supabase.removeChannel(subChangesChannel);
        };
    }, [activeTab]);

    // Fetch maintenance mode status and listen for instant realtime updates
    // (backend-validated via RPC - the value always comes from the DB).
    useEffect(() => {
        let channel;
        if (activeTab === 'subscription') {
            setMaintenanceLoading(true);
            supabase.rpc('rpc_get_maintenance_mode')
                .then(({ data, error }) => {
                    if (!error && data) setMaintenanceMode(data.enabled === true);
                })
                .catch(() => {})
                .finally(() => setMaintenanceLoading(false));

            channel = supabase
                .channel(`admin_maintenance_${Date.now()}`)
                .on(
                    'postgres_changes',
                    { event: 'UPDATE', schema: 'public', table: 'system_settings', filter: 'key=eq.maintenance_mode' },
                    (payload) => {
                        if (payload.new) setMaintenanceMode(payload.new.value?.enabled === true);
                    }
                )
                .subscribe();
        }
        return () => {
            if (channel) supabase.removeChannel(channel);
        };
    }, [activeTab]);

    // Refresh per-property coverage whenever the admin opens the overview tab
    useEffect(() => {
        if (activeSubTab === 'overview') fetchSubDetails();
    }, [activeSubTab]);

    const fetchSubSettings = async () => {
        setSubLoading(true);
        try {
            const { data, error } = await supabase
                .from('master_subscription_settings')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(1)
                .single();
            if (!error && data) {
                setSubSettings(data);
            }
        } catch(err) {
            console.error('Error fetching subscription settings:', err);
        } finally {
            setSubLoading(false);
        }
    };

    // Plan catalog (durations the master admin has enabled for purchase)
    const fetchPlans = async () => {
        const { data, error } = await supabase
            .from('subscription_plans')
            .select('id, name, months, is_active, tier')
            .order('sort_order', { ascending: true })
            .order('months', { ascending: true });
        if (!error && data) setPlans(data);
    };

    // Per-property subscription state (own hostels only - RLS + RPC enforced)
    const fetchSubDetails = async () => {
        const { data, error } = await supabase.rpc('rpc_admin_get_subscription_details');
        if (!error && data && data.ok) setSubDetails(data);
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
                                <Crown size={18} /> Subscription
                            </button>
                        </div>
                    </div>

                    {/* Layout Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* Main Content Area (2 Cols or 3 Cols if no sidebar) */}
                        <div className={`space-y-8 ${activeTab === 'subscription' ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
                            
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
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
                                            <Crown size={24} />
                                        </div>
                                        <div>
                                            <h2 className="text-xl font-black text-slate-800 tracking-tight">Subscription Plan</h2>
                                            <p className="text-sm font-semibold text-slate-500">Manage your current billing and subscription details.</p>
                                        </div>
                                    </div>
                                    
                                    {/* Sub Navigation */}
                                    <div className="inline-flex items-center space-x-1 bg-slate-100 p-1.5 rounded-xl mb-6 border border-slate-200 shadow-sm">
                                        <button 
                                            onClick={() => setActiveSubTab('overview')}
                                            className={`px-6 py-2.5 text-sm font-bold rounded-lg transition-all flex items-center gap-2 ${activeSubTab === 'overview' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'}`}
                                        >
                                            My Subscription
                                        </button>
                                        <button 
                                            onClick={() => setActiveSubTab('pricing')}
                                            className={`px-6 py-2.5 text-sm font-bold rounded-lg transition-all flex items-center gap-2 ${activeSubTab === 'pricing' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'}`}
                                        >
                                            Pricing & Renewal
                                        </button>
                                    </div>

                                    <div className="relative">
                                        {activeSubTab === 'overview' && (
                                            <div className="space-y-6">
                                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                                                        <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-3">
                                                            <Building size={20} />
                                                        </div>
                                                        <p className="text-2xl font-black text-slate-900">{totalProperties}</p>
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-0.5">Total Properties</p>
                                                    </div>
                                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                                                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
                                                            <ShieldCheck size={20} />
                                                        </div>
                                                        <p className="text-2xl font-black text-slate-900">{activeCoverage} <span className="text-sm font-bold text-slate-400">/ {totalProperties}</span></p>
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-0.5">Active Coverage</p>
                                                    </div>
                                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                                                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center mb-3">
                                                            <Clock size={20} />
                                                        </div>
                                                        <p className="text-2xl font-black text-slate-900">{expiringSoon}</p>
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-0.5">Expiring in 30 Days</p>
                                                    </div>
                                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                                                        <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center mb-3">
                                                            <IndianRupee size={20} />
                                                        </div>
                                                        <p className="text-2xl font-black text-slate-900">{fmtINR(totalSpent)}</p>
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-0.5">Total Spent · {totalPurchases} {totalPurchases === 1 ? 'Purchase' : 'Purchases'}</p>
                                                    </div>
                                                </div>

                                                <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                                                    <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                                                            <Building size={20} />
                                                        </div>
                                                        <div>
                                                            <h3 className="font-bold text-slate-800">Per-Property Coverage</h3>
                                                            <p className="text-xs font-semibold text-slate-500">Live status for every property you manage</p>
                                                        </div>
                                                    </div>
                                                    <div className="p-5 space-y-4">
                                                        {subDetails && subDetails.hostels && subDetails.hostels.length > 0 ? (
                                                            subDetails.hostels.map((h) => {
                                                                const sub = h.subscription;
                                                                const now = new Date();
                                                                const datePassed = sub && sub.end_date && new Date(sub.end_date) < now;

                                                                // A manual grant is only "live" while the coverage is ACTIVE - once it
                                                                // is revoked (status -> expired) or its end date passes, it is just
                                                                // expired coverage: the violet Manual Access badge disappears AND the
                                                                // synthetic "Free Tier" history entry is no longer injected.
                                                                // (source is computed server-side: last_order_id IS NULL => manual)
                                                                const isManualGrant = sub && sub.status === 'active' && !datePassed && (
                                                                    sub.source === 'manual' ||
                                                                    sub.plan_name === 'Manual Grant'
                                                                );

                                                                // A manual plan whose coverage has ENDED (revoked by the master OR lapsed
                                                                // by date) STILL shows in the history as an Expired entry - the admin can
                                                                // always see the manual plan existed. granted_status comes from the fresh
                                                                // RPC; the source/plan-name fallback covers older server state so the
                                                                // entry appears even before the new SQL is deployed.
                                                                const isRevokedGrant = sub && (
                                                                    sub.granted_status === 'revoked' ||
                                                                    ((sub.source === 'manual' || sub.plan_name === 'Manual Grant') && (sub.status !== 'active' || datePassed))
                                                                );

                                                                let badge;
                                                                if (!sub) {
                                                                    badge = { cls: 'bg-slate-100 text-slate-600', text: 'No Active Plan' };
                                                                } else if (sub.status !== 'active' || datePassed) {
                                                                    badge = { cls: 'bg-red-100 text-red-700', text: 'Expired' };
                                                                } else {
                                                                    const days = Math.ceil((new Date(sub.end_date) - now) / 86400000);
                                                                    badge = days <= 30
                                                                        ? { cls: 'bg-amber-100 text-amber-700', text: `Expiring in ${days} day${days === 1 ? '' : 's'}` }
                                                                        : { cls: 'bg-emerald-100 text-emerald-700', text: 'Active' };
                                                                }
                                                                const isExpanded = expandedHostel === h.hostel_id;
                                                                const history = (h.history || []).filter(e => e.order_status === 'completed' || e.order_status === 'failed');

                                                                if (isManualGrant) {
                                                                    const m = sub.months || 1;
                                                                    const b = Number(subSettings?.base_price_monthly || 999);
                                                                    const dPercent = Number(subSettings?.yearly_discount_percentage || 10);
                                                                    const gPercent = Number(subSettings?.gst_rate || 18);
                                                                    const grs = b * m;
                                                                    const dsc = m >= 12 ? (grs * dPercent) / 100 : 0;
                                                                    const nt = grs - dsc;
                                                                    const gstAmt = (nt * gPercent) / 100;
                                                                    
                                                                    history.unshift({
                                                                        is_manual: true,
                                                                        order_id: 'manual-' + h.hostel_id,
                                                                        invoice_number: sub.granted_invoice_number,
                                                                        order_status: 'completed',
                                                                        plan_name: sub.plan_name || 'Manual Grant',
                                                                        months: m,
                                                                        net_amount: nt,
                                                                        grand_total: nt + gstAmt,
                                                                        created_at: sub.granted_at || sub.start_date,
                                                                        activated_start: sub.start_date,
                                                                        activated_end: sub.end_date,
                                                                        granted_by_name: sub.granted_by_name || 'Master Admin'
                                                                    });
                                                                }

                                                                // Manual grant bought OVER by a paid plan: the current subscription row
                                                                // is now the paid plan, but the manual grant must STILL show in the
                                                                // history - with its own ORIGINAL window (granted_start -> granted_end)
                                                                // from the audit record, so the admin sees BOTH the manual access and
                                                                // the paid purchase they made during it.
                                                                // Defensive: a grant counts as "bought over" whenever the grant record
                                                                // is present and not revoked. granted_status may be null/undefined on
                                                                // older server state where only the window fields exist - as long as a
                                                                // grant window is present, the manual entry must be shown.
                                                                const grantBoughtOver = sub && !isManualGrant && sub.granted_status !== 'revoked' && (
                                                                    sub.granted_status === 'active' ||
                                                                    (sub.granted_status == null && (sub.granted_start || sub.granted_end || sub.granted_months))
                                                                );
                                                                if (grantBoughtOver) {
                                                                    const m = sub.granted_months || sub.months || 1;
                                                                    const b = Number(subSettings?.base_price_monthly || 999);
                                                                    const dPercent = Number(subSettings?.yearly_discount_percentage || 10);
                                                                    const gPercent = Number(subSettings?.gst_rate || 18);
                                                                    const grs = b * m;
                                                                    const dsc = m >= 12 ? (grs * dPercent) / 100 : 0;
                                                                    const nt = grs - dsc;
                                                                    const gstAmt = (nt * gPercent) / 100;

                                                                    history.unshift({
                                                                        is_manual: true,
                                                                        order_id: 'manual-' + h.hostel_id,
                                                                        invoice_number: sub.granted_invoice_number,
                                                                        order_status: 'completed',
                                                                        plan_name: 'Manual Grant',
                                                                        months: m,
                                                                        net_amount: nt,
                                                                        grand_total: nt + gstAmt,
                                                                        created_at: sub.granted_at || sub.granted_start,
                                                                        activated_start: sub.granted_start || sub.start_date,
                                                                        activated_end: sub.granted_end || sub.end_date,
                                                                        granted_by_name: sub.granted_by_name || 'Master Admin',
                                                                        included_in_current: true
                                                                    });
                                                                }

                                                                // Revoked/expired manual plans also surface in the history as a red
                                                                // entry - the admin sees the manual plan with an Expired badge
                                                                if (isRevokedGrant) {
                                                                    history.unshift({
                                                                        is_manual: true,
                                                                        is_revoked: true,
                                                                        order_id: 'manual-revoked-' + h.hostel_id,
                                                                        invoice_number: sub.granted_invoice_number,
                                                                        order_status: 'revoked',
                                                                        plan_name: sub.plan_name || 'Manual Grant',
                                                                        months: sub.granted_months || sub.months || 1,
                                                                        created_at: sub.granted_at || sub.start_date,
                                                                        activated_start: sub.granted_start || sub.start_date,
                                                                        activated_end: sub.granted_end || sub.end_date,
                                                                        granted_by_name: sub.granted_by_name || 'Master Admin',
                                                                        revoked_at: sub.revoked_at,
                                                                        revoked_by_name: sub.revoked_by_name
                                                                    });
                                                                }

                                                                return (
                                                                    <div key={h.hostel_id} className={`rounded-2xl border transition-all duration-300 overflow-hidden ${isExpanded ? 'border-indigo-200 bg-indigo-50/30' : 'border-slate-200'}`}>
                                                                        {/* Header - click to expand / collapse */}
                                                                        <button
                                                                            onClick={() => setExpandedHostel(isExpanded ? null : h.hostel_id)}
                                                                            className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                                                                        >
                                                                            <div className="flex items-center gap-3 min-w-0">
                                                                                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                                                                                    <Building size={18} className="text-slate-500" />
                                                                                </div>
                                                                                <div className="min-w-0">
                                                                                    <div className="font-extrabold text-slate-900 truncate">{h.name}</div>
                                                    {sub ? (
                                                        <div className="text-xs font-semibold text-slate-500 mt-0.5">
                                                            {sub.plan_name} · {new Date(sub.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} → {new Date(sub.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                            {isManualGrant && (
                                                                <span
                                                                    className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-black uppercase tracking-wide"
                                                                    title={sub.granted_reason ? `Reason: ${sub.granted_reason}` : 'Manual access granted by the platform'}
                                                                >
                                                                    Manual Access{sub.granted_by_name ? ` · ${sub.granted_by_name}` : ''}
                                                                </span>
                                                            )}

                                                        </div>
                                                    ) : (
                                                        <div className="text-xs font-semibold text-slate-400 mt-0.5">Not covered - visit Pricing & Renewal</div>
                                                    )}
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex items-center gap-2 shrink-0">
                                                                                <span className="text-[11px] font-black text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                                                                                    {history.length} {history.length === 1 ? 'Purchase' : 'Purchases'}
                                                                                </span>
                                                                                <span className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wide ${badge.cls}`}>{badge.text}</span>
                                                                                {isExpanded ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                                                                            </div>
                                                                        </button>

                                                                        {/* Expanded: full purchase history for this hostel */}
                                                                        {isExpanded && (
                                                                            <div className="px-4 pb-4">
                                                                                {history.length === 0 ? (
                                                                                    <div className="text-center py-6 bg-white border border-dashed border-slate-200 rounded-xl text-slate-500 font-medium text-sm">
                                                                                        No purchases yet for this property.
                                                                                    </div>
                                                                                ) : (
                                                                                    <div className="space-y-2">
                                                                                        {history.map((entry) => {
                                                                                            const isManual = entry.is_manual;
                                                                                            const isRevokedEntry = entry.is_revoked;
                                                                                            const statusBadge = isRevokedEntry
                                                                                                ? { cls: 'bg-red-100 text-red-700', text: 'Expired' }
                                                                                                : isManual
                                                                                                    ? { cls: 'bg-emerald-100 text-emerald-700', text: 'Free Tier' }
                                                                                                    : entry.order_status === 'completed'
                                                                                                        ? { cls: 'bg-emerald-100 text-emerald-700', text: 'Paid' }
                                                                                                        : { cls: 'bg-red-100 text-red-700', text: 'Failed' };
                                                                                            return (
                                                                                                <div key={entry.order_id} className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                                                                    <div className="min-w-0">
                                                                                                        <div className="flex items-center gap-2 flex-wrap">
                                                                                                            <span className="text-sm font-extrabold text-slate-800">{entry.plan_name}</span>
                                                                                                            {isManual && (
                                                                                                                <span className="text-[10px] font-black text-violet-700 bg-violet-100 px-2 py-0.5 rounded-lg">Testing Plan</span>
                                                                                                            )}
                                                                                                            <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{entry.months} {entry.months === 1 ? 'Month' : 'Months'}</span>
                                                                                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide ${statusBadge.cls}`}>{statusBadge.text}</span>
                                                                                                        </div>
                                                                                                        <div className="text-xs font-semibold text-slate-500 mt-1">
                                                                                                            {entry.activated_start && entry.activated_end ? (
                                                                                                                <>Active {new Date(entry.activated_start).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} → {new Date(entry.activated_end).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</>
                                                                                                            ) : (
                                                                                                                <>Placed {new Date(entry.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</>
                                                                                                            )}
                                                                                                            {isRevokedEntry ? (
                                                                                                                <> · Granted by {entry.granted_by_name || 'Master Admin'}{entry.revoked_at ? ` · Revoked on ${new Date(entry.revoked_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}${entry.revoked_by_name ? ` by ${entry.revoked_by_name}` : ''}` : ''}</>
                                                                                                            ) : isManual ? (
                                                                                                                <> · Granted by {entry.granted_by_name || 'Master Admin'}</>
                                                                                                            ) : entry.razorpay_payment_id ? (
                                                                                                                <> · Pay ID {entry.razorpay_payment_id.slice(0, 12)}</>
                                                                                                            ) : null}
                                                                                                        </div>
                                                                                                    </div>
                                                                                                    <div className="flex items-center gap-4 shrink-0">
                                                                                                        <div className="text-right">
                                                                                                            {isRevokedEntry ? (
                                                                                                                <div className="text-[10px] font-black uppercase tracking-wide text-red-500">Access withdrawn</div>
                                                                                                            ) : (
                                                                                                                <>
                                                                                                                    <div className="font-black text-slate-900">{fmtINR(entry.net_amount)}</div>
                                                                                                                    <div className="text-[10px] font-semibold text-slate-400">incl. GST {fmtINR(entry.grand_total)}</div>
                                                                                                                </>
                                                                                                            )}
                                                                                                        </div>
                                                                                                        <button 
                                                                                                            onClick={(e) => { e.stopPropagation(); setInvoiceModal({ isOpen: true, orderId: entry.order_id, manualData: isManual ? { ...entry, hostel_name: h.name } : null }); }}
                                                                                                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors shrink-0"
                                                                                                            title="View Invoice"
                                                                                                        >
                                                                                                            <Eye size={20} />
                                                                                                        </button>
                                                                                                    </div>
                                                                                                </div>
                                                                                            );
                                                                                        })}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })
                                                        ) : (
                                                            <div className="p-8 text-center text-slate-500 font-medium">
                                                                Loading your subscription status...
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                    {activeSubTab === 'pricing' && (
                                        <div className="space-y-6">
                                            {/* In-flight order awaiting payment confirmation */}
                                            {pendingOrder && (
                                                <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-6">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                        <div className="flex items-start gap-4">
                                                            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                                                                <Receipt size={22} />
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <h3 className="font-black text-slate-800">Order Pending</h3>
                                                                    <span className="text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Awaiting Payment</span>
                                                                </div>
                                                                <p className="text-sm font-semibold text-slate-600 mt-1">
                                                                    Order #{String(pendingOrder.order_id || '').slice(0, 8)} · {fmtINR(pendingOrder.grand_total)} (incl. GST). Confirm payment to activate your properties.
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-3 shrink-0">
                                                            <button
                                                                onClick={handleCancelOrder}
                                                                disabled={paying}
                                                                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-600 font-bold text-sm hover:bg-slate-100 transition-all disabled:opacity-50"
                                                            >
                                                                Cancel Order
                                                            </button>
                                                            <button
                                                                onClick={handlePayNow}
                                                                disabled={paying}
                                                                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 transition-all disabled:opacity-50"
                                                            >
                                                                {paying ? <RefreshCw className="animate-spin" size={16} /> : <IndianRupee size={16} />}
                                                                {paying ? 'Preparing Payment...' : `Pay ${fmtINR(pendingOrder.grand_total)}`}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {subLoading ? (
                                                <div className="p-16 flex items-center justify-center">
                                                    <RefreshCw className="animate-spin text-slate-300 w-8 h-8" />
                                                </div>
                                            ) : (
                                                (() => {
                                                    const base = Number(subSettings?.base_price_monthly || 999);
                                                    const discountPercent = Number(subSettings?.yearly_discount_percentage || 10);
                                                    const gstPercent = Number(subSettings?.gst_rate || 18);

                                                    // Durations admins can actually buy = active plans in the master-controlled catalog
                                                    const dbPlans = (plans || []).filter(p => p.is_active);
                                                    const planOptions = dbPlans.length > 0
                                                        ? dbPlans.map(p => ({ months: p.months, label: p.name, planId: p.id }))
                                                        : PLAN_OPTIONS;

                                                    const included = (detailedHostels || []).filter(h => (hostelPlans[h.id]?.included ?? true));
                                                    const rows = included.map(h => {
                                                        const months = hostelPlans[h.id]?.months ?? 12;
                                                        const gross = round2(base * months);
                                                        const disc = months >= 12 ? round2((gross * discountPercent) / 100) : 0;
                                                        return { hostel: h, months, gross, disc, net: round2(gross - disc) };
                                                    });
                                                    const subtotal = round2(rows.reduce((s, r) => s + r.net, 0));
                                                    const totalDiscount = round2(rows.reduce((s, r) => s + r.disc, 0));
                                                    const gstAmt = round2((subtotal * gstPercent) / 100);
                                                    const total = round2(subtotal + gstAmt);
                                                    const selectedCount = included.length;

                                                    return (
                                                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
                                                            {/* Left: Per-Property Plan Selection */}
                                                            <div className="lg:col-span-3 space-y-4">
                                                                <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                                                                    <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                                        <div className="flex items-center gap-3">
                                                                            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                                                                                <Building size={20} />
                                                                            </div>
                                                                            <div>
                                                                                <h3 className="font-bold text-slate-800">Choose Properties & Plans</h3>
                                                                                <p className="text-xs font-semibold text-slate-500">Select which properties to cover and set a duration for each</p>
                                                                            </div>
                                                                        </div>
                                                                        <span className="text-xs font-black bg-slate-900 text-white px-3 py-1.5 rounded-lg shrink-0">
                                                                            {selectedCount} / {detailedHostels?.length || 0} Selected
                                                                        </span>
                                                                    </div>

                                                                    {detailedHostels && detailedHostels.length > 0 ? (
                                                                        <div className="p-5 space-y-4">
                                                                            {detailedHostels.map((h) => {
                                                                                const plan = hostelPlans[h.id] || { included: true, months: 12 };
                                                                                return (
                                                                                    <div key={h.id} className={`rounded-2xl border-2 transition-all duration-300 p-4 ${plan.included ? 'border-indigo-200 bg-indigo-50/40' : 'border-slate-200 bg-white opacity-80'}`}>
                                                                                        <div className="flex items-center justify-between gap-4">
                                                                                            <div className="flex items-center gap-3 min-w-0">
                                                                                                <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                                                                                                    {h.logo_url ? (
                                                                                                        <img src={h.logo_url} alt={h.name || 'Hostel Logo'} className="w-full h-full object-contain p-0.5" />
                                                                                                    ) : (
                                                                                                        <Building className="w-5 h-5 text-slate-400" />
                                                                                                    )}
                                                                                                </div>
                                                                                                <div className="min-w-0">
                                                                                                    <div className="font-extrabold text-slate-900 truncate">{h.name || h.hostel_name || 'Hostel Property'}</div>
                                                                                                    <div className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                                                                                                        <MapPin size={12} className="text-slate-400 shrink-0" />
                                                                                                        <span className="truncate">{h.address || h.location || 'Address not provided'}</span>
                                                                                                    </div>
                                                                                                </div>
                                                                                            </div>

                                                                                            {/* Include toggle */}
                                                                                            <button
                                                                                                onClick={() => toggleHostelIncluded(h.id)}
                                                                                                title={plan.included ? 'Remove from this subscription' : 'Include in this subscription'}
                                                                                                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 shrink-0 cursor-pointer ${plan.included ? 'bg-indigo-500' : 'bg-slate-300'}`}
                                                                                            >
                                                                                                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ease-in-out shadow-sm ${plan.included ? 'translate-x-6' : 'translate-x-1'}`} />
                                                                                            </button>
                                                                                        </div>

                                                                                        {plan.included && (
                                                                                            <div className="mt-4 flex flex-wrap gap-2">
                                                                {planOptions.map((opt) => (
                                                                    <button
                                                                        key={opt.months}
                                                                        onClick={() => setHostelPlanMonths(h.id, opt.months)}
                                                                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                                                            plan.months === opt.months
                                                                                ? 'bg-slate-900 text-white shadow-md'
                                                                                : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600'
                                                                        }`}
                                                                    >
                                                                        {opt.label}
                                                                        {opt.months >= 12 && (
                                                                            <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${plan.months === opt.months ? 'bg-emerald-400 text-emerald-950' : 'bg-emerald-100 text-emerald-700'}`}>
                                                                                Save {discountPercent}%
                                                                            </span>
                                                                        )}
                                                                    </button>
                                                                ))}
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    ) : (
                                                                        <div className="p-10 text-center text-slate-500 font-medium">
                                                                            No properties assigned yet.
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Right: Billing Summary */}
                                                            <div className="lg:col-span-2">
                                                                <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm lg:sticky lg:top-6 space-y-4">
                                                                    <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                                                                        <Receipt className="text-slate-400" size={20} />
                                                                        Billing Summary
                                                                    </h3>

                                                                    {rows.length === 0 ? (
                                                                        <div className="py-8 text-center">
                                                                            <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                                                                                <Building size={22} />
                                                                            </div>
                                                                            <p className="text-sm font-semibold text-slate-500">Select at least one property to see your bill.</p>
                                                                        </div>
                                                                    ) : (
                                                                        <>
                                                                            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                                                                                {rows.map((r) => (
                                                                                    <div key={r.hostel.id} className="pb-3 border-b border-dashed border-slate-200 last:border-0 last:pb-0">
                                                                                        <div className="flex items-center justify-between gap-2">
                                                                                            <span className="text-sm font-bold text-slate-700 truncate">{r.hostel.name || r.hostel.hostel_name || 'Hostel'}</span>
                                                                                            <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg shrink-0">{r.months} {r.months === 1 ? 'Month' : 'Months'}</span>
                                                                                        </div>
                                                                                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mt-1">
                                                                                            <span>{fmtINR(r.gross)}</span>
                                                                                            {r.disc > 0 ? (
                                                                                                <span className="text-emerald-600 font-bold">Save {discountPercent}% · -{fmtINR(r.disc)}</span>
                                                                                            ) : (
                                                                                                <span>{fmtINR(r.net)}</span>
                                                                                            )}
                                                                                        </div>
                                                                                    </div>
                                                                                ))}
                                                                            </div>

                                                                            <div className="pt-3 space-y-2 border-t border-slate-100">
                                                                                {totalDiscount > 0 && (
                                                                                    <div className="flex items-center justify-between text-emerald-600">
                                                                                        <span className="font-bold text-sm">Total Discount ({discountPercent}%)</span>
                                                                                        <span className="font-bold">- {fmtINR(totalDiscount)}</span>
                                                                                    </div>
                                                                                )}
                                                                                <div className="flex items-center justify-between text-sm font-semibold">
                                                                                    <span className="text-slate-500">Subtotal</span>
                                                                                    <span className="font-bold text-slate-800">{fmtINR(subtotal)}</span>
                                                                                </div>
                                                                                <div className="flex items-center justify-between text-sm font-semibold">
                                                                                    <span className="text-slate-500">GST ({gstPercent}%)</span>
                                                                                    <span className="font-bold text-slate-800">+ {fmtINR(gstAmt)}</span>
                                                                                </div>
                                                                                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                                                                    <span className="text-lg font-black text-slate-900">Total Payable</span>
                                                                                    <span className="text-3xl font-black text-indigo-600 tracking-tight">{fmtINR(total)}</span>
                                                                                </div>
                                                                            </div>
                                                                        </>
                                                                    )}

                                                                    <div className="pt-2">
                                                                        <button
                                                                            onClick={handlePayAndRenew}
                                                                            disabled={rows.length === 0 || ordering}
                                                                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                                                        >
                                                                            {ordering ? (
                                                                                <>
                                                                                    <RefreshCw className="animate-spin" size={18} /> Creating Order...
                                                                                </>
                                                                            ) : rows.length === 0 ? 'Select Properties First' : `Pay & Renew (${selectedCount} ${selectedCount === 1 ? 'Property' : 'Properties'})`}
                                                                        </button>
                                                                        <p className="text-center text-xs font-semibold text-slate-400 mt-3 flex items-center justify-center gap-1">
                                                                            <ShieldCheck size={14} /> Prices re-computed & validated by the server - no tampering possible
                                                                        </p>
                                                                        <p className="text-center text-[11px] font-semibold text-slate-400 mt-2">
                                                                            Base price {fmtINR(base)} / property / month · {discountPercent}% yearly discount applies on 12+ month plans
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })()
                                            )}
                                        </div>
                                    )}

                                    {/* Maintenance Overlay - appears INSTANTLY (realtime) when the master admin enables maintenance mode */}
                                    {maintenanceMode && (
                                        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center bg-slate-50/95 backdrop-blur-sm rounded-3xl border-2 border-amber-200 min-h-[340px] p-8">
                                            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-4 shadow-sm">
                                                <Wrench size={30} />
                                            </div>
                                            <h3 className="text-xl font-black text-slate-800 tracking-tight">System Under Maintenance</h3>
                                            <p className="text-sm font-medium text-slate-500 mt-2 max-w-sm leading-relaxed">
                                                The platform is currently under maintenance. Subscription details are temporarily unavailable. Please try again later.
                                            </p>
                                        </div>
                                    )}
                                    </div>
                                </div>
                            )}

                        </div>

                        {/* Right Sidebar (1 Col): Account Summary Only */}
                        {activeTab !== 'subscription' && (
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
                        )}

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

            {/* Subscription Invoice Modal */}
            <SubscriptionInvoiceModal
                isOpen={invoiceModal.isOpen}
                onClose={() => setInvoiceModal({ isOpen: false, orderId: null, manualData: null })}
                orderId={invoiceModal.orderId}
                manualData={invoiceModal.manualData}
            />

        </div>
    );
}

