import React, { useState } from 'react';
import { Search } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import Toast from '../components/Toast';
import { useStaffDirectory } from '../hooks/useStaffDirectory';
import { StaffCard, StaffEmptyState, StaffLoadingState } from '../utils/staffDirectoryComponents';

export default function StaffDirectory() {
    const { userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        activeTab,
        setActiveTab,
        loading,
        searchQuery,
        setSearchQuery,
        filteredStaff,
        toastConfig,
        setToastConfig
    } = useStaffDirectory();

    return (
        <div className="flex min-h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600">
            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            <div className="flex-1 flex flex-col md:ml-56 w-full max-w-[100vw]">
                <AdminNavbar userName={userName || 'Admin'} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

                <main className="flex-1 p-4 sm:p-8 w-full max-w-7xl mx-auto space-y-6">

                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Staff Directory</h1>
                            <p className="text-slate-500 mt-1 font-medium">Manage your active employees and past staff records.</p>
                        </div>
                        <div className="flex bg-slate-200/50 p-1 rounded-2xl w-full md:w-auto overflow-hidden">
                            <button
                                onClick={() => setActiveTab('Active')}
                                className={`flex-1 md:px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'Active' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                Active Staff
                            </button>
                            <button
                                onClick={() => setActiveTab('Left')}
                                className={`flex-1 md:px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'Left' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                Past Staff
                            </button>
                        </div>
                    </div>

                    {/* Toolbar */}
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 justify-between items-center">
                        <div className="relative w-full md:w-96">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search by name, ID or mobile..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:border-orange-500 outline-none transition-colors font-bold text-slate-700"
                            />
                        </div>
                        <a href="/admin/add-staff" className="w-full md:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-all shadow-md text-center">
                            + Onboard New Staff
                        </a>
                    </div>

                    {/* Content */}
                    {loading ? (
                        <StaffLoadingState />
                    ) : filteredStaff.length === 0 ? (
                        <StaffEmptyState activeTab={activeTab} />
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredStaff.map((staff) => (
                                <StaffCard key={staff.id} staff={staff} activeTab={activeTab} />
                            ))}
                        </div>
                    )}
                </main>
            </div>

            {toastConfig && <Toast message={toastConfig.message} type={toastConfig.type} onClose={() => setToastConfig(null)} />}
        </div>
    );
}
