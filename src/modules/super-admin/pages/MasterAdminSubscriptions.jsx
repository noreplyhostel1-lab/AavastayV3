import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Crown, Loader2, Search, Building2, Activity, XCircle, Gift, Ban, RefreshCw, BadgeCheck, AlertTriangle, CalendarDays, CheckCircle2, Clock, MoreVertical } from 'lucide-react';
import MasterAdminLayout from '../components/MasterAdminLayout';
import MasterToast from '../components/MasterToast';
import MasterPurchaseHistoryModal from '../components/MasterPurchaseHistoryModal';
import { supabase } from '@/services/supabase';

const PAGE_SIZE = 25;

// Derive the live state of a hostel's coverage for display + filtering
const deriveStatus = (sub) => {
    if (!sub) return 'none';
    if (sub.status !== 'active' || !sub.end_date) return 'expired';
    const now = new Date();
    const end = new Date(sub.end_date);
    if (end <= now) return 'expired';
    const days = Math.ceil((end - now) / 86400000);
    if (days <= 15) return 'expiring';
    return 'active';
};

const daysLeft = (endDate) => Math.ceil((new Date(endDate) - new Date()) / 86400000);

const STATUS_META = {
    active:   { cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500', text: 'Active', desc: 'Subscription is currently running' },
    expiring: { cls: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500', text: 'Expiring Soon', desc: 'Ends within 15 days' },
    expired:  { cls: 'bg-red-100 text-red-700', dot: 'bg-red-500', text: 'Expired', desc: 'Coverage has ended' },
    none:     { cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', text: 'No Plan', desc: 'No plan purchased yet' }
};

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function MasterAdminSubscriptions() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [toast, setToast] = useState('');
    const [lastUpdated, setLastUpdated] = useState(null);
    const [historyModal, setHistoryModal] = useState({ isOpen: false, adminId: null, hostelId: null, adminName: '', hostelName: '' });

    const scrollRef = useRef(null);
    const sentinelRef = useRef(null);
    const busyRef = useRef(false);

    const showToast = useCallback((message) => {
        setToast(message);
        setTimeout(() => setToast(''), 3200);
    }, []);

    // Load the FIRST page (also used for realtime refreshes - resets the list)
    const fetchStatuses = useCallback(async (silent) => {
        if (!silent) setLoading(true);
        try {
            const { data: d, error } = await supabase.rpc('rpc_master_admin_get_subscription_statuses', {
                p_limit: PAGE_SIZE,
                p_offset: 0
            });
            if (error) throw error;
            if (d && !d.ok) throw new Error(d.error);
            setData(d || null);
            setLastUpdated(new Date());
        } catch (err) {
            console.error('Error fetching subscription statuses:', err);
            showToast(err.message || 'Failed to load subscription statuses.');
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    // Infinite scroll: load the NEXT page and append it to the list
    const loadMore = useCallback(async () => {
        if (busyRef.current || !data || !data.has_more) return;
        busyRef.current = true;
        setLoadingMore(true);
        try {
            const { data: d, error } = await supabase.rpc('rpc_master_admin_get_subscription_statuses', {
                p_limit: PAGE_SIZE,
                p_offset: (data.admins || []).length
            });
            if (error) throw error;
            if (d && d.ok) {
                setData((prev) => ({
                    ...prev,
                    admins: [...(prev?.admins || []), ...(d.admins || [])],
                    has_more: d.has_more,
                    page_total: d.page_total
                }));
                setLastUpdated(new Date());
            }
        } catch (err) {
            console.error('Error loading more subscriptions:', err);
        } finally {
            busyRef.current = false;
            setLoadingMore(false);
        }
    }, [data]);

    // Auto-load ALL remaining pages when the user types a search, so the
    // search covers every admin (not just the ones loaded so far)
    const loadAllRemaining = useCallback(async () => {
        if (busyRef.current) return;
        busyRef.current = true;
        setLoadingMore(true);
        try {
            let offset = data?.admins?.length || 0;
            let more = data?.has_more || false;
            while (more) {
                const { data: d, error } = await supabase.rpc('rpc_master_admin_get_subscription_statuses', {
                    p_limit: PAGE_SIZE,
                    p_offset: offset
                });
                if (error || !d || !d.ok) break;
                offset += (d.admins || []).length;
                more = d.has_more;
                setData((prev) => ({
                    ...prev,
                    admins: [...(prev?.admins || []), ...(d.admins || [])],
                    has_more: more,
                    page_total: d.page_total
                }));
            }
        } catch (err) {
            console.error('Error loading all subscriptions:', err);
        } finally {
            busyRef.current = false;
            setLoadingMore(false);
        }
    }, [data]);

    useEffect(() => {
        fetchStatuses();

        // Realtime: grants + coverage changes refresh the overview instantly
        const channel = supabase
            .channel('master_admin_sub_statuses')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_subscriptions' }, () => fetchStatuses(true))
            .on('postgres_changes', { event: '*', schema: 'public', table: 'manual_subscription_grants' }, () => fetchStatuses(true))
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [fetchStatuses]);

    // Infinite scroll observer: fires when the sentinel at the bottom enters
    // the scroll container's viewport
    useEffect(() => {
        const sentinel = sentinelRef.current;
        const root = scrollRef.current;
        if (!sentinel || !root) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !busyRef.current) {
                    if (search.trim()) {
                        loadAllRemaining();
                    } else {
                        loadMore();
                    }
                }
            },
            { root, rootMargin: '200px' }
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore, loadAllRemaining, search]);

    // When a search term is typed, load everything so results are complete
    useEffect(() => {
        if (search.trim() && data?.has_more && !busyRef.current) {
            loadAllRemaining();
        }
    }, [search, data, loadAllRemaining]);

    // Give each hostel a derived status + admin context
    const adminSections = (data?.admins || []).map((admin) => {
        const hostels = (admin.hostels || []).map((h) => ({ ...h, status: deriveStatus(h) }));
        return {
            ...admin,
            hostels,
            counts: {
                active: hostels.filter((h) => h.status === 'active').length,
                expiring: hostels.filter((h) => h.status === 'expiring').length,
                expired: hostels.filter((h) => h.status === 'expired').length,
                none: hostels.filter((h) => h.status === 'none').length
            }
        };
    });

    const q = search.trim().toLowerCase();
    const filteredSections = adminSections
        .map((sec) => {
            const hostels = sec.hostels.filter((r) => {
                if (q) {
                    const haystack = `${sec.name} ${sec.email} ${sec.admin_code} ${r.name} ${r.address || ''} ${r.plan_name || ''}`.toLowerCase();
                    if (!haystack.includes(q)) return false;
                }
                if (filter === 'all') return true;
                if (filter === 'manual') return r.source === 'manual' && r.status !== 'expired';
                if (filter === 'revoked') return r.grant_status === 'revoked';
                return r.status === filter;
            });
            return { ...sec, hostels };
        })
        .filter((sec) => sec.hostels.length > 0);

    const totalShown = filteredSections.reduce((n, s) => n + s.hostels.length, 0);
    const loadedAdmins = data?.admins?.length || 0;
    const totalAdmins = data?.page_total || loadedAdmins;
    const hasMore = data?.has_more || false;

    const summary = data?.summary || {};
    const statCards = [
        { label: 'Total Admins', value: summary.total_admins ?? '—', icon: Crown, cls: 'bg-slate-900' },
        { label: 'Total Hostels', value: summary.total_hostels ?? '—', icon: Building2, cls: 'bg-slate-700' },
        { label: 'Active', value: summary.active ?? '—', icon: BadgeCheck, cls: 'bg-emerald-500' },
        { label: 'Expiring Soon', value: summary.expiring ?? '—', icon: Clock, cls: 'bg-amber-500' },
        { label: 'Expired', value: summary.expired ?? '—', icon: XCircle, cls: 'bg-red-500' },
        { label: 'Manual Active', value: summary.manual_active ?? '—', icon: Gift, cls: 'bg-violet-500' },
        { label: 'Manual Revoked', value: summary.manual_revoked ?? '—', icon: Ban, cls: 'bg-rose-500' },
        { label: 'No Plan', value: summary.no_plan ?? '—', icon: Activity, cls: 'bg-slate-400' }
    ];

    const FILTERS = [
        { key: 'all', label: 'All' },
        { key: 'active', label: 'Active' },
        { key: 'expiring', label: 'Expiring' },
        { key: 'expired', label: 'Expired' },
        { key: 'manual', label: 'Manual' },
        { key: 'revoked', label: 'Revoked' },
        { key: 'none', label: 'No Plan' }
    ];

    const LEGEND = [
        { dot: 'bg-emerald-500', label: 'Active', desc: 'Plan is currently running' },
        { dot: 'bg-amber-500', label: 'Expiring Soon', desc: 'Ends within 15 days' },
        { dot: 'bg-red-500', label: 'Expired', desc: 'Coverage has ended' },
        { dot: 'bg-violet-500', label: 'Manual', desc: 'Granted for free by the master admin' },
        { dot: 'bg-indigo-500', label: 'Paid', desc: 'Purchased by the admin' },
        { dot: 'bg-rose-500', label: 'Revoked', desc: 'Manual access was revoked' },
        { dot: 'bg-slate-400', label: 'No Plan', desc: 'No plan purchased yet' }
    ];

    return (
        <MasterAdminLayout>
            <main ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-8">
                <div className="w-[95%] md:w-[90%] mx-auto max-w-6xl">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
                                <Activity className="text-emerald-500" />
                                Admin Subscription Statuses
                            </h2>
                            <p className="text-sm font-semibold text-slate-500 mt-1">
                                Subscription health of every property across all admins - active, expiring, expired, manual grants and revokes in one view.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase tracking-wide">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                Live
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">
                                {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : 'Connecting...'}
                            </span>
                            <span className="text-[10px] font-black bg-slate-900 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                                <Crown size={12} /> Master admin only - verified server-side
                            </span>
                            <button
                                onClick={() => fetchStatuses()}
                                disabled={loading}
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                                title="Refresh"
                            >
                                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                            </button>
                        </div>
                    </div>

                    {/* Summary cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                        {statCards.map((s) => (
                            <div key={s.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                                <div className={`w-8 h-8 rounded-lg ${s.cls} text-white flex items-center justify-center mb-2`}>
                                    <s.icon size={15} />
                                </div>
                                <div className="text-2xl font-black text-slate-900 leading-none">{s.value}</div>
                                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">{s.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Legend */}
                    <div className="mb-6 bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-x-6 gap-y-2">
                        {LEGEND.map((l) => (
                            <div key={l.label} className="flex items-center gap-2">
                                <span className={`w-2.5 h-2.5 rounded-full ${l.dot}`} />
                                <span className="text-[11px] font-black text-slate-700">{l.label}</span>
                                <span className="text-[10px] font-semibold text-slate-400 hidden sm:inline">- {l.desc}</span>
                            </div>
                        ))}
                    </div>

                    {/* Filters */}
                    <div className="mb-6 bg-white rounded-3xl shadow-sm border border-slate-200 p-5">
                        <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
                            <div className="relative flex-1 w-full lg:max-w-md">
                                <div className="absolute left-0 top-0 bottom-0 w-11 bg-emerald-500/10 rounded-l-xl flex items-center justify-center text-emerald-500 pointer-events-none">
                                    <Search size={17} />
                                </div>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by admin name, email, code or hostel..."
                                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all font-semibold text-slate-700"
                                />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {FILTERS.map((f) => (
                                    <button
                                        key={f.key}
                                        onClick={() => setFilter(f.key)}
                                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                                            filter === f.key
                                                ? 'bg-slate-900 text-white shadow-md'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Admin sections */}
                    {loading && !data ? (
                        <div className="bg-white rounded-3xl border border-slate-200 p-16 flex flex-col items-center gap-3">
                            <Loader2 size={28} className="animate-spin text-emerald-500" />
                            <p className="font-bold text-slate-500">Loading subscription statuses...</p>
                        </div>
                    ) : filteredSections.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center">
                            <Building2 className="mx-auto text-slate-300 mb-2" size={40} />
                            <p className="font-bold text-slate-500">No matching subscriptions found.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {filteredSections.map((sec) => (
                                <div key={sec.admin_id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                                    {/* Admin header */}
                                    <div className="px-5 py-4 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-lg shrink-0 overflow-hidden">
                                                {sec.admin_profile_url ? (
                                                    <img src={sec.admin_profile_url} alt={sec.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    (sec.name || 'A').charAt(0).toUpperCase()
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-extrabold text-slate-900">{sec.name}</span>
                                                    {sec.is_blocked && (
                                                        <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-600 text-[9px] font-black uppercase">Blocked</span>
                                                    )}
                                                </div>
                                                <div className="text-[11px] font-semibold text-slate-400 truncate">{sec.email} · Code: {sec.admin_code}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 flex-wrap text-[10px] font-black">
                                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">{sec.hostel_count} Hostel{sec.hostel_count === 1 ? '' : 's'}</span>
                                            {sec.counts.active > 0 && <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">{sec.counts.active} Active</span>}
                                            {sec.counts.expiring > 0 && <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700">{sec.counts.expiring} Expiring</span>}
                                            {sec.counts.expired > 0 && <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700">{sec.counts.expired} Expired</span>}
                                            {sec.counts.none > 0 && <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500">{sec.counts.none} No Plan</span>}
                                            <button 
                                                onClick={() => setHistoryModal({ isOpen: true, adminId: sec.admin_id, hostelId: null, adminName: sec.name, hostelName: '' })}
                                                className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-colors ml-1" 
                                                title="View all purchase history"
                                            >
                                                <MoreVertical size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Hostel rows */}
                                    <div className="divide-y divide-slate-100">
                                        {sec.hostels.map((r) => {
                                            const meta = STATUS_META[r.status];
                                            const isManual = r.source === 'manual';
                                            const isRevoked = r.grant_status === 'revoked';
                                            const dl = r.end_date ? daysLeft(r.end_date) : null;
                                            return (
                                                <div key={r.hostel_id} className={`px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/60 ${meta.dot === 'bg-red-500' ? 'bg-red-50/30' : ''}`}>
                                                    {/* Left: hostel + plan */}
                                                    <div className="flex items-start gap-3 min-w-0">
                                                        <span className={`w-1.5 self-stretch rounded-full ${meta.dot} shrink-0`} />
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span className="font-bold text-slate-800">{r.name}</span>
                                                                {r.address && <span className="text-[10px] font-semibold text-slate-400 truncate max-w-[200px]">{r.address}</span>}
                                                            </div>
                                                            <div className="flex items-center gap-2 flex-wrap mt-1.5">
                                                                <span className="text-sm font-black text-slate-900">{r.plan_name || 'No Plan Yet'}</span>
                                                                {r.months ? (
                                                                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{r.months} Month{r.months === 1 ? '' : 's'}</span>
                                                                ) : null}
                                                                {isRevoked ? (
                                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-700" title={r.grant_reason ? `Reason: ${r.grant_reason}` : ''}>
                                                                        Revoked
                                                                    </span>
                                                                ) : isManual ? (
                                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-violet-100 text-violet-700" title={r.grant_reason ? `Reason: ${r.grant_reason}` : `Granted by ${r.granted_by_name || 'Master Admin'}`}>
                                                                        Manual · {r.granted_by_name || 'Master'}
                                                                    </span>
                                                                ) : r.plan_name ? (
                                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-100 text-indigo-700">Paid</span>
                                                                ) : null}
                                                                {r.order_count > 0 && (
                                                                    <span className="text-[10px] font-bold text-slate-400">{r.order_count} Paid Order{r.order_count === 1 ? '' : 's'}</span>
                                                                )}
                                                            </div>
                                                            {/* Coverage window */}
                                                            {r.start_date && r.end_date ? (
                                                                <div className="flex items-center gap-1.5 mt-1.5 text-[11px] font-semibold text-slate-500">
                                                                    <CalendarDays size={12} className="text-slate-400" />
                                                                    {fmtDate(r.start_date)} → {fmtDate(r.end_date)}
                                                                </div>
                                                            ) : (
                                                                <div className="text-[11px] font-semibold text-slate-400 mt-1.5">No plan purchased yet for this property.</div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Right: status */}
                                                    <div className="flex items-center gap-3 shrink-0 pl-4 md:pl-0">
                                                        {r.status === 'active' && dl !== null && (
                                                            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                                                                <CheckCircle2 size={13} className="text-emerald-500" />
                                                                {dl} days left
                                                            </span>
                                                        )}
                                                        {r.status === 'expiring' && dl !== null && (
                                                            <span className="text-[11px] font-black text-amber-600 flex items-center gap-1">
                                                                <AlertTriangle size={13} />
                                                                Only {dl} days left!
                                                            </span>
                                                        )}
                                                        <div className="text-right">
                                                            <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wide ${meta.cls}`}>
                                                                {meta.text}
                                                            </span>
                                                            <div className="text-[10px] font-semibold text-slate-400 mt-0.5">{meta.desc}</div>
                                                        </div>
                                                        <button 
                                                            onClick={() => setHistoryModal({ isOpen: true, adminId: sec.admin_id, hostelId: r.hostel_id, adminName: sec.name, hostelName: r.name })}
                                                            className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-colors ml-2" 
                                                            title="View property purchase history"
                                                        >
                                                            <MoreVertical size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}

                            {/* Infinite scroll sentinel + loader */}
                            {hasMore && (
                                <div ref={sentinelRef} className="flex flex-col items-center gap-2 py-6">
                                    {loadingMore ? (
                                        <>
                                            <Loader2 size={20} className="animate-spin text-emerald-500" />
                                            <p className="text-[11px] font-bold text-slate-400">Loading more admins...</p>
                                        </>
                                    ) : (
                                        <p className="text-[11px] font-bold text-slate-400">Scroll down to load more</p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Footer */}
                    <div className="mt-4 text-[11px] font-semibold text-slate-400">
                        Showing {totalShown} hostels · {loadedAdmins} of {totalAdmins} admins loaded{hasMore ? ' · scroll down for more' : ''} · Auto-updates in realtime on grants, revokes and paid confirmations
                    </div>
                </div>
            </main>
            <MasterPurchaseHistoryModal 
                {...historyModal}
                onClose={() => setHistoryModal(prev => ({ ...prev, isOpen: false }))}
            />
            <MasterToast message={toast} />
        </MasterAdminLayout>
    );
}
