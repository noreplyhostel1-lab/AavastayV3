import dotenv from 'dotenv';
import http from 'http';
import crypto from 'crypto';
import WebSocket from 'ws';
import { createClient } from '@supabase/supabase-js';
import mqtt from 'mqtt';

dotenv.config();

// ─── Configuration ───────────────────────────────────────────────────────────
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const mqttBroker  = process.env.MQTT_BROKER || 'mqtt://broker.hivemq.com:1883';
const healthPort  = parseInt(process.env.PORT || '3001', 10);

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ FATAL: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
    console.error('   Copy .env.example to .env and fill in your credentials.');
    process.exit(1);
}

// ─── Initialize Clients ─────────────────────────────────────────────────────
const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false },
    WebSocket,
});
const client = mqtt.connect(mqttBroker, {
    reconnectPeriod: 5000,  // Auto-reconnect every 5 seconds
    connectTimeout: 10000,
});

// ─── State ───────────────────────────────────────────────────────────────────
let activeHostelsCount = 0;
const runningTimers = {}; // { hostel_id: { timerId, intervalMs, data } }

// ─── 1. Fetch Active Hostel Configurations ──────────────────────────────────
async function fetchConfiguredHostels() {
    try {
        const { data, error } = await supabase
            .from('qr_checkin_config')
            .select(`
                hostel_id,
                access_code,
                hostel_secret,
                interval_seconds,
                is_active,
                bonrix_device_mac,
                hostels ( name )
            `)
            .eq('is_active', true)
            .not('bonrix_device_mac', 'is', null)
            .neq('bonrix_device_mac', '');

        if (error) throw error;

        activeHostelsCount = data ? data.length : 0;
        console.log(`[SYS] Refreshed: ${activeHostelsCount} device(s) configured.`);

        syncTimers(data || []);
    } catch (err) {
        console.error('[ERR] Failed to fetch configurations:', err.message);
    }
}

// ─── 2. Supabase Realtime Listener ──────────────────────────────────────────
function setupRealtimeListener() {
    supabase.channel('worker:qr_checkin_config')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'qr_checkin_config' }, () => {
            console.log('[SYS] Config changed (Admin/Warden updated settings), refreshing...');
            fetchConfiguredHostels();
        })
        .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                console.log('[SYS] Realtime listener active on qr_checkin_config.');
            }
        });
}

// ─── 3. Per-Hostel Independent Timer Engine ─────────────────────────────────
function syncTimers(hostelsData) {
    const currentHostelIds = new Set(hostelsData.map(h => h.hostel_id));

    // A. Stop timers for removed/deactivated hostels
    for (const hostelId of Object.keys(runningTimers)) {
        if (!currentHostelIds.has(hostelId)) {
            clearInterval(runningTimers[hostelId].timerId);
            delete runningTimers[hostelId];
            console.log(`[SYS] ⏹  Stopped broadcast for deactivated hostel: ${hostelId}`);
        }
    }

    // B. Start or update timers for active hostels
    hostelsData.forEach((hostel) => {
        if (!hostel.bonrix_device_mac) return;

        // Ensure safe minimum 3-second interval
        const requestedMs = (hostel.interval_seconds || 3) * 1000;
        const safeMs = Math.max(requestedMs, 3000);

        const existing = runningTimers[hostel.hostel_id];

        if (!existing) {
            // New hostel — start its isolated loop
            const name = hostel.hostels?.name || hostel.hostel_id;
            console.log(`[SYS] ▶  Starting broadcast for "${name}" @ ${safeMs / 1000}s/tick → MAC: ${hostel.bonrix_device_mac}`);

            runningTimers[hostel.hostel_id] = {
                intervalMs: safeMs,
                data: hostel,
                timerId: setInterval(() => safePublish(hostel.hostel_id), safeMs),
            };
            // Fire immediately on startup
            publishToHardware(hostel);
        } else {
            // Update data (access_code, name may have changed)
            existing.data = hostel;

            // Did interval change?
            if (existing.intervalMs !== safeMs) {
                const name = hostel.hostels?.name || hostel.hostel_id;
                console.log(`[SYS] ⏩ Interval changed for "${name}": now ${safeMs / 1000}s/tick`);
                clearInterval(existing.timerId);
                existing.intervalMs = safeMs;
                existing.timerId = setInterval(() => safePublish(hostel.hostel_id), safeMs);
                publishToHardware(hostel); // Fire immediately
            }
        }
    });
}

