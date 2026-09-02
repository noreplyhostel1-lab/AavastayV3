import { supabase } from '@/services/supabase';

export const hostelService = {
    /**
     * Fetch all hostels with nested floors, rooms, and rent structures.
     * Returns highly structured data format for the UI.
     */
    getAllHostelsData: async () => {
        const { data, error } = await supabase
            .from('hostels')
            .select(`*, floors(*, rooms(*)), rent_structures(*)`)
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (data) {
            return data.map(hostel => {
                const rents = { 'AC': {}, 'NON_AC': {} };
                if (hostel.rent_structures) {
                    hostel.rent_structures.forEach(rent => {
                        const typeStr = rent.room_type === 'NON_AC' ? 'Non-AC' : rent.room_type;
                        if (!rents[typeStr]) rents[typeStr] = {};
                        rents[typeStr][rent.capacity] = rent.monthly_rent;
                    });
                }
                if (hostel.floors) {
                    hostel.floors.forEach(floor => {
                        if (floor.rooms) {
                            floor.rooms.forEach(room => {
                                room.ac_type = room.room_type === 'NON_AC' ? 'Non-AC' : room.room_type;
                                room.number = room.room_number;
                            });
                        }
                    });
                }
                return { ...hostel, rents };
            });
        }
        return [];
    },

    /**
      * Fetch infrastructure details (floors, rooms) for a specific hostel.
      * Uses the rpc_get_hostel_details RPC.
      */
    getHostelDetails: async (hostelId) => {
        const { data, error } = await supabase.rpc('rpc_get_hostel_details', { p_hostel_id: hostelId });
        if (error) throw error;
        return data;
    },

    /**
      * Fetch occupants + rent history for a specific room (ADMIN ONLY).
      * Right-drawer modal in HostelDetails. Server-side, subscription-gated.
      */
    getRoomOccupants: async (roomId) => {
        const { data, error } = await supabase.rpc('rpc_get_room_occupants', { p_room_id: roomId });
        if (error) throw error;
        if (data && data.success === false) throw new Error(data.error || 'Failed to load occupants');

        // Hydrate photo URLs for occupants if profile_photo_url exists
        if (data && Array.isArray(data.occupants)) {
            const hydratedOccupants = await Promise.all(data.occupants.map(async (occ) => {
                let photoUrl = null;
                const rawPath = occ.profile_photo_url || occ.photo_url;
                if (rawPath) {
                    if (rawPath.startsWith('http://') || rawPath.startsWith('https://') || rawPath.startsWith('data:image')) {
                        photoUrl = rawPath;
                    } else {
                        const cleanPath = rawPath.replace(/^\/?tenant_public\//, '');
                        try {
                            const { data: sData, error: sErr } = await supabase.storage
                                .from('tenant_public')
                                .createSignedUrl(cleanPath, 3600);
                            if (!sErr && sData?.signedUrl) {
                                photoUrl = sData.signedUrl;
                            } else {
                                const { data: pData } = supabase.storage
                                    .from('tenant_public')
                                    .getPublicUrl(cleanPath);
                                photoUrl = pData?.publicUrl || null;
                            }
                        } catch (e) {
                            console.warn('Failed to resolve occupant photo URL:', e);
                        }
                    }
                }
                return { ...occ, profile_photo_url: photoUrl || rawPath || null };
            }));
            data.occupants = hydratedOccupants;
        }

        return data;
    },

    /**
     * Fetch all floors for a specific hostel.
     */
    getFloorsForHostel: async (hostelId) => {
        const { data, error } = await supabase
            .from('floors')
            .select('id, name')
            .eq('hostel_id', hostelId)
            .order('name');
        if (error) throw error;
        return data || [];
    },

    /**
     * Fetch rent structure for a specific room type and capacity.
     */
    getRentStructure: async (hostelId, roomType, capacity) => {
        const { data, error } = await supabase
            .from('rent_structures')
            .select('monthly_rent')
            .eq('hostel_id', hostelId)
            .eq('room_type', roomType)
            .eq('capacity', capacity)
            .maybeSingle();
        if (error) throw error;
        return data;
    },

    /**
     * Add a new hostel
     */
    addHostel: async (name, address, lat, lng) => {
        const { data, error } = await supabase.rpc('rpc_add_new_hostel', {
            p_name: name,
            p_address: address,
            p_lat: lat,
            p_lng: lng
        });
        if (error) throw error;
        return data;
    },

    /**
     * Delete a hostel
     */
    deleteHostel: async (id) => {
        const { error } = await supabase
            .from('hostels')
            .delete()
            .eq('id', id);
        if (error) throw error;
    },

    /**
     * Add a floor to a hostel
     */
    addFloor: async (hostelId, floorName) => {
        const { error } = await supabase.rpc('rpc_add_floor_to_hostel', {
            p_hostel_id: hostelId,
            p_floor_name: floorName
        });
        if (error) throw error;
    },

    /**
     * Delete a floor
     */
    deleteFloor: async (floorId) => {
        const { error } = await supabase
            .from('floors')
            .delete()
            .eq('id', floorId);
        if (error) throw error;
    },

    /**
     * Add a room to a floor
     */
    addRoom: async (floorId, number, acType, capacity) => {
        const { error } = await supabase.rpc('rpc_add_room_to_floor', {
            p_floor_id: floorId,
            p_room_number: number.toString(),
            p_room_type: acType === 'Non-AC' ? 'NON_AC' : 'AC',
            p_capacity: Number(capacity)
        });
        if (error) throw error;
    },

    /**
     * Delete a room
     */
    deleteRoom: async (roomId) => {
        const { error } = await supabase.from('rooms').delete().eq('id', roomId);
        if (error) throw error;
    },

    /**
     * Set Rent structure
     */
    setRent: async (hostelId, acType, capacity, amount) => {
        const { error } = await supabase.rpc('rpc_set_rent', {
            p_hostel_id: hostelId,
            p_room_type: acType === 'Non-AC' ? 'NON_AC' : 'AC',
            p_capacity: Number(capacity),
            p_monthly_rent: Number(amount)
        });
        if (error) throw error;
    },

    /**
     * Delete Rent structure
     */
    deleteRent: async (hostelId, acType, capacity) => {
        const { error } = await supabase.rpc('rpc_delete_rent', {
            p_hostel_id: hostelId,
            p_room_type: acType === 'Non-AC' ? 'NON_AC' : 'AC',
            p_capacity: Number(capacity)
        });
        if (error) throw error;
    },

    /**
     * Update room-specific amenities (stored as JSONB).
     * Saves to LocalStorage immediately + Supabase RPC + Direct table update fallback.
     */
    updateRoomAmenities: async (roomId, amenities) => {
        const cleanAmenities = Array.isArray(amenities) ? amenities : [];

        // 1. Instantly cache in localStorage for client persistence
        try {
            localStorage.setItem(`aavastay_room_amenities_${roomId}`, JSON.stringify(cleanAmenities));
        } catch (lsErr) {
            console.warn('LocalStorage save failed:', lsErr);
        }

        // 2. Attempt RPC function first (handles multitenant permissions & bypasses table RLS)
        try {
            const { data, error } = await supabase.rpc('rpc_update_room_amenities', {
                p_room_id: roomId,
                p_amenities: cleanAmenities
            });
            if (!error && data) return data;
            if (error) console.warn('rpc_update_room_amenities error:', error);
        } catch (rpcErr) {
            console.warn('rpc_update_room_amenities failed, trying direct table update:', rpcErr);
        }

        // 3. Fallback: Direct table update
        try {
            const { data, error } = await supabase
                .from('rooms')
                .update({ amenities: cleanAmenities })
                .eq('id', roomId)
                .select()
                .single();

            if (!error) return { success: true, room_id: roomId, amenities: cleanAmenities, room: data };
            if (error) console.warn('Direct table update error:', error);
        } catch (tblErr) {
            console.warn('Direct table update exception:', tblErr);
        }

        return { success: true, room_id: roomId, amenities: cleanAmenities, cached: true };
    },

    /**
     * Helper to get effective room amenities from DB or LocalStorage cache
     */
    getStoredRoomAmenities: (roomId, dbAmenities) => {
        if (Array.isArray(dbAmenities) && dbAmenities.length > 0) {
            return dbAmenities;
        }
        try {
            const cached = localStorage.getItem(`aavastay_room_amenities_${roomId}`);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (e) {
            console.warn('Failed to parse cached amenities:', e);
        }
        return Array.isArray(dbAmenities) ? dbAmenities : [];
    }
};

