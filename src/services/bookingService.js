import { supabase } from '@/services/supabase';

export const bookingService = {
    /**
     * Fetch all pre-bookings and enrich with creator names
     */
    getPrebookings: async () => {
        const { data, error } = await supabase
            .from('pre_bookings')
            .select('*, hostels(name), floors(name), rooms(room_number)')
            .order('created_at', { ascending: false });

        if (error) throw error;

        let enrichedData = data || [];
        if (enrichedData.length > 0) {
            const creatorIds = [...new Set(enrichedData.map(b => b.created_by))].filter(Boolean);
            if (creatorIds.length > 0) {
                const { data: staffData, error: staffError } = await supabase
                    .from('staff_records')
                    .select('user_id, full_name')
                    .in('user_id', creatorIds);

                if (!staffError && staffData && staffData.length > 0) {
                    const nameMap = {};
                    staffData.forEach(s => nameMap[s.user_id] = s.full_name);
                    enrichedData = enrichedData.map(b => ({
                        ...b,
                        created_by_name: nameMap[b.created_by] || 'Admin'
                    }));
                }
            }
        }
        return enrichedData;
    },

    /**
     * Get prebooking bill details by booking ID
     */
    getPrebookingBillDetails: async (bookingId) => {
        const { data, error } = await supabase.rpc('get_prebooking_bill_details', {
            p_booking_id: bookingId
        });
        if (error) throw error;
        return data;
    },

    /**
     * Check if a tenant already has an active pre-booking
     */
    checkDuplicacy: async (email, mobile) => {
        const { data: hasDuplicate, error } = await supabase.rpc('check_prebooking_duplicacy', {
            p_tenant_email: email || '',
            p_tenant_mobile: mobile || ''
        });
        if (error) throw error;
        return hasDuplicate;
    },

    /**
     * Submit a pre-booking using the Edge Function
     */
    submitPrebooking: async (payload) => {
        const { data: { session } } = await supabase.auth.getSession();
        const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/handle-prebooking`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`
                },
                body: JSON.stringify(payload)
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.error || 'Failed to create pre-booking');
        }

        return result;
    }
};
