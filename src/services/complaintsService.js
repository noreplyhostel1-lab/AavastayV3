import { supabase } from '@/services/supabase';

/**
 * Normalizes complaint records across Admin, Warden, and Student RPC responses
 * Prioritizes local_tenant_id (like A2AST15) for property-scoped operations
 * while keeping student identity and sensitive auth IDs strictly protected.
 */
const normalizeComplaint = (c) => {
  if (!c) return c;
  const name = c.student_name || c.tenant_name || c.full_name || c.name || c.student_full_name || 'Tenant';
  const mobile = c.student_phone || c.tenant_mobile || c.mobile || c.phone || c.student_mobile || '—';
  const localId = c.local_tenant_id || c.aava_id || c.tenant_uid || '';
  const room = c.room_number || c.room_no || 'Unassigned';
  const hostel = c.hostel_name || 'Hostel';

  return {
    ...c,
    student_name: name,
    tenant_name: name,
    student_phone: mobile,
    tenant_mobile: mobile,
    local_tenant_id: localId,
    aava_id: localId,
    room_number: room,
    hostel_name: hostel
  };
};

/**
 * Centralized Complaints Service
 * 
 * Directly queries Supabase using RPCs and Realtime.
 * Relies on RLS for strict multitenancy and data security.
 */

class ComplaintsService {
  constructor() {
    this.realtimeChannels = new Map();
  }

  // ========================================================================
  // ADMIN PORTAL
  // ========================================================================

