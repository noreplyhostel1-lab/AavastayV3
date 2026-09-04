import React, { useState, useRef, useCallback } from 'react';
import { Search, Loader2 } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import Toast from '../components/Toast';
import { useStaffDirectory } from '../hooks/useStaffDirectory';
import { StaffCard, StaffEmptyState, StaffLoadingState } from '../utils/staffDirectoryComponents';
import HostelSelect from '../components/HostelSelect';

export default function StaffDirectory() {
    const { userName, logout } = useAdminAuth();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        activeTab,
        setActiveTab,
        loading,
        loadingMore,
        hasMore,
        page,
        searchQuery,
        setSearchQuery,
        selectedHostel, setSelectedHostel,
        filteredStaff,
        fetchStaff,
        toastConfig,
        setToastConfig
    } = useStaffDirectory();

    const observer = useRef();
    const lastElementRef = useCallback(node => {
        if (loading || loadingMore) return;
        if (observer.current) observer.current.disconnect();
        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore) {
                fetchStaff(true, page + 1);
            }
        });
        if (node) observer.current.observe(node);
    }, [loading, loadingMore, hasMore, page, fetchStaff]);

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-[#f0f4ff] to-cyan-50 font-body selection:bg-orange-100 selection:text-orange-600 relative overflow-hidden">
            {/* Decorative Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-200/40 blur-[100px] pointer-events-none z-0"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-cyan-200/40 blur-[100px] pointer-events-none z-0"></div>

            <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />

            <div className="flex-1 flex flex-col min-w-0 lg:ml-[211px] h-screen relative z-10">
                <AdminNavbar userName={userName || 'Admin'} userRole="admin" onToggleSidebar={() => setIsMobileSidebarOpen(true)} />

                <main className="flex-1 overflow-x-hidden overflow-y-auto scroll-smooth relative z-10">
                    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 pb-32">

                    {/* Header */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Staff Directory</h1>
                            <p className="text-slate-500 mt-1 font-medium">Manage your active employees and past staff records.</p>
                        </div>
                        <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl w-full lg:w-auto border border-white/50 shadow-sm relative z-10">
                            <button
                                onClick={() => setActiveTab('Active')}
                                className={`flex-1 lg:px-8 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'Active' ? 'bg-white/80 text-slate-900 shadow-sm border border-white' : 'text-slate-500 hover:text-slate-700 hover:bg-white/20'}`}
                            >
                                Active Staff
                            </button>
                            <button
                                onClick={() => setActiveTab('Left')}
                                className={`flex-1 lg:px-8 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'Left' ? 'bg-white/80 text-slate-900 shadow-sm border border-white' : 'text-slate-500 hover:text-slate-700 hover:bg-white/20'}`}
                            >
                                Past Staff
                            </button>
                        </div>
                    </div>

                    {/* Toolbar */}
                    <div className="bg-white/40 backdrop-blur-xl p-4 sm:p-5 rounded-3xl shadow-[0_8px_32px_0_rgba(31,38,135,0.03)] border border-white/60 flex flex-col lg:flex-row gap-4 justify-between items-center relative z-10">
                        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto flex-1">
                            <div className="w-full sm:w-64">
                                <HostelSelect value={selectedHostel} onChange={setSelectedHostel} allowAll={true} allowAllLabel="All Hostels" label="" placeholder="All Hostels" excludeFree={true} />
                            </div>
                            <div className="relative w-full lg:w-[400px]">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search by name, ID or mobile..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-white/50 backdrop-blur-sm border border-white/60 rounded-2xl text-sm focus:border-indigo-400 focus:bg-white/80 focus:ring-4 focus:ring-indigo-100/50 outline-none transition-all font-bold text-slate-700 placeholder-slate-400 shadow-inner"
                                />
                            </div>
                        </div>
                        <a href="/admin/add-staff" className="w-full lg:w-auto px-6 py-3 whitespace-nowrap bg-slate-900/90 backdrop-blur-md hover:bg-slate-900 text-white font-bold rounded-2xl text-sm transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 text-center flex items-center justify-center gap-2 border border-slate-700">
                            + Onboard New Staff
                        </a>
                    </div>

                    {/* Content */}
                    <div className="relative z-10">
                        {loading ? (
                            <StaffLoadingState />
                        ) : filteredStaff.length === 0 ? (
                            <StaffEmptyState activeTab={activeTab} />
                        ) : (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {filteredStaff.map((staff, index) => (
                                        <div key={staff.id} ref={index === filteredStaff.length - 1 ? lastElementRef : null}>
                                            <StaffCard staff={staff} activeTab={activeTab} />
                                        </div>
                                    ))}
                                </div>
                                {loadingMore && (
                                    <div className="flex justify-center items-center py-6">
                                        <Loader2 className="animate-spin text-indigo-500" size={32} />
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                    </div>
                </main>
            </div>

            {toastConfig && <Toast message={toastConfig.message} type={toastConfig.type} onClose={() => setToastConfig(null)} />}
        </div>
    );
}
