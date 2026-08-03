import React, { useState, useEffect } from 'react';
import { CheckCircle2, Clock, ShieldCheck, User } from 'lucide-react';
import { supabase } from '@/services/supabase';

export default function VisitorPassTraceTimeline({ pass }) {
    const [reviewers, setReviewers] = useState({});
    const [loadingReviewers, setLoadingReviewers] = useState(false);

    useEffect(() => {
        if (!pass) return;

        const fetchReviewers = async () => {
            const userIds = [pass.approved_by, pass.rejected_by, pass.verified_by].filter(Boolean);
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
                    // Fallback
                    const idFilterStr = uniqueIds.join(',');
                    const [staffRes, adminRes] = await Promise.all([
                        supabase.from('staff_records').select('id, user_id, full_name, local_staff_id, staff_role').or(`user_id.in.(${idFilterStr}),id.in.(${idFilterStr})`),
                        supabase.from('admins').select('id, name').in('id', uniqueIds)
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
                }

                setReviewers(map);
            } catch (err) {
                console.error("Error fetching trace reviewers:", err);
            } finally {
                setLoadingReviewers(false);
            }
        };

        fetchReviewers();
    }, [pass]);

    if (!pass || pass.status === 'Pending') return null;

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
            subtext = reviewer.role + ' · ' + reviewer.staffId;
        }
        return { text, subtext };
    };

    return (
        <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-6">
                <ShieldCheck size={18} className="text-indigo-500" />
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Visitor Pass Audit Trail</h3>
            </div>
            
            <div className="relative pl-4 space-y-8">
                <div className="relative">
                    <div className={"absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm z-10 " + getTimelineStyle('done').dot} />
                    <div className={"absolute -left-[17px] top-4 w-[2px] h-[calc(100%+32px)] -z-0 " + getTimelineStyle('done').line} />

                    <h5 className="text-[13px] font-black text-slate-800">Pass Requested</h5>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">{formatDate(pass.created_at)}</p>
                </div>

                <div className="relative">
                    <div className={"absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm z-10 " + (pass.status === 'Pending' ? getTimelineStyle('active').dot : pass.rejected_at ? getTimelineStyle('rejected').dot : getTimelineStyle('done').dot)} />
                    <div className={"absolute -left-[17px] top-4 w-[2px] h-[calc(100%+32px)] -z-0 " + (pass.status === 'Pending' ? getTimelineStyle('pending').line : pass.rejected_at ? 'bg-transparent' : getTimelineStyle('done').line)} />

                    <h5 className="text-[13px] font-black text-slate-800">
                        {pass.status === 'Pending' ? 'Pending Review' : pass.rejected_at ? 'Pass Rejected' : 'Pass Approved'}
                    </h5>

                    {pass.status === 'Pending' ? (
                        <p className="text-xs font-semibold text-slate-400 mt-0.5">Waiting for administration response.</p>
                    ) : (
                        <div className="mt-2.5 bg-slate-50/70 p-3 rounded-xl border border-slate-100 shadow-sm">
                            <div className="flex flex-col gap-2">
                                {(() => {
                                    const reviewer = getReviewerInfo(pass.rejected_by || pass.approved_by);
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
                                    ) : (
                                        <div className="flex items-start gap-2">
                                            <div className="w-6 h-6 bg-indigo-50 rounded-full flex shrink-0 items-center justify-center p-1 border border-indigo-100">
                                                <User size={12} className="text-indigo-600" />
                                            </div>
                                            <div>
                                                <span className="text-slate-400 uppercase tracking-widest text-[8px] font-black block mb-0.5">Reviewed By</span>
                                                <p className="text-[11px] font-black text-slate-800 leading-none">Management / System</p>
                                            </div>
                                        </div>
                                    );
                                })()}

                                <div className="flex items-center gap-1.5 mt-0.5">
                                    <Clock size={12} className="text-slate-400" />
                                    <span className="text-[11px] font-semibold text-slate-500">{formatDate(pass.rejected_at || pass.approved_at)}</span>
                                </div>

                                {pass.admin_remarks && (
                                    <div className={"mt-1.5 text-xs font-semibold p-2.5 rounded-lg border leading-relaxed " + (pass.rejected_at ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-emerald-50 border-emerald-100 text-emerald-700')}>
                                        <q>{pass.admin_remarks}</q>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {!pass.rejected_at && (
                    <div className="relative">
                        <div className={"absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm z-10 " + (pass.status === 'Used' || pass.status === 'Checked-In' || pass.status === 'Checked-Out' ? getTimelineStyle('done').dot : pass.status === 'Expired' ? getTimelineStyle('rejected').dot : pass.status === 'Approved' ? getTimelineStyle('active').dot : getTimelineStyle('pending').dot)} />

                        <h5 className="text-[13px] font-black text-slate-800">
                            {pass.status === 'Expired' ? 'Pass Expired' : 'Entry Verification'}
                        </h5>

                        {pass.status === 'Used' || pass.status === 'Checked-In' || pass.status === 'Checked-Out' ? (
                            <div className="mt-2.5 bg-emerald-50/40 p-3 rounded-xl border border-emerald-100 shadow-sm flex flex-col gap-2">
                                {(() => {
                                    const scanner = getReviewerInfo(pass.verified_by);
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
                                    ) : (
                                        <div className="flex items-start gap-2">
                                            <div className="w-6 h-6 bg-emerald-100 rounded-full flex shrink-0 items-center justify-center p-1">
                                                <CheckCircle2 size={12} className="text-emerald-600" />
                                            </div>
                                            <div>
                                                <span className="text-emerald-600/80 uppercase tracking-widest text-[8px] font-black block mb-0.5">Scanned By</span>
                                                <p className="text-[11px] font-black text-emerald-900 leading-none">Security System</p>
                                            </div>
                                        </div>
                                    );
                                })()}
                                <div className="flex items-center gap-1.5 mt-0.5">
                                    <Clock size={12} className="text-emerald-500/70" />
                                    <span className="text-[11px] font-semibold text-emerald-700">{formatDate(pass.verified_at)}</span>
                                </div>
                            </div>
                        ) : pass.status === 'Expired' ? (
                            <div className="mt-2 bg-rose-50 p-2 rounded-lg border border-rose-100 text-xs font-semibold text-rose-600">
                                Pass expired without verification. <br /> ({formatDate(pass.expired_at)})
                            </div>
                        ) : pass.status === 'Approved' ? (
                            <p className="text-xs font-semibold text-slate-400 mt-0.5">Awaiting QR scan at the gate.</p>
                        ) : (
                            <p className="text-xs font-semibold text-slate-300 mt-0.5">Pending approval first.</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
