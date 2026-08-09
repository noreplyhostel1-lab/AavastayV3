import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, LogIn, ArrowRight, Loader2, UserX } from 'lucide-react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import { setGlobalBlocked } from '@/hooks/subscriptionBlockStore';
import { setAdminAccountHeld } from '@/hooks/adminAccountHoldStore';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Seo from '../seo/Seo';
import { getLoginPageSchema } from '../seo/schemas';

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
        // First: Parse any OAuth error from the URL (both ?query and #hash)
        const parseOAuthErrors = () => {
            const searchParams = new URLSearchParams(window.location.search);
            const hashParams = new URLSearchParams(window.location.hash.replace('#', ''));

            const errorDesc = searchParams.get('error_description') || hashParams.get('error_description');
            const errorType = searchParams.get('error') || hashParams.get('error');

            if (errorType || errorDesc) {
                // Friendly user message based on the raw OAuth error
                let friendlyMsg = 'Google sign-in failed. Please try again.';
                if (errorDesc?.includes('exchange')) {
                    friendlyMsg = 'Google authentication setup error. Please contact support or try email login.';
                } else if (errorDesc) {
                    friendlyMsg = decodeURIComponent(errorDesc.replace(/\+/g, ' '));
                }
                setError(friendlyMsg);

                // Clean the URL so the error params don't persist on refresh
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        };

        parseOAuthErrors();

        const checkSessionAndRedirect = async (currentSession) => {
            try {
                if (!currentSession) return;

                // Parallel pre-flight registration check & role fetch
                const [{ data: isRegistered, error: regCheckErr }, { data: role }] = await Promise.all([
                    supabase.rpc('rpc_is_fully_registered'),
                    supabase.rpc('get_my_role')
                ]);

                if (!regCheckErr && isRegistered === false) {
                    await supabase.auth.signOut();
                    setError('The user does not exist in the database. Please register first.');
                    setCheckingSession(false);
                    return;
                }

                // Blocked tenants/staff never get redirected to their portal -
                // the "Login Unavailable" modal shows right here instead.
                if (role !== 'admin' && role !== 'master_admin') {
                    try {
                        const { data: subStatus } = await supabase.rpc('check_subscription_status');
                        if (subStatus && subStatus.blocked) {
                            setGlobalBlocked(true);
                            setCheckingSession(false);
                            return;
                        }
                    } catch (err) {
                        // Fall through to the normal role redirect
                    }
                }

                // Held admin accounts never redirect to the dashboard - the
                // "Account On Hold" modal gates the login page instead.
                // Master admin account is exempt (self-lockout guard).
                if (role === 'admin' || role === 'master_admin') {
                    try {
                        const { data: subStatus } = await supabase.rpc('check_subscription_status');
                        if (subStatus && subStatus.type === 'admin_account_hold' && currentSession.user.email !== 'hostelhub312@gmail.com') {
                            setAdminAccountHeld(true);
                            setCheckingSession(false);
                            return;
                        }
                    } catch (err) {
                        // Fall through to the normal role redirect
                    }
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

        // 1. Initial check (if session is already in local storage)
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                checkSessionAndRedirect(session);
            } else {
                setCheckingSession(false);
            }
        });

        // 2. Real-time listener for OAuth Redirect completion (Very important for Google Login)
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
            // No need to set loading(false) upon success because the page will redirect to Google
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
            // Step 1: Authenticate with Supabase Auth
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });

            if (authError) throw authError;

            // Clear any previous temporary password reminder dismissal so modal pops up immediately on login if temp password
            localStorage.removeItem('temp_password_reminder_dismissed_at');

            // Step 2 & 3: Ensure user is fully registered & fetch role in parallel
            const [{ data: isRegistered, error: regError }, { data: role, error: roleError }] = await Promise.all([
                supabase.rpc('rpc_is_fully_registered'),
                supabase.rpc('get_my_role')
            ]);

            if (regError) {
                await supabase.auth.signOut();
                throw new Error('Verification failed. Please try again.');
            }

            if (isRegistered === false) {
                // Instantly block and drop session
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

            // Reset rate limiter on successful authentication
            setFailedAttempts(0);
            setLockoutUntil(null);

            // Step 4: Route based on role. Blocked tenants/staff stay right
            // here on the login page - the block modal shows instead of the
            // dashboard redirect.
            const safeRole = role.toLowerCase();
            if (safeRole !== 'admin' && safeRole !== 'master_admin') {
                try {
                    const { data: subStatus } = await supabase.rpc('check_subscription_status');
                    if (subStatus && subStatus.blocked) {
                        setGlobalBlocked(true);
                        return;
                    }
                } catch (err) {
                    // Fall through to the normal role redirect
                }
            }

            // Held admin accounts are gated by the "Account On Hold" modal
            // instead of the dashboard redirect. Master account is exempt.
            if (safeRole === 'admin' || safeRole === 'master_admin') {
                try {
                    const { data: subStatus } = await supabase.rpc('check_subscription_status');
                    if (subStatus && subStatus.type === 'admin_account_hold' && email.trim() !== 'hostelhub312@gmail.com') {
                        await supabase.auth.signOut();
                        setAdminAccountHeld(true);
                        return;
                    }
                } catch (err) {
                    // Fall through to the normal role redirect
                }
            }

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

    // Show nothing while checking existing session
    if (checkingSession) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-orange-600" />
            </div>
        );
    }

    const isGhostError = error === 'The user does not exist in the database. Please register first.';

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600">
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
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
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
                            className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-6 sm:p-8 text-center overflow-hidden z-10"
                        >
                            <div className="absolute top-0 left-0 w-full h-2 bg-rose-500" />

                            <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border border-rose-100">
                                <UserX size={36} className="text-rose-500" />
                            </div>

                            <h3 className="text-2xl font-[1000] text-slate-900 tracking-tight mb-3">
                                Account Not Found
                            </h3>

                            <p className="text-slate-500 font-medium text-sm leading-relaxed mb-8 px-2">
                                We couldn't find any user registered with this email address. Please initiate the formal registration process to join Aavastay.
                            </p>

                            <div className="space-y-3">
                                <button
                                    onClick={() => navigate('/tenant-registration')}
                                    className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3.5 px-6 rounded-2xl transition-all shadow-lg shadow-orange-600/30 active:scale-[0.98]"
                                >
                                    Register as Tenant
                                </button>
                                <button
                                    onClick={() => setError(null)}
                                    className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold py-3.5 px-6 rounded-2xl transition-all active:scale-[0.98]"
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

            <main className="flex-grow flex items-center justify-center p-4 relative pt-24 sm:pt-32 pb-16">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="w-full max-w-md relative z-10"
                >
                    <div className="bg-white rounded-[2rem] border border-slate-200 p-8 sm:p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)]">
                        <div className="mb-8 text-center">
                            <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <LogIn size={28} className="text-orange-600" />
                            </div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight mb-2">Welcome Back</h1>
                            <p className="text-slate-500 font-medium text-sm">Please sign in to continue</p>
                        </div>

                        {/* Google Login Button */}
                        <button
                            onClick={handleGoogleLogin}
                            disabled={loading}
                            type="button"
                            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-bold py-3.5 px-6 rounded-2xl transition-all active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 mb-6 shadow-sm"
                        >
                            {loading ? (
                                <Loader2 size={20} className="animate-spin text-slate-400" />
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

                        <div className="relative mb-6">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200"></div>
                            </div>
                            <div className="relative flex justify-center text-xs">
                                <span className="bg-white px-4 font-bold tracking-widest uppercase text-slate-400">
                                    Or sign in with email
                                </span>
                            </div>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-600 transition-colors">
                                        <Mail size={18} />
                                    </div>
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium"
                                        placeholder="you@example.com"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-orange-600 transition-colors">
                                        <Lock size={18} />
                                    </div>
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium"
                                        placeholder="••••••••"
                                    />
                                </div>
                                <div className="flex justify-end mt-2">
                                    <Link to="/forgot-password" className="text-[11px] font-bold text-orange-600 hover:text-orange-700 transition-colors tracking-wide">
                                        Forgot Password?
                                    </Link>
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
                                        <div className="bg-red-50 border border-red-100 text-red-600 text-sm p-4 rounded-2xl mt-4 font-semibold text-center">
                                            {error}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-orange-600/20 transition-all active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100"
                                >
                                    {loading ? (
                                        <Loader2 size={20} className="animate-spin" />
                                    ) : (
                                        <>
                                            Sign In
                                            <ArrowRight size={18} />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </motion.div>
            </main>

            <Footer />
        </div>
    );
}
