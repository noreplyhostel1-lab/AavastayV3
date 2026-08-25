import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Phone, Mail, Building, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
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
            const { data: duplicateCheck, error: duplicateError } = await supabase.rpc('check_admin_exists', {
                p_email: cleanEmail,
                p_phone: mobile
            });

            if (duplicateError) {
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

            setUiState({ ...uiState, isLoading: false, showOtpModal: false, isSuccess: true });
        } catch (error) {
            setUiState({
                ...uiState,
                isLoading: false,
                error: error.message || 'Invalid or expired OTP.'
            });
        }
    };

    if (uiState.isSuccess) {
        return (
            <div className="flex flex-col min-h-screen bg-slate-50 font-sans selection:bg-slate-200 selection:text-slate-900">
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
                <main className="flex-grow flex items-center justify-center px-4 sm:px-6 relative pt-32 sm:pt-36 pb-12 sm:pb-16">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="w-full max-w-[400px] bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8 text-center"
                    >
                        <div className="inline-flex items-center justify-center w-16 h-16 mb-5 rounded-2xl bg-green-50 border border-green-100">
                            <CheckCircle className="w-8 h-8 text-green-500" />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 mb-3">Registration Successful!</h2>
                        <p className="text-slate-500 mb-6 text-sm">
                            Your admin account has been created. We have sent your <strong>Admin Code</strong> and a <strong>Temporary Password</strong> to <span className="font-semibold text-slate-900">{email}</span>.
                        </p>
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
                            <p className="text-[13px] text-slate-600 font-medium">
                                Please check your inbox (and spam folder) for the login details. We recommend changing your password after your first login.
                            </p>
                        </div>
                        <button
                            onClick={() => navigate('/login')}
                            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl transition-colors group text-sm"
                        >
                            Go to Login <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                    </motion.div>
                </main>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 font-sans selection:bg-slate-200 selection:text-slate-900">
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

                <main className="flex-grow flex items-center justify-center px-4 sm:px-6 relative pt-32 sm:pt-36 pb-12 sm:pb-16">
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="w-full max-w-[400px]"
                >
                    <div className="bg-white rounded-[2rem] border border-slate-200 p-6 sm:p-8 shadow-sm">
                        <div className="mb-6 text-center">
                            <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-4 border border-slate-200">
                                <Building size={22} className="text-slate-700" strokeWidth={2} />
                            </div>
                            <h1 className="text-2xl font-bold text-slate-900 mb-1">Property Registration</h1>
                            <p className="text-slate-500 font-medium text-sm">Create your partner account to manage properties</p>
                        </div>

                        <form onSubmit={handleRegister} className="space-y-4">
                            {/* Full Name */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider ml-1">Full Name</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-slate-900 transition-colors">
                                        <User size={16} />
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
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                                        placeholder="Enter your full name"
                                    />
                                </div>
                            </div>

                            {/* Mobile Number */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider ml-1">Mobile Number</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-slate-900 transition-colors">
                                        <Phone size={16} />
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
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                                        placeholder="9876543210"
                                    />
                                </div>
                            </div>

                            {/* Email Address */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider ml-1">Email Address</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-slate-900 transition-colors">
                                        <Mail size={16} />
                                    </div>
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val.length <= 100) setEmail(val);
                                        }}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                                        placeholder="you@example.com"
                                    />
                                </div>
                            </div>

                            <AnimatePresence>
                                {uiState.error && !uiState.showOtpModal && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="p-3 text-[13px] text-red-600 bg-red-50 rounded-lg mt-3 border border-red-100 text-center font-medium">
                                            {uiState.error}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Submit Button */}
                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={uiState.isLoading}
                                    className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl transition-colors active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed group text-sm"
                                >
                                    {uiState.isLoading ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" />
                                            <AnimatePresence mode="wait">
                                                <motion.span
                                                    key={loadingTextIndex}
                                                    initial={{ opacity: 0, y: 5 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -5 }}
                                                    transition={{ duration: 0.2 }}
                                                    className="inline-block min-w-[120px] text-left"
                                                >
                                                    {loadingTexts[loadingTextIndex]}
                                                </motion.span>
                                            </AnimatePresence>
                                        </>
                                    ) : (
                                        <>Create Account <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" /></>
                                    )}
                                </button>
                            </div>
                        </form>

                        <div className="mt-6 text-center">
                            <p className="text-[13px] font-medium text-slate-500">
                                Already registered your property?{' '}
                                <Link to="/login" className="text-slate-900 font-semibold hover:underline">
                                    Log In here
                                </Link>
                            </p>
                        </div>
                    </div>
                </motion.div>
            </main>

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
