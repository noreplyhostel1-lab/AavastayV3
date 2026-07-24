import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User, Building2, X, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

export default function RegistrationRoleModal({ isOpen, onClose }) {
    const navigate = useNavigate();

    // Do not render anything if modal is not open
    if (!isOpen) return null;

    const handleRoleSelect = (role) => {
        onClose();
        if (role === 'tenant') {
            navigate('/tenant-registration');
        } else {
            navigate('/register');
        }
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-6">
                {/* Backdrop Layer */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                />

                {/* Main Modal Frame */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    transition={{ type: "spring", bounce: 0.35, duration: 0.5 }}
                    className="relative bg-white w-full max-w-[850px] rounded-[2rem] sm:rounded-[3rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col md:flex-row"
                >
                    {/* Close Button Float */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 flex items-center justify-center rounded-full bg-slate-100/80 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-all z-50 active:scale-90"
                    >
                        <X size={20} className="font-bold" />
                    </button>

                    {/* Header Section / Left on Desktop */}
                    <div className="w-full md:w-[40%] bg-slate-50 p-8 sm:p-10 md:p-12 flex flex-col justify-center relative overflow-hidden">
                        {/* Decorative background blobs */}
                        <div className="absolute -top-24 -left-24 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

                        <div className="relative z-10 text-center md:text-left">
                            <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-3xl shadow-lg border border-slate-100 mb-6 sm:mb-8 mx-auto md:mx-0">
                                <ShieldCheck size={32} className="text-orange-500" />
                            </div>

                            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-[1000] text-slate-900 mb-3 sm:mb-4 tracking-tight leading-tight">
                                Join <br className="hidden md:block" />
                                <span className="text-orange-600">Aavastay</span>
                            </h2>
                            <p className="text-slate-500 font-medium text-sm sm:text-base mb-2">
                                Please select how you want to use the platform.
                            </p>
                        </div>
                    </div>

                    {/* Action Section / Right on Desktop */}
                    <div className="w-full md:w-[60%] p-6 sm:p-8 md:p-12 bg-white flex flex-col justify-center gap-4 sm:gap-6">

                        {/* Tenant Registration Path */}
                        <motion.div
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleRoleSelect('tenant')}
                            className="group relative bg-white border-2 border-slate-100 hover:border-blue-500 rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-6 cursor-pointer hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 overflow-hidden flex flex-row items-center sm:items-start sm:flex-col gap-4 sm:gap-0"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full -z-10 transition-transform group-hover:scale-150 origin-top-right ease-out duration-500 opacity-50 sm:opacity-100" />

                            <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 bg-blue-50 sm:bg-white sm:border-2 sm:border-blue-100 text-blue-500 rounded-2xl flex items-center justify-center sm:mb-5 group-hover:bg-blue-500 group-hover:text-white group-hover:border-blue-500 transition-colors">
                                <User size={24} />
                            </div>

                            <div className="flex-1">
                                <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-1 sm:mb-2">Find a Place (Tenant)</h3>
                                <p className="text-xs sm:text-sm font-semibold text-slate-500 sm:mb-6 line-clamp-2 sm:line-clamp-none">
                                    Find rooms, manage monthly rents, and raise complaints digitally.
                                </p>
                                <div className="hidden sm:flex items-center gap-2 text-sm font-black text-blue-500 uppercase tracking-wider group-hover:translate-x-2 transition-transform">
                                    Register Now <ArrowRight size={16} />
                                </div>
                            </div>

                            {/* Mobile Arrow exclusively */}
                            <div className="sm:hidden w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors shrink-0">
                                <ArrowRight size={16} />
                            </div>
                        </motion.div>

                        {/* Admin Registration Path */}
                        <motion.div
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleRoleSelect('admin')}
                            className="group relative bg-white border-2 border-slate-100 hover:border-orange-500 rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-6 cursor-pointer hover:shadow-xl hover:shadow-orange-500/10 transition-all duration-300 overflow-hidden flex flex-row items-center sm:items-start sm:flex-col gap-4 sm:gap-0"
                        >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-bl-full -z-10 transition-transform group-hover:scale-150 origin-top-right ease-out duration-500 opacity-50 sm:opacity-100" />

                            <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 bg-orange-50 sm:bg-white sm:border-2 sm:border-orange-100 text-orange-600 rounded-2xl flex items-center justify-center sm:mb-5 group-hover:bg-orange-500 group-hover:text-white group-hover:border-orange-500 transition-colors">
                                <Building2 size={24} />
                            </div>

                            <div className="flex-1">
                                <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-1 sm:mb-2">List Property (Owner)</h3>
                                <p className="text-xs sm:text-sm font-semibold text-slate-500 sm:mb-6 line-clamp-2 sm:line-clamp-none">
                                    List hostels, collect rent, manage complaints, and track operations.
                                </p>
                                <div className="hidden sm:flex items-center gap-2 text-sm font-black text-orange-600 uppercase tracking-wider group-hover:translate-x-2 transition-transform">
                                    Register Now <ArrowRight size={16} />
                                </div>
                            </div>

                            {/* Mobile Arrow exclusively */}
                            <div className="sm:hidden w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-colors shrink-0">
                                <ArrowRight size={16} />
                            </div>
                        </motion.div>

                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
