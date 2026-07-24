import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import StudentSidebar from './StudentSidebar';
import StudentNavbar from './StudentNavbar';
import { useStudentAuth } from '../../../context/StudentAuthContext';
import { NotificationProvider } from '../../../context/NotificationContext';
import { usePushNotifications } from '../../../hooks/usePushNotifications';

export default function StudentLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isDark, setIsDark] = useState(false);
    const location = useLocation();

    // consume centralized logic
    const { tenantData, activeStay, isAssigned } = useStudentAuth();

    // Setup web push config
    usePushNotifications();

    const navigate = useNavigate();

    // Auto-close sidebar on route change
    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname]);

    // Init dark mode globally for student app
    useEffect(() => {
        const updateTheme = () => {
            if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                setIsDark(true);
            } else {
                setIsDark(false);
            }
        };

        // Ensure no leak to global html tag
        document.documentElement.classList.remove('dark');

        updateTheme();

        // Listen for internal switches
        window.addEventListener('themeChange', updateTheme);
        return () => window.removeEventListener('themeChange', updateTheme);
    }, []);



    return (
        <NotificationProvider tenantId={tenantData?.id}>
            {/* THIS acts as our dark mode root for the student app */}
            <div className={isDark ? 'dark' : ''}>
                <div className="min-h-screen bg-slate-50 dark:bg-[#020617] font-body selection:bg-orange-100 selection:text-orange-600 flex transition-colors duration-200">
                    {/* Desktop Sidebar */}
                    <StudentSidebar isAssigned={isAssigned} />

                    {/* Mobile Sidebar Overlay */}
                    <AnimatePresence>
                        {sidebarOpen && (
                            <>
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={() => setSidebarOpen(false)}
                                    className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
                                />
                                <motion.div
                                    initial={{ x: '100%' }}
                                    animate={{ x: 0 }}
                                    exit={{ x: '100%' }}
                                    transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
                                    className="fixed inset-y-0 right-0 w-64 bg-white dark:bg-slate-900 z-50 lg:hidden shadow-2xl"
                                >
                                    <button
                                        onClick={() => setSidebarOpen(false)}
                                        className="absolute top-[14px] right-4 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors rounded-lg z-50"
                                    >
                                        <X size={22} />
                                    </button>
                                    {/* Inside Mobile, render the sidebar content but override classes via a wrapper or reuse component */}
                                    <div className="w-full h-full relative overflow-y-auto custom-scrollbar">
                                        <StudentSidebar className="flex" isAssigned={isAssigned} />
                                    </div>
                                </motion.div>
                            </>
                        )}
                    </AnimatePresence>

                    {/* Main Content Area */}
                    <div className="flex-1 flex flex-col min-w-0 lg:pl-64 transition-all duration-300">
                        <StudentNavbar setSidebarOpen={setSidebarOpen} tenantData={tenantData} />
                        <main className="flex-1 p-4 sm:p-8 overflow-x-hidden">
                            <Outlet context={{ tenantData, activeStay, isAssigned }} />
                        </main>
                    </div>
                </div>
            </div>
        </NotificationProvider>
    );
}
