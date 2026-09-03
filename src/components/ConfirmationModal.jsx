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
    isDestructive = true,
    zIndex = "z-[999999]"
}) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className={`fixed inset-0 ${zIndex} flex items-center justify-center p-4`}>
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
                        className="relative w-[92%] sm:w-full max-w-[400px] bg-white rounded-2xl sm:rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col mx-auto"
                    >
                        {/* Content Section */}
                        <div className="px-5 pt-6 pb-5 sm:px-8 sm:pt-8 sm:pb-6 flex flex-col items-center text-center">
                            {/* Animated Icon Ring */}
                            <div className="relative mb-4 sm:mb-6">
                                <div className="absolute inset-0 bg-orange-200 rounded-full animate-ping opacity-40"></div>
                                <div className="relative flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-orange-100 text-orange-600 rounded-full shadow-inner ring-4 sm:ring-8 ring-orange-50">
                                    <AlertTriangle strokeWidth={2.5} className="w-6 h-6 sm:w-8 sm:h-8" />
                                </div>
                            </div>

                            <h3 className="text-base sm:text-[22px] font-bold text-slate-800 tracking-tight mb-1.5 sm:mb-3">
                                {title}
                            </h3>

                            <p className="text-xs sm:text-[15px] text-slate-500 leading-relaxed px-1 sm:px-2">
                                {message}
                            </p>
                        </div>

                        {/* Action Bar Section (Strict 2-Column Grid Layout) */}
                        <div className="px-4 py-3.5 sm:px-6 sm:py-5 bg-slate-50 border-t border-slate-100 grid grid-cols-2 gap-2.5 sm:gap-3 items-center">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isLoading}
                                className="w-full px-2.5 py-2.5 sm:px-4 sm:py-3 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-all disabled:opacity-50 flex items-center justify-center text-center cursor-pointer"
                            >
                                {cancelText}
                            </button>
                            <button
                                type="button"
                                onClick={onConfirm}
                                disabled={isLoading}
                                className={`w-full px-2.5 py-2.5 sm:px-4 sm:py-3 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm text-white flex items-center justify-center text-center gap-1.5 sm:gap-2 transition-all shadow-md hover:-translate-y-0.5 disabled:transform-none disabled:opacity-50 cursor-pointer ${isDestructive
                                        ? 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/25'
                                        : 'bg-slate-900 hover:bg-slate-800 shadow-slate-900/25'
                                    }`}
                            >
                                {isLoading ? <Loader2 size={16} className="animate-spin" /> : confirmText}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
