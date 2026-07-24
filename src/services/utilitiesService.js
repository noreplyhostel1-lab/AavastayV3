import { supabase } from './supabase';

/**
 * Fetch WiFi settings for a given hostel.
 * @param {string} hostelId - The ID of the hostel.
 * @returns {Promise<Array>} Array of WiFi settings.
 */
export const getWifiSettings = async (hostelId) => {
    const { data, error } = await supabase
        .from('wifi_settings')
        .select('id, hostel_id, wifi_name, wifi_password, display_order, updated_at')
        .eq('hostel_id', hostelId)
        .order('display_order', { ascending: true });

    if (error) {
        if (error.code !== 'PGRST116' && error.code !== '42P01') {
            throw error;
        }
        return [];
    }

    return data || [];
};

/**
 * Check if the wifi_settings table exists.
 * @returns {Promise<boolean>} True if it exists, false otherwise.
 */
export const checkWifiTableExists = async () => {
    const { error } = await supabase.from('wifi_settings').select('id').limit(1);
    if (error && error.code === '42P01') {
        return false;
    }
    return true;
};

/**
 * Delete WiFi settings by their IDs.
 * @param {Array<string>} wifiIds - Array of WiFi setting IDs to delete.
 * @returns {Promise<void>}
 */
export const deleteWifiSettings = async (wifiIds) => {
    if (!wifiIds || wifiIds.length === 0) return;
    
    const { error } = await supabase
        .from('wifi_settings')
        .delete()
        .in('id', wifiIds);
        
    if (error) throw error;
};

/**
 * Upsert WiFi settings.
 * @param {Array<Object>} updates - Array of WiFi setting objects to upsert.
 * @returns {Promise<void>}
 */
export const upsertWifiSettings = async (updates) => {
    if (!updates || updates.length === 0) return;
    
    const { error } = await supabase
        .from('wifi_settings')
        .upsert(updates, { onConflict: 'id' });
        
    if (error) throw error;
};
