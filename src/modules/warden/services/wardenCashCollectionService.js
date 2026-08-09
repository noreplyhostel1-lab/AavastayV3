import { supabase } from '@/services/supabase';

/**
 * Searches active tenant details for payment via RPC
 */
export async function searchTenantForPaymentRPC(term) {
    const { data, error } = await supabase.rpc('rpc_warden_search_tenant_for_payment', {
        p_local_tenant_id: term
    });
    if (error) throw error;
    return data;
}

/**
 * Processes cash payment via RPC
 * billingMonths: optional per-month breakdown (from due_data.arrears) for
 * multi-month captures - one payment row is recorded per billing month.
 */
export async function processWardenCashPaymentRPC({
    tenantId,
    totalAmount,
    paymentType,
    billingMonth,
    billingYear,
    lateFeeAmount,
    penaltyAmount,
    prebookingDeduction,
    rentAmount,
    securityDepositAmount,
    billingMonths
}) {
    const { data, error } = await supabase.rpc('process_warden_cash_payment', {
        p_tenant_id: tenantId,
        p_amount: totalAmount || 0,
        p_payment_type: paymentType || 'monthly_rent',
        p_billing_month: billingMonth,
        p_billing_year: billingYear,
        p_late_fee_applied: lateFeeAmount || 0,
        p_penalty_amount: penaltyAmount || 0,
        p_prebooking_deduction_amount: prebookingDeduction || 0,
        p_rent_amount: rentAmount || 0,
        p_security_deposit_amount: securityDepositAmount || 0,
        p_billing_months: billingMonths || null
    });
    if (error) throw error;
    return data;
}
