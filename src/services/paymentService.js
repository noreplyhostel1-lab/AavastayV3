import { supabase } from '@/services/supabase';

// Subscription payment flow (platform Razorpay keys, not the admin's own):
//   1. createSubscriptionOrder({planCode, hostelId}) -> edge function builds
//      a Razorpay order. Amount comes from subscription_plans.monthly_price
//      server-side, never from the client.
//   2. Open the Razorpay Checkout with the returned order_id.
//   3. verifySubscriptionPayment() -> edge function verifies the HMAC
//      signature + order status BEFORE granting the plan on the hostel in
//      the DB. The frontend then refreshes (Redis re-read) automatically.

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

export const createSubscriptionOrder = ({ planCode, hostelId = null, tenureDays = 30 } = {}) => {
    if (!planCode) throw new Error('planCode is required to create a subscription order.');
    return callEdgeFunction('create-subscription-order', { planCode, hostelId, tenureDays });
};

export const verifySubscriptionPayment = ({ orderId, paymentId, signature }) =>
    callEdgeFunction('verify-subscription-payment', { order_id: orderId, payment_id: paymentId, signature });

// Client-side audit event (e.g. checkout window closed before paying). The
// server only accepts 'payment_cancelled' - captured/failed outcomes are
// always derived from Razorpay server-side, never from the client.
export const logSubscriptionEvent = (payload) =>
    callEdgeFunction('log-subscription-event', payload);