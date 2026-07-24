import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Phone, Mail, Building, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import OtpModal from '../components/OtpModal';
import { supabase } from '@/services/supabase';

export default function PropertyRegistration() {
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [mobile, setMobile] = useState('');
    const [email, setEmail] = useState('');

    const [uiState, setUiState] = useState({
        isLoading: false,
        error: null,
        showOtpModal: false,
        isSuccess: false
    });

    const [loadingTextIndex, setLoadingTextIndex] = useState(0);
    const loadingTexts = ["Sending OTP...", "Waking up server...", "Almost there...", "Hold on tight..."];

    React.useEffect(() => {
        let interval;
        if (uiState.isLoading) {
            interval = setInterval(() => {
                setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
            }, 2000);
        } else {
            setLoadingTextIndex(0);
        }
        return () => clearInterval(interval);
    }, [uiState.isLoading]);

    const handleRegister = async (e) => {
        e.preventDefault();


        const cleanName = name.trim();
        const cleanEmail = email.trim();

        if (cleanName.length < 3) {
            setUiState({ ...uiState, error: "Name must be at least 3 characters long." });
            return;
        }
        if (mobile.length !== 10) {
            setUiState({ ...uiState, error: "Please enter a valid 10-digit mobile number." });
            return;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cleanEmail)) {
            setUiState({ ...uiState, error: "Please enter a valid email address." });
            return;
        }

        setUiState({ ...uiState, isLoading: true, error: null });

        try {
            // First, run a secure duplicate check via backend RPC
            const { data: duplicateCheck, error: duplicateError } = await supabase.rpc('check_admin_exists', {
                p_email: cleanEmail,
                p_phone: mobile
            });

            if (duplicateError) {
                console.error('Error checking duplicates:', duplicateError);
                throw new Error("Unable to verify user registration status.");
            }

            if (duplicateCheck?.emailExists) {
                setUiState({ ...uiState, isLoading: false, error: "This email address is already registered. Please login." });
                return;
            }
            if (duplicateCheck?.phoneExists) {
                setUiState({ ...uiState, isLoading: false, error: "This mobile number is already registered. Please login." });
                return;
            }

            const { data, error } = await supabase.functions.invoke('send-admin-otp', {
                method: 'POST',
                body: { name, email, phone: mobile }
            });

            if (error) throw error;
            if (data?.error) throw new Error(data.error);

            setUiState({ ...uiState, isLoading: false, showOtpModal: true });
        } catch (error) {
            console.error('Error requesting OTP:', error);
            setUiState({
                ...uiState,
                isLoading: false,
                error: error.message || 'Failed to send OTP. Please try again.'
            });
        }
    };

    const handleVerifyOtp = async (otp) => {
        setUiState({ ...uiState, isLoading: true, error: null });

        try {
            const { data, error } = await supabase.functions.invoke('verify-admin-otp', {
                method: 'POST',
                body: { email, otp }
            });

            if (error) throw error;
            if (data?.error) throw new Error(data.error);

            // Success
            setUiState({ ...uiState, isLoading: false, showOtpModal: false, isSuccess: true });
        } catch (error) {
            console.error('Error verifying OTP:', error);
            setUiState({
                ...uiState,
                isLoading: false,
                error: error.message || 'Invalid or expired OTP.'
            });
        }
    };

    if (uiState.isSuccess) {
        return (
            <div className="flex flex-col min-h-screen bg-slate-50 font-body">
                <Navbar
                    onNearMe={() => { }}
                    onClearNearMe={() => { }}
                    isNearMeActive={false}
                    isNearMeLoading={false}
                    locationName={null}
                    onGlobalSearch={() => { }}
                    globalSearchQuery={""}
                    searchResults={[]}
                />
                <main className="flex-grow flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden p-8 text-center"
                    >
                        <div className="inline-flex items-center justify-center w-20 h-20 mb-6 rounded-full bg-green-50">
                            <CheckCircle className="w-10 h-10 text-green-500" />
                        </div>
                        <h2 className="text-3xl font-bold text-gray-900 mb-4">Registration Successful!</h2>
                        <p className="text-gray-600 mb-8 text-lg">
                            Your admin account has been created. We have sent your <strong>Admin Code</strong> and a <strong>Temporary Password</strong> to <span className="font-semibold text-gray-900">{email}</span>.
                        </p>
                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-8">
                            <p className="text-sm text-blue-800">
                                Please check your inbox (and spam folder) for the login details. We recommend changing your password after your first login.
                            </p>
                        </div>
                        <button
                            onClick={() => navigate('/login')}
                            className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-2xl shadow-[0_10px_20px_-10px_rgba(234,88,12,0.5)] transition-all active:scale-[0.98]"
                        >
                            Go to Login <ArrowRight className="w-5 h-5" />
                        </button>
                    </motion.div>
                </main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600">
            <Navbar
                onNearMe={() => { }}
                onClearNearMe={() => { }}
                isNearMeActive={false}
                isNearMeLoading={false}
                locationName={null}
                onGlobalSearch={() => { }}
                globalSearchQuery={""}
                searchResults={[]}
            />

            <main className="flex-grow flex flex-col items-center justify-start p-4 relative pt-32 lg:pt-44 pb-16">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="w-full max-w-xl relative z-10"
                >
                    <div className="bg-white rounded-[2rem] border border-slate-200 p-8 sm:p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)]">
                        <div className="mb-10 text-center">
                            <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <Building size={28} className="text-orange-600" />
                            </div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight mb-2">Property Registration</h1>
                            <p className="text-slate-500 font-medium text-sm">Create your partner account to manage properties</p>
                        </div>

                        <form onSubmit={handleRegister} className="space-y-5">
                            {/* Full Name */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-600 transition-colors">
                                        <User size={18} />
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (/^[a-zA-Z\s]*$/.test(val) && val.length <= 50) {
                                                setName(val);
                                            }
                                        }}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium"
                                        placeholder="Enter your full name"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                {/* Mobile Number */}
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mobile Number</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-600 transition-colors">
                                            <Phone size={18} />
                                        </div>
                                        <input
                                            type="tel"
                                            required
                                            value={mobile}
                                            onChange={(e) => {
                                                const val = e.target.value.replace(/\D/g, '');
                                                if (val.length <= 10) {
                                                    setMobile(val);
                                                }
                                            }}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium"
                                            placeholder="+91 98765 43210"
                                        />
                                    </div>
                                </div>

                                {/* Email Address */}
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-600 transition-colors">
                                            <Mail size={18} />
                                        </div>
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                if (val.length <= 100) setEmail(val);
                                            }}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium"
                                            placeholder="you@example.com"
                                        />
                                    </div>
                                </div>
                            </div>

                            {uiState.error && !uiState.showOtpModal && (
                                <div className="p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">
                                    {uiState.error}
                                </div>
                            )}

                            {/* Submit Button */}
                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={uiState.isLoading}
                                    className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-2xl shadow-[0_10px_20px_-10px_rgba(234,88,12,0.5)] transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {uiState.isLoading ? (
                                        <><Loader2 className="w-5 h-5 animate-spin" />
                                            <AnimatePresence mode="wait">
                                                <motion.span
                                                    key={loadingTextIndex}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    transition={{ duration: 0.2 }}
                                                    className="inline-block min-w-[120px] text-left"
                                                >
                                                    {loadingTexts[loadingTextIndex]}
                                                </motion.span>
                                            </AnimatePresence>
                                        </>
                                    ) : (
                                        <>Create Account <ArrowRight size={18} /></>
                                    )}
                                </button>
                            </div>
                        </form>

                        <div className="mt-8 text-center border-t border-slate-100 pt-6">
                            <p className="text-slate-500 text-sm font-medium">
                                Already registered your property?{' '}
                                <Link to="/login" className="text-orange-600 hover:text-orange-700 font-bold hover:underline underline-offset-4">
                                    Log In here
                                </Link>
                            </p>
                        </div>
                    </div>
                </motion.div>
            </main>

            <Footer />

            <OtpModal
                isOpen={uiState.showOtpModal}
                onClose={() => setUiState({ ...uiState, showOtpModal: false })}
                onSubmit={handleVerifyOtp}
                isLoading={uiState.isLoading}
                email={email}
                error={uiState.showOtpModal ? uiState.error : null}
            />
        </div>
    );
}
