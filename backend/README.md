# Aavastay MQTT Worker — Deployment Guide

> This is the backend worker that pushes dynamic QR codes to Bonrix CFD-001 WiFi displays at hostel front desks.

---

## Quick Start (Local Development)

```bash
cd backend
npm install
cp .env.example .env
# Fill in your Supabase credentials in .env
node mqtt-worker.js
```

You should see:
```
[SYS] Health check server running on port 3001
✅ Connected to MQTT Broker: mqtt://broker.hivemq.com:1883
[SYS] Refreshed: 2 device(s) configured.
[SYS] ▶  Starting broadcast for "Sunrise Hostel" @ 5s/tick → MAC: 744DBD460F24
[SYS] Realtime listener active on qr_checkin_config.
🚀 Aavastay MQTT Worker Running 24x7...
```

---

## Deploy to Render.com (Free Tier)

1. Push this `backend/` folder to a GitHub repository (or use the main Aavastay2 repo)
2. Go to [Render.com](https://render.com) → **New** → **Web Service**
3. Connect your GitHub repo
4. Configure:
   - **Name:** `aavastay-mqtt-worker`
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `node mqtt-worker.js`
   - **Instance Type:** Free
5. Add Environment Variables:
   - `SUPABASE_URL` → Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` → Your service role key (keep secret!)
   - `MQTT_BROKER` → `mqtt://broker.hivemq.com:1883` (or leave blank for default)
   - `PORT` → `10000` (Render assigns this automatically via PORT env var)
6. Deploy!

> **Important:** Render's free tier spins down after 15 minutes of inactivity. The health check endpoint (`/health`) prevents this. But for production, consider upgrading to the Starter plan ($7/month) for always-on.

---

## Deploy to Railway

1. Go to [Railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
2. Select the repo, set **Root Directory** to `backend`
3. Add the same environment variables as above
4. Railway auto-detects `npm start` and deploys

---

## Health Check

The worker runs a lightweight HTTP server for monitoring:

```
GET http://localhost:3001/health
```

Response:
```json
{
  "status": "ok",
  "service": "aavastay-mqtt-worker",
  "activeDevices": 2,
  "mqttConnected": true,
  "uptime": 3600
}
```

---

## How It Works

1. Worker connects to Supabase and fetches all hostels with `bonrix_device_mac` set and `is_active = true`
2. For each hostel, it starts an isolated timer that generates a fresh QR payload every N seconds
3. The payload is published to the MQTT broker using the device's MAC address as the topic
4. Bonrix hardware subscribes to its own MAC topic and displays the QR
5. When admin/warden changes settings, Supabase Realtime triggers an instant refresh

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SUPABASE_URL` | ✅ Yes | — | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ Yes | — | Service role key (NOT the anon key) |
| `MQTT_BROKER` | No | `mqtt://broker.hivemq.com:1883` | MQTT broker URL |
| `PORT` | No | `3001` | Health check HTTP port |
