// Module-level store for the subscription block state. Shared by the
// subscription guards (Warden / Security / Student providers) and the single
// global <SubscriptionExpiredModal> host, so exactly ONE modal exists no
// matter how many guard instances run for a session.
let blocked = false;
const listeners = new Set();

export const getBlocked = () => blocked;

export const setGlobalBlocked = (value) => {
    if (blocked === value) return;
    blocked = value;
    listeners.forEach((listener) => listener(value));
};

export const subscribeGlobalBlocked = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
