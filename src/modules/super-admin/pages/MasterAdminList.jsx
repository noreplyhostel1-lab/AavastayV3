import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/services/supabase';
import MasterAdminLayout from '../components/MasterAdminLayout';
import BlockAdminModal from '../components/BlockAdminModal';
import ConfirmationModal from '@/components/ConfirmationModal';
import MasterToast from '../components/MasterToast';
import { Loader2, Search, MoreVertical, PauseCircle, Ban, ShieldAlert, Building2, User, X, MapPin, CalendarDays } from 'lucide-react';

const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function MasterAdminList() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [admins, setAdmins] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [toastMessage, setToastMessage] = useState(null);
    const [selectedAdminForHostels, setSelectedAdminForHostels] = useState(null);
    const [selectedAdminForBlock, setSelectedAdminForBlock] = useState(null);
    // Hold account state (tree top of access control)
    const [holdAdmin, setHoldAdmin] = useState(null);
    const [holdTarget, setHoldTarget] = useState(false);
    const [holding, setHolding] = useState(false);

    // Infinite scroll and search state
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const PAGE_SIZE = 12;

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        setPage(0);
        setHasMore(true);
    }, [debouncedSearchTerm]);

    useEffect(() => {
        // Pre-flight check for localhost
        if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) {
            navigate('/404', { replace: true });
            return;
        }

        const verifyAndFetch = async () => {
            if (page === 0) setLoading(true);
            else setLoadingMore(true);

            const { data: { session } } = await supabase.auth.getSession();
            if (!session || session.user?.email !== 'hostelhub312@gmail.com') {
                await supabase.auth.signOut();
                navigate('/master-admin', { replace: true });
                return;
            }

            const from = page * PAGE_SIZE;
            const to = from + PAGE_SIZE - 1;

            let query = supabase
                .from('admins')
                .select('*')
                .order('created_at', { ascending: false })
                .range(from, to);

            if (debouncedSearchTerm) {
                query = query.or(`name.ilike.%${debouncedSearchTerm}%,phone.ilike.%${debouncedSearchTerm}%,email.ilike.%${debouncedSearchTerm}%,admin_code.ilike.%${debouncedSearchTerm}%`);
            }

            const { data: adminData, error: adminError } = await query;

            if (adminError || !adminData) {
                console.error("Error fetching admins:", adminError);
                if (page === 0) setLoading(false);
                else setLoadingMore(false);
                return;
            }

            if (adminData.length < PAGE_SIZE) {
                setHasMore(false);
            }

            let adminsWithHostels = adminData;
            const adminIds = adminData.map(a => a.id);

            if (adminIds.length > 0) {
                const { data: hostelData, error: hostelError } = await supabase
                    .from('hostels')
                    .select('id, name, admin_id, address, logo_url, created_at, is_blocked')
                    .in('admin_id', adminIds);

                if (!hostelError && hostelData) {
                    adminsWithHostels = adminData.map(admin => ({
                        ...admin,
                        hostels: hostelData.filter(h => h.admin_id === admin.id)
                    }));
                }
            }

            if (page === 0) {
                setAdmins(adminsWithHostels);
                setLoading(false);
            } else {
                setAdmins(prev => {
                    // Prevent duplicates in case of strict mode double execution
                    const newAdmins = adminsWithHostels.filter(a => !prev.some(p => p.id === a.id));
                    return [...prev, ...newAdmins];
                });
                setLoadingMore(false);
            }
        };

        verifyAndFetch();
    }, [navigate, page, debouncedSearchTerm]);

    // Realtime: keep hold/block statuses live on this page (master admin can
    // view all admins, so RLS lets every admins UPDATE event through).
    useEffect(() => {
        let channel = null;
        let mounted = true;

        supabase.auth.getSession().then(({ data: { session } }) => {
            if (!mounted || !session || session.user?.email !== 'hostelhub312@gmail.com') return;

            channel = supabase
                .channel(`master_admin_list_admins_${Date.now()}`)
                .on(
                    'postgres_changes',
                    { event: 'UPDATE', schema: 'public', table: 'admins' },
                    (payload) => {
                        if (!payload.new) return;
                        const updates = {
                            is_hold: payload.new.is_hold === true,
                            is_blocked: payload.new.is_blocked === true
                        };
                        setAdmins(prev => prev.map(a => a.id === payload.new.id ? { ...a, ...updates } : a));
                        setSelectedAdminForBlock(prev => prev && prev.id === payload.new.id ? { ...prev, ...updates } : prev);
                        setHoldAdmin(prev => prev && prev.id === payload.new.id ? { ...prev, ...updates } : prev);
                    }
                )
                .subscribe();
        });

        return () => { 
            mounted = false;
            if (channel) supabase.removeChannel(channel); 
        };
    }, []);

    const confirmHoldToggle = async () => {
        if (!holdAdmin) return;
        setHolding(true);
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_set_admin_hold', {
                p_admin_id: holdAdmin.id,
                p_is_hold: holdTarget
            });

            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error || 'Failed to update hold status.');

            // Holding auto-clears the full block (tree behaviour)
            const newBlockState = holdTarget ? false : holdAdmin.is_blocked;
            setAdmins(prev => prev.map(a => a.id === holdAdmin.id ? { ...a, is_hold: holdTarget, is_blocked: newBlockState } : a));
            if (selectedAdminForBlock && selectedAdminForBlock.id === holdAdmin.id) {
                setSelectedAdminForBlock(prev => ({ ...prev, is_hold: holdTarget, is_blocked: newBlockState }));
            }
            showToast(holdTarget ? `Account "${holdAdmin.name}" is now ON HOLD` : `Hold released for "${holdAdmin.name}"`);
            setHoldAdmin(null);
        } catch (err) {
            console.error("Error updating admin hold status:", err);
            showToast(err.message || 'Failed to update hold status.');
            setHoldAdmin(null);
        } finally {
            setHolding(false);
        }
    };

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const handleUpdateAdmin = (adminId, newIsBlocked) => {
        setAdmins(prev => prev.map(a => a.id === adminId ? { ...a, is_blocked: newIsBlocked } : a));
        if (selectedAdminForBlock && selectedAdminForBlock.id === adminId) {
            setSelectedAdminForBlock(prev => ({ ...prev, is_blocked: newIsBlocked }));
        }
    };

    const handleUpdateHostel = (adminId, hostelId, newIsBlocked) => {
        setAdmins(prev => prev.map(a => {
            if (a.id === adminId) {
                return {
                    ...a,
                    hostels: a.hostels.map(h => h.id === hostelId ? { ...h, is_blocked: newIsBlocked } : h)
                };
            }
            return a;
        }));
        if (selectedAdminForBlock && selectedAdminForBlock.id === adminId) {
            setSelectedAdminForBlock(prev => ({
                ...prev,
                hostels: prev.hostels.map(h => h.id === hostelId ? { ...h, is_blocked: newIsBlocked } : h)
            }));
        }
    };

    const handleScroll = (e) => {
        const { scrollHeight, scrollTop, clientHeight } = e.target;
        if (scrollHeight - scrollTop - clientHeight < 20) {
            if (hasMore && !loadingMore && !loading) {
                setPage(prev => prev + 1);
            }
        }
    };

    if (loading) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-[#F8FAFC]">
                <Loader2 className="animate-spin text-emerald-600" size={40} />
            </div>
        );
    }

    return (
        <MasterAdminLayout>
            <MasterToast message={toastMessage} />

            <main 
                className="flex-1 overflow-y-auto p-4 sm:p-8"
                    onScroll={handleScroll}
                >
                    <div className="w-[95%] md:w-[90%] mx-auto">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">Admin Directory</h2>
                                <p className="text-slate-500 font-medium mt-1">Manage platform administrators and their access.</p>
                            </div>
                            
                            <div className="relative w-full sm:w-72">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input 
                                    type="text" 
                                    placeholder="Search by name, code or mobile..." 
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm font-medium"
                                />
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50 border-b border-slate-200">
                                            <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">Administrator</th>
                                            <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">Contact</th>
                                            <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">Properties Owned</th>
                                            <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {admins.length === 0 ? (
                                            <tr>
                                                <td colSpan="4" className="px-6 py-12 text-center text-slate-500 font-medium">
                                                    No administrators found.
                                                </td>
                                            </tr>
                                        ) : (
                                            admins.map((admin) => (
                                                <tr key={admin.id} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-4">
                                                            {admin.admin_profile_url ? (
                                                                <img src={admin.admin_profile_url} alt={admin.name} className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm" />
                                                            ) : (
                                                                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-lg border-2 border-white shadow-sm">
                                                                    {admin.name ? admin.name.charAt(0).toUpperCase() : <User size={20} />}
                                                                </div>
                                                            )}
                                                            <div>
                                                                <div className="font-bold text-slate-800">{admin.name || 'Unnamed Admin'}</div>
                                                                <div className="text-xs font-bold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded inline-block mt-0.5 border border-indigo-100">{admin.admin_code || 'N/A'}</div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="font-semibold text-slate-700">{admin.phone || 'N/A'}</div>
                                                        <div className="text-sm text-slate-500 mt-0.5">{admin.email || 'N/A'}</div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        {admin.hostels?.length > 0 ? (
                                                            <button 
                                                                onClick={() => setSelectedAdminForHostels(admin)}
                                                                className="text-left group cursor-pointer hover:bg-slate-50 p-2 -ml-2 rounded-xl transition-colors block w-full"
                                                            >
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <Building2 size={16} className="text-slate-400 group-hover:text-emerald-500 transition-colors" />
                                                                    <span className="font-bold text-slate-700 group-hover:text-emerald-600 transition-colors">{admin.hostels.length} Hostels</span>
                                                                </div>
                                                                <div className="text-xs text-slate-500 max-w-[200px] truncate group-hover:text-slate-600 transition-colors">
                                                                    {admin.hostels.map(h => h.name).join(', ')}
                                                                </div>
                                                            </button>
                                                        ) : (
                                                            <div className="p-2 -ml-2">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <Building2 size={16} className="text-slate-300" />
                                                                    <span className="font-bold text-slate-400">0 Hostels</span>
                                                                </div>
                                                                <div className="text-xs text-slate-400">No properties</div>
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button 
                                                                onClick={() => { setHoldAdmin(admin); setHoldTarget(!admin.is_hold); }}
                                                                disabled={holding}
                                                                title={admin.is_hold ? 'Release Hold' : 'Hold Account'}
                                                                className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${admin.is_hold ? 'text-amber-600 bg-amber-50 hover:bg-amber-100' : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'}`}
                                                            >
                                                                {holding && holdAdmin?.id === admin.id
                                                                    ? <Loader2 size={18} className="animate-spin" />
                                                                    : <PauseCircle size={18} />}
                                                            </button>
                                                            <button 
                                                                onClick={() => setSelectedAdminForBlock(admin)}
                                                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                                title="Block Access"
                                                            >
                                                                <Ban size={18} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            
                            {/* Loading More Indicator */}
                            {loadingMore && (
                                <div className="p-4 flex justify-center items-center gap-2 text-emerald-600 bg-emerald-50/50 border-t border-slate-100">
                                    <Loader2 className="animate-spin" size={20} />
                                    <span className="text-sm font-semibold">Loading more admins...</span>
                                </div>
                            )}
                            
                            {!hasMore && admins.length > 0 && (
                                <div className="p-4 text-center text-slate-400 text-sm font-medium border-t border-slate-100">
                                    You've reached the end of the list.
                                </div>
                            )}
                        </div>
                    </div>
                </main>
            {/* Modals */}
            <AnimatePresence>
                {selectedAdminForHostels && (
                    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 sm:p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedAdminForHostels(null)}
                            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50">
                                <div>
                                    <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                                        <Building2 className="text-emerald-500" size={24} />
                                        Properties Owned
                                    </h2>
                                    <p className="text-sm font-medium text-slate-500 mt-1">
                                        Owner: <span className="text-slate-700 font-bold">{selectedAdminForHostels.name}</span>
                                    </p>
                                </div>
                                <button
                                    onClick={() => setSelectedAdminForHostels(null)}
                                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="overflow-y-auto p-6 flex-1 bg-[#F8FAFC]">
                                <div className="grid gap-4">
                                    {selectedAdminForHostels.hostels?.map((hostel) => (
                                        <div key={hostel.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:shadow-md transition-shadow">
                                            {hostel.logo_url ? (
                                                <img 
                                                    src={hostel.logo_url} 
                                                    alt={hostel.name} 
                                                    className="w-16 h-16 rounded-xl object-cover border border-slate-100 shrink-0 shadow-sm"
                                                />
                                            ) : (
                                                <div className="w-16 h-16 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0 border border-slate-200 shadow-sm">
                                                    <Building2 size={24} />
                                                </div>
                                            )}
                                            
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-bold text-lg text-slate-800 truncate">{hostel.name}</h3>
                                                
                                                <div className="flex flex-col gap-1.5 mt-2">
                                                    <div className="flex items-start gap-1.5 text-sm text-slate-500">
                                                        <MapPin size={16} className="text-slate-400 shrink-0 mt-0.5" />
                                                        <span className="line-clamp-2">{hostel.address || 'Address not provided'}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-sm text-slate-500">
                                                        <CalendarDays size={16} className="text-slate-400 shrink-0" />
                                                        <span>Created: <span className="font-semibold text-slate-600">{formatDate(hostel.created_at)}</span></span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Block/Access Management Modal */}
            <BlockAdminModal 
                isOpen={!!selectedAdminForBlock}
                onClose={() => setSelectedAdminForBlock(null)}
                admin={selectedAdminForBlock}
                onSimulateAction={showToast}
                onUpdateAdmin={handleUpdateAdmin}
                onUpdateHostel={handleUpdateHostel}
            />

            {/* Hold Account Confirmation */}
            <ConfirmationModal
                isOpen={holdAdmin !== null}
                onClose={() => { if (!holding) setHoldAdmin(null); }}
                onConfirm={confirmHoldToggle}
                title={holdTarget ? "Hold This Admin Account?" : "Release Hold on This Admin?"}
                message={holdTarget
                    ? `"${holdAdmin?.name ?? 'This admin'}" will be instantly logged out and locked out of their dashboard. They will see the "Account On Hold" modal on every login until you release the hold. Any full access block on this admin will also be turned off.`
                    : `"${holdAdmin?.name ?? 'This admin'}" will regain full access to their dashboard immediately.`}
                confirmText={holdTarget ? "Yes, Hold Account" : "Yes, Release Hold"}
                cancelText="Cancel"
                isLoading={holding}
                isDestructive={!!holdTarget}
            />
        </MasterAdminLayout>
    );
}
