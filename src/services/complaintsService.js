import { supabase } from '@/services/supabase';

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

  async getAdminComplaints({ hostelId = null, viewMode = 'all', page = 1, searchQuery = '', forceRefresh = false }) {
    
    const { data, error } = await supabase.rpc('rpc_admin_get_complaints', {
      p_hostel_id: hostelId,
      p_view_mode: viewMode,
      p_page: page,
      p_page_size: 10,
      p_search_query: searchQuery || null,
    });
    if (error) {
      throw error;
    }
    
    // RPC returns { complaints, total_count } in each row
    const totalCount = data?.[0]?.total_count || 0;
    const complaints = data || [];
    
    return {
      complaints,
      totalItems: totalCount,
      totalPages: Math.ceil(totalCount / 10),
      currentPage: page,
    };
  }

  async getAdminStats(hostelId = null, forceRefresh = false) {
    
    // Use materialized view RPC for instant stats
    const { data, error } = await supabase.rpc('rpc_admin_get_complaints_stats', {
      p_hostel_id: hostelId,
    });
    if (error) {
      throw error;
    }
    return data?.[0] || { total: 0, open: 0, in_progress: 0, resolved: 0, cancelled: 0 };
  }

  // ========================================================================
  // WARDEN PORTAL
  // ========================================================================

  async getWardenComplaints({ hostelId = null, viewMode = 'all', page = 1, searchQuery = '', forceRefresh = false }) {
    const { data, error } = await supabase.rpc('rpc_warden_get_complaints', {
      p_hostel_id: hostelId,
      p_view_mode: viewMode,
      p_page: page,
      p_page_size: 10,
      p_search_query: searchQuery || null,
    });

    if (error) throw error;
    
    const totalCount = data?.[0]?.total_count || 0;
    const complaints = data || [];
    
    return {
      complaints,
      totalItems: totalCount,
      totalPages: Math.ceil(totalCount / 10),
      currentPage: page,
    };
  }

  async getWardenStats(hostelId = null, forceRefresh = false) {
    const { data, error } = await supabase.rpc('rpc_warden_get_complaints_stats', {
      p_hostel_id: hostelId,
    });
    
    if (error) throw error;
    return data?.[0] || { total: 0, open: 0, in_progress: 0, resolved: 0, cancelled: 0 };
  }

  // ========================================================================
  // STUDENT PORTAL
  // ========================================================================

  async getStudentComplaints(tenantId, forceRefresh = false) {
    const { data, error } = await supabase.rpc('rpc_get_my_complaints');
    if (error) throw error;
    return data || [];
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

    if (error) {
      console.error('Upload Error:', error);
      throw new Error('Failed to upload photo: ' + error.message);
    }
    return data;
  }

  async submitComplaint({ p_category, p_title, p_description, p_location_details, p_photo_url }) {
    const { data, error } = await supabase.rpc('rpc_submit_complaint', {
      p_category,
      p_title: p_title.trim(),
      p_description: p_description?.trim() || null,
      p_location_details: p_location_details?.trim() || null,
      p_photo_url,
    });

    if (error) throw error;
    return data;
  }

  async updateComplaintStatusAdmin(complaintId, status, adminRemarks) {
    return this._updateStatus('rpc_update_complaint_status', complaintId, status, adminRemarks);
  }

  async updateComplaintStatusWarden(complaintId, status, adminRemarks) {
    return this._updateStatus('rpc_warden_update_complaint_status', complaintId, status, adminRemarks);
  }

  async _updateStatus(rpcName, complaintId, status, adminRemarks) {
    const { data, error } = await supabase.rpc(rpcName, {
      p_complaint_id: complaintId,
      p_status: status,
      p_admin_remarks: adminRemarks || null,
    });

    if (error) throw error;
    return data;
  }

  // ========================================================================
  // REALTIME
  // ========================================================================

  subscribeToComplaints(callback, role = 'admin', filterId = null) {
    const channelName = `complaints_${role}_${filterId || 'all'}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    
    let filterOptions = { event: '*', schema: 'public', table: 'student_complaints' };
    if (filterId) {
      filterOptions.filter = role === 'student' ? `tenant_id=eq.${filterId}` : `hostel_id=eq.${filterId}`;
    }

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        filterOptions,
        (payload) => {
          callback(payload);
        }
      )
      .subscribe();

    this.realtimeChannels.set(channelName, channel);
    return () => this.unsubscribe(channelName);
  }

  unsubscribe(channelName) {
    const channel = this.realtimeChannels.get(channelName);
    if (channel) {
      supabase.removeChannel(channel);
      this.realtimeChannels.delete(channelName);
    }
  }

  unsubscribeAll() {
    for (const [name, channel] of this.realtimeChannels.entries()) {
      supabase.removeChannel(channel);
    }
    this.realtimeChannels.clear();
  }
}

export const complaintsService = new ComplaintsService();