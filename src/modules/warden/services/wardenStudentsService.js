import { supabase } from '@/services/supabase';

/**
 * Fetches active warden students and assigned properties via RPC
 */
export async function fetchWardenStudentsRPC() {
    const { data, error } = await supabase.rpc('rpc_warden_get_active_students');
    if (error) throw error;
    if (data && data.success) {
        return {
            students: data.students || [],
            properties: data.properties || []
        };
    }
    throw new Error(data?.error || 'Failed to fetch active students');
}
