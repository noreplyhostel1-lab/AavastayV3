import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldAlert, Building2, Ban, ShieldCheck, CheckCircle2, Loader2, PauseCircle } from 'lucide-react';
import { supabase } from '@/services/supabase';
import ConfirmationModal from '@/components/ConfirmationModal';

export default function BlockAdminModal({ isOpen, onClose, admin, onSimulateAction, onUpdateAdmin, onUpdateHostel }) {
    // Local state for simulation purposes. In a real scenario, this would reflect the DB state.
    const [isFullyBlocked, setIsFullyBlocked] = useState(false);
    const [blockedHostels, setBlockedHostels] = useState(new Set());
    const [updating, setUpdating] = useState(false);
    // null = no confirmation open, true = confirming BLOCK, false = confirming UNBLOCK
    const [pendingFullBlockAction, setPendingFullBlockAction] = useState(null);
    const [pendingHostelBlockAction, setPendingHostelBlockAction] = useState(null);
    const [confirming, setConfirming] = useState(false);

    // Initialize state from database values
    useEffect(() => {
        if (admin) {
            setIsFullyBlocked(!!admin.is_blocked);
            const blockedSet = new Set();
            admin.hostels?.forEach(h => {
                if (h.is_blocked) blockedSet.add(h.id);
            });
            setBlockedHostels(blockedSet);
        }
    }, [admin]);

    // Reset any pending confirmation when the modal closes
    useEffect(() => {
        if (!isOpen) {
            setPendingFullBlockAction(null);
            setPendingHostelBlockAction(null);
        }
    }, [isOpen]);

    if (!isOpen || !admin) return null;

    const requestFullBlockToggle = () => {
        setPendingFullBlockAction(!isFullyBlocked);
    };

    const confirmFullBlockToggle = async () => {
        const newState = pendingFullBlockAction;
        setConfirming(true);
        setUpdating(true);

        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_set_admin_block', {
                p_admin_id: admin.id,
                p_is_blocked: newState
            });

            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error || 'Failed to update block status.');

            setIsFullyBlocked(newState);
            setPendingFullBlockAction(null);
            
            if (onUpdateAdmin) {
                onUpdateAdmin(admin.id, newState);
            }

            onSimulateAction(
                newState 
                    ? `Subscription Expired / Admin ${admin.name} Fully Blocked` 
                    : `Admin ${admin.name} Unblocked`
            );
        } catch (err) {
            console.error("Error updating admin block status:", err);
            onSimulateAction("Error: Failed to update block status.");
        } finally {
            setConfirming(false);
            setUpdating(false);
        }
    };

    const toggleHostelBlock = async (hostelId, hostelName, newState) => {
        setUpdating(true);

        try {
            const { data, error } = await supabase.rpc('rpc_master_admin_set_hostel_block', {
                p_hostel_id: hostelId,
                p_is_blocked: newState
            });

            if (error) throw error;
            if (data && !data.ok) throw new Error(data.error || 'Failed to update block status.');

            const newBlockedHostels = new Set(blockedHostels);
            if (newState) {
                newBlockedHostels.add(hostelId);
                onSimulateAction(`Blocked hostel: ${hostelName}`);
            } else {
                newBlockedHostels.delete(hostelId);
                onSimulateAction(`Unblocked hostel: ${hostelName}`);
            }
            setBlockedHostels(newBlockedHostels);
            setPendingHostelBlockAction(null);
            
            if (onUpdateHostel) {
                onUpdateHostel(admin.id, hostelId, newState);
            }
        } catch (err) {
            console.error("Error updating hostel block status:", err);
            onSimulateAction("Error: Failed to update block status.");
        } finally {
            setUpdating(false);
        }
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 sm:p-6">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
                />
                
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50">
                        <div>
                            <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                                <ShieldAlert className="text-red-500" size={24} />
                                Access Control Management
                            </h2>
                            <p className="text-sm font-medium text-slate-500 mt-1">
                                Managing access for: <span className="text-slate-700 font-bold">{admin.name}</span>
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <div className="overflow-y-auto p-6 flex-1 bg-[#F8FAFC]">
                        {/* Master Kill Switch (disabled while the account is ON HOLD - hold is the tree top) */}
                        <div className={`p-6 rounded-2xl border-2 transition-all duration-300 ${admin.is_hold ? 'bg-amber-50 border-amber-200' : isFullyBlocked ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200 shadow-sm'}`}>
                            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                                <div className="flex items-start gap-4">
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${admin.is_hold ? 'bg-amber-100 text-amber-600' : isFullyBlocked ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'}`}>
                                        {admin.is_hold ? <PauseCircle size={24} /> : isFullyBlocked ? <Ban size={24} /> : <ShieldCheck size={24} />}
                                    </div>
                                    <div>
                                        <h3 className={`font-bold text-lg ${admin.is_hold ? 'text-amber-700' : isFullyBlocked ? 'text-red-700' : 'text-slate-800'}`}>
                                            {admin.is_hold ? 'Account On Hold' : isFullyBlocked ? 'Account Suspended' : 'Full Admin Access'}
                                        </h3>
                                        <p className="text-sm text-slate-500 mt-1 max-w-md">
                                            {admin.is_hold
                                                ? 'This account is currently ON HOLD (top of the access tree). The full access block is automatically turned off while the hold is active - release the hold to manage the block status.'
                                                : 'Blocking the admin completely restricts their tenants and staff from logging in ("Temporarily Down"). Admin can only access dashboard.'}
                                        </p>
                                    </div>
                                </div>
                                
                                {admin.is_hold ? (
                                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-100 text-amber-700 text-xs font-black uppercase tracking-wide shrink-0">
                                        <PauseCircle size={14} /> On Hold
                                    </span>
                                ) : (
                                    <button
                                        onClick={requestFullBlockToggle}
                                        disabled={updating}
                                        className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 shrink-0 disabled:opacity-50 ${isFullyBlocked ? 'bg-red-500' : 'bg-slate-300'}`}
                                    >
                                        <span
                                            className={`inline-block h-6 w-6 transform rounded-full bg-white transition duration-200 ease-in-out shadow-sm flex items-center justify-center ${isFullyBlocked ? 'translate-x-7' : 'translate-x-1'}`}
                                        >
                                            {updating && <Loader2 size={12} className="animate-spin text-slate-400" />}
                                        </span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Per-Hostel Blocking List */}
                        <div className={`mt-6 transition-all duration-300 ${isFullyBlocked ? 'opacity-50 pointer-events-none' : ''}`}>
                            <h3 className="font-bold text-slate-700 mb-4 px-2">Individual Property Access</h3>
                            
                            {admin.hostels && admin.hostels.length > 0 ? (
                                <div className="grid gap-3">
                                    {admin.hostels.map(hostel => {
                                        const isBlocked = blockedHostels.has(hostel.id);
                                        return (
                                            <div key={hostel.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center border border-slate-100 text-slate-400">
                                                        <Building2 size={20} />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-slate-800">{hostel.name}</div>
                                                        <div className="text-xs font-semibold mt-0.5 flex items-center gap-1">
                                                            {isBlocked ? (
                                                                <span className="text-red-500 flex items-center gap-1"><Ban size={12}/> Suspended</span>
                                                            ) : (
                                                                <span className="text-emerald-500 flex items-center gap-1"><CheckCircle2 size={12}/> Active</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                <button
                                                    onClick={() => {
                                                        setPendingHostelBlockAction({
                                                            id: hostel.id,
                                                            name: hostel.name,
                                                            newState: !isBlocked
                                                        });
                                                    }}
                                                    disabled={updating}
                                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none shrink-0 disabled:opacity-50 ${isBlocked ? 'bg-red-500' : 'bg-emerald-500'}`}
                                                >
                                                    <span
                                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition duration-200 ease-in-out shadow-sm flex items-center justify-center ${isBlocked ? 'translate-x-6' : 'translate-x-1'}`}
                                                    >
                                                        {updating && <Loader2 size={10} className="animate-spin text-slate-400" />}
                                                    </span>
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-500">
                                    This admin has no properties to manage.
                                </div>
                            )}
                        </div>
                    </div>
                </motion.div>

                {/* Rendered INSIDE the z-[100000] wrapper so the confirmation
                    always stacks on top of the BlockAdminModal card */}
                <ConfirmationModal
                    isOpen={pendingFullBlockAction !== null}
                    onClose={() => { if (!confirming) setPendingFullBlockAction(null); }}
                    onConfirm={confirmFullBlockToggle}
                    title={pendingFullBlockAction ? "Block This Admin?" : "Unblock This Admin?"}
                    message={pendingFullBlockAction
                        ? `This will immediately suspend "${admin?.name ?? 'this admin'}"'s account and block all their tenants and staff from logging in. The admin will only be able to access the dashboard.`
                        : `This will restore full access for "${admin?.name ?? 'this admin'}" immediately. Their tenants and staff will be able to log in again.`}
                    confirmText={pendingFullBlockAction ? "Yes, Block Admin" : "Yes, Unblock Admin"}
                    cancelText="Cancel"
                    isLoading={confirming}
                    isDestructive={!!pendingFullBlockAction}
                />

                <ConfirmationModal
                    isOpen={pendingHostelBlockAction !== null}
                    onClose={() => { if (!updating) setPendingHostelBlockAction(null); }}
                    onConfirm={() => toggleHostelBlock(pendingHostelBlockAction.id, pendingHostelBlockAction.name, pendingHostelBlockAction.newState)}
                    title={pendingHostelBlockAction?.newState ? "Suspend Property?" : "Restore Property?"}
                    message={pendingHostelBlockAction?.newState
                        ? `Are you sure you want to suspend access to "${pendingHostelBlockAction?.name}"? Its tenants and staff will not be able to log in.`
                        : `Are you sure you want to restore access to "${pendingHostelBlockAction?.name}"?`}
                    confirmText={pendingHostelBlockAction?.newState ? "Yes, Suspend" : "Yes, Restore"}
                    cancelText="Cancel"
                    isLoading={updating}
                    isDestructive={!!pendingHostelBlockAction?.newState}
                />
            </div>
        </AnimatePresence>
    );
}
