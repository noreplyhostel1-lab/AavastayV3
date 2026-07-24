import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Banknote, Calendar, UserSquare2, AlignLeft, Loader2 } from 'lucide-react';
import { supabase } from '@/services/supabase';

export default function GiveAdvanceModal({ isOpen, onClose, onAdvanceGiven }) {
    const [staffList, setStaffList] = useState([]);
    const [isLoadingStaff, setIsLoadingStaff] = useState(false);
    
    // Form State
    const [selectedStaffId, setSelectedStaffId] = useState('');
    const [amount, setAmount] = useState('');
    const [dateGiven, setDateGiven] = useState(new Date().toISOString().split('T')[0]);
    const [reason, setReason] = useState('');
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            const fetchStaff = async () => {
                setIsLoadingStaff(true);
                try {
                    const { data: { user } } = await supabase.auth.getUser();
                    if (!user) return;

                    const { data, error } = await supabase
                        .from('staff_records')
                        .select('id, full_name, staff_role')
                        .eq('admin_id', user.id)
                        .eq('status', 'Active')
                        .order('full_name', { ascending: true });

                    if (error) throw error;
                    setStaffList(data || []);
                } catch (err) {
                    console.error('Failed to fetch staff:', err);
                } finally {
                    setIsLoadingStaff(false);
                }
            };
            fetchStaff();
            
            // Reset form
            setSelectedStaffId('');
            setAmount('');
            setDateGiven(new Date().toISOString().split('T')[0]);
            setReason('');
            setError('');
        }
    }, [isOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!selectedStaffId) return setError('Please select a staff member.');
        if (!amount || isNaN(amount) || Number(amount) <= 0) return setError('Please enter a valid amount.');
        if (!dateGiven) return setError('Please select a date.');

        setIsSubmitting(true);
        try {
            const { data, error } = await supabase.rpc('rpc_give_staff_advance', {
                p_staff_id: selectedStaffId,
                p_amount: Number(amount),
                p_date: dateGiven,
                p_reason: reason || null
            });

            if (error) throw error;
            if (data && !data.success) throw new Error(data.error || 'Failed to record advance.');

            if (onAdvanceGiven) {
                onAdvanceGiven();
            }
            onClose();
        } catch (err) {
            console.error('Error recording advance:', err);
            setError(err.message || 'Something went wrong.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                    />
                    
                    <motion.div
                        drag="y"
                        dragConstraints={{ top: 0, bottom: 0 }}
                        dragElastic={0.2}
                        onDragEnd={(e, { offset, velocity }) => {
                            if (offset.y > 150 || velocity.y > 500) {
                                onClose();
                            }
                        }}
                        initial={{ opacity: 0, y: '100%' }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className="relative w-full max-w-md bg-white rounded-t-[2rem] sm:rounded-3xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
                    >
                        {/* Mobile Drag Handle */}
                        <div className="w-full flex justify-center pt-3 pb-1 bg-emerald-500 sm:hidden cursor-grab active:cursor-grabbing">
                            <div className="w-12 h-1.5 bg-white/40 rounded-full" />
                        </div>

                        {/* Header */}
                        <div className="bg-emerald-500 p-6 flex items-start justify-between">
                            <div>
                                <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                                    <Banknote size={24} /> Give Advance
                                </h3>
                                <p className="text-emerald-100 text-sm mt-1 font-medium">Record an advance payment to staff</p>
                            </div>
                            <button 
                                onClick={onClose}
                                className="p-2 bg-white/20 hover:bg-white/30 rounded-xl text-white transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6 overflow-y-auto">
                            {error && (
                                <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-bold border border-red-100 flex items-center gap-2">
                                    <X size={16} className="shrink-0" />
                                    <p>{error}</p>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-5">
                                {/* Staff Selection */}
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Select Staff</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                            <UserSquare2 size={18} />
                                        </div>
                                        <select
                                            value={selectedStaffId}
                                            onChange={(e) => setSelectedStaffId(e.target.value)}
                                            disabled={isLoadingStaff}
                                            className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all shadow-sm"
                                        >
                                            <option value="" disabled>
                                                {isLoadingStaff ? 'Loading staff...' : 'Choose a staff member...'}
                                            </option>
                                            {staffList.map(staff => (
                                                <option key={staff.id} value={staff.id}>
                                                    {staff.full_name} ({staff.staff_role})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Amount */}
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Advance Amount (₹)</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 font-bold">
                                            ₹
                                        </div>
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="0.00"
                                            className="w-full h-12 pl-9 pr-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all shadow-sm"
                                        />
                                    </div>
                                </div>

                                {/* Date Given */}
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Date Given</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                            <Calendar size={18} />
                                        </div>
                                        <input
                                            type="date"
                                            required
                                            value={dateGiven}
                                            onChange={(e) => setDateGiven(e.target.value)}
                                            className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all shadow-sm"
                                        />
                                    </div>
                                </div>

                                {/* Reason */}
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Reason (Optional)</label>
                                    <div className="relative">
                                        <div className="absolute top-3.5 left-0 pl-3.5 pointer-events-none text-slate-400">
                                            <AlignLeft size={18} />
                                        </div>
                                        <textarea
                                            value={reason}
                                            onChange={(e) => setReason(e.target.value)}
                                            placeholder="E.g., Medical emergency"
                                            rows={2}
                                            className="w-full py-3 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all shadow-sm resize-none"
                                        />
                                    </div>
                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full mt-2 h-12 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-black text-sm rounded-2xl transition-all shadow-lg shadow-emerald-500/30 flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <Loader2 size={20} className="animate-spin" />
                                    ) : (
                                        'Record Advance'
                                    )}
                                </button>
                            </form>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
