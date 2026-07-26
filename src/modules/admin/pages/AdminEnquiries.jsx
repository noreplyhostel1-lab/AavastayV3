import React, { useState } from 'react';
import { Users, Phone, MapPin, Calendar, Clock, Search, Filter } from 'lucide-react';
import AddEnquiryModal from '../../../components/AddEnquiryModal';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminNavbar from '../components/AdminNavbar';
import { useAdminEnquiries } from '../hooks/useAdminEnquiries';

export default function AdminEnquiries() {
  const { userName, hostels, logout } = useAdminAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const {
    loading,
    isModalOpen, setIsModalOpen,
    searchTerm, setSearchTerm,
    statusFilter, setStatusFilter,
    currentPage, setCurrentPage,
    paginatedEnquiries,
    totalPages,
    handleSaveEnquiry,
    handleStatusChange
  } = useAdminEnquiries();

  return (
    <div className="flex min-h-[100dvh] bg-[#F8FAFC] dark:bg-[#09090b] text-slate-800 dark:text-zinc-100 transition-colors duration-200">
      <AdminSidebar onLogout={logout} isOpen={isMobileSidebarOpen} setIsOpen={setIsMobileSidebarOpen} />
      
      <main className="flex-1 lg:ml-64 w-full h-[100dvh] overflow-y-auto overflow-x-hidden">
        <AdminNavbar 
          userName={userName || 'Admin'} 
          userRole="admin" 
          onToggleSidebar={() => setIsMobileSidebarOpen(true)} 
        />

        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="bg-white dark:bg-[#121215] rounded-3xl p-6 sm:p-8 border-2 border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 dark:text-zinc-100 tracking-tight">
                Lead Management
              </h1>
              <p className="text-slate-500 dark:text-zinc-400 font-medium mt-2">
                Track and manage walk-ins, calls, and website inquiries across all properties.
              </p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold transition-all shadow-md flex items-center gap-2 justify-center cursor-pointer"
            >
              <Users size={20} />
              Add New Enquiry
            </button>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by name or mobile..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-orange-500 outline-none font-semibold text-slate-700 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-all shadow-inner"
              />
            </div>
            <div className="relative min-w-[200px]">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 w-5 h-5 pointer-events-none" />
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-[#18181b] border-2 border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-orange-500 outline-none font-bold text-slate-700 dark:text-zinc-100 appearance-none cursor-pointer transition-all shadow-inner"
              >
                <option value="All" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">All Statuses</option>
                <option value="Pending" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Pending</option>
                <option value="Follow-up" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Follow-up</option>
                <option value="Converted" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Converted</option>
                <option value="Closed" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Closed</option>
              </select>
            </div>
          </div>

          {/* Enquiries Grid */}
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedEnquiries.length === 0 ? (
                <div className="col-span-full py-12 text-center bg-white dark:bg-[#121215] rounded-3xl border-2 border-dashed border-slate-200 dark:border-[#27272a]">
                  <Users className="w-12 h-12 text-slate-300 dark:text-zinc-600 mx-auto mb-3" />
                  <p className="text-slate-500 dark:text-zinc-400 font-bold text-lg">No inquiries found.</p>
                </div>
              ) : (
              paginatedEnquiries.map((enq) => (
                <div key={enq.id} className="bg-white dark:bg-[#121215] rounded-2xl border-2 border-slate-200 dark:border-[#27272a] p-6 flex flex-col justify-between hover:border-orange-500 dark:hover:border-orange-500 transition-colors shadow-sm">
                  <div>
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-black text-slate-900 dark:text-zinc-100">{enq.name}</h3>
                        <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 flex items-center gap-1 mt-1">
                          <Phone size={12} /> {enq.mobile}
                        </p>
                      </div>
                      <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-lg border ${
                        enq.status === 'Pending' ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/50' :
                        enq.status === 'Follow-up' ? 'bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/50' :
                        enq.status === 'Converted' ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50' :
                        'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-700'
                      }`}>
                        {enq.status}
                      </span>
                    </div>

                    <div className="space-y-2 mb-6">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-zinc-300">
                        <MapPin size={16} className="text-slate-400 dark:text-zinc-500" /> Source: {enq.source}
                      </div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-zinc-300">
                        <Calendar size={16} className="text-slate-400 dark:text-zinc-500" /> Expected: {enq.expected_move_in || 'N/A'}
                      </div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-zinc-300">
                        <Clock size={16} className="text-slate-400 dark:text-zinc-500" /> Date: {new Date(enq.created_at).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-[#18181b] rounded-xl mb-4 border border-slate-100 dark:border-[#27272a]">
                      <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 italic">
                        "{enq.notes || 'No notes provided'}"
                      </p>
                      <p className="text-xs font-bold text-slate-800 dark:text-zinc-100 mt-2">
                        Budget: ₹{enq.budget || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Status Updater */}
                  {enq.status !== 'Converted' && enq.status !== 'Closed' ? (
                    <div className="pt-4 border-t border-slate-100 dark:border-[#27272a] flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">Update Status:</span>
                      <select
                        value={enq.status}
                        onChange={(e) => handleStatusChange(enq.id, e.target.value)}
                        className="bg-slate-100 dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200 outline-none cursor-pointer hover:bg-slate-200 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <option value="Pending" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Pending</option>
                        <option value="Follow-up" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Follow-up</option>
                        <option value="Converted" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Converted</option>
                        <option value="Closed" className="bg-white dark:bg-[#18181b] text-slate-900 dark:text-zinc-100">Closed</option>
                      </select>
                    </div>
                  ) : (
                    <div className="pt-4 border-t border-slate-100 dark:border-[#27272a] flex items-center justify-center">
                      <span className="text-xs font-bold text-slate-400 dark:text-zinc-500">Enquiry Locked ({enq.status})</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
          )}

          {/* Pagination Controls */}
          {!loading && totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 pt-4">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 rounded-xl bg-white dark:bg-[#121215] border-2 border-slate-200 dark:border-[#27272a] text-slate-700 dark:text-zinc-200 font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm font-bold text-slate-500 dark:text-zinc-400">
                Page {currentPage} of {totalPages}
              </span>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 rounded-xl bg-white dark:bg-[#121215] border-2 border-slate-200 dark:border-[#27272a] text-slate-700 dark:text-zinc-200 font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          )}

          <AddEnquiryModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            hostels={hostels}
            onSave={handleSaveEnquiry}
          />
        </div>
      </main>
    </div>
  );
}
