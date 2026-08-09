import { useSyncExternalStore } from 'react';
import { getBlocked, subscribeGlobalBlocked } from './subscriptionBlockStore';

// Live subscription to the global block state (used by the modal host and the
// login page to suppress dashboard redirects for blocked accounts).
export const useSubscriptionBlocked = () =>
    useSyncExternalStore(subscribeGlobalBlocked, getBlocked);
