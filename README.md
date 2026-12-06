# Sentinel Pole — Smart Pole Emergency Response Dashboard

A dark, command-center React (Vite) frontend for the IoT-based **Smart Pole Emergency Response System**. Designed for police station dispatch rooms to monitor panic-button triggers, inspect ESP32-CAM Cloudinary captures, locate poles on OpenStreetMap via Leaflet, and manage IoT device connectivity in real time.

## Setup & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   - Set `VITE_USE_MOCK=true` to preview the UI immediately with realistic sample data.
   - Set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL=https://your-backend.onrender.com` to connect to your deployed Render backend.
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Editing Backend Endpoints

All API routes and Socket.IO event names are centralized in `src/config/api.js`.
