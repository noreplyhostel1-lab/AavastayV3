import { supabase } from '@/services/supabase';

export const qrService = {
    /**
     * Verify a visitor pass QR code
     * Used by Wardens/Admins at the gate
     */
    verifyVisitorPassQr: async (passId, verifyToken) => {
        const { data, error } = await supabase.rpc('rpc_verify_visitor_pass_qr', {
            p_pass_uid: passId,
            p_verify_token: verifyToken
        });
        if (error) throw error;
        return data; // { success, message, details }
    }
};
