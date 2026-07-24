import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import { X, Search, FileText, IndianRupee, Loader2 } from 'lucide-react';
import ReactDOM from 'react-dom';
import { supabase } from '@/services/supabase';
export default function PenaltyModal({ isOpen, onClose }) {
    const [studentId, setStudentId] = useState('');
    const [reason, setReason] = useState('');
    const [amount, setAmount] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Mobile drag states
    const controls = useAnimation();
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (isOpen) {
            controls.start({ y: 0 });
            setStudentId('');
            setReason('');
            setAmount('');
        }
    }, [isOpen, controls]);

    const handleDragEnd = (event, info) => {
        const threshold = 100;
        if (info.offset.y > threshold || info.velocity.y > 500) {
            onClose();
        } else {
            controls.start({ y: 0 });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const { data, error } = await supabase.rpc('rpc_warden_propose_penalty', {
                p_local_tenant_id: studentId,
                p_amount: Number(amount),
                p_reason: reason
            });
            if (error) throw error;
            if (!data.success) throw new Error(data.error || 'Failed to add penalty');
            
            // Success
            alert(data.message);
            onClose();
        } catch (err) {
            alert(err.message || 'Something went wrong');
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    const modalContent = (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-end lg:items-center justify-center pointer-events-none">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm pointer-events-auto"
                        onClick={onClose}
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.95, y: 20 }}
                        animate={isMobile ? controls : { opacity: 1, scale: 1, y: 0 }}
                        exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                        drag={isMobile ? "y" : false}
                        dragConstraints={isMobile ? { top: 0, bottom: 0 } : false}
                        dragElastic={isMobile ? 0.2 : 0}
                        onDragEnd={isMobile ? handleDragEnd : undefined}
                        className="relative w-full lg:max-w-md bg-white dark:bg-slate-900 rounded-t-[2rem] lg:rounded-[2rem] shadow-2xl pointer-events-auto flex flex-col lg:max-h-[90vh] lg:m-4"
                    >
                        {/* Mobile Drag Handler */}
                        <div className="lg:hidden w-full h-1.5 flex justify-center pt-3 pb-5 shrink-0 cursor-grab active:cursor-grabbing">
                            <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full" />
                        </div>

                        {/* Header */}
                        <div className="px-6 lg:pt-6 pb-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 shrink-0">
                            <div>
                                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Add Penalty</h3>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">Penalize a student for damages</p>
                            </div>
                            <button
                                onClick={onClose}
                                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6 overflow-y-auto">
                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Student ID</label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            required
                                            value={studentId}
                                            onChange={(e) => setStudentId(e.target.value.toUpperCase())}
                                            placeholder="e.g. A1A"
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-3 px-4 pl-10 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all uppercase placeholder:normal-case placeholder:font-medium placeholder:text-slate-400"
                                        />
                                        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Reason for Penalty</label>
                                    <div className="relative">
                                        <textarea
                                            required
                                            rows={2}
                                            value={reason}
                                            onChange={(e) => setReason(e.target.value)}
                                            placeholder="e.g. Broken chair in room"
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-3 px-4 pl-10 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none placeholder:font-medium placeholder:text-slate-400"
                                        />
                                        <FileText size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Amount (₹)</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="0.00"
                                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-3 px-4 pl-10 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all placeholder:font-medium placeholder:text-slate-400"
                                        />
                                        <IndianRupee size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    </div>
                                </div>

                                <div className="pt-2">
                                    <button
                                        type="submit"
                                        disabled={submitting || !studentId || !reason || !amount}
                                        className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-rose-600/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                    >
                                        {submitting ? <Loader2 className="animate-spin" size={18} /> : null}
                                        {submitting ? "Adding Penalty..." : "Add Penalty"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );

    return ReactDOM.createPortal(modalContent, document.body);
}
