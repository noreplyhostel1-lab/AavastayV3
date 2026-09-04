import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/services/supabase';

export function useStaffDirectory() {
    const [activeTab, setActiveTab] = useState('Active'); // 'Active' or 'Left'
    const [staffList, setStaffList] = useState([]);
    const [selectedHostel, setSelectedHostel] = useState('all');
    
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [toastConfig, setToastConfig] = useState(null);
    const LIMIT = 20;

    // Debounce search query
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(searchQuery), 400);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Reset list and fetch when tab or debounced query or hostel changes
    useEffect(() => {
        setPage(0);
        setHasMore(true);
        fetchStaff(false, 0);
    }, [activeTab, debouncedQuery, selectedHostel]);

    const fetchStaff = useCallback(async (isLoadMore = false, targetPage = page) => {
        if (isLoadMore) {
            setLoadingMore(true);
        } else {
            setLoading(true);
        }

        try {
            const { data: sessionData } = await supabase.auth.getSession();
            if (!sessionData?.session?.access_token) return;

            const from = targetPage * LIMIT;
            const to = from + LIMIT - 1;

            let query = supabase
                .from('staff_records')
                .select(`
                    *,
                    staff_documents ( 
                        profile_photo_url, aadhar_number, pan_number,
                        aadhar_front_url, aadhar_back_url, pan_url, police_verification_url
                    )
                `, { count: 'exact' })
                .eq('status', activeTab)
                .order('created_at', { ascending: false })
                .range(from, to);

            if (selectedHostel !== 'all') {
                query = query.eq('hostel_id', selectedHostel);
            }

            if (debouncedQuery) {
                // Ensure the search query doesn't break SQL parsing if it contains special characters
                const safeQuery = debouncedQuery.replace(/[%_\\]/g, '\\$&');
                query = query.or(`full_name.ilike.%${safeQuery}%,local_staff_id.ilike.%${safeQuery}%,mobile.ilike.%${safeQuery}%`);
            }

            const { data, count, error } = await query;

            if (error) throw error;

            if (isLoadMore) {
                setStaffList(prev => {
                    // Prevent duplicates in case of race conditions
                    const newIds = new Set(data.map(d => d.id));
                    const filteredPrev = prev.filter(p => !newIds.has(p.id));
                    return [...filteredPrev, ...data];
                });
            } else {
                setStaffList(data || []);
            }

            setHasMore(data.length === LIMIT && (targetPage + 1) * LIMIT < count);
            if (isLoadMore) setPage(targetPage);
            
        } catch (err) {
            console.error("Error fetching staff:", err);
            setToastConfig({ message: "Failed to load staff directory.", type: 'error' });
        } finally {
            if (isLoadMore) setLoadingMore(false);
            else setLoading(false);
        }
    }, [activeTab, debouncedQuery, page, selectedHostel]);

    return {
        activeTab,
        setActiveTab,
        
        loading,
        loadingMore,
        hasMore,
        page,
        
        searchQuery,
        setSearchQuery,
        
        selectedHostel, setSelectedHostel,
        
        filteredStaff: staffList, // renaming exported array to minimize refactoring in UI
        fetchStaff,
        
        toastConfig,
        setToastConfig
    };
}
