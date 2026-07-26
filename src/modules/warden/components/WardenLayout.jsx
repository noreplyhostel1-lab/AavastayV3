import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';
import WardenSidebar from './WardenSidebar';
import WardenNavbar from './WardenNavbar';
import TempPasswordModal from '@/components/TempPasswordModal';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { NotificationProvider } from '../../../context/NotificationContext';
import { usePushNotifications } from '../../../hooks/usePushNotifications';
import { supabase } from '@/services/supabase';

export default function WardenLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    // Auth context handles session, role validation, and staff profile loading
    const { user, wardenData, loading } = useWardenAuth();

    // Setup web push config
    usePushNotifications();

    // Auto-close sidebar on route change
    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname]);

    // Show blocker only while global auth context is loading
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#09090b]">
                <Loader2 size={32} className="animate-spin text-orange-600 dark:text-orange-400" />
            </div>
        );
    }

    return (
        <NotificationProvider tenantId={user?.id} isStaff={true}>
            <TempPasswordModal onNavigateToSecurity={() => navigate('/warden/profile')} />
            <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090b] font-body selection:bg-blue-100 selection:text-blue-600 flex transition-colors duration-200">
                {/* Desktop Sidebar */}
                <WardenSidebar />


                {/* Mobile Sidebar Overlay */}
                <AnimatePresence>
                    {sidebarOpen && (
                        <>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setSidebarOpen(false)}
                                className="fixed inset-0 bg-slate-900/40 dark:bg-black/70 backdrop-blur-sm z-[60] lg:hidden"
                            />
                            <motion.div
                                initial={{ x: '100%' }}
                                animate={{ x: 0 }}
                                exit={{ x: '100%' }}
                                transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
                                className="fixed inset-y-0 right-0 w-56 bg-white dark:bg-[#121215] border-l border-slate-200 dark:border-[#27272a] z-[70] lg:hidden shadow-2xl"
                            >
                                <button
                                    onClick={() => setSidebarOpen(false)}
                                    className="absolute top-3.5 sm:top-5 right-3 sm:right-4 p-1 sm:p-1.5 text-slate-400 dark:text-zinc-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors rounded-lg z-50 cursor-pointer"
                                >
                                    <X size={18} className="sm:w-[22px] sm:h-[22px]" />
                                </button>
                                <div className="w-full h-full relative overflow-y-auto">
                                    <WardenSidebar className="flex" />
                                </div>
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col min-w-0 lg:pl-56 transition-all duration-300">
                    <WardenNavbar setSidebarOpen={setSidebarOpen} />
                    <main className="flex-1 overflow-x-hidden pt-16">
                        <Outlet />
                    </main>
                </div>
            </div>
        </NotificationProvider>
    );
}
