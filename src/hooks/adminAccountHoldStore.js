// Module-level store for the "admin account hold" state. A held admin is
// force-logged-out in realtime and, on the next login attempt, sees the
// centralized AdminAccountHold modal instead of their dashboard. Mirrors the
// subscription block store so exactly ONE hold modal exists app-wide.
let held = false;
const listeners = new Set();

export const getAdminAccountHeld = () => held;

export const setAdminAccountHeld = (value) => {
    if (held === value) return;
    held = value;
    listeners.forEach((listener) => listener(value));
};

export const subscribeAdminAccountHeld = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
