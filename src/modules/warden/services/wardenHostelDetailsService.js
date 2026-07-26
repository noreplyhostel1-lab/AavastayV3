import { supabase } from '@/services/supabase';
import { sortHostelFloorsAndRooms } from '../utils/wardenHostelDetailsUtils';

/**
 * Fetches hostel details by ID and sorts floors/rooms
 */
export async function fetchHostelDetails(hostelId) {
    if (!hostelId) return null;

    const { data, error } = await supabase.rpc('rpc_get_hostel_details', { p_hostel_id: hostelId });

    if (error || !data) {
        throw new Error(error?.message || 'Hostel data not found or unauthorized');
    }

    data.floors = sortHostelFloorsAndRooms(data.floors || []);
    return data;
}
