import React from 'react';
import AdminAccountHoldModal from './adminaccounthold';
import { useAdminAccountHeld } from '@/hooks/useAdminAccountHold';

// Single global instance of the account-hold modal. Mounted once at the app
// root, it renders on ANY route (login page, dashboards, everything) whenever
// an admin account is held - so a held admin never reaches their dashboard.
export default function AdminAccountHoldHost() {
    const held = useAdminAccountHeld();
    return <AdminAccountHoldModal isOpen={held} />;
}
