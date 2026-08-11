import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import { authService } from '@/services/authService';

const SecurityAuthContext = createContext({});

export const SecurityAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [securityData, setSecurityData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [appAccessBlocked, setAppAccessBlocked] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    const isSecurityRoute = location.pathname === '/security' || location.pathname.startsWith('/security/');

    useEffect(() => {
        let mounted = true;

        const initializeAuth = async () => {
            try {
                // 1. Auth Session Check
                const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                if (sessionError) {
                    if (isSecurityRoute) navigate('/login', { replace: true });
                    if (mounted) setLoading(false);
                    return;
                }

                if (!session) {
                    if (isSecurityRoute) navigate('/login', { replace: true });
                    if (mounted) setLoading(false);
                    return;
                }

                if (mounted) setUser(session.user);

                // 2. Fetch Security Staff Specific Data from staff_records using RPC
                if (isSecurityRoute) {
                    // FAST PATH: ONE bootstrap RPC returns role + plan gate +
                    // staff profile + hostels in a single round trip. Falls
                    // back to the legacy sequential calls if not deployed yet.
                    const { data: boot, error: bootErr } = await supabase.rpc('rpc_staff_login_bootstrap');
                    let role = boot?.role;
                    let accessRes = boot?.access;
                    let rpcData = boot?.staff ?? null;
                    let rpcError = bootErr || !boot?.ok ? { message: 'bootstrap unavailable' } : null;

                    if (bootErr || !boot?.ok) {
                        const { data: roleData } = await cachedRpc('get_my_role');
                        role = roleData;
                        const { data: access } = await supabase.rpc('rpc_check_staff_app_access');
                        accessRes = access;
                        const { data, error } = await supabase.rpc('get_my_staff_profile');
                        rpcData = data;
                        rpcError = error;
                    }

                    if (role) {
                        const r = role.toLowerCase();
                        if (r === 'admin' || r === 'master_admin') {
                            navigate('/admin', { replace: true });
                            if (mounted) setLoading(false);
                            return;
                        } else if (r === 'tenant') {
                            navigate('/student', { replace: true });
                            if (mounted) setLoading(false);
                            return;
                        } else if (r === 'warden') {
                            navigate('/warden', { replace: true });
                            if (mounted) setLoading(false);
                            return;
                        } else if (r !== 'security' && r !== 'staff') {
                            navigate('/login', { replace: true });
                            if (mounted) setLoading(false);
                            return;
                        }
                    }

                    // Staff app plan gate: security staff of admins whose plan
                    // lacks the staff_management feature are blocked from the app.
                    if (accessRes && accessRes.allowed === false && accessRes.reason !== 'no_staff_profile') {
                        if (mounted) setAppAccessBlocked(true);
                        if (mounted) setLoading(false);
                        return;
                    }

                    if (!rpcError && rpcData?.success) {
                        let profilePhotoUrl = rpcData.profile?.profile_photo_url || null;
                        const staffId = rpcData.profile?.id;
                        const adminId = rpcData.profile?.admin_id;

                        // 1. Check staff_documents table if profile_photo_url not directly on profile
                        if (!profilePhotoUrl && staffId) {
                            const { data: docData } = await supabase
                                .from('staff_documents')
                                .select('profile_photo_url')
                                .eq('staff_id', staffId)
                                .maybeSingle();
                            if (docData?.profile_photo_url) {
                                profilePhotoUrl = docData.profile_photo_url;
                            }
                        }

                        let photoSignedUrl = null;
                        if (profilePhotoUrl) {
                            if (profilePhotoUrl.startsWith('http://') || profilePhotoUrl.startsWith('https://')) {
                                photoSignedUrl = profilePhotoUrl;
                            } else {
                                const { data: sData, error: sErr } = await supabase.storage
                                    .from('staff_documents')
                                    .createSignedUrl(profilePhotoUrl, 3600 * 24);
                                if (!sErr && sData?.signedUrl) {
                                    photoSignedUrl = sData.signedUrl;
                                }
                            }
                        }

                        // 2. Safe check storage bucket file list before calling createSignedUrl
                        if (!photoSignedUrl && adminId && staffId) {
                            try {
                                const { data: fileList } = await supabase.storage
                                    .from('staff_documents')
                                    .list(`${adminId}/${staffId}`);

                                if (fileList && fileList.length > 0) {
                                    const photoFile = fileList.find(f => f.name.toLowerCase().includes('profile_photo') || f.name.toLowerCase().includes('photo'));
                                    if (photoFile) {
                                        const fallbackPath = `${adminId}/${staffId}/${photoFile.name}`;
                                        const { data: fallbackData, error: fbErr } = await supabase.storage
                                            .from('staff_documents')
                                            .createSignedUrl(fallbackPath, 3600 * 24);
                                        if (!fbErr && fallbackData?.signedUrl) {
                                            photoSignedUrl = fallbackData.signedUrl;
                                        }
                                    }
                                }
                            } catch (listErr) {
                                // Ignore listing errors safely
                            }
                        }

                        const mergedData = {
                            ...rpcData.profile,
                            profile_photo_url: photoSignedUrl || profilePhotoUrl,
                            hostels: rpcData.hostels || []
                        };
                        setSecurityData(mergedData);
                    }
                }

            } catch (error) {
                // Ignore unexpected auth errors
            } finally {
                if (mounted) setLoading(false);
            }
        };

        if (isSecurityRoute) {
            if (!securityData) {
                setLoading(true);
            }
            initializeAuth();
        } else {
            setLoading(false);
        }

        // Handle sign out globally
        const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_OUT') {
                if (mounted) {
                    setUser(null);
                    setSecurityData(null);
                    setAppAccessBlocked(false);
                }
                if (isSecurityRoute) navigate('/login', { replace: true });
            } else if (event === 'SIGNED_IN' && session) {
                if (isSecurityRoute) {
                    if (mounted) setAppAccessBlocked(false);
                    initializeAuth();
                }
            }
        });

        return () => {
            mounted = false;
            authSub.unsubscribe();
        };
    }, [isSecurityRoute, navigate]);

    const logout = async () => {
        await supabase.auth.signOut();
        navigate('/login', { replace: true });
    };

    // App-access gate: the staff member's admin is on a plan that does not
    // include staff access. Surface the "ask your property owner" message.
    if (appAccessBlocked) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center">
                    <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center ring-8 ring-orange-50">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h1 className="text-xl font-bold text-slate-900 mb-2 tracking-tight">Staff App Not Activated</h1>
                    <p className="text-sm text-slate-500 leading-relaxed mb-6">
                        We are unable to grant you access to the staff app right now.
                        Please contact your property owner and ask them to upgrade to a paid plan
                        (Vistaar or Vikas) to activate staff access.
                    </p>
                    <button
                        type="button"
                        onClick={logout}
                        className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-slate-900 hover:bg-slate-800 shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        );
    }

    return (
        <SecurityAuthContext.Provider value={{ user, securityData, loading, logout }}>
            {children}
        </SecurityAuthContext.Provider>
    );
};

export const useSecurityAuth = () => useContext(SecurityAuthContext);
