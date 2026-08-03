import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Clock, ShieldCheck, User, Calendar } from 'lucide-react';
import { supabase } from '@/services/supabase';

export default function LeaveTraceModal({ isOpen, onClose, leave }) {
    const [reviewers, setReviewers] = useState({});
    const [loadingReviewers, setLoadingReviewers] = useState(false);

    useEffect(() => {
        if (!isOpen || !leave) return;

        const fetchReviewers = async () => {
            const userIds = [leave.approved_by, leave.rejected_by, leave.verified_by].filter(Boolean);
            if (userIds.length === 0) return;

            setLoadingReviewers(true);
            try {
                const uniqueIds = [...new Set(userIds)];
                const map = {};

                // 1. Try RPC first (SECURITY DEFINER, bypasses RLS)
                const { data: rpcData, error: rpcError } = await supabase.rpc('rpc_get_reviewer_details', {
                    p_user_ids: uniqueIds
                });

                if (!rpcError && rpcData && rpcData.length > 0) {
                    rpcData.forEach(item => {
                        map[item.user_id] = {
                            name: item.full_name,
                            role: item.role_name || 'Staff',
                            staffId: item.staff_id || null
                        };
                    });
                } else {
                    // 2. Direct client fallback with correct column names (staff_role, full_name, local_staff_id, name)
                    const idFilterStr = uniqueIds.join(',');
                    const [staffRes, adminRes, profileRes] = await Promise.all([
                        supabase.from('staff_records').select('id, user_id, full_name, local_staff_id, staff_role').or(`user_id.in.(${idFilterStr}),id.in.(${idFilterStr})`),
                        supabase.from('admins').select('id, name').in('id', uniqueIds),
                        supabase.from('profiles').select('id, name, role').in('id', uniqueIds)
                    ]);

                    if (staffRes.data) {
                        staffRes.data.forEach(s => {
                            const info = { name: s.full_name, role: s.staff_role || 'Warden', staffId: s.local_staff_id };
                            if (s.user_id) map[s.user_id] = info;
                            if (s.id) map[s.id] = info;
                        });
                    }

                    if (adminRes.data) {
                        adminRes.data.forEach(a => {
                            if (!map[a.id]) {
                                map[a.id] = { name: a.name, role: 'Admin', staffId: null };
                            }
                        });
                    }

                    if (profileRes.data) {
                        profileRes.data.forEach(p => {
                            if (!map[p.id]) {
                                map[p.id] = { name: p.name, role: p.role ? String(p.role).toUpperCase() : 'STAFF', staffId: null };
                            }
                        });
                    }
                }

                setReviewers(map);
            } catch (err) {
                console.error("Error fetching trace reviewers:", err);
            } finally {
                setLoadingReviewers(false);
            }
        };

        fetchReviewers();
    }, [isOpen, leave]);

    if (!isOpen || !leave) return null;

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString('en-GB', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: true
        });
    };

    const getTimelineStyle = (stepStatus) => {
        switch (stepStatus) {
            case 'done': return { dot: 'bg-emerald-500 border-emerald-200', line: 'bg-emerald-500', text: 'text-emerald-700' };
            case 'rejected': return { dot: 'bg-rose-500 border-rose-200', line: 'bg-rose-500', text: 'text-rose-700' };
            case 'active': return { dot: 'bg-amber-400 border-amber-200 animate-pulse', line: 'bg-slate-200', text: 'text-amber-600' };
            default: return { dot: 'bg-slate-200 border-slate-100', line: 'bg-slate-200', text: 'text-slate-400' };
        }
    };

    const getReviewerInfo = (userId) => {
        if (!userId) return null;
        if (loadingReviewers) return { text: 'Loading details...', subtext: null };
        const reviewer = reviewers[userId];
        if (!reviewer) return { text: 'Management / System', subtext: null };

        const text = reviewer.name || 'Management';
        let subtext = reviewer.role || 'Staff';
        if (reviewer.staffId) {
            subtext = `${reviewer.role || 'Warden'} · ${reviewer.staffId}`;
        }
        return { text, subtext };
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                    onClick={onClose}
                />

                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]"
                >
                    {/* Header */}
                    <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center border border-indigo-100">
                                <ShieldCheck size={20} className="text-indigo-600" />
                            </div>
                            <div>
                                <h2 className="text-lg font-[900] text-slate-800 leading-tight">Leave Audit Trail</h2>
                                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Application Lifecycle</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-full text-slate-500 hover:text-slate-700 transition-colors shadow-sm">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Content Section (Scrollable) */}
                    <div className="p-6 overflow-y-auto custom-scrollbar flex-1">

                        {/* Basic Info Summary */}
                        <div className="mb-8 bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center gap-4 shadow-inner">
                            {leave.tenant?._signed_photo_url ? (
                                <img src={leave.tenant._signed_photo_url} className="w-12 h-12 rounded-full object-cover shadow-sm bg-white border border-slate-200" alt="Tenant" />
                            ) : (
                                <div className="w-12 h-12 rounded-full bg-white border border-slate-200 text-slate-400 flex items-center justify-center">
                                    <User size={20} />
                                </div>
                            )}
                            <div>
                                <h4 className="text-[15px] font-black text-slate-800">{leave.tenant?.full_name || 'Unknown Student'}</h4>
                                <p className="text-xs font-bold text-slate-500 font-mono mt-0.5">{leave.local_tenant_id}</p>
                                <div className="text-xs font-semibold text-slate-600 mt-1.5 flex items-center gap-1.5 flex-wrap">
                                    <Calendar size={13} className="inline opacity-60" />
                                    {new Date(leave.from_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                                    <span className="opacity-50 mx-0.5">-&gt;</span>
                                    {new Date(leave.to_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                                </div>
                            </div>
                        </div>

                        {/* Timeline */}
                        <div className="relative pl-4 space-y-8">
                            {/* 1. Submitted */}
                            <div className="relative">
                                <div className={`absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm z-10 ${getTimelineStyle('done').dot}`} />
                                <div className={`absolute -left-[17px] top-4 w-[2px] h-[calc(100%+32px)] -z-0 ${getTimelineStyle('done').line}`} />

                                <h5 className="text-[13px] font-black text-slate-800">Application Submitted</h5>
                                <p className="text-xs font-semibold text-slate-500 mt-0.5">{formatDate(leave.submitted_at)}</p>
                            </div>

                            {/* 2. Review (Approve/Reject) */}
                            <div className="relative">
                                <div className={`absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm z-10 
                                    ${leave.status === 'Pending' ? getTimelineStyle('active').dot :
                                        leave.rejected_at ? getTimelineStyle('rejected').dot :
                                            getTimelineStyle('done').dot}`
                                } />
                                <div className={`absolute -left-[17px] top-4 w-[2px] h-[calc(100%+32px)] -z-0 
                                    ${leave.status === 'Pending' ? getTimelineStyle('pending').line :
                                        leave.rejected_at ? 'bg-transparent' :
                                            getTimelineStyle('done').line}`
                                } />

                                <h5 className="text-[13px] font-black text-slate-800">
                                    {leave.status === 'Pending' ? 'Pending Review' :
                                        leave.rejected_at ? 'Application Rejected' : 'Application Approved'}
                                </h5>

                                {leave.status === 'Pending' ? (
                                    <p className="text-xs font-semibold text-slate-400 mt-0.5">Waiting for administration response.</p>
                                ) : (
                                    <div className="mt-2.5 bg-slate-50/70 p-3 rounded-xl border border-slate-100 shadow-sm">
                                        <div className="flex flex-col gap-2">
                                            {(() => {
                                                const reviewer = getReviewerInfo(leave.rejected_by || leave.approved_by);
                                                return reviewer ? (
                                                    <div className="flex items-start gap-2">
                                                        <div className="w-6 h-6 bg-indigo-50 rounded-full flex shrink-0 items-center justify-center p-1 border border-indigo-100">
                                                            <User size={12} className="text-indigo-600" />
                                                        </div>
                                                        <div>
                                                            <span className="text-slate-400 uppercase tracking-widest text-[8px] font-black block mb-0.5">Reviewed By</span>
                                                            <p className="text-[11px] font-black text-slate-800 leading-none">{reviewer.text}</p>
                                                            {reviewer.subtext && (
                                                                <p className="text-[10px] font-extrabold text-indigo-600 font-mono tracking-wider mt-1">
                                                                    {reviewer.subtext}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : null;
                                            })()}

                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <Clock size={12} className="text-slate-400" />
                                                <span className="text-[11px] font-semibold text-slate-500">{formatDate(leave.rejected_at || leave.approved_at)}</span>
                                            </div>

                                            {leave.reviewer_remark && (
                                                <div className={`mt-1.5 text-xs font-semibold p-2.5 rounded-lg border leading-relaxed 
                                                    ${leave.rejected_at ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-emerald-50 border-emerald-100 text-emerald-700'}`}>
                                                    <q>{leave.reviewer_remark}</q>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 3. Verification (Hide if rejected) */}
                            {!leave.rejected_at && (
                                <div className="relative">
                                    <div className={`absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm z-10 
                                        ${leave.status === 'Verified' ? getTimelineStyle('done').dot :
                                            leave.status === 'Approved' ? getTimelineStyle('active').dot :
                                                getTimelineStyle('pending').dot}`
                                    } />

                                    <h5 className="text-[13px] font-black text-slate-800">Departure Verification</h5>

                                    {leave.status === 'Verified' ? (
                                        <div className="mt-2.5 bg-emerald-50/40 p-3 rounded-xl border border-emerald-100 shadow-sm flex flex-col gap-2">
                                            {(() => {
                                                const scanner = getReviewerInfo(leave.verified_by);
                                                return scanner ? (
                                                    <div className="flex items-start gap-2">
                                                        <div className="w-6 h-6 bg-emerald-100 rounded-full flex shrink-0 items-center justify-center p-1">
                                                            <CheckCircle2 size={12} className="text-emerald-600" />
                                                        </div>
                                                        <div>
                                                            <span className="text-emerald-600/80 uppercase tracking-widest text-[8px] font-black block mb-0.5">Scanned By</span>
                                                            <p className="text-[11px] font-black text-emerald-900 leading-none">{scanner.text}</p>
                                                            {scanner.subtext && (
                                                                <p className="text-[10px] font-extrabold text-emerald-700 font-mono tracking-wider mt-1">
                                                                    {scanner.subtext}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : null;
                                            })()}
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <Clock size={12} className="text-emerald-500/70" />
                                                <span className="text-[11px] font-semibold text-emerald-700">{formatDate(leave.verified_at)}</span>
                                            </div>
                                        </div>
                                    ) : leave.status === 'Approved' ? (
                                        <p className="text-xs font-semibold text-slate-400 mt-0.5">Awaiting QR scan at departure line.</p>
                                    ) : (
                                        <p className="text-xs font-semibold text-slate-300 mt-0.5">Pending approval first.</p>
                                    )}
                                </div>
                            )}

                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
