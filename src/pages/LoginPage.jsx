import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, LogIn, ArrowRight, Loader2, UserX } from 'lucide-react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';
import Navbar from '../components/Navbar';
import Seo from '../seo/Seo';
import { getLoginPageSchema } from '../seo/schemas';
import AdminAccountHoldModal from '@/components/adminaccounthold';
import HostelHoldModal from '@/components/HostelHoldModal';
import GlobalHoldModal from '@/components/GlobalHoldModal';

export default function LoginPage({ loginType: propLoginType }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [checkingSession, setCheckingSession] = useState(true);
    const [failedAttempts, setFailedAttempts] = useState(0);
    const [lockoutUntil, setLockoutUntil] = useState(null);
    const [holdModal, setHoldModal] = useState({ open: false, type: null, reason: null, hostel_name: null });
    const [lockoutTimeRemaining, setLockoutTimeRemaining] = useState(0);

    useEffect(() => {
        if (!lockoutUntil) {
            setLockoutTimeRemaining(0);
            return;
        }
        const interval = setInterval(() => {
            const diff = Math.ceil((lockoutUntil - Date.now()) / 1000);
            if (diff <= 0) {
                setLockoutUntil(null);
                setFailedAttempts(0);
                setLockoutTimeRemaining(0);
                clearInterval(interval);
            } else {
                setLockoutTimeRemaining(diff);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [lockoutUntil]);

    const currentPath = location.pathname;
    const isTenantLogin = propLoginType === 'tenant' || currentPath === '/tenant-login';
    const isStudentLogin = propLoginType === 'student' || currentPath === '/student-login';

    const pageSeo = isTenantLogin ? {
        title: "Aavastay Tenant Login | AI Private Hostel Management System",
        description: "Log in to your Aavastay Tenant Portal. Access verified PG rooms, private hostel accommodation details, digital QR check-in passes, and online rent payments.",
        keywords: "Aavastay tenant login, verified PG tenant login, private hostel accommodation login, student hostel management software",
        canonicalPath: "/tenant-login",
        schema: getLoginPageSchema('Aavastay Tenant Login Portal', '/tenant-login')
    } : isStudentLogin ? {
        title: "Aavastay Student Login | AI Student Hostel & PG Portal",
        description: "Sign in to Aavastay Student Portal to search verified PGs, manage your AI hostel booking system accommodation, attendance, and student complaints.",
        keywords: "Aavastay student login, AI hostel booking system student login, student PG accommodation portal",
        canonicalPath: "/student-login",
        schema: getLoginPageSchema('Aavastay Student Login Portal', '/student-login')
    } : {
        title: "Aavastay Login | AI-Powered Private Student Hostel Software",
        description: "Access Aavastay - the AI-powered private student hostel accommodation software. Secure login for students, tenants, wardens, security guards, and hostel owners.",
        keywords: "Aavastay login, student hostel management software login, AI hostel booking portal, verified PG login",
        canonicalPath: "/login",
        schema: getLoginPageSchema('Aavastay Login Portal', '/login')
    };

    // If user is already logged in, redirect based on role
    useEffect(() => {
        const parseOAuthErrors = () => {
            const searchParams = new URLSearchParams(window.location.search);
            const hashParams = new URLSearchParams(window.location.hash.replace('#', ''));

            const errorDesc = searchParams.get('error_description') || hashParams.get('error_description');
            const errorType = searchParams.get('error') || hashParams.get('error');

            if (errorType || errorDesc) {
                let friendlyMsg = 'Google sign-in failed. Please try again.';
                if (errorDesc?.includes('exchange')) {
                    friendlyMsg = 'Google authentication setup error. Please contact support or try email login.';
                } else if (errorDesc) {
                    friendlyMsg = decodeURIComponent(errorDesc.replace(/\+/g, ' '));
                }
                setError(friendlyMsg);
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        };

        parseOAuthErrors();

        const checkSessionAndRedirect = async (currentSession) => {
            try {
                if (!currentSession) return;

                const [{ data: isRegistered, error: regCheckErr }, { data: role }] = await Promise.all([
                    supabase.rpc('rpc_is_fully_registered'),
                    cachedRpc('get_my_role')
                ]);

                if (!regCheckErr && isRegistered === false) {
                    await supabase.auth.signOut();
                    setError('The user does not exist in the database. Please register first.');
                    setCheckingSession(false);
                    return;
                }

                if (role === 'admin' || role === 'master_admin') {
                    navigate('/admin', { replace: true });
                    return;
                } else if (role === 'tenant') {
                    navigate('/student', { replace: true });
                    return;
                } else if (role === 'security') {
                    navigate('/security', { replace: true });
                    return;
                } else if (role === 'warden' || role === 'staff') {
                    navigate('/warden', { replace: true });
                    return;
                }
                navigate('/', { replace: true });
                return;
            } catch (err) {
                // Ignore session check failures gracefully
            }
            setCheckingSession(false);
        };

        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                checkSessionAndRedirect(session);
            } else {
                setCheckingSession(false);
            }
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN' && session) {
                checkSessionAndRedirect(session);
            }
        });

        return () => {
            subscription?.unsubscribe();
        };
    }, [navigate]);

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError(null);
        try {
            const { error: authError } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: window.location.origin + '/login'
                }
            });
            if (authError) throw authError;
        } catch (err) {
            setError(err.message || 'Failed to initialize Google Login.');
            setLoading(false);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();

        if (lockoutTimeRemaining > 0) {
            setError(`Too many failed login attempts. Please wait ${lockoutTimeRemaining} seconds.`);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });

            if (authError) throw authError;

            // Global hold check — must precede role routing
            try {
                const blockData = await (await import('@/services/blockService')).getMyBlockStatus({ force: true });
                if (blockData?.blocked) {
                    setHoldModal({ open: true, type: blockData.type || 'admin', reason: blockData.reason || null, hostel_name: blockData.hostel_name || null });
                    setLoading(false);
                    return;
                }
            } catch {}

            localStorage.removeItem('temp_password_reminder_dismissed_at');

            const [{ data: isRegistered, error: regError }, { data: role, error: roleError }] = await Promise.all([
                supabase.rpc('rpc_is_fully_registered'),
                cachedRpc('get_my_role')
            ]);

            if (regError) {
                await supabase.auth.signOut();
                throw new Error('Verification failed. Please try again.');
            }

            if (isRegistered === false) {
                await supabase.auth.signOut();
                throw new Error('The user does not exist in the database. Please register first.');
            }

            if (roleError) {
                await supabase.auth.signOut();
                throw new Error('Failed to verify account role. Please try again.');
            }

            if (!role) {
                await supabase.auth.signOut();
                throw new Error('No profile found for this account. Please contact support.');
            }

            setFailedAttempts(0);
            setLockoutUntil(null);

            const safeRole = role.toLowerCase();
            if (safeRole === 'admin' || safeRole === 'master_admin') {
                navigate('/admin', { replace: true });
            } else if (safeRole === 'tenant') {
                navigate('/student', { replace: true });
            } else if (safeRole === 'security') {
                navigate('/security', { replace: true });
            } else if (safeRole === 'warden' || safeRole === 'staff') {
                navigate('/warden', { replace: true });
            } else {
                navigate('/', { replace: true });
            }

        } catch (err) {
            const newCount = failedAttempts + 1;
            setFailedAttempts(newCount);
            if (newCount >= 5) {
                const until = Date.now() + 30000;
                setLockoutUntil(until);
                setError('Too many failed login attempts. Please wait 30 seconds.');
            } else {
                setError(err.message || 'An error occurred during login.');
            }
        } finally {
            setLoading(false);
        }
    };

    if (checkingSession) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-orange-600" />
            </div>
        );
    }

    if (holdModal.open) {
        if (holdModal.type === 'admin') {
            return <AdminAccountHoldModal isOpen={true} reason={holdModal.reason} />;
        }
        if (holdModal.type === 'hostel') {
            return <HostelHoldModal isOpen={true} hostelName={holdModal.hostel_name} reason={holdModal.reason} />;
        }
        return <GlobalHoldModal isOpen={true} />;
    }

    const isGhostError = error === 'The user does not exist in the database. Please register first.';

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 font-sans selection:bg-slate-200 selection:text-slate-900">
            <Seo
                title={pageSeo.title}
                description={pageSeo.description}
                keywords={pageSeo.keywords}
                canonicalPath={pageSeo.canonicalPath}
                schema={pageSeo.schema}
                noindex={false}
            />

            {/* Unregistered Ghost User Modal */}
            <AnimatePresence>
                {isGhostError && (
                    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                            onClick={() => setError(null)}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-sm bg-white rounded-3xl shadow-xl p-6 text-center z-10"
                        >
                            <div className="w-16 h-16 bg-rose-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-rose-100">
                                <UserX size={28} className="text-rose-500" />
                            </div>

                            <h3 className="text-xl font-bold text-slate-900 mb-2">
                                Account Not Found
                            </h3>

                            <p className="text-slate-500 font-medium text-sm leading-relaxed mb-6">
                                We couldn't find any user registered with this email. Please register to join Aavastay.
                            </p>

                            <div className="space-y-2">
                                <button
                                    onClick={() => navigate('/tenant-registration')}
                                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl transition-all"
                                >
                                    Register as Tenant
                                </button>
                                <button
                                    onClick={() => setError(null)}
                                    className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold py-3 px-4 rounded-xl transition-all"
                                >
                                    Try a different account
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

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
                    className="w-full max-w-[380px]"
                >
                    <div className="bg-white rounded-[2rem] border border-slate-200 p-6 sm:p-8 shadow-sm">
                        
                        <div className="mb-6 text-center">
                            <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-4 border border-slate-200">
                                <LogIn size={22} className="text-slate-700" strokeWidth={2} />
                            </div>
                            <h1 className="text-2xl font-bold text-slate-900 mb-1">Welcome Back</h1>
                            <p className="text-slate-500 font-medium text-sm">Sign in to your account</p>
                        </div>

                        {/* Google Login Button */}
                        <button
                            onClick={handleGoogleLogin}
                            disabled={loading}
                            type="button"
                            className="w-full flex items-center justify-center gap-2 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold py-3 px-4 rounded-xl transition-colors disabled:opacity-70 mb-5"
                        >
                            {loading ? (
                                <Loader2 size={18} className="animate-spin text-slate-400" />
                            ) : (
                                <>
                                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                    </svg>
                                    Continue with Google
                                </>
                            )}
                        </button>

                        <div className="relative mb-5">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-100"></div>
                            </div>
                            <div className="relative flex justify-center text-[10px]">
                                <span className="bg-white px-3 font-semibold tracking-wider uppercase text-slate-400">
                                    Or sign in with email
                                </span>
                            </div>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-4">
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
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                                        placeholder="you@example.com"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center px-1">
                                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Password</label>
                                    <Link to="/forgot-password" className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 transition-colors">
                                        Forgot?
                                    </Link>
                                </div>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-slate-900 transition-colors">
                                        <Lock size={16} />
                                    </div>
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>

                            <AnimatePresence>
                                {!isGhostError && error && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="bg-red-50 text-red-600 text-xs p-3 rounded-lg mt-3 font-medium text-center border border-red-100">
                                            {error}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl transition-colors disabled:opacity-70 group text-sm"
                                >
                                    {loading ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                        <>
                                            Sign In
                                            <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>

                        <div className="mt-6 text-center">
                            <p className="text-[13px] font-medium text-slate-500">
                                Don't have an account?{' '}
                                <button 
                                    onClick={() => navigate('/register')}
                                    className="text-slate-900 font-semibold hover:underline"
                                >
                                    Sign up now
                                </button>
                            </p>
                        </div>
                    </div>
                </motion.div>
            </main>
        </div>
    );
}
