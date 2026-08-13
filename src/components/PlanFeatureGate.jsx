import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';
import { useSubscription } from '@/context/SubscriptionContext';

// Route-level gate: renders children only when the current plan unlocks
// `feature`; otherwise shows a locked placeholder that pops the upgrade modal.
// Pass `hostelId` to gate against a SPECIFIC hostel's plan (pages with their
// own hostel selector); otherwise the selected hostel's plan is used.
// Server-side triggers are the real enforcement - this is the UX layer.
export default function PlanFeatureGate({ feature, hostelId = null, title = 'Paid Feature', upgradeTitle, upgradeMessage, children }) {
    const navigate = useNavigate();
    const { subscription, loading, can, canForHostel, requestUpgrade, closeUpgrade } = useSubscription();

    const unlocked = hostelId ? canForHostel(hostelId, feature) : can(feature);

    useEffect(() => {
        if (!loading && subscription && !unlocked) {
            requestUpgrade(feature, { title: upgradeTitle, message: upgradeMessage });
        }
    }, [loading, subscription, unlocked, feature, requestUpgrade, upgradeTitle, upgradeMessage]);

    const handleGoBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/admin');
        }
    };

    if (loading) return null;

    if (subscription && unlocked) return children;

    return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
            <div className="relative mb-5">
                <div className="absolute inset-0 bg-orange-200 rounded-full animate-ping opacity-40"></div>
                <div className="relative flex items-center justify-center w-16 h-16 bg-orange-100 text-orange-600 rounded-full shadow-inner ring-8 ring-orange-50">
                    <Lock strokeWidth={2.5} className="w-8 h-8" />
                </div>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight mb-2">
                {title} is a Paid Feature
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed max-w-md mb-6">
                Your current plan does not include this module. Upgrade your subscription to unlock it.
            </p>
            <button
                type="button"
                onClick={() => requestUpgrade(feature, { title: upgradeTitle, message: upgradeMessage })}
                className="px-6 py-3 rounded-2xl font-bold text-sm text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/25 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
                View Upgrade Details
            </button>
            {subscription && !subscription?.is_master && (
                <button
                    type="button"
                    onClick={closeUpgrade}
                    className="mt-4 text-xs text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                    Keep current plan
                </button>
            )}
            <button
                type="button"
                onClick={handleGoBack}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-sm text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm transition-all cursor-pointer"
            >
                <ArrowLeft size={15} />
                Go Back
            </button>
        </div>
    );
}