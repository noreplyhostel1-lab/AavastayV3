import React, { useState, useEffect, useCallback, useRef } from 'react';
import { X, Loader2, CalendarDays, CheckCircle2, AlertTriangle, ShieldCheck, CreditCard, Ban } from 'lucide-react';
import { supabase } from '@/services/supabase';

const PAGE_SIZE = 20;

export default function MasterPurchaseHistoryModal({ isOpen, onClose, adminId, hostelId, adminName, hostelName }) {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [total, setTotal] = useState(0);

    const scrollRef = useRef(null);
    const sentinelRef = useRef(null);
    const busyRef = useRef(false);

    const fetchHistory = useCallback(async (isLoadMore = false) => {
        if (!adminId || !isOpen) return;
        if (busyRef.current) return;
        busyRef.current = true;

        if (isLoadMore) {
            setLoadingMore(true);
        } else {
            setLoading(true);
            setHistory([]);
        }

        try {
            const offset = isLoadMore ? history.length : 0;
            const { data, error } = await supabase.rpc('rpc_master_admin_get_purchase_history', {
                p_admin_id: adminId,
                p_hostel_id: hostelId || null,
                p_limit: PAGE_SIZE,
                p_offset: offset
            });

            if (error) throw error;

            if (data && data.ok) {
                setHistory(prev => isLoadMore ? [...prev, ...(data.history || [])] : (data.history || []));
                setHasMore(data.has_more);
                setTotal(data.total);
            }
        } catch (err) {
            console.error('Error fetching purchase history:', err);
        } finally {
            setLoading(false);
            setLoadingMore(false);
            busyRef.current = false;
        }
    }, [adminId, hostelId, isOpen, history.length]);

    // Initial load when modal opens
    useEffect(() => {
        if (isOpen) {
            fetchHistory(false);
        } else {
            setHistory([]);
            setHasMore(false);
            setTotal(0);
        }
    }, [isOpen, adminId, hostelId]); // Intentionally omitting fetchHistory to avoid loops

    // Infinite scroll observer
    useEffect(() => {
        const sentinel = sentinelRef.current;
        const root = scrollRef.current;
        if (!sentinel || !root || !isOpen) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !busyRef.current) {
                    fetchHistory(true);
                }
            },
            { root, rootMargin: '100px' }
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [fetchHistory, hasMore, isOpen]);

    if (!isOpen) return null;

    const formatDate = (dateString) => {
        if (!dateString) return '—';
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className="fixed inset-0 z-[100] flex justify-end">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
                onClick={onClose}
            />

            {/* Sidebar */}
            <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                {/* Header */}
                <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between bg-slate-50">
                    <div>
                        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                            <CalendarDays size={20} className="text-emerald-500" />
                            Purchase History
                        </h2>
                        <p className="text-sm font-semibold text-slate-500 mt-1 line-clamp-1">
                            {hostelId ? (
                                <>History for <span className="text-slate-700">{hostelName}</span></>
                            ) : (
                                <>All properties for <span className="text-slate-700">{adminName}</span></>
                            )}
                        </p>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-2 -mr-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 bg-slate-50">
                    {loading && !history.length ? (
                        <div className="flex flex-col items-center justify-center h-40 gap-3">
                            <Loader2 size={28} className="animate-spin text-emerald-500" />
                            <p className="text-sm font-bold text-slate-400">Loading history...</p>
                        </div>
                    ) : history.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 text-center">
                            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                                <CalendarDays size={24} className="text-slate-300" />
                            </div>
                            <p className="font-bold text-slate-500">No purchase history found.</p>
                        </div>
                    ) : (
                        <div className="relative">
                            {/* Timeline line */}
                            <div className="absolute top-0 bottom-0 left-5 w-px bg-slate-200" />

                            <div className="space-y-6">
                                {history.map((entry, idx) => {
                                    const isManual = entry.source === 'manual';
                                    const isRevoked = !!entry.revoked_at;
                                    const isFailed = entry.order_status === 'failed';

                                    let icon = <CreditCard size={14} />;
                                    let iconBg = 'bg-indigo-100 text-indigo-600';
                                    let titleColor = 'text-slate-800';
                                    
                                    if (isManual) {
                                        icon = <ShieldCheck size={14} />;
                                        iconBg = 'bg-violet-100 text-violet-600';
                                    }
                                    if (isRevoked) {
                                        icon = <Ban size={14} />;
                                        iconBg = 'bg-rose-100 text-rose-600';
                                        titleColor = 'text-slate-500 line-through';
                                    } else if (isFailed) {
                                        icon = <AlertTriangle size={14} />;
                                        iconBg = 'bg-red-100 text-red-600';
                                    } else if (!isManual) {
                                        icon = <CheckCircle2 size={14} />;
                                        iconBg = 'bg-emerald-100 text-emerald-600';
                                    }

                                    return (
                                        <div key={entry.order_id || idx} className="relative pl-12">
                                            {/* Timeline dot */}
                                            <div className={`absolute left-2.5 top-1 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center border-2 border-slate-50 ${iconBg} z-10`}>
                                                {icon}
                                            </div>

                                            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                                <div className="flex items-start justify-between gap-2 mb-2">
                                                    <div>
                                                        <h4 className={`text-sm font-black ${titleColor}`}>
                                                            {entry.plan_name} 
                                                            {entry.months > 0 && <span className="ml-2 text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md no-underline">{entry.months} Months</span>}
                                                        </h4>
                                                        {!hostelId && (
                                                            <div className="text-[11px] font-bold text-slate-500 mt-0.5">
                                                                Property: <span className="text-slate-700">{entry.hostel_name}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="text-right shrink-0">
                                                        <div className="text-sm font-black text-slate-900">
                                                            {isManual ? 'FREE' : `₹${entry.grand_total}`}
                                                        </div>
                                                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                                                            {isManual ? 'Manual Grant' : 'Paid Order'}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100">
                                                    <div>
                                                        <div className="text-[10px] font-semibold text-slate-400">Date</div>
                                                        <div className="text-xs font-bold text-slate-700">{formatDate(entry.paid_at || entry.created_at)}</div>
                                                    </div>
                                                    {entry.activated_start && entry.activated_end && (
                                                        <div>
                                                            <div className="text-[10px] font-semibold text-slate-400">Coverage Window</div>
                                                            <div className="text-xs font-bold text-slate-700">
                                                                {new Date(entry.activated_start).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} 
                                                                {' → '} 
                                                                {new Date(entry.activated_end).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Extra contexts (Revoked, Failed, Manual reasons) */}
                                                {isRevoked && (
                                                    <div className="mt-3 p-2 bg-rose-50 border border-rose-100 rounded-xl">
                                                        <div className="text-[10px] font-black text-rose-700 uppercase mb-0.5 flex items-center gap-1">
                                                            <Ban size={10} /> Revoked by {entry.revoked_by_name || 'Admin'}
                                                        </div>
                                                        <div className="text-[11px] font-semibold text-rose-600">
                                                            On {formatDate(entry.revoked_at)}
                                                        </div>
                                                    </div>
                                                )}
                                                {isManual && !isRevoked && entry.granted_by_name && (
                                                    <div className="mt-3 text-[11px] font-semibold text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                        <span className="font-bold text-slate-700">Granted by:</span> {entry.granted_by_name}
                                                        {entry.granted_reason && <span> &middot; {entry.granted_reason}</span>}
                                                    </div>
                                                )}
                                                {isFailed && (
                                                    <div className="mt-3 text-[11px] font-black text-red-600 bg-red-50 p-2 rounded-lg border border-red-100 flex items-center gap-1">
                                                        <AlertTriangle size={12} /> Payment Failed or Cancelled
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Infinite scroll sentinel + loader */}
                            {hasMore && (
                                <div ref={sentinelRef} className="flex flex-col items-center gap-2 py-6 pl-12">
                                    {loadingMore ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin text-emerald-500" />
                                            <p className="text-[10px] font-bold text-slate-400">Loading more...</p>
                                        </>
                                    ) : (
                                        <p className="text-[10px] font-bold text-slate-400">Scroll for more</p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
                
                {/* Footer stats */}
                {!loading && history.length > 0 && (
                    <div className="px-6 py-4 bg-white border-t border-slate-100 text-center">
                        <p className="text-[11px] font-bold text-slate-500">
                            Showing {history.length} of {total} {total === 1 ? 'record' : 'records'}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
