import React from 'react';
import SubscriptionExpiredModal from './SubscriptionExpiredModal';
import { useSubscriptionBlocked } from '@/hooks/useSubscriptionBlocked';

// Single global instance of the subscription-expired modal. Mounted once at
// the app root, it renders on ANY route (login page, dashboards, everything)
// whenever any subscription guard detects a block - so a blocked student or
// staff member never reaches their dashboard at all.
export default function SubscriptionBlockHost() {
    const blocked = useSubscriptionBlocked();
    return <SubscriptionExpiredModal isOpen={blocked} />;
}
