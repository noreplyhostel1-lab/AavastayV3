import { supabase } from '@/services/supabase';

/**
 * Fetches pre-bookings records list via RPC
 */
export async function fetchPrebookingsRecords() {
    const { data, error } = await supabase.rpc('rpc_warden_get_pre_bookings');
    if (error) throw error;
    if (data && data.success) {
        return data.data || [];
    }
    throw new Error(data?.error || 'Failed to fetch prebookings');
}

/**
 * Fetches pre-booking bill details for modal via RPC
 */
export async function fetchPrebookingBillDetails(bookingId) {
    const { data, error } = await supabase.rpc('get_prebooking_bill_details', {
        p_booking_id: bookingId
    });
    if (error) throw error;
    return data;
}

/**
 * Checks for duplicate pre-bookings via RPC
 */
export async function checkPrebookingDuplicacy(email, tenantMobile) {
    const { data, error } = await supabase.rpc('check_prebooking_duplicacy', {
        p_tenant_email: email,
        p_tenant_mobile: tenantMobile
    });
    if (error) throw error;
    return data;
}

/**
 * Fetches hostel floor/room infrastructure details via RPC
 */
export async function fetchHostelInfrastructure(hostelId) {
    if (!hostelId) return { floors: [], rooms: [] };

    const { data, error } = await supabase.rpc('rpc_get_hostel_details', { p_hostel_id: hostelId });
    if (error) throw error;

    if (data && data.floors) {
        const floors = data.floors.map(f => ({ id: f.id, name: f.name }));
        const rooms = [];
        data.floors.forEach(f => {
            if (f.rooms) {
                f.rooms.forEach(r => {
                    rooms.push({ ...r, floor_id: f.id });
                });
            }
        });
        return { floors, rooms };
    }
    return { floors: [], rooms: [] };
}

/**
 * Submits pre-booking payload to Supabase Edge Function
 */
export async function submitPrebookingEdgeFunction(payload) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error('Authentication session expired');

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
