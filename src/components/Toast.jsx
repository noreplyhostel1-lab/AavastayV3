import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function Toast({ isOpen = true, message, type = 'success', onClose, duration = 4000 }) {
    useEffect(() => {
        if (isOpen && onClose) {
            const timer = setTimeout(() => {
                onClose();
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [isOpen, onClose, duration]);

    // Configuration map for styles and icons
    const config = {
        success: {
            icon: CheckCircle2,
            theme: 'text-emerald-500 bg-emerald-50/80 border-emerald-200/60 shadow-emerald-500/20',
            bar: 'bg-emerald-500'
        },
        error: {
            icon: XCircle,
            theme: 'text-rose-500 bg-rose-50/80 border-rose-200/60 shadow-rose-500/20',
            bar: 'bg-rose-500'
        },
        warning: {
            icon: AlertTriangle,
            theme: 'text-amber-500 bg-amber-50/80 border-amber-200/60 shadow-amber-500/20',
            bar: 'bg-amber-500'
        },
        info: {
            icon: Info,
            theme: 'text-indigo-500 bg-indigo-50/80 border-indigo-200/60 shadow-indigo-500/20',
            bar: 'bg-indigo-500'
        },
    }[type] || config.success;

    const Icon = config.icon;

    // We use createPortal to ensure the Toast is never trapped in nested overflowing containers
    const toastContent = (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-x-0 bottom-4 sm:inset-auto sm:bottom-10 sm:right-10 z-[9999] pointer-events-none flex justify-center sm:justify-end px-4 sm:px-0">
                    <motion.div
                        layout
                        initial={{ opacity: 0, y: 50, scale: 0.9, filter: 'blur(8px)' }}
                        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, scale: 0.9, y: 20, filter: 'blur(4px)' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="bg-white/70 backdrop-blur-2xl rounded-[1.25rem] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] border border-white ring-1 ring-slate-200/50 flex flex-col overflow-hidden pointer-events-auto"
                        style={{ minWidth: 'min(100%, 360px)', maxWidth: '420px' }}
                    >
                        <div className="flex items-start gap-4 p-4 lg:p-5">
                            <div className={`p-2.5 rounded-2xl border ${config.theme} shadow-lg shrink-0`}>
                                <Icon size={20} strokeWidth={2.5} />
                            </div>

                            <div className="flex-1 mt-0.5 space-y-1">
                                <h4 className="text-[11px] font-[1000] text-slate-800 uppercase tracking-[0.2em]">
                                    {type}
                                </h4>
                                <p className="text-sm font-semibold text-slate-600 leading-snug">
                                    {message}
                                </p>
                            </div>

                            <button
                                onClick={onClose}
                                className="flex-shrink-0 p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100/80 rounded-xl transition-all active:scale-95"
                            >
                                <X size={16} strokeWidth={3} />
                            </button>
                        </div>

                        {/* Animated Progress Bar */}
                        <div className="h-1.5 w-full bg-slate-100/50 flex-shrink-0 relative overflow-hidden">
                            <motion.div
                                initial={{ width: "100%" }}
                                animate={{ width: "0%" }}
                                transition={{ duration: duration / 1000, ease: "linear" }}
                                className={`absolute left-0 top-0 bottom-0 ${config.bar} rounded-full`}
                            />
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );

    // Render into the body so it overlaps EVERYTHING (modals, navbars, sidebars)
    if (typeof document !== 'undefined') {
        return createPortal(toastContent, document.body);
    }

    return null;
}
