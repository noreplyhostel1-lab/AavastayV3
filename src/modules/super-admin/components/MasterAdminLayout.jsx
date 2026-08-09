import React, { useState } from 'react';
import MasterAdminSidebar from './MasterAdminSidebar';
import MasterAdminNav from './MasterAdminNav';

export default function MasterAdminLayout({ children }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* Sidebar Overlay Layout */}
            <MasterAdminSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                <MasterAdminNav 
                    isOpen={isSidebarOpen} 
                    onToggle={() => setIsSidebarOpen(!isSidebarOpen)} 
                />

                {children}
            </div>
        </div>
    );
}
