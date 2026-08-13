import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export default function UpgradeModal({ isOpen, onClose, title, description, onUpgrade }) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center sm:p-4">
                    {/* Dim Overlay */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
                        onClick={onClose}
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ opacity: 0, y: 100, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 100, scale: 0.95 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className="relative w-full sm:w-[480px] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col"
                    >
                        {/* Close Button */}
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 z-10 p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                        >
                            <X size={18} strokeWidth={2.5} />
                        </button>

                        {/* Custom Hand-crafted SVG Illustration area */}
                        <div className="w-full bg-slate-50 pt-12 pb-8 flex items-center justify-center border-b border-slate-100 relative overflow-hidden">
                            {/* Geometric background accents */}
                            <svg className="absolute inset-0 w-full h-full text-slate-200/50" viewBox="0 0 480 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="420" cy="-20" r="80" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
                                <circle cx="60" cy="180" r="120" stroke="currentColor" strokeWidth="1.5" />
                                <path d="M 0 100 Q 240 150 480 50" stroke="currentColor" strokeWidth="1" fill="none" />
                            </svg>

                            {/* Main Illustration */}
                            <motion.svg 
                                width="160" 
                                height="160" 
                                viewBox="0 0 160 160" 
                                fill="none" 
                                xmlns="http://www.w3.org/2000/svg"
                                className="relative z-10"
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: 0.1, duration: 0.4, type: "spring" }}
                            >
                                {/* Base Podium */}
                                <rect x="30" y="110" width="100" height="20" rx="4" fill="#cbd5e1" />
                                <rect x="40" y="130" width="80" height="10" rx="2" fill="#94a3b8" />
                                
                                {/* Central Shield / Award shape */}
                                <path d="M80 20 L120 40 L120 80 C120 110 80 130 80 130 C80 130 40 110 40 80 L40 40 L80 20 Z" fill="#f97316" />
                                <path d="M80 20 L120 40 L120 80 C120 110 80 130 80 130 L80 20 Z" fill="#ea580c" />
                                
                                {/* Star / Checkmark inside shield */}
                                <path d="M65 75 L75 85 L95 60" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                                
                                {/* Orbiting Elements */}
                                <circle cx="30" cy="50" r="6" fill="#fbd38d" />
                                <circle cx="135" cy="90" r="4" fill="#fdba74" />
                                <circle cx="120" cy="20" r="3" fill="#cbd5e1" />
                                
                                {/* Sparkles */}
                                <path d="M25 25 L30 15 L35 25 L45 30 L35 35 L30 45 L25 35 L15 30 Z" fill="#fb923c" />
                                <path d="M135 45 L138 38 L145 35 L138 32 L135 25 L132 32 L125 35 L132 38 Z" fill="#94a3b8" />
                            </motion.svg>
                        </div>

                        {/* Content */}
                        <div className="p-6 sm:p-8 flex flex-col text-center">
                            <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-3">
                                {title || 'Upgrade Your Subscription'}
                            </h2>
                            <p className="text-slate-500 font-medium text-sm sm:text-base leading-relaxed mb-8">
                                {description || 'This feature requires an active premium subscription. Upgrade your plan to unlock powerful tools and scale your hostel management.'}
                            </p>

                            <div className="space-y-3 mt-auto">
                                <button
                                    onClick={onUpgrade}
                                    className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-2xl transition-all shadow-lg shadow-orange-600/25 active:scale-[0.98]"
                                >
                                    Join The Family
                                </button>
                                <button
                                    onClick={onClose}
                                    className="w-full bg-white hover:bg-slate-50 text-slate-500 font-bold py-3.5 px-6 rounded-2xl transition-colors border border-transparent hover:border-slate-200"
                                >
                                    Maybe Later
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
