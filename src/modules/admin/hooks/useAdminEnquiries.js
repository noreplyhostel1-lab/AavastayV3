import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/services/supabase';

export function useAdminEnquiries() {
    const [enquiries, setEnquiries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 9;

    const fetchEnquiries = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase.rpc('rpc_admin_get_enquiries');
            if (error) throw error;
            if (data && data.success) {
                setEnquiries(data.data || []);
            }
        } catch (error) {
            console.error('Error fetching enquiries:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchEnquiries();
    }, [fetchEnquiries]);

    const handleSaveEnquiry = () => {
        fetchEnquiries();
    };

    const handleStatusChange = async (id, newStatus) => {
        setEnquiries(prev => prev.map(enq => enq.id === id ? { ...enq, status: newStatus } : enq));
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
            fetchEnquiries();
        }
    };

    const filteredEnquiries = enquiries.filter(enq => {
        const matchesSearch = (enq.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || (enq.mobile || '').includes(searchTerm);
        const matchesStatus = statusFilter === 'All' || enq.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const totalPages = Math.ceil(filteredEnquiries.length / itemsPerPage) || 1;
    const paginatedEnquiries = filteredEnquiries.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    return {
        enquiries,
        loading,
        isModalOpen, setIsModalOpen,
        searchTerm, setSearchTerm,
        statusFilter, setStatusFilter,
        currentPage, setCurrentPage,
        itemsPerPage,
        filteredEnquiries,
        paginatedEnquiries,
        totalPages,
        fetchEnquiries,
        handleSaveEnquiry,
        handleStatusChange
    };
}
