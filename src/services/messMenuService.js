import { supabase } from './supabase';

/**
 * Fetch the mess menu and meal timings for a specific hostel.
 * @param {string} hostelId - The ID of the hostel.
 * @returns {Promise<Object>} An object containing the menu and meal timings, or null if error.
 */
export const getMessMenuForHostel = async (hostelId) => {
    const { data, error } = await supabase.rpc('mess_menu_get_for_hostel', {
        p_hostel_id: hostelId
    });
    
    if (error) throw error;
    
    if (data?.ok) {
        return {
            menu: data.menu,
            mealTimings: data.meal_timings
        };
    }
    
    return null;
};

/**
 * Save or update mess menu and timings in bulk for multiple hostels.
 * @param {Array<string>} hostelIds - Array of hostel IDs.
 * @param {Object} menuData - The structured menu data.
 * @param {Object} mealTimings - The structured meal timings.
 * @returns {Promise<Object>} The response data.
 */
export const saveMessMenuBulk = async (hostelIds, menuData, mealTimings) => {
    const { data, error } = await supabase.rpc('mess_menu_upsert_bulk', {
        p_hostel_ids: hostelIds,
        p_menu: menuData,
        p_meal_timings: mealTimings
    });

    if (error) throw error;
    if (!data?.ok) throw new Error(data?.message || 'Failed to apply menu');

    return data;
};
