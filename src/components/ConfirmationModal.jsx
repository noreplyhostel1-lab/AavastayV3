import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Loader2 } from 'lucide-react';

export default function ConfirmationModal({
    isOpen,
    onClose,
    onConfirm,
    title = "Are you sure?",
    message = "This action cannot be undone.",
    confirmText = "Confirm",
    cancelText = "Cancel",
    isLoading = false,
    isDestructive = true
}) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    {/* Darker premium backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        onClick={!isLoading ? onClose : undefined}
                    />

                    {/* Modal Dialog */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
                        className="relative w-full max-w-[400px] bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col"
                    >
                        {/* Content Section */}
                        <div className="px-8 pt-10 pb-8 flex flex-col items-center text-center">
                            {/* Animated Icon Ring */}
                            <div className="relative mb-6">
                                <div className="absolute inset-0 bg-orange-200 rounded-full animate-ping opacity-40"></div>
                                <div className="relative flex items-center justify-center w-16 h-16 bg-orange-100 text-orange-600 rounded-full shadow-inner ring-8 ring-orange-50">
                                    <AlertTriangle strokeWidth={2.5} size={30} />
                                </div>
                            </div>

                            <h3 className="text-[22px] font-bold text-slate-800 tracking-tight mb-3">
                                {title}
                            </h3>

                            <p className="text-[15px] text-slate-500 leading-relaxed px-2">
                                {message}
                            </p>
                        </div>

                        {/* Action Bar Section */}
                        <div className="px-6 py-5 bg-slate-50 border-t border-slate-100 flex items-center gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isLoading}
                                className="flex-1 px-4 py-3 rounded-2xl font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-all disabled:opacity-50"
                            >
                                {cancelText}
                            </button>
                            <button
                                type="button"
                                onClick={onConfirm}
                                disabled={isLoading}
                                className={`flex-1 px-4 py-3 rounded-2xl font-semibold text-white flex items-center justify-center gap-2 transition-all shadow-lg hover:-translate-y-0.5 disabled:transform-none disabled:opacity-50 ${isDestructive
                                        ? 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/25'
                                        : 'bg-slate-900 hover:bg-slate-800 shadow-slate-900/25'
                                    }`}
                            >
                                {isLoading ? <Loader2 size={18} className="animate-spin" /> : confirmText}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
