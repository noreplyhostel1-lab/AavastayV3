import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/services/supabase';
import { authService } from '@/services/authService';
import { cachedRpc } from '@/services/cachedRpc';
import PlanAccessBlocked from '@/components/PlanAccessBlocked';
import GlobalHoldModal from '@/components/GlobalHoldModal';
import HostelHoldModal from '@/components/HostelHoldModal';

const SecurityAuthContext = createContext({});

export const SecurityAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [securityData, setSecurityData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [blockedReason, setBlockedReason] = useState(null);
    const [isHold, setIsHold] = useState(false);
    const [holdInfo, setHoldInfo] = useState(null);

    const navigate = useNavigate();
    const location = useLocation();

    const isSecurityRoute = location.pathname === '/security' || location.pathname.startsWith('/security/');

    const checkHold = useCallback(async ({ force = false } = {}) => {
        try {
            const { getMyBlockStatus } = await import('@/services/blockService');
            const res = await getMyBlockStatus({ force });
            if (res?.blocked) { setIsHold(true); setHoldInfo(res); return true; }
            setIsHold(false); setHoldInfo(null); return false;
        } catch { return false; }
    }, []);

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

                const holdBlocked = await checkHold();
                if (holdBlocked) { if (mounted) setLoading(false); return; }

                // 2. Fetch Security Staff Specific Data from staff_records using RPC
                if (isSecurityRoute) {
                    // FAST PATH: ONE bootstrap RPC returns role +
                    // staff profile + hostels in a single round trip. Falls
                    // back to the legacy sequential calls if not deployed yet.
                    const { data: boot, error: bootErr } = await supabase.rpc('rpc_staff_login_bootstrap');
                    let role = boot?.role;
                    let rpcData = boot?.staff ?? null;
                    let rpcError = bootErr || !boot?.ok ? { message: 'bootstrap unavailable' } : null;

                    if (bootErr || !boot?.ok) {
                        const { data: roleData } = await cachedRpc('get_my_role');
                        role = roleData;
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

                    // PLAN GATE: the staff app is a paid feature - security
                    // staff assigned to Uday hostels are blocked in-app.
                    if (!bootErr && boot?.ok && boot?.access && boot.access.allowed === false) {
                        if (mounted) {
                            setBlockedReason(boot.access.reason || 'plan');
                            setSecurityData(null);
                        }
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
                    setBlockedReason(null);
                }
                if (isSecurityRoute) navigate('/login', { replace: true });
            } else if (event === 'SIGNED_IN' && session) {
                if (isSecurityRoute) {
                    initializeAuth();
                }
            }
        });

        return () => {
            mounted = false;
            authSub.unsubscribe();
        };
    }, [isSecurityRoute, navigate]);

    useEffect(() => {
        if (!user) return;
        const ch = supabase.channel(`realtime:security_hold_${user.id}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'admins' }, async () => {
                const { invalidateBlockCache } = await import('@/services/blockService');
                await invalidateBlockCache();
                await checkHold({ force: true });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'hostels' }, async () => {
                const { invalidateBlockCache } = await import('@/services/blockService');
                await invalidateBlockCache();
                await checkHold({ force: true });
            })
            .subscribe();
        return () => supabase.removeChannel(ch);
    }, [user, checkHold]);

    useEffect(() => {
        if (!isSecurityRoute) return;
        const onVisible = () => { if (document.visibilityState === 'visible') checkHold({ force: true }); };
        const onFocus = () => checkHold({ force: true });
        window.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onFocus);
        return () => {
            window.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('focus', onFocus);
        };
    }, [isSecurityRoute, checkHold]);

    const logout = async () => {
        await supabase.auth.signOut();
        navigate('/login', { replace: true });
    };

    if (isHold && isSecurityRoute) {
        if (holdInfo?.type === 'hostel') {
            return <HostelHoldModal isOpen={true} hostelName={holdInfo.hostel_name} reason={holdInfo.reason} />;
        }
        return <GlobalHoldModal isOpen={true} />;
    }

    // PLAN / ACCESS GATE: blocked with an in-app upgrade-required screen.
    if (blockedReason && isSecurityRoute) {
        return (
            <PlanAccessBlocked role="staff" reason={blockedReason} onLogout={logout} />
        );
    }

    return (
        <SecurityAuthContext.Provider value={{ user, securityData, loading, logout }}>
            {children}
            {isHold && isSecurityRoute && (
                holdInfo?.type === 'hostel' ? <HostelHoldModal isOpen={true} hostelName={holdInfo.hostel_name} reason={holdInfo.reason} /> : <GlobalHoldModal isOpen={true} />
            )}
        </SecurityAuthContext.Provider>
    );
};

export const useSecurityAuth = () => useContext(SecurityAuthContext);
