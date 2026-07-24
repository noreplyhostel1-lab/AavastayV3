import React from 'react';
import { motion } from 'framer-motion';
import { Shield, User } from 'lucide-react';

export default function AdvancedSystemControlsCard({
    isDemoOnboardingEnabled,
    isTogglingMode,
    toggleDemoMode
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900 rounded-[24px] border border-slate-800 shadow-2xl overflow-hidden mt-8 relative"
        >
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-500 via-orange-500 to-amber-500" />
            <div className="p-6 md:p-8">
                <h3 className="text-sm font-black text-amber-500 uppercase tracking-widest border-b border-slate-700/50 pb-3 mb-6 flex items-center gap-2">
                    <Shield size={16} />
                    Advanced System Controls
                </h3>

                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div className={`relative p-5 rounded-2xl border-2 transition-all shadow-sm flex flex-col justify-between overflow-hidden group ${isDemoOnboardingEnabled ? 'border-amber-500/50 bg-amber-500/10' : 'border-white/10 bg-white/5'}`}>
                            <div>
                                <div className="flex items-center justify-between mb-4 relative z-10">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm transition-colors ${isDemoOnboardingEnabled ? 'bg-amber-500 text-white' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}>
                                        <User size={18} />
                                    </div>
                                    <button
                                        type="button"
                                        disabled={isTogglingMode}
                                        onClick={toggleDemoMode}
                                        className={`relative inline-flex h-[28px] w-[50px] shrink-0 ${isTogglingMode ? 'cursor-wait opacity-50' : 'cursor-pointer'} rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-none ${isDemoOnboardingEnabled ? 'bg-amber-500' : 'bg-slate-700'}`}
                                    >
                                        <span
                                            className={`pointer-events-none inline-block h-[24px] w-[24px] transform rounded-full bg-white shadow-md ring-0 transition duration-300 ease-in-out ${isDemoOnboardingEnabled ? 'translate-x-[22px]' : 'translate-x-0'}`}
                                        />
                                    </button>
                                </div>
                                <h4 className="font-bold text-slate-100 text-lg relative z-10">Existing Student Onboarding</h4>
                                <p className="text-xs text-slate-400 font-medium mt-1 mb-2 relative z-10">
                                    {isDemoOnboardingEnabled ? 'Legacy import enabled. Tool active in workspace.' : 'Manual imports restricted.'}
                                </p>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </motion.div>
    );
}
