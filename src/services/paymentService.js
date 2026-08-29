import { supabase } from '@/services/supabase';

// Subscription payment flow (platform Razorpay keys, not the admin's own):
//   1. createSubscriptionOrder({planCode, hostelId}) -> subscription-checkout
//      edge function (action='create') builds a Razorpay order. Amount comes
//      from subscription_plans.monthly_price server-side, never from client.
//   2. Open the Razorpay Checkout with the returned order_id.
//   3. verifySubscriptionPayment() -> the same edge function (action='verify')
//      actively re-verifies with Razorpay BEFORE granting the plan on the
//      hostel in the DB. The frontend then refreshes (Redis re-read)
//      automatically. Failed/cancelled outcomes are captured server-side by
//      the edge function + razorpay-webhook - clients never assert them.

export const loadRazorpayScript = () =>
    new Promise((resolve) => {
        if (window.Razorpay) return resolve(true);
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

const callEdgeFunction = async (name, payload) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error('Authentication session missing.');
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `Payment API error (${res.status}).`);
    return data;
};

export const createSubscriptionOrder = ({ planCode, hostelId = null, tenureDays = 30, hostels = null } = {}) => {
    if (!planCode) throw new Error('planCode is required to create a subscription order.');
    // hostels: [{ hostelId, tenureDays }] lets the edge create ONE combined Razorpay order for all toggled-ON properties
    if (Array.isArray(hostels) && hostels.length > 0) {
        return callEdgeFunction('subscription-checkout', { action: 'create', planCode, hostels });
    }
    return callEdgeFunction('subscription-checkout', { action: 'create', planCode, hostelId, tenureDays });
};

export const verifySubscriptionPayment = ({ orderId, paymentId, signature }) =>
    callEdgeFunction('subscription-checkout', { action: 'verify', order_id: orderId, payment_id: paymentId, signature });