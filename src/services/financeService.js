import { supabase } from './supabase';

/**
 * -----------------------------------------
 * LEDGER TRANSACTIONS
 * -----------------------------------------
 */
export async function getAdminLedger() {
  const { data, error } = await supabase.rpc('rpc_get_admin_ledger');
  if (error) throw error;
  return data || [];
}

export async function addLedgerTransaction(params) {
  const { error } = await supabase.rpc('rpc_add_admin_ledger_transaction', params);
  if (error) throw error;
}

/**
 * -----------------------------------------
 * PETTY CASH MANAGEMENT
 * -----------------------------------------
 */
export async function getPettyCashAllocations(hostelId = null) {
  const { data, error } = await supabase.rpc('admin_get_allocations', {
    p_hostel_id: hostelId
  });
  if (error) throw error;
  return data || [];
}

export async function getPettyCashExpenses(hostelId = null, monthYear = null) {
  const { data, error } = await supabase.rpc('admin_get_petty_cash_expenses', {
    p_hostel_id: hostelId,
    p_month_year: monthYear
  });
  if (error) throw error;
  return data || [];
}

export async function getPettyCashSummary(hostelId, monthYear) {
  const { data, error } = await supabase.rpc('rpc_get_petty_cash_summary', {
    p_hostel_id: hostelId,
    p_month_year: monthYear
  });
  if (error) throw error;
  if (data && data.ok === false) throw new Error(data.error || 'Failed to get summary');
  return data;
}

export async function allocatePettyCash(hostelId, monthYear, amount) {
  const { data, error } = await supabase.rpc('admin_allocate_petty_cash', {
    p_hostel_id: hostelId,
    p_month_year: monthYear,
    p_amount: amount
  });
  if (error) throw error;
  if (data && data.ok === false) throw new Error(data.error || 'Failed to allocate cash');
  return data;
}

export async function deletePettyCashAllocation(allocationId) {
  const { data, error } = await supabase.rpc('admin_delete_allocation', {
    p_allocation_id: allocationId
  });
  if (error) throw error;
  if (data && data.ok === false) throw new Error(data.error || 'Failed to delete allocation');
  return data;
}

export async function reviewPettyCashExpense(expenseId, status, rejectionReason = null) {
  const { data, error } = await supabase.rpc('admin_review_petty_cash_expense', {
    p_expense_id: expenseId,
    p_status: status,
    p_rejection_reason: rejectionReason
  });
  if (error) throw error;
  if (data && data.ok === false) throw new Error(data.error || 'Failed to review expense');
  return data;
}

export async function getPettyCashBillSignedUrl(rawUrl, expiresIn = 3600) {
  const { data, error } = await supabase.storage.from('petty-cash-bills').createSignedUrl(rawUrl, expiresIn);
  if (error) throw error;
  return data?.signedUrl || null;
}

/**
 * -----------------------------------------
 * CASH PAYMENTS
 * -----------------------------------------
 */
export async function searchTenantForPayment(localTenantId, hostelId = 'all') {
  const { data, error } = await supabase.rpc('rpc_search_tenant_for_payment', {
    p_local_tenant_id: localTenantId,
    p_hostel_id: hostelId === 'all' ? null : hostelId
  });
  if (error) throw error;
  return data;
}

export async function recordCashPayment(stayId) {
  const { data, error } = await supabase.rpc('rpc_admin_record_cash_payment', {
    p_stay_id: stayId
  });
  if (error) throw error;
  return data;
}

/**
 * -----------------------------------------
 * OVERDUE RENTS
 * -----------------------------------------
 */
export async function getOverdueStudents(adminId) {
  const { data, error } = await supabase.rpc('rpc_get_overdue_students_by_admin', {
    p_admin_id: adminId
  });
  if (error) throw error;
  return data || [];
}

export async function sendWardenOverdueReports(reports) {
  const { data, error } = await supabase.rpc('rpc_send_warden_overdue_reports', {
    p_reports: reports
  });
  if (error) throw error;
  return data;
}

/**
 * -----------------------------------------
 * PENALTIES
 * -----------------------------------------
 */
export async function getPenalties(hostelId = null) {
  const { data, error } = await supabase.rpc('rpc_admin_get_penalties', {
    p_hostel_id: hostelId
  });
  if (error) throw error;
  const list = data?.data ?? data;
  return list || [];
}

export async function getWardenPenalties(hostelId = null) {
  const { data, error } = await supabase.rpc('rpc_warden_get_penalties', {
    p_hostel_id: hostelId
  });
  if (error) {
    console.error('[financeService:getWardenPenalties] RPC error:', error);
    throw error;
  }
  let list = [];
  if (Array.isArray(data)) {
    list = data;
  } else if (data?.data && Array.isArray(data.data)) {
    list = data.data;
  } else if (data?.penalties && Array.isArray(data.penalties)) {
    list = data.penalties;
  } else if (data && typeof data === 'object') {
    list = data.data ?? data;
  }
  return Array.isArray(list) ? list : [];
}

export async function managePenalty(penaltyId, action) {
  const { data, error } = await supabase.rpc('rpc_admin_manage_penalty', {
    p_penalty_id: penaltyId,
    p_action: action
  });
  if (error) throw error;
  if (data && data.success === false) throw new Error(data.error || 'Failed to manage penalty');
  return data;
}
