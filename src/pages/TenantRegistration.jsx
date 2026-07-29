import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Phone, Mail, Lock, CheckCircle, ArrowRight, Home, LayoutDashboard, Search, Settings, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import OtpModal from '../components/OtpModal';
import { supabase } from '@/services/supabase';

export default function TenantRegistration() {
    const navigate = useNavigate();

    const [step, setStep] = useState('form'); // 'form' | 'finalizing' | 'success'

    // Extracted Modal States
    const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
    const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
    const [aavaId, setAavaId] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        mobile: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [uiState, setUiState] = useState({
        isLoading: false,
        error: null,
        success: false
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'name' && !/^[a-zA-Z\s]*$/.test(value)) return;
        if (name === 'mobile' && !/^\d*$/.test(value)) return;
        if (name === 'mobile' && value.length > 10) return;

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleRegisterStart = async (e) => {
        e.preventDefault();

        const hasMinLength = formData.password.length >= 8;
        const hasNumber = /\d/.test(formData.password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(formData.password);

        if (formData.name.trim().length < 3) return setUiState(prev => ({ ...prev, error: 'Name must be at least 3 characters long.' }));
        if (formData.mobile.length !== 10) return setUiState(prev => ({ ...prev, error: 'Please enter a valid 10-digit mobile number.' }));
        if (!hasMinLength) return setUiState(prev => ({ ...prev, error: 'Password must be at least 8 characters long.' }));
        if (!hasNumber) return setUiState(prev => ({ ...prev, error: 'Password must contain at least one number.' }));
        if (!hasSpecialChar) return setUiState(prev => ({ ...prev, error: 'Password must contain at least one special character.' }));
        if (formData.password !== formData.confirmPassword) return setUiState(prev => ({ ...prev, error: 'Passwords do not match.' }));

        setUiState({ isLoading: true, error: null, success: false });

        try {
            // DUPLICACY PRE-CHECK
            // Prevents wasting OTP credits if the user already exists
            const { data: existData, error: existError } = await supabase.rpc('check_tenant_exists', {
                p_email: formData.email,
                p_mobile: formData.mobile
            });

            if (existError) throw new Error("Could not verify account availability. Please try again.");

            if (existData?.emailExists || existData?.mobileExists) {
                let msg = "An account with this ";
                if (existData.emailExists && existData.mobileExists) msg += "Email and Mobile Number";
                else if (existData.emailExists) msg += "Email Address";
                else msg += "Mobile Number";
                throw new Error(`${msg} already exists. Please Log In.`);
            }

            // If completely new, proceed to send OTP
            const { data, error } = await supabase.functions.invoke('send-sms-otp', {
                body: { mobile: formData.mobile }
            });
            if (error) throw new Error(error.message || 'Failed to send SMS OTP');
            if (data?.error) throw new Error(data.error);

            // Open Mobile verification Modal
            setUiState({ isLoading: false, error: null, success: false });
            setIsMobileModalOpen(true);
        } catch (err) {
            setUiState(prev => ({ ...prev, isLoading: false, error: err.message }));
        }
    };

    const verifyMobile = async (otpValue) => {
        setUiState({ isLoading: true, error: null, success: false });

        try {
            const { data, error } = await supabase.functions.invoke('verify-sms-otp', {
                body: { mobile: formData.mobile, otp: otpValue }
            });
            if (error) throw new Error(error.message);
            if (data?.error) throw new Error(data.error);

            // Send Email OTP behind the scenes
            const emailRes = await supabase.functions.invoke('send-email-otp', {
                body: { email: formData.email }
            });
            if (emailRes.error) throw new Error(emailRes.error.message);
            if (emailRes.data?.error) throw new Error(emailRes.data.error);

            // Switch modalities
            setIsMobileModalOpen(false);
            setUiState({ isLoading: false, error: null, success: false });

            // Short delay to avoid modal fighting
            setTimeout(() => setIsEmailModalOpen(true), 300);
        } catch (err) {
            setUiState(prev => ({ ...prev, isLoading: false, error: err.message }));
        }
    };

    const verifyEmailAndFinalize = async (otpValue) => {
        setUiState({ isLoading: true, error: null, success: false });

        try {
            // Step 1: Verify Email OTP
            const { data: vData, error: vError } = await supabase.functions.invoke('verify-email-otp', {
                body: { email: formData.email, otp: otpValue }
            });
            if (vError) throw new Error(vError.message);
            if (vData?.error) throw new Error(vData.error);

            setIsEmailModalOpen(false);
            setStep('finalizing');

            // Step 2: Call the unified backend Edge Function
            // This handles: Auth user creation (auto-confirmed), profiles insert, tenants insert, AAVA ID generation, session creation
            const { data: regData, error: regError } = await supabase.functions.invoke('complete-tenant-registration', {
                body: {
                    full_name: formData.name,
                    email: formData.email,
                    mobile: formData.mobile,
                    password: formData.password
                }
            });

            if (regError) throw new Error(regError.message);
            if (!regData?.success) throw new Error(regData?.error || 'Registration failed unexpectedly.');

            // Step 3: If the edge function returned a session, set it on the client
            if (regData.session) {
                await supabase.auth.setSession({
                    access_token: regData.session.access_token,
                    refresh_token: regData.session.refresh_token
                });
            }

            setAavaId(regData.aava_id);
            setStep('success');
            setUiState({ isLoading: false, error: null, success: true });
        } catch (err) {
            // IMPORTANT: Reset step so the user doesn't get stuck on the spinner
            setStep('form');
            setUiState({ isLoading: false, error: err.message, success: false });
        }
    };

    return (
        <div className="flex flex-col min-h-screen bg-[#F8FAFC] font-body selection:bg-orange-100 selection:text-orange-600">
            <Navbar />

            {/* SHARED OTP MODAL (Used for Mobile) */}
            <OtpModal
                isOpen={isMobileModalOpen}
                onClose={() => { setIsMobileModalOpen(false); setUiState({ isLoading: false, error: null, success: false }); }}
                onSubmit={verifyMobile}
                isLoading={uiState.isLoading}
                email={formData.mobile} // Using the email prop temporarily for mobile too
                error={uiState.error}
                title="Verify your Number"
            />

            {/* SHARED OTP MODAL (Used for Email) */}
            <OtpModal
                isOpen={isEmailModalOpen}
                onClose={() => { setIsEmailModalOpen(false); setUiState({ isLoading: false, error: null, success: false }); }}
                onSubmit={verifyEmailAndFinalize}
                isLoading={uiState.isLoading}
                email={formData.email}
                error={uiState.error}
                title="Verify your Email"
            />

            <main className="flex-grow flex flex-col items-center justify-start p-4 sm:p-6 lg:p-10 pt-32 lg:pt-44 pb-16">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-[1100px] bg-white rounded-[2rem] shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)] border border-slate-100 overflow-hidden flex flex-col lg:flex-row relative"
                >
                    {/* LEFT COLUMN: Clean Solid Branding */}
                    <div className="hidden lg:flex w-[45%] bg-slate-900 p-12 flex-col justify-between relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-slate-800 rounded-bl-full opacity-50" />
                        <div className="absolute bottom-10 left-10 w-32 h-32 bg-orange-600 rounded-full opacity-90" />
                        <div className="relative z-10">
                            <Link to="/" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors text-white text-sm font-bold mb-10 w-fit">
                                <Home size={16} /> Retreat to Home
                            </Link>

                            <h2 className="text-4xl font-[1000] text-white tracking-tight leading-tight mb-5">
                                A better way to <span className="text-orange-500">rent</span> & <span className="text-orange-500">live</span>.
                            </h2>
                            <p className="text-slate-400 font-medium text-lg leading-relaxed mb-12">
                                Join thousands of tenants seamlessly managing their stays, reporting issues, and tracking rent from one powerful digital dashboard.
                            </p>
                            <div className="space-y-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-white shrink-0"><Search size={22} /></div>
                                    <div><h4 className="text-white font-bold text-base">Find Perfect Hostels</h4><p className="text-slate-400 text-sm font-medium">Search by location, amenities & price</p></div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-orange-600 flex items-center justify-center text-white shrink-0"><LayoutDashboard size={22} /></div>
                                    <div><h4 className="text-white font-bold text-base">Digital Dashboard</h4><p className="text-slate-400 text-sm font-medium">Track your stay visually</p></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Interactive Form Content */}
                    <div className="w-full lg:w-[55%] p-8 sm:p-12 xl:p-16 relative bg-white flex flex-col justify-center">
                        <AnimatePresence mode='wait'>
                            {step === 'form' && (
                                <motion.div key="form" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                                    <div className="mb-8">
                                        <h1 className="text-3xl font-[1000] text-slate-900 mb-2">Create Account</h1>
                                        <p className="text-slate-500 font-medium text-sm">Register as a tenant to get started.</p>
                                    </div>
                                    <form onSubmit={handleRegisterStart} className="space-y-5">
                                        <div className="space-y-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Full Name</label>
                                            <div className="relative group"><div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400"><User size={18} strokeWidth={2.5} /></div>
                                                <input type="text" name="name" required value={formData.name} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 pl-12 pr-4 text-slate-900 font-medium focus:border-orange-500 focus:bg-white outline-none transition-colors" placeholder="Full name" /></div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                            <div className="space-y-1.5"><label className="text-xs font-bold text-slate-500 uppercase pb-1 tracking-widest pl-1">Mobile</label>
                                                <div className="relative group"><div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400"><Phone size={18} strokeWidth={2.5} /></div>
                                                    <input type="tel" name="mobile" required value={formData.mobile} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 pl-12 pr-4 text-slate-900 font-medium focus:border-orange-500 focus:bg-white outline-none transition-colors" placeholder="98765 43210" /></div>
                                            </div>
                                            <div className="space-y-1.5"><label className="text-xs font-bold text-slate-500 uppercase pb-1 tracking-widest pl-1">Email</label>
                                                <div className="relative group"><div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400"><Mail size={18} strokeWidth={2.5} /></div>
                                                    <input type="email" name="email" required value={formData.email} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 pl-12 pr-4 text-slate-900 font-medium focus:border-orange-500 focus:bg-white outline-none transition-colors" placeholder="you@domain.com" /></div>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                            <div className="space-y-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Password</label>
                                                <div className="relative group"><div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400"><Lock size={18} strokeWidth={2.5} /></div>
                                                    <input type="password" name="password" required value={formData.password} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 pl-12 pr-4 text-slate-900 font-medium focus:border-orange-500 focus:bg-white outline-none transition-colors" placeholder="••••••••" /></div>
                                            </div>
                                            <div className="space-y-1.5"><label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Confirm Password</label>
                                                <div className="relative group"><div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400"><Lock size={18} strokeWidth={2.5} /></div>
                                                    <input type="password" name="confirmPassword" required value={formData.confirmPassword} onChange={handleChange} className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 pl-12 pr-4 text-slate-900 font-medium focus:border-orange-500 focus:bg-white outline-none transition-colors" placeholder="••••••••" /></div>
                                            </div>
                                        </div>

                                        {uiState.error && <p className="text-sm font-bold text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">{uiState.error}</p>}

                                        <button disabled={uiState.isLoading} type="submit" className="w-full mt-4 flex items-center justify-center gap-3 bg-slate-900 hover:bg-orange-600 text-white font-bold py-4 px-6 rounded-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed uppercase tracking-wider text-sm">
                                            {uiState.isLoading ? <Loader2 size={18} className="animate-spin" /> : <>Register Account <ArrowRight size={18} /></>}
                                        </button>
                                        <div className="text-center pt-4">
                                            <p className="text-slate-500 text-sm font-semibold">Already have an account? <Link to="/login" className="text-orange-600 hover:underline">Log In here</Link></p>
                                        </div>
                                    </form>
                                </motion.div>
                            )}

                            {step === 'finalizing' && (
                                <motion.div key="finalizing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-center">
                                    <Loader2 size={48} className="text-orange-600 animate-spin mb-6" />
                                    <h3 className="text-xl font-bold text-slate-900 mb-2">Securing your profile...</h3>
                                    <p className="text-slate-500 font-medium">Generating your permanent AAVA ID.</p>
                                </motion.div>
                            )}

                            {step === 'success' && (
                                <motion.div key="success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-6">
                                    <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner"><CheckCircle className="w-12 h-12 text-green-600" /></div>
                                    <h2 className="text-3xl font-[1000] text-slate-900 mb-3">Verification Complete!</h2>
                                    <p className="text-slate-500 font-medium mb-8">Your backend profiles are linked successfully.</p>

                                    <div className="bg-slate-900 rounded-2xl p-6 mb-8 text-white relative overflow-hidden">
                                        <div className="absolute -right-4 -top-4 w-16 h-16 bg-slate-800 rounded-full opacity-50" />
                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Your Unique AAVA ID</p>
                                        <h1 className="text-5xl font-[1000] tracking-wider text-orange-500 drop-shadow-md">{aavaId}</h1>
                                        <p className="text-xs font-medium text-slate-400 mt-3">* Keep this safe, this is your public identity.</p>
                                    </div>

                                    <button onClick={() => navigate('/login')} className="w-full sm:w-auto px-10 py-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl transition-all uppercase tracking-wider text-sm shadow-[0_4px_14px_0_rgba(234,88,12,0.39)]">
                                        Enter Dashboard
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </motion.div>
            </main>
            <Footer />
        </div>
    );
}
