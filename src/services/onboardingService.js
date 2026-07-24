import { supabase } from './supabase';

/**
 * -----------------------------------------
 * TENANT ONBOARDING
 * -----------------------------------------
 */

export async function adminRegisterTenant(payload) {
  const { data, error } = await supabase.functions.invoke('admin-register-tenant', {
    body: payload
  });
  
  if (error) {
    const errMsg = typeof error === 'object' && error.message ? error.message : String(error);
    throw new Error(errMsg);
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  
  return data;
}

export async function getHostelDetails(hostelId) {
  const { data, error } = await supabase.rpc('rpc_get_hostel_details', { 
    p_hostel_id: hostelId 
  });
  
  if (error) throw error;
  return data;
}
