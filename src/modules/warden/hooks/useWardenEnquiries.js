import { useState, useEffect, useCallback, useMemo } from 'react';
import { useWardenAuth } from '../../../context/WardenAuthContext';
import { supabase } from '@/services/supabase';
import { ENQUIRY_ITEMS_PER_PAGE } from '../constants/wardenEnquiriesConstants';
import { filterEnquiriesList, getPaginatedEnquiries } from '../utils/wardenEnquiriesUtils';
import { fetchWardenEnquiriesRecords, updateEnquiryStatusRPC } from '../services/wardenEnquiriesService';

const ENQUIRIES_CACHE_KEY = 'aavastay_warden_enquiries_cache';
const INFINITE_SCROLL_BATCH_SIZE = 9;

export function useWardenEnquiries() {
    const { wardenData } = useWardenAuth();
    const assignedHostels = useMemo(() => wardenData?.hostels || [], [wardenData]);

    // Initial state from SWR sessionStorage cache for instant 0ms hydration
    const cachedEnquiries = useMemo(() => {
        try {
            const raw = sessionStorage.getItem(ENQUIRIES_CACHE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return [];
    }, []);

    const [enquiries, setEnquiries] = useState(() => cachedEnquiries);
    const [loading, setLoading] = useState(() => cachedEnquiries.length === 0);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const [visibleCount, setVisibleCount] = useState(INFINITE_SCROLL_BATCH_SIZE);

    // Fetch Enquiries with SWR background revalidation
    const fetchEnquiries = useCallback(async (showLoader = false) => {
        const hasCache = !!sessionStorage.getItem(ENQUIRIES_CACHE_KEY);
        if (!hasCache && showLoader) setLoading(true);

        try {
            const data = await fetchWardenEnquiriesRecords();
            setEnquiries(data);
            try {
                sessionStorage.setItem(ENQUIRIES_CACHE_KEY, JSON.stringify(data));
            } catch (e) {}
        } catch (error) {
            console.error('Error fetching enquiries:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial mount fetch & Realtime Listener
    useEffect(() => {
        const hasCache = !!sessionStorage.getItem(ENQUIRIES_CACHE_KEY);
        fetchEnquiries(!hasCache);

        const channel = supabase
            .channel(`warden_enq_${Math.random().toString(36).substring(7)}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'enquiries' }, () => {
                fetchEnquiries(false);
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [fetchEnquiries]);

    // Reset visible count when search term or status filter changes
    useEffect(() => {
        setVisibleCount(INFINITE_SCROLL_BATCH_SIZE);
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    // Save Enquiry handler
    const handleSaveEnquiry = useCallback(() => {
        fetchEnquiries(false);
    }, [fetchEnquiries]);

    // Optimistic status update handler
    const handleStatusChange = useCallback(async (id, newStatus) => {
        setEnquiries(prev => {
            const updated = prev.map(enq => enq.id === id ? { ...enq, status: newStatus } : enq);
            try {
                sessionStorage.setItem(ENQUIRIES_CACHE_KEY, JSON.stringify(updated));
            } catch (e) {}
            return updated;
        });

        try {
            await updateEnquiryStatusRPC(id, newStatus);
        } catch (error) {
            console.error('Error updating status:', error);
            fetchEnquiries(false);
        }
    }, [fetchEnquiries]);

    // Filtered enquiries
    const filteredEnquiries = useMemo(() => {
        return filterEnquiriesList(enquiries, searchTerm, statusFilter);
    }, [enquiries, searchTerm, statusFilter]);

    // Infinite Scroll Slicing
    const visibleEnquiries = useMemo(() => {
        return filteredEnquiries.slice(0, visibleCount);
    }, [filteredEnquiries, visibleCount]);

    const hasMore = visibleCount < filteredEnquiries.length;

    const loadMore = useCallback(() => {
        if (visibleCount < filteredEnquiries.length) {
            setVisibleCount(prev => Math.min(prev + INFINITE_SCROLL_BATCH_SIZE, filteredEnquiries.length));
        }
    }, [filteredEnquiries.length, visibleCount]);

    // Legacy pagination support
    const { paginatedItems: paginatedEnquiries, totalPages } = useMemo(() => {
        return getPaginatedEnquiries(filteredEnquiries, currentPage, ENQUIRY_ITEMS_PER_PAGE);
    }, [filteredEnquiries, currentPage]);

    return {
        assignedHostels,
        loading,
        isModalOpen,
        setIsModalOpen,
        searchTerm,
        setSearchTerm,
        statusFilter,
        setStatusFilter,
        currentPage,
        setCurrentPage,
        paginatedEnquiries,
        visibleEnquiries,
        filteredEnquiries,
        hasMore,
        loadMore,
        totalPages,
        handleSaveEnquiry,
        handleStatusChange,
    };
}
