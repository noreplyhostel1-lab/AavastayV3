import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Building, UserCheck, AlertCircle, LayoutGrid, List } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import Pagination from '../../../components/Pagination';
import Toast from '../components/Toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { useTenantList } from '../hooks/useTenantList';
import { useSubscription } from '@/context/SubscriptionContext';

export default function TenantList() {
    const navigate = useNavigate();
    const { userName, logout } = useAdminAuth();
    
    // Layout states
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const {
        viewMode, setViewMode,
        toastConfig, setToastConfig,
        loading,
        tenants,
        totalCount,
        selectedHostelId, setSelectedHostelId,
        selectedStatus, setSelectedStatus,
        searchQuery, setSearchQuery,
        currentPage, setCurrentPage,
        totalPages,
        contextHostels
    } = useTenantList();

    const { isHostelManaged } = useSubscription();
    const managedHostels = contextHostels?.filter(h => isHostelManaged(h.id)) || [];

    return (
        <div className="flex h-screen bg-slate-50 font-body selection:bg-orange-100 selection:text-orange-600">
            <AdminSidebar
                isOpen={isMobileSidebarOpen}
                setIsOpen={setIsMobileSidebarOpen}
                onLogout={logout}
            />

            <div className="flex-1 flex flex-col min-w-0 lg:pl-[211px] transition-all duration-300">
                <AdminNavbar
                    userName={userName || 'Admin'}
                    userRole="admin"
                    onToggleSidebar={() => setIsMobileSidebarOpen(true)}
                />

                <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                    <div className="max-w-7xl mx-auto space-y-6">

                        {/* Header Box */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100">
                            <h1 className="text-3xl font-[1000] text-slate-900 tracking-tight">Tenant Directory</h1>
                            <p className="text-slate-500 mt-1 font-medium">Browse and manage all active resident stay records.</p>
                        </div>

                        {/* Stats Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                                <div className="flex items-center justify-between relative z-10">
                                    <div>
                                        <p className="text-orange-100 font-bold uppercase tracking-widest text-xs mb-1">Total Tenants</p>
                                        <h2 className="text-4xl font-black">{totalCount}</h2>
                                    </div>
                                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                                        <UserCheck size={24} className="text-white" />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mb-1">Operating Hostels</p>
                                        <h2 className="text-4xl font-black text-slate-900">{contextHostels?.length || 0}</h2>
                                    </div>
                                    <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center">
                                        <Building size={24} className="text-orange-600" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Search & Filters */}
                        <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-sm border border-slate-100">
                            <div className="flex flex-col lg:flex-row items-center gap-4">
                                <div className="flex-1 w-full relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                        <Search size={18} strokeWidth={2.5} />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search by ID, Name, Mobile, or Email..."
                                        value={searchQuery}
                                        onChange={(e) => {
                                            setSearchQuery(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl py-3 pl-12 pr-4 text-slate-900 font-semibold focus:border-orange-500 focus:bg-white outline-none transition-colors"
                                    />
                                </div>

                                {(managedHostels.length || 0) > 1 && (
                                    <select
                                        value={selectedHostelId}
                                        onChange={(e) => {
                                            setSelectedHostelId(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                        className="w-full lg:w-[211px] bg-slate-50 border-2 border-slate-100 rounded-2xl py-3 px-4 text-slate-900 font-semibold focus:border-orange-500 focus:bg-white outline-none transition-colors appearance-none cursor-pointer"
                                    >
                                        <option value="">All Hostels</option>
                                        {managedHostels.map(h => (
                                            <option key={h.id} value={h.id}>{h.name}</option>
                                        ))}
                                    </select>
                                )}

                                <select
                                    value={selectedStatus}
                                    onChange={(e) => {
                                        setSelectedStatus(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="w-full lg:w-[150px] bg-slate-50 border-2 border-slate-100 rounded-2xl py-3 px-4 text-slate-900 font-semibold focus:border-orange-500 focus:bg-white outline-none transition-colors appearance-none cursor-pointer"
                                >
                                    <option value="Active">Active stays</option>
                                    <option value="Left">Left / Exited</option>
                                    <option value="Evicted">Evicted</option>
                                    <option value="All">All statuses</option>
                                </select>

                                <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl w-full lg:w-auto self-stretch">
                                    <button
                                        onClick={() => setViewMode('card')}
                                        className={`flex-1 lg:flex-none flex items-center justify-center gap-2 py-2 px-4 rounded-xl font-bold transition-all text-sm ${viewMode === 'card' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                        <LayoutGrid size={16} /> Card
                                    </button>
                                    <button
                                        onClick={() => setViewMode('list')}
                                        className={`flex-1 lg:flex-none flex items-center justify-center gap-2 py-2 px-4 rounded-xl font-bold transition-all text-sm ${viewMode === 'list' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                        <List size={16} /> List
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        {loading && tenants.length === 0 ? (
                            <div className="py-20 flex flex-col items-center justify-center">
                                <span className="animate-spin text-orange-500"><Search size={32} /></span>
                                <p className="text-slate-500 font-bold mt-4">Loading resources...</p>
                            </div>
                        ) : tenants.length === 0 ? (
                            <div className="bg-white rounded-3xl p-16 border border-slate-200 text-center shadow-sm">
                                <AlertCircle size={48} className="mx-auto text-slate-300 mb-4" />
                                <h3 className="text-xl font-black text-slate-700 mb-2">No Tenants Found</h3>
                                <p className="text-slate-500 font-medium">Try adjusting your filters or search query.</p>
                            </div>
                        ) : viewMode === 'card' ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <AnimatePresence>
                                    {tenants.map((t) => (
                                        <motion.div
                                            key={t.stay_id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            onClick={() => navigate(`/admin/tenant-profile?id=${t.local_tenant_id}`)}
                                            className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 hover:shadow-lg hover:border-orange-200 cursor-pointer transition-all active:scale-[0.98] group relative overflow-hidden"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-br from-orange-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                                            <div className="flex justify-between items-start mb-5 relative z-10">
                                                <div>
                                                    <h3 className="text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">{t.full_name}</h3>
                                                    <p className="text-sm font-bold text-slate-400">{t.hostel_name || 'N/A'}</p>
                                                </div>
                                                <div className="flex flex-col items-end gap-1">
                                                    <span className="bg-orange-100 text-orange-600 px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider">
                                                        {t.local_tenant_id}
                                                    </span>
                                                    {t.stay_status !== 'Active' && (
                                                        <span className="bg-rose-100 text-rose-600 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase">
                                                            {t.stay_status}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4 relative z-10">
                                                <div className="bg-slate-50 p-3 rounded-2xl">
                                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Room</p>
                                                    <p className="text-slate-900 font-bold">{t.room_number || '-'}</p>
                                                </div>
                                                <div className="bg-slate-50 p-3 rounded-2xl">
                                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Rent</p>
                                                    <p className="text-slate-900 font-bold">₹{t.monthly_rent?.toLocaleString() || '-'}</p>
                                                </div>
                                                <div className="col-span-2 bg-slate-50 p-3 rounded-2xl">
                                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Mobile</p>
                                                    <p className="text-slate-900 font-bold">{t.mobile}</p>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-slate-50 border-b border-slate-100">
                                            <tr>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Aava ID & Status</th>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Name</th>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Hostel & Room</th>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Mobile</th>
                                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Rent</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {tenants.map(t => (
                                                <tr
                                                    key={t.stay_id}
                                                    onClick={() => navigate(`/admin/tenant-profile?id=${t.local_tenant_id}`)}
                                                    className="hover:bg-orange-50/50 cursor-pointer transition-colors group"
                                                >
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center gap-2">
                                                            <span className="bg-slate-100 text-slate-700 font-bold px-2.5 py-1 rounded-lg text-xs group-hover:bg-orange-100 group-hover:text-orange-700 transition-colors">
                                                                {t.local_tenant_id}
                                                            </span>
                                                            {t.stay_status !== 'Active' && (
                                                                <span className="bg-rose-100 text-rose-600 px-2 py-0.5 rounded-md text-[10px] font-black uppercase">
                                                                    {t.stay_status}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">{t.full_name}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <p className="text-sm font-bold text-slate-700">{t.hostel_name || '-'}</p>
                                                        <p className="text-xs font-semibold text-slate-400">Room: {t.room_number || '-'}</p>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-600">{t.mobile}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-700">₹{t.monthly_rent?.toLocaleString() || '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Pagination Area */}
                        {totalPages > 1 && (
                            <div className="flex justify-center pt-4 pb-8">
                                <Pagination
                                    currentPage={currentPage}
                                    totalPages={totalPages}
                                    onPageChange={setCurrentPage}
                                />
                            </div>
                        )}

                    </div>
                </main>
            </div>


            {/* Toast Notification */}

            {toastConfig && (
                <Toast message={toastConfig.message} type={toastConfig.type} onClose={() => setToastConfig(null)} />
            )}
        </div>
    );
}
