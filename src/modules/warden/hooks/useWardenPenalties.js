import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/services/supabase';
import { getWardenPenalties } from '@/services/financeService';

export function useWardenPenalties(user, selectedHostelId) {
    const [penalties, setPenalties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const showToast = useCallback((message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
    }, []);

    const fetchPenalties = useCallback(async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            const data = await getWardenPenalties(selectedHostelId || null);
            setPenalties(data?.data || []);
        } catch (err) {
            console.error('Error fetching penalties:', err);
            showToast('Failed to fetch penalties.', 'error');
        } finally {
            setLoading(false);
        }
    }, [user?.id, selectedHostelId, showToast]);

    useEffect(() => {
        if (!user?.id) return;
        
        fetchPenalties();
        
        const subscription = supabase
            .channel('public:tenant_penalties')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'tenant_penalties' }, () => {
                fetchPenalties();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [user, selectedHostelId, fetchPenalties]);

    return {
        penalties,
        loading,
        toast, setToast
    };
}
