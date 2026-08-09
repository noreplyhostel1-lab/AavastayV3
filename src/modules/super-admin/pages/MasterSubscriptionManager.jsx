import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, UserSearch, Building2, Crown, Loader2, XCircle, History, Lock, Plus, CheckCircle2 } from 'lucide-react';
import MasterAdminLayout from '../components/MasterAdminLayout';
import MasterToast from '../components/MasterToast';
import ConfirmationModal from '@/components/ConfirmationModal';
import { supabase } from '@/services/supabase';

const MONTH_OPTIONS = [1, 3, 6, 12];

// Coverage badge helper: a subscription is live only while it has an active
// row whose end_date is still in the future.
const getCoverageBadge = (sub) => {
    if (!sub) return { cls: 'bg-slate-100 text-slate-600', text: 'No Coverage' };
    if (sub.status !== 'active') return { cls: 'bg-red-100 text-red-700', text: 'Expired' };
    const days = Math.ceil((new Date(sub.end_date) - new Date()) / 86400000);
    if (days <= 0) return { cls: 'bg-red-100 text-red-700', text: 'Expired' };
    if (days <= 15) return { cls: 'bg-amber-100 text-amber-700', text: `Expires in ${days}d` };
    return { cls: 'bg-emerald-100 text-emerald-700', text: `Active till ${new Date(sub.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` };
};

