import { useSyncExternalStore } from 'react';
import { getAdminAccountHeld, subscribeAdminAccountHeld } from './adminAccountHoldStore';

// Live subscription to the global admin-account-hold state (used by the hold
// modal host and the login page to gate redirects for held admin accounts).
export const useAdminAccountHeld = () =>
    useSyncExternalStore(subscribeAdminAccountHeld, getAdminAccountHeld);
