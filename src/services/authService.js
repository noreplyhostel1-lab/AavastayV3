import { supabase } from '@/services/supabase';
import { cachedRpc } from '@/services/cachedRpc';

export const authService = {
    /**
     * Get the current active user session
     */
    getSession: async () => {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        return data.session;
    },

    /**
     * Sign out the current user
     */
    signOut: async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
    },

    /**
     * Listen for authentication state changes
     */
    onAuthStateChange: (callback) => {
        return supabase.auth.onAuthStateChange(callback);
    },

    /**
     * Fetch all central admin settings securely via RPC
     * (Hostels list, late fee settings, onboarding status)
     */
    getAdminSettingsData: async () => {
        const { data, error } = await supabase.rpc('get_admin_settings_data');
        if (error) throw error;
        return data;
    },

    /**
     * Fetch the user's role
     */
    getMyRole: async () => {
        const { data, error } = await cachedRpc('get_my_role');
        if (error) throw error;
        return data;
    }
};
