import React, { useState } from 'react';
import { Users, Phone, MapPin, Calendar, Clock, Edit2, Search, Filter } from 'lucide-react';
import AddEnquiryModal from '../../../components/AddEnquiryModal';
import { useWardenAuth } from '../../../context/WardenAuthContext';

import { supabase } from '@/services/supabase';

export default function WardenEnquiries() {
  const { wardenData } = useWardenAuth();
  const assignedHostels = wardenData?.hostels || [];

  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  const fetchEnquiries = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('rpc_warden_get_enquiries');
      if (error) throw error;
      if (data && data.success) {
        setEnquiries(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching enquiries:', error);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchEnquiries();
  }, []);

  const handleSaveEnquiry = (newEnquiry) => {
    // Re-fetch enquiries after a new one is successfully saved
    fetchEnquiries();
  };

  const handleStatusChange = async (id, newStatus) => {
    // Optimistic UI update
    setEnquiries(enquiries.map(enq => enq.id === id ? { ...enq, status: newStatus } : enq));
    try {
      const { data, error } = await supabase.rpc('rpc_update_enquiry_status', {
        p_enquiry_id: id,
        p_status: newStatus
      });
      if (error || !data?.success) {
        throw new Error(data?.error || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      // Revert on error
      fetchEnquiries();
    }
  };

  const filteredEnquiries = enquiries.filter(enq => {
    const matchesSearch = enq.name.toLowerCase().includes(searchTerm.toLowerCase()) || enq.mobile.includes(searchTerm);
    const matchesStatus = statusFilter === 'All' || enq.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredEnquiries.length / itemsPerPage);
  const paginatedEnquiries = filteredEnquiries.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border-2 border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-[1000] text-slate-900 dark:text-white tracking-tight">
            Lead Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-2">
            Track and manage walk-ins, calls, and website inquiries.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold transition-all shadow-md flex items-center gap-2 justify-center"
        >
          <Users size={20} />
          Add New Enquiry
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by name or mobile..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-2xl focus:border-orange-500 outline-none font-semibold text-slate-700"
          />
        </div>
        <div className="relative min-w-[200px]">
          <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-2xl focus:border-orange-500 outline-none font-bold text-slate-700 appearance-none"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Follow-up">Follow-up</option>
            <option value="Converted">Converted</option>
            <option value="Closed">Closed</option>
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
            <div className="col-span-full py-12 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-bold text-lg">No inquiries found.</p>
            </div>
          ) : (
          paginatedEnquiries.map((enq) => (
            <div key={enq.id} className="bg-white rounded-2xl border-2 border-slate-200 p-6 flex flex-col justify-between hover:border-orange-500 transition-colors">
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">{enq.name}</h3>
                    <p className="text-xs font-bold text-slate-500 flex items-center gap-1 mt-1">
                      <Phone size={12} /> {enq.mobile}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-lg ${
                    enq.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                    enq.status === 'Follow-up' ? 'bg-blue-100 text-blue-700' :
                    enq.status === 'Converted' ? 'bg-green-100 text-green-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {enq.status}
                  </span>
                </div>

                <div className="space-y-2 mb-6">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <MapPin size={16} className="text-slate-400" /> Source: {enq.source}
                  </div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <Calendar size={16} className="text-slate-400" /> Expected: {enq.expected_move_in || 'N/A'}
                  </div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <Clock size={16} className="text-slate-400" /> Date: {new Date(enq.created_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl mb-4 border border-slate-100">
                  <p className="text-xs font-medium text-slate-600 italic">
                    "{enq.notes || 'No notes provided'}"
                  </p>
                  <p className="text-xs font-bold text-slate-800 mt-2">
                    Budget: ₹{enq.budget || 'N/A'}
                  </p>
                </div>
              </div>

              {/* Status Updater */}
              {enq.status !== 'Converted' && enq.status !== 'Closed' ? (
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Update Status:</span>
                  <select
                    value={enq.status}
                    onChange={(e) => handleStatusChange(enq.id, e.target.value)}
                    className="bg-slate-100 border-none rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:bg-slate-200 transition-colors"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Converted">Converted</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              ) : (
                <div className="pt-4 border-t border-slate-100 flex items-center justify-center">
                  <span className="text-xs font-bold text-slate-400">Enquiry Locked ({enq.status})</span>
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
            className="px-4 py-2 rounded-xl bg-white border-2 border-slate-200 text-slate-700 font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
          >
            Previous
          </button>
          <span className="text-sm font-bold text-slate-500">
            Page {currentPage} of {totalPages}
          </span>
          <button 
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded-xl bg-white border-2 border-slate-200 text-slate-700 font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
          >
            Next
          </button>
        </div>
      )}

      <AddEnquiryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        hostels={assignedHostels}
        onSave={handleSaveEnquiry}
      />
    </div>
  );
}
