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
    }
};
