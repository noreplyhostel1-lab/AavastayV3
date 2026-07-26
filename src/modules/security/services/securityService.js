import { supabase } from '@/services/supabase';

// ============================================================
// SECURITY MODULE SERVICE LAYER
// Centralized Supabase API & RPC Functions
// ============================================================

export const securityService = {
    /**
     * Fetch assigned hostels for the logged-in security officer
     */
    async getMyHostels() {
        try {
            const { data, error } = await supabase.rpc('rpc_security_get_assigned_hostels');
            if (error) throw error;
            const hostels = Array.isArray(data) ? data : (data?.hostels || []);
            return { ok: true, data: hostels };
        } catch (err) {
            console.error('[securityService.getMyHostels] Error:', err);
            return { ok: false, error: err.message, data: [] };
        }
    },

    /**
     * Fetch parcels for a specific hostel & status filter
     * @param {string} hostelId 
     * @param {string} status - 'ALL', 'PENDING', or 'COLLECTED'
     */
    async getParcels(hostelId, status = 'ALL') {
        try {
            const { data, error } = await supabase.rpc('rpc_security_get_parcels', {
                p_hostel_id: hostelId,
                p_status: status || 'ALL',
                p_limit: 300
            });
            if (error) throw error;

            return { ok: true, data: data || [] };
        } catch (err) {
            console.error('[securityService.getParcels] Error:', err);
            return { ok: false, error: err.message, data: [] };
        }
    },

    /**
     * Log a new incoming parcel at gate
     * @param {Object} parcelData 
     */
    async addParcel(parcelData) {
        try {
            const {
                hostelId,
                studentName,
                roomNumber,
                courierCompany,
                parcelType,
                trackingNumber = '',
                notes = ''
            } = parcelData;

            const { data, error } = await supabase.rpc('rpc_security_add_parcel', {
                p_hostel_id: hostelId,
                p_student_name: studentName,
                p_room_number: roomNumber,
                p_courier_company: courierCompany,
                p_parcel_type: parcelType,
                p_tracking_number: trackingNumber,
                p_notes: notes
            });

            if (error) throw error;
            return { ok: true, data };
        } catch (err) {
            console.error('[securityService.addParcel] Error:', err);
            return { ok: false, error: err.message };
        }
    },

    /**
     * Complete handover / delivery of parcel to student
     * @param {string} parcelId 
     * @param {string} collectedByName 
     * @param {string} collectedByMobile 
     * @param {string|null} hostelId
     */
    async handoverParcel(parcelId, collectedByName, collectedByMobile, hostelId = null) {
        try {
            const rpcParams = {
                p_parcel_id: parcelId,
                p_collected_by_name: collectedByName,
                p_collected_by_mobile: collectedByMobile
            };
            if (hostelId) {
                rpcParams.p_hostel_id = hostelId;
            }

            const { data, error } = await supabase.rpc('rpc_security_handover_parcel', rpcParams);

            if (error) throw error;
            return { ok: true, data };
        } catch (err) {
            console.error('[securityService.handoverParcel] Error:', err);
            return { ok: false, error: err.message };
        }
    },

    /**
     * Fetch live visitor entry logs for a hostel
     * @param {string} hostelId 
     * @param {string} viewMode - 'active' | 'history'
     */
    async getVisitorPasses(hostelId, viewMode = 'active') {
        try {
            // Try rpc_security_get_visitor_passes first
            let { data, error } = await supabase.rpc('rpc_security_get_visitor_passes', {
                p_view_mode: viewMode
            });

            if (error) {
                // Fallback to rpc_warden_get_visitor_passes
                const res = await supabase.rpc('rpc_warden_get_visitor_passes', {
                    p_view_mode: viewMode
                });
                data = res.data;
                error = res.error;
            }

            let resultList = [];
            if (!error && data) {
                if (Array.isArray(data)) {
                    resultList = data;
                } else if (data.success) {
                    const studentPasses = (data.student_passes || []).map(p => ({ ...p, pass_type: p.pass_type || 'student_requested' }));
                    const walkinVisitors = (data.walkin_visitors || []).map(w => ({ ...w, pass_type: w.pass_type || 'walkin' }));
                    resultList = [...studentPasses, ...walkinVisitors];
                }
            } else if (hostelId) {
                // Direct table query fallback
                const { data: tableData } = await supabase
                    .from('visitor_passes')
                    .select('*')
                    .eq('hostel_id', hostelId)
                    .order('created_at', { ascending: false });
                resultList = tableData || [];
            }

            return { ok: true, data: resultList };
        } catch (err) {
            console.error('[securityService.getVisitorPasses] Error:', err);
            return { ok: false, error: err.message, data: [] };
        }
    },

    /**
     * Fetch student QR check-in scan logs for a hostel
     * @param {string} hostelId 
     * @param {string|null} dateParam 
     */
    async getQRLogs(hostelId, dateParam = null) {
        try {
            if (!hostelId) return { ok: true, data: [] };

            // Try RPC rpc_security_get_qr_logs first
            let { data, error } = await supabase.rpc('rpc_security_get_qr_logs', {
                p_hostel_id: hostelId,
                p_limit: 300,
                p_date: dateParam || null
            });

            if (error) {
                // Fallback to rpc_warden_get_qr_logs
                const res = await supabase.rpc('rpc_warden_get_qr_logs', {
                    p_hostel_id: hostelId,
                    p_limit: 300,
                    p_date: dateParam || null
                });
                data = res.data;
                error = res.error;
            }

            if (error) {
                // Fallback to student_checkin_logs table
                const { data: tableData } = await supabase
                    .from('student_checkin_logs')
                    .select('*')
                    .eq('hostel_id', hostelId)
                    .order('created_at', { ascending: false })
                    .limit(300);
                data = tableData;
            }

            return { ok: true, data: data || [] };
        } catch (err) {
            console.error('[securityService.getQRLogs] Error:', err);
            return { ok: false, error: err.message, data: [] };
        }
    }
};
