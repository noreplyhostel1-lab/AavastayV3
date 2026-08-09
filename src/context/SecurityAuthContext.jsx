import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSubscriptionGuard } from '@/hooks/useSubscriptionGuard';

const SecurityAuthContext = createContext({});

export const SecurityAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [securityData, setSecurityData] = useState(null);
    const [loading, setLoading] = useState(true);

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
                    const { data: role } = await supabase.rpc('get_my_role');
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

                    const { data: rpcData, error: rpcError } = await supabase.rpc('get_my_staff_profile');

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
                }
                if (isSecurityRoute) navigate('/login', { replace: true });
            } else if (event === 'SIGNED_IN' && session) {
                if (isSecurityRoute) initializeAuth();
            }
        });

        return () => {
            mounted = false;
            authSub.unsubscribe();
        };
    }, [isSecurityRoute, navigate]);

    // SUBSCRIPTION BLOCK GUARD: backend-validated check on login + realtime
    // instant logout when the master admin blocks one of their hostels
    const guardHostelIds = securityData?.hostels?.map(h => h.id) || (securityData?.hostel_id ? [securityData.hostel_id] : []);
    const blockedBySubscription = useSubscriptionGuard({ hostelIds: guardHostelIds });

    return (
        <SecurityAuthContext.Provider value={{ user, securityData, loading }}>
            {children}
        </SecurityAuthContext.Provider>
    );
};

export const useSecurityAuth = () => useContext(SecurityAuthContext);
