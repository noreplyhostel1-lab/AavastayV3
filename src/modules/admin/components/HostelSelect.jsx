import React, { useMemo } from 'react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useSubscription } from '@/context/SubscriptionContext';

/**
 * Universal HostelSelect — single source for paid-hostel filtering
 * - Hides Uday/free hostels when admin has at least one Vistaar (paid) via isHostelManaged
 * - Free-only admin: shows all (fallback per SubscriptionContext:240)
 * - Supports "All Hostels" sentinel (value="all") for global pages
 * - Uses backend Redis cache via isHostelManaged (from GET /subscription/me, 5min TTL)
 * - No per-page hostel fetching, reduces DB hits
 */
export default function HostelSelect({
    value = 'all',
    onChange,
    allowAll = false,
    allowAllLabel = 'All Hostels',
    label = 'Select Hostel',
    placeholder = 'Choose Hostel...',
    excludeFree = true,
    hostels: hostelsProp,
    disabled = false,
    required = false,
    className = '',
}) {
    const { hostels: contextHostels } = useAdminAuth();
    const { isHostelManaged } = useSubscription();

    const sourceHostels = hostelsProp ?? contextHostels ?? [];

    const managedHostels = useMemo(() => {
        if (!excludeFree) return sourceHostels;
        return sourceHostels.filter((h) => isHostelManaged(h.id));
    }, [sourceHostels, isHostelManaged, excludeFree]);

    // Visibility per your spec: Block Staff → hostel still shows in Admin dropdowns (admin retains visibility)
    // Block Full → hidden for all roles. Staff/Student scopes are handled via hold modals, not dropdown hiding for admin.
    const visibleHostels = useMemo(() => {
        return managedHostels.filter((h) => {
            const isBlocked = h.is_blocked;
            const scope = h.block_scope;
            if (isBlocked && (scope === 'full' || !scope)) return false; // full block hides for everyone including admin
            return true;
        });
    }, [managedHostels]);

    const options = useMemo(() => {
        if (allowAll) return [{ id: 'all', name: allowAllLabel }, ...visibleHostels];
        return visibleHostels;
    }, [allowAll, allowAllLabel, visibleHostels]);

    const handleChange = (e) => {
        const v = e.target.value;
        onChange?.(v);
    };

    if (visibleHostels.length === 0 && managedHostels.length > 0) {
        // All managed hostels are full-blocked
        return (
            <div className={`space-y-1.5 ${className}`}>
                {label && <label className="block text-xs sm:text-sm font-semibold text-slate-700">{label}</label>}
                <select disabled className="w-full px-3 py-2.5 rounded-xl border border-red-200 bg-red-50 text-sm font-medium text-red-700">
                    <option>All hostels are blocked by authorities</option>
                </select>
                <p className="text-[11px] font-medium text-red-600">Contact support@aavastay.com • +91 9407175982</p>
            </div>
        );
    }

    if (managedHostels.length === 0 && sourceHostels.length > 0) {
        return (
            <div className={`space-y-1.5 ${className}`}>
                {label && <label className="block text-xs sm:text-sm font-semibold text-slate-700">{label}</label>}
                <select disabled className="w-full px-3 py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-sm font-medium text-amber-800">
                    <option>No paid hostels — upgrade required</option>
                </select>
                <p className="text-[11px] font-medium text-amber-700">Your Uday hostels are hidden. Upgrade to Vistaar to enable this feature.</p>
            </div>
        );
    }

    return (
        <div className={`space-y-1.5 ${className}`}>
            {label && <label className="block text-xs sm:text-sm font-semibold text-slate-700">{label}</label>}
            <select
                value={value}
                onChange={handleChange}
                disabled={disabled}
                required={required}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
            >
                {!allowAll && <option value="" disabled>{placeholder}</option>}
                {options.map((h) => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                ))}
            </select>
        </div>
    );
}