// ─── 4. Safe Publish Wrapper (Error Isolation) ──────────────────────────────
function safePublish(hostelId) {
    try {
        const timer = runningTimers[hostelId];
        if (timer && timer.data) {
            publishToHardware(timer.data);
        }
    } catch (err) {
        console.error(`[ERR] Publish failed for hostel ${hostelId}:`, err.message);
        // Don't crash — other hostels continue running
    }
}

// ─── 5. Core QR Payload Publisher ───────────────────────────────────────────
function publishToHardware(hostel) {
    if (!hostel.bonrix_device_mac || !hostel.hostel_id || !hostel.hostel_secret) return;
    
    const mac = hostel.bonrix_device_mac.trim().toUpperCase();
    const timestampEpoch = Math.floor(Date.now() / 1000);
    const payloadString = `${hostel.hostel_id}|${timestampEpoch}`;
    
    // Cryptographic HMAC SHA-256 signature required by qr_checkin_scan RPC
    const signature = crypto
        .createHmac('sha256', hostel.hostel_secret)
        .update(payloadString)
        .digest('hex');

    const securePayload = `${payloadString}|${signature}`;

    // UPI-wrapped payload required by Bonrix firmware & extracted by Student app scanner
    const upiUrlToken = `upi://pay?pa=aavastay@checkin&pn=Aavastay&cu=INR&tn=${securePayload}`;

    // Exact payload format required by Bonrix CFD-001 firmware
    const payload = {
        screen: 'DisplayQRCodeScreen',
        data: {
            QrCodeBase64: '',
            UPIUrl: upiUrlToken,
            Amount: ' ',
            UpiId: 'Aavastay@Checkin',
            UPIId: 'Aavastay@Checkin',
            UpiID: 'Aavastay@Checkin',
            upiId: 'Aavastay@Checkin',
            CompanyNam: hostel.hostels?.name || 'Aavastay Hostel',  // NOTE: "CompanyNam" not "CompanyName" — firmware crashes with full spelling
            img: '',
        },
    };

    const payloadStr = JSON.stringify(payload);

    // Publish to all Bonrix topic variants (Direct MAC, bonrix/MAC, bonrix/MAC/set)
    client.publish(mac, payloadStr, { qos: 0 });
    client.publish(`bonrix/${mac}`, payloadStr, { qos: 0 });
    client.publish(`bonrix/${mac}/set`, payloadStr, { qos: 0 });

    console.log(`[PUB] 📡 Sent signed QR tick to MAC "${mac}" (${hostel.hostels?.name || hostel.hostel_id})`);
}

// ─── 6. Health Check HTTP Server ────────────────────────────────────────────
// Required by hosting platforms (Render.com, Railway) to keep the service alive
const healthServer = http.createServer((req, res) => {
    if (req.url === '/health' || req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'ok',
            service: 'aavastay-mqtt-worker',
            activeDevices: activeHostelsCount,
            mqttConnected: client.connected,
            uptime: Math.floor(process.uptime()),
        }));
    } else {
        res.writeHead(404);
        res.end('Not Found');
    }
});

healthServer.listen(healthPort, () => {
    console.log(`[SYS] Health check server running on port ${healthPort}`);
});

// ─── 7. MQTT Connection Events ──────────────────────────────────────────────
client.on('connect', () => {
    console.log(`✅ Connected to MQTT Broker: ${mqttBroker}`);
    fetchConfiguredHostels().then(() => {
        setupRealtimeListener();
        console.log('🚀 Aavastay MQTT Worker Running 24x7...');
    });
});

client.on('reconnect', () => {
    console.log('[SYS] Reconnecting to MQTT broker...');
});

client.on('close', () => {
    console.log('[SYS] MQTT connection closed. Will auto-reconnect...');
});

client.on('error', (err) => {
    console.error('[ERR] MQTT Error:', err.message);
});

// ─── 8. Graceful Shutdown ───────────────────────────────────────────────────
process.on('SIGTERM', () => {
    console.log('[SYS] SIGTERM received. Shutting down gracefully...');
    Object.values(runningTimers).forEach(t => clearInterval(t.timerId));
    client.end();
    healthServer.close();
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('[SYS] SIGINT received. Shutting down...');
    Object.values(runningTimers).forEach(t => clearInterval(t.timerId));
    client.end();
    healthServer.close();
    process.exit(0);
});
