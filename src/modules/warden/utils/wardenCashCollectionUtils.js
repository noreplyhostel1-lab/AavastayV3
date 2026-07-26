/**
 * Sanitizes Tenant ID search term
 */
export function sanitizeTenantIdInput(term = '') {
    return term.trim().toUpperCase();
}

/**
 * Formats a number to INR locale string safely
 */
export function formatINR(amount = 0) {
    return (Number(amount) || 0).toLocaleString('en-IN');
}