  async getAdminComplaints({ hostelId = null, viewMode = 'all', page = 1, searchQuery = '', forceRefresh = false } = {}) {
    const cleanHostelId = hostelId && typeof hostelId === 'string' && hostelId.trim() !== '' ? hostelId.trim() : null;
    const cleanSearch = searchQuery && typeof searchQuery === 'string' && searchQuery.trim() !== '' ? searchQuery.trim() : null;
    const cleanViewMode = viewMode || 'all';
    const cleanPage = Number(page) || 1;

    try {
      const { data, error } = await supabase.rpc('rpc_admin_get_complaints', {
        p_hostel_id: cleanHostelId,
        p_view_mode: cleanViewMode,
        p_page: cleanPage,
        p_page_size: 10,
        p_search_query: cleanSearch,
      });
      if (error) throw error;
      
      const totalCount = data?.[0]?.total_count || data?.length || 0;
      const complaints = (data || []).map(normalizeComplaint);
      
      return {
        complaints,
        totalItems: Number(totalCount),
        totalPages: Math.max(1, Math.ceil(Number(totalCount) / 10)),
        currentPage: cleanPage,
      };
    } catch (rpcErr) {
      console.warn('Admin complaints RPC fallback activated:', rpcErr?.message || rpcErr);

      // Direct fallback via student_complaints with Admin RLS
      let query = supabase
        .from('student_complaints')
        .select(`
          id,
          complaint_uid,
          tenant_id,
          stay_id,
          hostel_id,
          category,
          title,
          description,
          location_details,
          photo_url,
          room_number,
          status,
          priority,
          admin_remarks,
          created_at,
          resolved_at,
          cancelled_at,
          hostels(id, name),
          tenant_stays(id, full_name, mobile, local_tenant_id),
          tenants(id, full_name, mobile, aava_id)
        `, { count: 'exact' });

      if (cleanHostelId) {
        query = query.eq('hostel_id', cleanHostelId);
      }

      if (cleanViewMode === 'active') {
        query = query.in('status', ['Open', 'In Progress']);
      } else if (cleanViewMode === 'Open' || cleanViewMode === 'In Progress' || cleanViewMode === 'Resolved' || cleanViewMode === 'Cancelled') {
        query = query.eq('status', cleanViewMode);
      } else if (cleanViewMode === 'history') {
        query = query.in('status', ['Resolved', 'Cancelled']);
      }

      if (cleanSearch) {
        query = query.or(`title.ilike.%${cleanSearch}%,description.ilike.%${cleanSearch}%,complaint_uid.ilike.%${cleanSearch}%,room_number.ilike.%${cleanSearch}%`);
      }

      const from = (cleanPage - 1) * 10;
      const to = from + 9;
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data: fallbackData, count, error: fallbackErr } = await query;
      if (fallbackErr) throw fallbackErr;

      const complaints = (fallbackData || []).map((row) => {
        const stay = Array.isArray(row.tenant_stays) ? row.tenant_stays[0] : row.tenant_stays;
        const tenant = Array.isArray(row.tenants) ? row.tenants[0] : row.tenants;
        const hostel = Array.isArray(row.hostels) ? row.hostels[0] : row.hostels;

        return normalizeComplaint({
          ...row,
          tenant_name: stay?.full_name || tenant?.full_name || 'Tenant',
          student_name: stay?.full_name || tenant?.full_name || 'Tenant',
          tenant_mobile: stay?.mobile || tenant?.mobile || '—',
          student_phone: stay?.mobile || tenant?.mobile || '—',
          local_tenant_id: stay?.local_tenant_id || tenant?.aava_id || '',
          aava_id: stay?.local_tenant_id || tenant?.aava_id || '',
          hostel_name: hostel?.name || 'Hostel',
        });
      });

      return {
        complaints,
        totalItems: count || complaints.length,
        totalPages: Math.max(1, Math.ceil((count || complaints.length) / 10)),
        currentPage: cleanPage,
      };
    }
  }

  async getAdminStats(hostelId = null, forceRefresh = false) {
    const cleanHostelId = hostelId && typeof hostelId === 'string' && hostelId.trim() !== '' ? hostelId.trim() : null;
    try {
      const { data, error } = await supabase.rpc('rpc_admin_get_complaints_stats', {
        p_hostel_id: cleanHostelId,
      });
      if (error) throw error;
      return data?.[0] || { total: 0, open: 0, in_progress: 0, resolved: 0, cancelled: 0 };
    } catch (err) {
      // Fallback live count
      let query = supabase.from('student_complaints').select('status');
      if (cleanHostelId) query = query.eq('hostel_id', cleanHostelId);
      const { data } = await query;
      const list = data || [];
      return {
        total: list.length,
        open: list.filter(c => c.status === 'Open').length,
        in_progress: list.filter(c => c.status === 'In Progress').length,
        resolved: list.filter(c => c.status === 'Resolved').length,
        cancelled: list.filter(c => c.status === 'Cancelled').length,
      };
    }
  }

  // ========================================================================
  // WARDEN PORTAL
  // ========================================================================

  async getWardenComplaints({ hostelId = null, viewMode = 'all', page = 1, searchQuery = '', forceRefresh = false } = {}) {
    const cleanHostelId = hostelId && typeof hostelId === 'string' && hostelId.trim() !== '' ? hostelId.trim() : null;
    const cleanSearch = searchQuery && typeof searchQuery === 'string' && searchQuery.trim() !== '' ? searchQuery.trim() : null;
    const cleanViewMode = viewMode || 'all';
    const cleanPage = Number(page) || 1;

    try {
      const { data, error } = await supabase.rpc('rpc_warden_get_complaints', {
        p_hostel_id: cleanHostelId,
        p_view_mode: cleanViewMode,
        p_page: cleanPage,
        p_page_size: 10,
        p_search_query: cleanSearch,
      });

      if (error) throw error;
      
      const totalCount = data?.[0]?.total_count || data?.length || 0;
      const complaints = (data || []).map(normalizeComplaint);
      
      return {
        complaints,
        totalItems: Number(totalCount),
        totalPages: Math.max(1, Math.ceil(Number(totalCount) / 10)),
        currentPage: cleanPage,
      };
    } catch (rpcErr) {
      console.warn('Warden complaints RPC fallback activated:', rpcErr?.message || rpcErr);

      // Direct fallback via student_complaints with Staff RLS
      let query = supabase
        .from('student_complaints')
        .select(`
          id,
          complaint_uid,
          tenant_id,
          stay_id,
          hostel_id,
          category,
          title,
          description,
          location_details,
          photo_url,
          room_number,
          status,
          priority,
          admin_remarks,
          created_at,
          resolved_at,
          cancelled_at,
          hostels(id, name),
          tenant_stays(id, full_name, mobile, local_tenant_id),
          tenants(id, full_name, mobile, aava_id)
        `, { count: 'exact' });

      if (cleanHostelId) {
        query = query.eq('hostel_id', cleanHostelId);
      }

      if (cleanViewMode === 'active') {
        query = query.in('status', ['Open', 'In Progress']);
      } else if (cleanViewMode === 'Open' || cleanViewMode === 'In Progress' || cleanViewMode === 'Resolved' || cleanViewMode === 'Cancelled') {
        query = query.eq('status', cleanViewMode);
      } else if (cleanViewMode === 'history') {
        query = query.in('status', ['Resolved', 'Cancelled']);
      }

      if (cleanSearch) {
        query = query.or(`title.ilike.%${cleanSearch}%,description.ilike.%${cleanSearch}%,complaint_uid.ilike.%${cleanSearch}%,room_number.ilike.%${cleanSearch}%`);
      }

      const from = (cleanPage - 1) * 10;
      const to = from + 9;
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data: fallbackData, count, error: fallbackErr } = await query;
      if (fallbackErr) throw fallbackErr;

      const complaints = (fallbackData || []).map((row) => {
        const stay = Array.isArray(row.tenant_stays) ? row.tenant_stays[0] : row.tenant_stays;
        const tenant = Array.isArray(row.tenants) ? row.tenants[0] : row.tenants;
        const hostel = Array.isArray(row.hostels) ? row.hostels[0] : row.hostels;

        return normalizeComplaint({
          ...row,
          tenant_name: stay?.full_name || tenant?.full_name || 'Tenant',
          student_name: stay?.full_name || tenant?.full_name || 'Tenant',
          tenant_mobile: stay?.mobile || tenant?.mobile || '—',
          student_phone: stay?.mobile || tenant?.mobile || '—',
          local_tenant_id: stay?.local_tenant_id || tenant?.aava_id || '',
          aava_id: stay?.local_tenant_id || tenant?.aava_id || '',
          hostel_name: hostel?.name || 'Hostel',
        });
      });

      return {
        complaints,
        totalItems: count || complaints.length,
        totalPages: Math.max(1, Math.ceil((count || complaints.length) / 10)),
        currentPage: cleanPage,
      };
    }
  }

  async getWardenStats(hostelId = null, forceRefresh = false) {
    const cleanHostelId = hostelId && typeof hostelId === 'string' && hostelId.trim() !== '' ? hostelId.trim() : null;
    try {
      const { data, error } = await supabase.rpc('rpc_warden_get_complaints_stats', {
        p_hostel_id: cleanHostelId,
      });
      if (error) throw error;
      return data?.[0] || { total: 0, open: 0, in_progress: 0, resolved: 0, cancelled: 0 };
    } catch (err) {
      let query = supabase.from('student_complaints').select('status');
      if (cleanHostelId) query = query.eq('hostel_id', cleanHostelId);
      const { data } = await query;
      const list = data || [];
      return {
        total: list.length,
        open: list.filter(c => c.status === 'Open').length,
        in_progress: list.filter(c => c.status === 'In Progress').length,
        resolved: list.filter(c => c.status === 'Resolved').length,
        cancelled: list.filter(c => c.status === 'Cancelled').length,
      };
    }
  }

  // ========================================================================
  // STUDENT PORTAL
  // ========================================================================

  async getStudentComplaints(tenantId, forceRefresh = false) {
    const { data, error } = await supabase.rpc('rpc_get_my_complaints');
    if (error) throw error;
    return (data || []).map(normalizeComplaint);
  }

  async getStudentStats(tenantId, forceRefresh = false) {
    const complaints = await this.getStudentComplaints(tenantId, forceRefresh);
    return {
      total: complaints.length,
      open: complaints.filter(c => c.status === 'Open' || c.status === 'In Progress').length,
      resolved: complaints.filter(c => c.status === 'Resolved').length,
    };
  }

  // ========================================================================
  // MUTATIONS
  // ========================================================================

  async uploadPhoto(file, filePath) {
    const { data, error } = await supabase.storage
      .from('complaints_media')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) throw error;
    return data;
  }

  async submitComplaint({ category, title, description, locationDetails = null, photoUrl = null }) {
    const { data, error } = await supabase.rpc('rpc_submit_complaint', {
      p_category: category,
      p_title: title,
      p_description: description,
      p_location_details: locationDetails,
      p_photo_url: photoUrl,
    });

    if (error) throw error;
    if (!data?.success) throw new Error(data?.error || 'Failed to submit complaint.');
    
    return data;
  }

  async updateComplaintStatus({ complaintId, status, remarks = null, isWarden = false }) {
    const rpcName = isWarden ? 'rpc_warden_update_complaint_status' : 'rpc_update_complaint_status';
    
    try {
      const { data, error } = await supabase.rpc(rpcName, {
        p_complaint_id: complaintId,
        p_status: status,
        p_admin_remarks: remarks,
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to update complaint status.');
      
      return data;
    } catch (rpcErr) {
      console.warn('Update complaint status RPC fallback activated:', rpcErr?.message || rpcErr);

      // Direct secure update fallback via RLS
      const updatePayload = {
        status,
        admin_remarks: remarks,
        updated_at: new Date().toISOString(),
      };
      if (status === 'Resolved') {
        updatePayload.resolved_at = new Date().toISOString();
      } else if (status === 'Cancelled') {
        updatePayload.cancelled_at = new Date().toISOString();
      }

      const { data: updatedData, error: updateErr } = await supabase
        .from('student_complaints')
        .update(updatePayload)
        .eq('id', complaintId)
        .select()
        .single();

      if (updateErr) throw updateErr;
      return { success: true, message: 'Complaint status updated successfully.', data: updatedData };
    }
  }

  async updateComplaintStatusWarden(complaintId, status, remarks = null) {
    return this.updateComplaintStatus({ complaintId, status, remarks, isWarden: true });
  }

  // ========================================================================
  // REALTIME SUBSCRIPTIONS
  // ========================================================================

  subscribeToComplaints(onUpdate, userRole = 'student', targetId = null) {
    const channelKey = `${userRole}_complaints_${targetId || 'global'}`;
    
    // Unsubscribe if exists
    if (this.realtimeChannels.has(channelKey)) {
      supabase.removeChannel(this.realtimeChannels.get(channelKey));
    }

    const channel = supabase.channel(channelKey)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_complaints',
        },
        (payload) => {
          onUpdate(payload);
        }
      )
      .subscribe();

    this.realtimeChannels.set(channelKey, channel);

    return () => {
      supabase.removeChannel(channel);
      this.realtimeChannels.delete(channelKey);
    };
  }
}

export const complaintsService = new ComplaintsService();