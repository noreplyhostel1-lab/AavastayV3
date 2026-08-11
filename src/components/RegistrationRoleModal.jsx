import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { X, ArrowRight } from 'lucide-react';
import LogoSection from './LogoSection';

const StudentIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Cap top */}
    <path d="M12 3.5L2 8.5L12 13.5L22 8.5L12 3.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    {/* Cap bottom/skull */}
    <path d="M5 10V15.5C5 17.9853 8.13401 20 12 20C15.866 20 19 17.9853 19 15.5V10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    {/* Tassel */}
    <path d="M22 8.5V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="22" cy="17" r="1.5" fill="currentColor" />
  </svg>
);

const OwnerIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Left Building */}
    <path d="M4 21V11C4 10.4477 4.44772 10 5 10H10C10.5523 10 11 10.4477 11 11V21" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    {/* Main Skyscraper */}
    <path d="M11 21V4C11 3.44772 11.4477 3 12 3H19C19.5523 3 20 3.44772 20 4V21" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    {/* Ground */}
    <path d="M2 21H22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    {/* Tall Building Windows */}
    <rect x="14" y="7" width="2.5" height="2.5" rx="0.5" fill="currentColor" />
    <rect x="14" y="12" width="2.5" height="2.5" rx="0.5" fill="currentColor" />
    <rect x="14" y="17" width="2.5" height="2.5" rx="0.5" fill="currentColor" />
    {/* Small Building Windows */}
    <rect x="6.5" y="14" width="2" height="2" rx="0.5" fill="currentColor" />
    <rect x="6.5" y="17" width="2" height="2" rx="0.5" fill="currentColor" />
  </svg>
);

export default function RegistrationRoleModal({ isOpen, onClose }) {
    const navigate = useNavigate();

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
            <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 sm:p-6">
                {/* Backdrop Layer */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
                />

                {/* Main Modal Frame - Aavastay Centric Design & Mobile Responsive */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 15 }}
                    transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}
                    className="relative bg-white w-full max-w-[800px] rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl overflow-y-auto max-h-[95vh] p-5 sm:p-8 md:p-10"
                >
                    {/* Header Row */}
                    <div className="flex justify-between items-center mb-6 sm:mb-8 sticky top-0 bg-white/80 backdrop-blur-md z-20 py-2 sm:py-0 sm:bg-transparent -mt-2 sm:mt-0">
                        <div className="scale-75 sm:scale-90 origin-left">
                            <LogoSection size="md" showTagline={false} />
                        </div>
                        <button
                            onClick={onClose}
                            className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors"
                        >
                            <X size={18} strokeWidth={2.5} className="sm:hidden" />
                            <X size={20} strokeWidth={2.5} className="hidden sm:block" />
                        </button>
                    </div>

                    {/* Title Area */}
                    <div className="mb-6 sm:mb-10 mt-2 sm:mt-0">
                        <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight mb-2">
                            Welcome to Aavastay.
                        </h2>
                        <p className="text-slate-500 font-medium text-sm sm:text-lg max-w-lg">
                            How would you like to use the platform today? Select your persona to continue.
                        </p>
                    </div>

                    {/* Highly Visual Cards */}
                    <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
                        
                        {/* Student / Tenant Path (Vibrant Brand Theme) */}
                        <div
                            onClick={() => handleRoleSelect('tenant')}
                            className="flex-1 relative p-5 sm:p-8 rounded-[1.5rem] sm:rounded-[2.5rem] bg-orange-50/80 border border-orange-100 hover:bg-orange-100 hover:border-orange-200 cursor-pointer transition-all duration-300 group overflow-hidden"
                        >
                            {/* Decorative Blobs */}
                            <div className="absolute -top-12 -right-12 w-32 h-32 sm:w-40 sm:h-40 bg-orange-500/10 blur-3xl rounded-full group-hover:bg-orange-500/20 transition-all duration-500" />
                            
                            <div className="relative z-10">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white shadow-sm border border-orange-100 text-orange-600 rounded-xl sm:rounded-[1.25rem] flex items-center justify-center mb-4 sm:mb-8 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
                                    <StudentIcon className="w-7 h-7 sm:w-9 sm:h-9" />
                                </div>
                                <h3 className="text-xl sm:text-3xl font-black text-slate-900 mb-2 sm:mb-3 tracking-tight">Student</h3>
                                <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed mb-6 sm:mb-8">
                                    Discover verified hostels, pay rent securely, and connect deeply with your campus community.
                                </p>
                                <div className="mt-auto flex items-center gap-2 text-xs sm:text-sm font-black text-orange-600 uppercase tracking-widest group-hover:translate-x-1.5 transition-transform">
                                    Get Started <ArrowRight size={16} strokeWidth={2.5} className="sm:hidden" />
                                    <ArrowRight size={18} strokeWidth={2.5} className="hidden sm:block" />
                                </div>
                            </div>
                        </div>

                        {/* Owner / Admin Path (Premium Dark Theme) */}
                        <div
                            onClick={() => handleRoleSelect('admin')}
                            className="flex-1 relative p-5 sm:p-8 rounded-[1.5rem] sm:rounded-[2.5rem] bg-slate-900 border border-slate-800 hover:bg-slate-800 cursor-pointer transition-all duration-300 group overflow-hidden shadow-[0_15px_40px_rgba(15,23,42,0.2)]"
                        >
                            {/* Decorative Blobs */}
                            <div className="absolute -bottom-12 -left-12 w-32 h-32 sm:w-40 sm:h-40 bg-blue-500/20 blur-3xl rounded-full group-hover:bg-blue-500/30 transition-all duration-500" />

                            <div className="relative z-10">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/10 border border-white/10 text-white rounded-xl sm:rounded-[1.25rem] flex items-center justify-center mb-4 sm:mb-8 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 backdrop-blur-md">
                                    <OwnerIcon className="w-7 h-7 sm:w-9 sm:h-9" />
                                </div>
                                <h3 className="text-xl sm:text-3xl font-black text-white mb-2 sm:mb-3 tracking-tight">Property Owner</h3>
                                <p className="text-xs sm:text-sm font-medium text-slate-400 leading-relaxed mb-6 sm:mb-8">
                                    List properties, automate rent collection, and scale your hostel business completely digitally.
                                </p>
                                <div className="mt-auto flex items-center gap-2 text-xs sm:text-sm font-black text-white uppercase tracking-widest group-hover:translate-x-1.5 transition-transform">
                                    Get Started <ArrowRight size={16} strokeWidth={2.5} className="sm:hidden" />
                                    <ArrowRight size={18} strokeWidth={2.5} className="hidden sm:block" />
                                </div>
                            </div>
                        </div>

                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
