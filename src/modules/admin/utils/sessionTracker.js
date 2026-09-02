import { supabase } from '@/services/supabase';

// Helper to parse User Agent
export const parseUserAgent = () => {
    const ua = navigator.userAgent;
    let browser = 'Chrome';
    let os = 'Windows';
    let deviceType = 'Desktop';

    if (ua.includes('Firefox/')) browser = 'Firefox';
    else if (ua.includes('Edg/')) browser = 'Microsoft Edge';
    else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
    else if (ua.includes('OPR/') || ua.includes('Opera/')) browser = 'Opera';

    if (ua.includes('Win')) os = 'Windows';
    else if (ua.includes('Mac')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

    if (/Mobi|Android|iPhone/i.test(ua)) deviceType = 'Mobile';
    else if (/iPad|Tablet/i.test(ua)) deviceType = 'Tablet';

    return { browser, os, deviceType };
};

// Helper to fetch IP and Location
export const fetchIpAndLocation = async () => {
    // Check cache first
    const cached = sessionStorage.getItem('admin_session_ip_location');
    if (cached) {
        try {
            return JSON.parse(cached);
        } catch (e) {}
    }

    let result = { ip: '127.0.0.1', location: 'Local Session' };

    try {
        const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
            const data = await res.json();
            result = {
                ip: data.ip || 'Unknown IP',
                location: `${data.city || 'Unknown'}, ${data.region || ''}, ${data.country_name || 'India'}`
            };
            sessionStorage.setItem('admin_session_ip_location', JSON.stringify(result));
            return result;
        }
    } catch (err) {}

    try {
        const res = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
            const data = await res.json();
            result = { ip: data.ip || '127.0.0.1', location: 'India' };
            sessionStorage.setItem('admin_session_ip_location', JSON.stringify(result));
            return result;
        }
    } catch (err) {}

    return result;
};

// Main function to record admin session
export const recordCurrentAdminSession = async (user) => {
    if (!user) return;
    try {
        const { browser, os, deviceType } = parseUserAgent();
        const { ip, location } = await fetchIpAndLocation();
        // Two keys: admin_session_token identifies THIS browser for the server
        // (stable across refreshes), admin_session_id is the DB row id used
        // by the realtime guard to detect when THIS row is deleted.
        let token = null;
        try { token = localStorage.getItem('admin_session_token'); } catch {}
        if (!token) {
            try { token = crypto.randomUUID(); } catch { token = `${Date.now()}-${Math.random()}`; }
            try { localStorage.setItem('admin_session_token', token); } catch {}
        }

        const { data, error } = await supabase.rpc('rpc_record_admin_session', {
            p_device_type: deviceType,
            p_browser: browser,
            p_os: os,
            p_ip_address: ip,
            p_location: location,
            p_session_token: token
        });

        if (error) {
            console.error('Failed to record session via RPC:', error);
        }

        // Remember THIS device's session id locally so a realtime "session
        // revoked" event from another device can force a logout on this device
        if (data && data.ok && data.session_id) {
            localStorage.setItem('admin_session_id', data.session_id);
        }
        return data;
    } catch (err) {
        console.error('Session record error:', err);
    }
};


