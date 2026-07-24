import { useState, useEffect } from 'react';
import { supabase } from '@/services/supabase';

export function useStaffDirectory() {
    const [activeTab, setActiveTab] = useState('Active'); // 'Active' or 'Left'
    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [toastConfig, setToastConfig] = useState(null);

    useEffect(() => {
        fetchStaff();
    }, [activeTab]);

    const fetchStaff = async () => {
        setLoading(true);
        try {
            const { data: sessionData } = await supabase.auth.getSession();
            const token = sessionData?.session?.access_token;
            if (!token) return;

            // Fetch staff where status matches the tab, joining with staff_documents for photo
            const { data, error } = await supabase
                .from('staff_records')
                .select(`
                    *,
                    staff_documents ( 
                        profile_photo_url, aadhar_number, pan_number,
                        aadhar_front_url, aadhar_back_url, pan_url, police_verification_url
                    )
                `)
                .eq('status', activeTab)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setStaffList(data || []);
        } catch (err) {
            console.error("Error fetching staff:", err);
            setToastConfig({ message: "Failed to load staff directory.", type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const filteredStaff = staffList.filter(s =>
        s.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.local_staff_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.mobile?.includes(searchQuery)
    );

    return {
        activeTab,
        setActiveTab,
        loading,
        searchQuery,
        setSearchQuery,
        filteredStaff,
        toastConfig,
        setToastConfig
    };
}