export default function MasterSubscriptionManager() {
    const [search, setSearch] = useState('');
    const [searching, setSearching] = useState(false);
    const [searched, setSearched] = useState(false);
    const [admins, setAdmins] = useState([]);

    // Per-hostel grant forms: { [hostelId]: { months, reason, granting } }
    const [grantForms, setGrantForms] = useState({});
    const [grants, setGrants] = useState([]);
    const [grantsLoading, setGrantsLoading] = useState(true);

    // Revoke confirmation
    const [revoking, setRevoking] = useState(null); // grant object | null
    const [revokeConfirming, setRevokeConfirming] = useState(false);

    const [toast, setToast] = useState('');
    const showToast = useCallback((message) => {
        setToast(message);
        setTimeout(() => setToast(''), 3200);
    }, []);

    const fetchGrants = useCallback(async () => {
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_list_manual_grants', { p_limit: 50 });
            if (!error && data && data.ok) setGrants(data.grants || []);
        } catch (err) {
            console.error('Error fetching manual grants:', err);
        } finally {
            setGrantsLoading(false);
        }
    }, []);

    const refreshSearched = useCallback(async (keepResults) => {
        if (!searched && !keepResults) return;
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_search_admins', { p_search: search });
            if (!error && data && data.ok) setAdmins(data.admins || []);
        } catch (err) {
            console.error('Error refreshing admin search:', err);
        }
    }, [search, searched]);

    useEffect(() => {
        fetchGrants();

        // Realtime: grants + coverage changes refresh both panels instantly
        const channel = supabase
            .channel('master_subscription_manager')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'manual_subscription_grants' }, () => {
                fetchGrants();
                refreshSearched(true);
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_subscriptions' }, () => {
                refreshSearched(true);
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [fetchGrants, refreshSearched]);

    const handleSearch = async (e) => {
        e?.preventDefault();
        setSearching(true);
        setSearched(true);
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_search_admins', { p_search: search });
            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error);
            setAdmins(data.admins || []);
        } catch (err) {
            console.error('Error searching admins:', err);
            showToast(err.message || 'Search failed.');
        } finally {
            setSearching(false);
        }
    };

    const setForm = (hostelId, patch) => {
        setGrantForms(prev => ({ ...prev, [hostelId]: { months: 1, reason: '', ...prev[hostelId], ...patch } }));
    };

    const handleGrant = async (adminId, hostelId, hostelName) => {
        const form = grantForms[hostelId] || { months: 1, reason: '' };
        setGrantForms(prev => ({ ...prev, [hostelId]: { ...prev[hostelId], granting: true } }));
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_grant_manual_subscription', {
                p_admin_id: adminId,
                p_hostel_id: hostelId,
                p_months: Number(form.months) || 1,
                p_reason: form.reason || null
            });
            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error);
            showToast(`Manual access granted for "${hostelName}" (${form.months} month${form.months === 1 ? '' : 's'})`);
            setForm(hostelId, { reason: '' });
            await refreshSearched(true);
            await fetchGrants();
        } catch (err) {
            console.error('Error granting manual subscription:', err);
            showToast(err.message || 'Failed to grant access.');
        } finally {
            setGrantForms(prev => ({ ...prev, [hostelId]: { ...prev[hostelId], granting: false } }));
        }
    };

    const confirmRevoke = async () => {
        if (!revoking) return;
        setRevokeConfirming(true);
        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_revoke_manual_subscription', {
                p_grant_id: revoking.grant_id
            });
            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error);
            showToast(`Manual access revoked for "${revoking.hostel_name}"`);
            setRevoking(null);
            await refreshSearched(true);
            await fetchGrants();
        } catch (err) {
            console.error('Error revoking manual subscription:', err);
            showToast(err.message || 'Failed to revoke access.');
        } finally {
            setRevokeConfirming(false);
        }
    };

    return (
        <MasterAdminLayout>
            <main className="flex-1 overflow-y-auto p-4 sm:p-8">
                <div className="w-[95%] md:w-[90%] mx-auto max-w-5xl">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
                        <div>
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
                                <Crown className="text-emerald-500" />
                                Subscription Manager
                            </h2>
                            <p className="text-sm font-semibold text-slate-500 mt-1">
                                Search any admin and grant manual subscription access to their properties. Every grant is audited.
                            </p>
                        </div>
                        <span className="text-[10px] font-black bg-slate-900 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 shrink-0">
                            <Lock size={12} /> Master admin only - verified server-side
                        </span>
                    </div>

                    {/* Search */}
                    <form onSubmit={handleSearch} className="mb-8 bg-white rounded-3xl shadow-sm border border-slate-200 p-5">
                        <div className="flex flex-col sm:flex-row gap-3">
                            <div className="flex-1 relative">
                                <div className="absolute left-0 top-0 bottom-0 w-12 bg-emerald-500/10 rounded-l-xl flex items-center justify-center text-emerald-500 pointer-events-none">
                                    <Search size={18} />
                                </div>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by admin name, email, phone or admin code..."
                                    className="w-full pl-14 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all font-semibold text-slate-700"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={searching}
                                className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md shadow-emerald-600/20"
                            >
                                {searching ? <Loader2 size={18} className="animate-spin" /> : <UserSearch size={18} />}
                                {searching ? 'Searching...' : 'Search'}
                            </button>
                        </div>
                    </form>

                    {/* Search results */}
                    {searched && !searching && (
                        <div className="mb-10 space-y-5">
                            <h3 className="font-black text-slate-800 tracking-tight flex items-center gap-2">
                                <UserSearch className="text-emerald-500" size={20} />
                                {admins.length} Admin{admins.length === 1 ? '' : 's'} Found
                            </h3>

                            {admins.length === 0 ? (
                                <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
                                    <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                    <p className="text-slate-500 font-semibold">No admins match your search.</p>
                                </div>
                            ) : (
                                admins.map((admin) => (
                                    <div key={admin.admin_id} className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                                        {/* Admin header */}
                                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                                    <Building2 size={20} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
                                                        {admin.name}
                                                        <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">{admin.admin_code}</span>
                                                        {admin.is_blocked && (
                                                            <span className="text-[10px] font-black text-red-700 bg-red-100 px-2 py-0.5 rounded-md">BLOCKED</span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs font-semibold text-slate-500 truncate">{admin.email} · {admin.phone || 'no phone'} · joined {new Date(admin.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Hostels */}
                                        <div className="p-5 space-y-4">
                                            {admin.hostels.length === 0 ? (
                                                <div className="text-center py-6 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-500 font-medium text-sm">
                                                    This admin has no hostels registered yet.
                                                </div>
                                            ) : (
                                                admin.hostels.map((hostel) => {
                                                    const badge = getCoverageBadge(hostel.subscription);
                                                    const form = grantForms[hostel.hostel_id] || { months: 1, reason: '', granting: false };
                                                    return (
                                                        <div key={hostel.hostel_id} className="rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                                            <div className="flex items-start gap-3 min-w-0">
                                                                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                                                                    <Building2 size={16} className="text-slate-500" />
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <div className="font-bold text-slate-800 truncate">{hostel.name}</div>
                                                                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide ${badge.cls}`}>{badge.text}</span>
                                                                        {hostel.subscription && hostel.subscription.status === 'active' && (
                                                                            <span className="text-[10px] font-bold text-slate-400">
                                                                                {hostel.subscription.plan_name} · {hostel.subscription.months}mo
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Grant form */}
                                                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                                                                <select
                                                                    value={form.months}
                                                                    onChange={(e) => setForm(hostel.hostel_id, { months: Number(e.target.value) })}
                                                                    disabled={form.granting}
                                                                    className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-emerald-500 font-semibold text-slate-700 disabled:opacity-50"
                                                                    title="Grant duration"
                                                                >
                                                                    {MONTH_OPTIONS.map(m => (
                                                                        <option key={m} value={m}>{m} month{m === 1 ? '' : 's'}</option>
                                                                    ))}
                                                                </select>
                                                                <input
                                                                    type="text"
                                                                    value={form.reason}
                                                                    onChange={(e) => setForm(hostel.hostel_id, { reason: e.target.value })}
                                                                    disabled={form.granting}
                                                                    placeholder="Reason (optional)"
                                                                    className="w-full sm:w-40 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-emerald-500 font-semibold text-slate-700 disabled:opacity-50"
                                                                />
                                                                <button
                                                                    onClick={() => handleGrant(admin.admin_id, hostel.hostel_id, hostel.name)}
                                                                    disabled={form.granting}
                                                                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] text-sm"
                                                                >
                                                                    {form.granting ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} strokeWidth={3} />}
                                                                    {form.granting ? 'Granting...' : 'Grant Access'}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {/* Audit trail */}
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
                                <History size={20} />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800">Manual Access History</h3>
                                <p className="text-xs font-semibold text-slate-500">Every grant the master admin has issued - audited and reversible</p>
                            </div>
                        </div>

                        {grantsLoading ? (
                            <div className="flex justify-center p-10">
                                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                            </div>
                        ) : grants.length === 0 ? (
                            <div className="text-center p-10 text-slate-500 font-medium">
                                No manual grants yet. Search for an admin above to grant access.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">
                                            <th className="px-6 py-3">Admin</th>
                                            <th className="px-4 py-3">Property</th>
                                            <th className="px-4 py-3">Window</th>
                                            <th className="px-4 py-3">Reason</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {grants.map((g) => (
                                            <tr key={g.grant_id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                                                <td className="px-6 py-3.5">
                                                    <div className="font-bold text-slate-800">{g.admin_name}</div>
                                                    <div className="text-[10px] font-semibold text-slate-400">{g.admin_email} · {g.admin_code}</div>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <div className="font-semibold text-slate-700">{g.hostel_name}</div>
                                                    <div className="text-[10px] font-semibold text-slate-400">{g.months} month{g.months === 1 ? '' : 's'}</div>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <div className="font-semibold text-slate-700 text-xs">
                                                        {new Date(g.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                        {' → '}
                                                        {new Date(g.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                        {g.current_status === 'revoked' && g.revoked_at && (
                                                            <div className="text-[10px] font-bold text-red-500 mt-0.5">
                                                                Revoked on {new Date(g.revoked_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}{g.revoked_by_name ? ` by ${g.revoked_by_name}` : ''}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 text-xs font-semibold text-slate-500 max-w-[180px] truncate">{g.reason || '—'}</td>
                                                <td className="px-4 py-3.5">
                                                    {g.current_status === 'revoked' ? (
                                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-100 text-red-700">Revoked</span>
                                                    ) : g.current_status === 'active' && new Date(g.end_date) > new Date() ? (
                                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700">Active</span>
                                                    ) : (
                                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-100 text-red-700">Expired</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 text-right">
                                                    {g.current_status === 'revoked' ? (
                                                        <span className="px-3 py-1.5 bg-slate-100 text-slate-400 font-bold rounded-lg text-[11px] inline-flex items-center gap-1.5">
                                                            <CheckCircle2 size={13} /> Revoked
                                                        </span>
                                                    ) : (
                                                        <button
                                                            onClick={() => setRevoking(g)}
                                                            className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-lg text-[11px] flex items-center gap-1.5 transition-colors"
                                                        >
                                                            <XCircle size={13} /> Revoke
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <MasterToast message={toast} />

            {/* Revoke confirmation */}
            <ConfirmationModal
                isOpen={revoking !== null}
                onClose={() => { if (!revokeConfirming) setRevoking(null); }}
                onConfirm={confirmRevoke}
                title="Revoke manual access?"
                message={revoking
                    ? `This will remove the manual subscription access for "${revoking.hostel_name}" (${revoking.admin_name}). If this property has no paid subscription, its coverage expires immediately and tenants/staff lose access.`
                    : ''}
                confirmText="Yes, Revoke"
                cancelText="Cancel"
                isLoading={revokeConfirming}
                isDestructive
            />
        </MasterAdminLayout>
    );
}
