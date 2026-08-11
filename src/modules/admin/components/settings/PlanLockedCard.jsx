import React from 'react';
import { Lock } from 'lucide-react';
import { useSubscription } from '@/context/SubscriptionContext';

// Wraps a settings card. When the current plan does not unlock `feature`,
// the card body is replaced with a locked placeholder that opens the
// upgrade modal. Server-side triggers/policies are the real enforcement —
// this is the UX layer.
export default function PlanLockedCard({ feature, title, children }) {
    const { can, requestUpgrade } = useSubscription();

    if (can(feature)) return children;

    return (
        <div className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 md:p-8 flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-4 ring-8 ring-orange-50">
                    <Lock strokeWidth={2.5} size={24} />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1.5">{title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed max-w-md mb-5">
                    This setting is not included in your current plan. Upgrade your subscription to manage it.
                </p>
                <button
                    type="button"
                    onClick={() => requestUpgrade(feature)}
                    className="px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/25 transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                    Upgrade Required
                </button>
            </div>
        </div>
    );
}
