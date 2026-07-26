import { supabase } from '@/services/supabase';
import { dedupeOverdueRecords } from '../utils/wardenOverdueUtils';

/**
 * Fetches live overdue records via RPC
 */
export async function fetchWardenOverdueRecordsRPC() {
    const { data, error } = await supabase.rpc('rpc_warden_get_live_overdue_records');
    if (error) throw error;
    return dedupeOverdueRecords(data || []);
}
