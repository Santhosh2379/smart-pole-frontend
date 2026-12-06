# Sentinel Pole — Smart Pole Emergency Response Dashboard

A dark, command-center React (Vite) frontend for the IoT-based **Smart Pole Emergency Response System**. Connects to the live Render backend over REST and Socket.IO (`/dashboard` namespace) for police station dispatch monitoring, ESP32-CAM Cloudinary captures, Leaflet + OpenStreetMap location tracking, and connected device telemetry.

## Setup & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   - `VITE_API_BASE_URL=https://smart-pole-backend-1.onrender.com` (or `http://localhost:5000` for local backend dev)
   - `VITE_ALERT_DURATION_SECONDS=30`
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Backend Contract

All REST endpoints, Socket.IO `/dashboard` namespace configuration, and event names are centralized in `src/config/api.js`.
