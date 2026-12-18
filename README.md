# Namma Bus (ನಮ್ಮ ಬಸ್) — Mangaluru Live & Offline Transport Suite (v7.4.0 Final)

Real-time rural, city & express bus transport tracking suite for Mangaluru with **33 preloaded routes across 78 stops** — including Express buses to **Puttur (`EXP-PTR`)**, **Moodbidri (`EXP-MDB`)**, and **Karkala (`EXP-KRL`)** — live IST clock, toggleable AI ETA predictions, Driver & Conductor Portal with name-based autocomplete, Passenger Co-Pilot, and pure Kannada → English voice pack.

## Quick Start (Local)
```bash
node server.js
```
Open `http://localhost:3000/` in your browser.

## Deploy to GitHub + Render + Firebase (Free HTTPS & Native Mobile App Install!)
1. **Firebase Firestore Setup:**
   - Create a Firebase project → Enable **Cloud Firestore**.
   - Copy your **Project ID** (`FIREBASE_PROJECT_ID`) and **Web API Key** (`FIREBASE_API_KEY`).
   - In Firestore Rules, allow read/write on the `namma_bus` collection (`match /namma_bus/{doc} { allow read, write: if true; }`) for your live demo.
2. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Namma Bus v7.4.0 Final"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. **Launch on Render (HTTPS):**
   - Go to [Render](https://render.com) → **New + → Web Service** (or **Blueprint** using the included `render.yaml`).
   - Connect your new GitHub repo.
   - Start Command: `node server.js` (Build Command can stay empty — zero npm dependencies!).
   - Add Environment Variables: `FIREBASE_PROJECT_ID` and `FIREBASE_API_KEY`.
   - Click **Deploy**. Once live on `https://<your-app>.onrender.com`, Android Chrome can **Install** Namma Bus natively as a full-screen mobile app!

## Express & Demo Routes Preloaded
- **Puttur Express:** `EXP-PTR` (`State Bank ↔ BC Road ↔ Kalladka ↔ Mani ↔ Puttur`)
- **Moodbidri Express:** `EXP-MDB` (`State Bank ↔ Vamanjoor ↔ Ganjimutt ↔ Mijar ↔ Moodbidri`)
- **Karkala Express:** `EXP-KRL` (`State Bank ↔ Moodbidri ↔ Belvai ↔ Sanoor ↔ Karkala`)
- **Local Mangaluru Routes:** `12A`, `12B`, `12C`, `3A`, `3D`, `3`, `14A`, `14B`, `15`, `45`, `51`, `51A`, `44A`, `47B`, `10A`, `64`, `42`, `45C`, `2`, `41A`, `17`, `6A`, `16A`, `1B`, `22`
- **Crew Login Autocomplete:** Tap **Driver / Conductor Name** in the Crew Portal to pick from preloaded drivers/conductors and auto-fill all details (default demo passkey: `1234`).

## What's New in v7.4.0 Final
- **Authentic Mangaluru Operating Hours:** Every rural, city, and express route enforces real IST service hours (`6:00 AM – 8:00 PM/8:30 PM` for rural/feeder, `5:45 AM – 9:00 PM` for city trunk, `5:30 AM – 10:00 PM` for Puttur Express) with clean 5-minute aligned schedules — zero fake late-night/overtime buses (while still letting crew manually start a live trip anytime from the Driver Portal).
- **Bulletproof Mobile ↔ Laptop Live Sync:** Dual SSE + 2.5s lightweight delta sync (`GET /api/buses?since=...`), automatic stale-`localhost` URL healing on mobile, server auto-upsert for buses & crew profiles, `draftDirty` delay-form protection, and visible topbar sync indicators.
- **Clean Driver & Bus Photos:** Driver profile photo displays as a small corner avatar ONLY when uploaded (never a blank/default icon); Bus image displays ONLY when a bus is selected in a compact footer slot below the timeline/map (never at the top, and automatically hidden if space is cramped or not set).
