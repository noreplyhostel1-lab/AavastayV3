import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { tenantService } from '@/services/tenantService';
import { useDebounce } from '../../../hooks/useDebounce';
import { useAdminAuth } from '../../../context/AdminAuthContext';

export function useTenantList() {
    const [searchParams] = useSearchParams();
    const { hostels: contextHostels } = useAdminAuth();

    const [toastConfig, setToastConfig] = useState(null);

    // Layout states
    const [viewMode, setViewMode] = useState('card');
    
    // Data states
    const [loading, setLoading] = useState(true);
    const [tenants, setTenants] = useState([]);
    const [totalCount, setTotalCount] = useState(0);

    // Filters
    const [selectedHostelId, setSelectedHostelId] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('Active');
    const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
    const debouncedSearchQuery = useDebounce(searchQuery, 400);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    const fetchTenants = async () => {
        setLoading(true);
        try {
            const data = await tenantService.getTenantsPaginated({
                searchQuery: debouncedSearchQuery,
                hostelId: selectedHostelId,
                status: selectedStatus,
                page: currentPage,
                limit: itemsPerPage
            });
            if (data?.success) {
                setTenants(data.rows || []);
                setTotalCount(data.total || 0);
            }
        } catch (error) {
            console.error('Error fetching tenants:', error);
            setToastConfig({ message: 'Error fetching tenants list.', type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTenants();
    }, [debouncedSearchQuery, selectedHostelId, selectedStatus, currentPage]);

    const totalPages = Math.ceil(totalCount / itemsPerPage);

    return {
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
    };
}
