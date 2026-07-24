import { supabase } from './supabase';

/**
 * -----------------------------------------
 * HOSTEL & PAYMENT SETTINGS
 * -----------------------------------------
 */

export async function getAdminHostelSettings() {
  const { data, error } = await supabase.rpc('rpc_get_admin_hostel_settings');
  if (error) throw error;
  return data || [];
}

export async function toggleHostelOnlinePayments(hostelId, enabled) {
  const { error } = await supabase.rpc('rpc_toggle_hostel_online_payments', {
    p_hostel_id: hostelId,
    p_enabled: enabled
  });
  if (error) throw error;
}

export async function toggleHostelRentAgreement(hostelId, enabled) {
  const { error } = await supabase.rpc('rpc_toggle_hostel_rent_agreement', {
    p_hostel_id: hostelId,
    p_enabled: enabled
  });
  if (error) throw error;
}

export async function updateGlobalLateFee({ enabled, amount, days }) {
  const { error } = await supabase.rpc('rpc_update_global_late_fee', {
    p_enabled: enabled,
    p_amount: amount,
    p_days: days
  });
  if (error) throw error;
}

export async function updateHostelLateFee({ hostelId, useCustom, amount, days }) {
  const { error } = await supabase.rpc('rpc_update_hostel_late_fee', {
    p_hostel_id: hostelId,
    p_use_custom: useCustom,
    p_amount: amount,
    p_days: days
  });
  if (error) throw error;
}

export async function getAdminWardenPaymentSetups() {
  const { data, error } = await supabase.rpc('get_admin_warden_payment_setups');
  if (error) throw error;
  return data || [];
}

export async function toggleWardenPaymentAccess(assignmentId, hasAccess) {
  const { error } = await supabase.rpc('toggle_warden_payment_access', {
    p_assignment_id: assignmentId,
    p_status: hasAccess
  });
  if (error) throw error;
}

export async function getRazorpayKeyId() {
  const { data, error } = await supabase.rpc('rpc_get_my_razorpay_key_id');
  if (error) throw error;
  return data;
}

export async function getPaymentGatewayOnboardingStatus() {
  const { data, error } = await supabase.rpc('rpc_get_payment_gateway_onboarding_status');
  if (error) throw error;
  return data;
}

export async function toggleAdminOnboardingMode(enabled) {
  const { error } = await supabase.rpc('rpc_toggle_admin_onboarding_mode', { p_enabled: enabled });
  if (error) throw error;
}

export async function saveRazorpayKeys(keyId, keySecret, isLiveMode) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/save-razorpay-keys`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        keyId,
        keySecret,
        isLiveMode
      })
    }
  );
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || 'Save failed');
  return result;
}

/**
 * -----------------------------------------
 * HOSTEL LOGOS
 * -----------------------------------------
 */
export async function getHostelUploadPath(hostelId) {
  const { data, error } = await supabase.rpc('get_hostel_upload_path', {
    p_hostel_id: hostelId
  });
  if (error) throw error;
  return data;
}

export async function linkHostelLogo(hostelId, url) {
  const { data, error } = await supabase.rpc('link_hostel_logo', {
    p_hostel_id: hostelId,
    p_logo_url: url
  });
  if (error) throw error;
  if (data && !data.success) throw new Error(data.error || 'Failed to link logo');
  return data;
}

export async function logHostelLogoAction(hostelId, status, errorReason = null) {
  const { error } = await supabase.rpc('log_hostel_logo_action', {
    p_hostel_id: hostelId,
    p_status: status,
    p_error_reason: errorReason
  });
  if (error) throw error;
}

export async function unlinkHostelLogo(hostelId) {
  const { data, error } = await supabase.rpc('unlink_hostel_logo', {
    p_hostel_id: hostelId
  });
  if (error) throw error;
  if (!data.success) throw new Error(data.message || 'Failed to unlink logo');
  return data;
}

export async function uploadHostelLogoFile(filePath, file) {
  const { error } = await supabase.storage
    .from('hostel_logos')
    .upload(filePath, file, {
      upsert: true,
      contentType: 'image/webp',
      cacheControl: '3600'
    });
  if (error) throw error;

  const { data } = supabase.storage.from('hostel_logos').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function removeHostelLogoFile(filePath) {
  const { error } = await supabase.storage.from('hostel_logos').remove([filePath]);
  if (error) throw error;
}

/**
 * -----------------------------------------
 * ADMIN SIGNATURE STORAGE & SERVICES
 * -----------------------------------------
 */
export async function uploadAdminSignatureFile(filePath, webpFile) {
  const { error } = await supabase.storage
    .from('admin_signatures')
    .upload(filePath, webpFile, {
      upsert: true,
      contentType: 'image/webp',
      cacheControl: '3600'
    });
  if (error) throw error;

  // Generate private signed URL valid for 10 years (or long term) since bucket is private
  const { data, error: signedErr } = await supabase.storage
    .from('admin_signatures')
    .createSignedUrl(filePath, 315360000); // 10 years expiration for private signature access

  if (signedErr) throw signedErr;
  return data.signedUrl;
}

export async function removeAdminSignatureFile(filePath) {
  const { error } = await supabase.storage.from('admin_signatures').remove([filePath]);
  if (error) throw error;
}

export async function saveAdminSignature(hostelId, signatureUrl) {
  const { data, error } = await supabase.rpc('rpc_save_admin_signature', {
    p_hostel_id: hostelId,
    p_signature_url: signatureUrl
  });
  if (error) throw error;
  return data;
}

export async function deleteAdminSignature(hostelId) {
  const { data, error } = await supabase.rpc('rpc_delete_admin_signature', {
    p_hostel_id: hostelId
  });
  if (error) throw error;
  return data;
}
