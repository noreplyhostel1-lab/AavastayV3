import { supabase } from '@/services/supabase';

export const tenantService = {
    /**
     * Fetch tenants with pagination, search, and filtering
     * Used in Admin's TenantList
     */
    getTenantsPaginated: async (params) => {
        const {
            searchQuery,
            hostelId,
            status,
            page,
            limit
        } = params;

        const { data, error } = await supabase.rpc('rpc_get_all_tenants_paginated', {
            p_search: searchQuery || null,
            p_hostel_id: hostelId || null,
            p_status: status,
            p_page: page,
            p_limit: limit
        });

        if (error) throw error;
        return data; // { success, rows, total, error }
    },

    /**
     * Fetch full tenant profile
     * Used in Admin's TenantProfile
     */
    getTenantProfile: async (localTenantId) => {
        const { data, error } = await supabase.rpc('rpc_get_full_tenant_profile', {
            p_local_tenant_id: localTenantId
        });
        if (error) throw error;
        return data;
    },

    /**
     * Fetch tenant payment profile
     * Used in Admin's TenantProfile to get rent payment details
     */
    getTenantPaymentProfile: async (localTenantId) => {
        const { data, error } = await supabase.rpc('rpc_search_tenant_for_payment', {
            p_local_tenant_id: localTenantId
        });
        if (error) throw error;
        return data;
    },

    /**
     * Get a signed URL for a tenant's profile photo
     */
    getSignedProfilePhotoUrl: async (photoPath, expiresIn = 3600) => {
        const cleanPath = photoPath.replace(/^\/?tenant_public\//, '');
        const { data, error } = await supabase.storage.from('tenant_public').createSignedUrl(cleanPath, expiresIn);
        if (error) throw error;
        return data?.signedUrl || null;
    },

    /**
     * Get a signed URL for a tenant's KYC photo (Aadhaar front/back)
     */
    getSignedKycPhotoUrl: async (photoPath, expiresIn = 3600) => {
        if (!photoPath) return null;
        // The bucket is 'tenant_kyc'. photoPath might just be 'aavaid/filename'
        const cleanPath = photoPath.replace(/^\/?tenant_kyc\//, '');
        const { data, error } = await supabase.storage.from('tenant_kyc').createSignedUrl(cleanPath, expiresIn);
        if (error) throw error;
        return data?.signedUrl || null;
    },

    /**
     * Check Early Checkout Status
     */
    checkEarlyCheckoutStatus: async (stayId) => {
        const { data, error } = await supabase.rpc('rpc_check_early_checkout_status', {
            p_stay_id: stayId
        });
        if (error) throw error;
        return data;
    },

    /**
     * Checkout a tenant (mark stay as Left)
     */
    checkoutTenant: async (stayId, adminId, penaltyAmount = 0, penaltyNote = '') => {
        let finalAdminId = adminId;
        if (!finalAdminId) {
            const { data: { user } } = await supabase.auth.getUser();
            finalAdminId = user?.id;
        }
        const { data, error } = await supabase.rpc('rpc_checkout_tenant_stay', {
            p_stay_id: stayId,
            p_admin_id: finalAdminId,
            p_action: 'Left',
            p_penalty_amount: penaltyAmount,
            p_penalty_note: penaltyNote
        });
        if (error) throw error;
        return data;
    },

    /**
     * Get tenant stay details for transfer
     */
    getTenantStayForTransfer: async (localTenantId) => {
        const { data, error } = await supabase.rpc('rpc_get_tenant_stay_for_transfer', {
            p_local_tenant_id: localTenantId
        });
        if (error) throw error;
        return data;
    },

    /**
     * Get available rooms for a floor for transfer
     */
    getAvailableRoomsForTransfer: async (floorId) => {
        const { data, error } = await supabase.rpc('rpc_get_available_rooms_for_transfer', {
            p_floor_id: floorId
        });
        if (error) throw error;
        return data;
    },

    /**
     * Execute a room transfer
     */
    executeRoomTransfer: async (stayId, newHostelId, newFloorId, newRoomId, adminId) => {
        const { data, error } = await supabase.rpc('rpc_execute_room_transfer', {
            p_stay_id: stayId,
            p_new_hostel_id: newHostelId,
            p_new_floor_id: newFloorId,
            p_new_room_id: newRoomId,
            p_admin_id: adminId
        });
        if (error) throw error;
        return data;
    },

    /**
     * Get recent room transfer history
     */
    getRoomTransferHistory: async (limit = 20) => {
        const { data, error } = await supabase
            .from('room_transfer_history')
            .select(`
                id, transferred_at,
                tenants(full_name, aava_id),
                from_hostel:hostels!from_hostel_id(name),
                to_hostel:hostels!to_hostel_id(name),
                from_room:rooms!from_room_id(room_number),
                to_room:rooms!to_room_id(room_number),
                profiles(name)
            `)
            .order('transferred_at', { ascending: false })
            .limit(limit);

        if (error) throw error;
        return data;
    }
};
