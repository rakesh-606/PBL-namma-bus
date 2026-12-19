'use strict';

const http = require('http');
const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const CREW_FILE = path.join(DATA_DIR, 'crew_accounts.json');
const TTS_DIR = path.join(DATA_DIR, 'tts-cache');

const { FLEET_VERSION, STOP_CATALOG, calcSegmentMinutes, matchGpsToRouteStop, computeEffectivePosition, buildInitialBuses, normalizeBusNo } = require(path.join(PUBLIC_DIR, 'shared-data.js'));
const NammaQR = require(path.join(PUBLIC_DIR, 'qr-engine.js'));
const aiPredictor = require(path.join(__dirname, 'aiPredictor.js'));
const firebaseStore = require(path.join(__dirname, 'firebaseStore.js'));

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(TTS_DIR)) fs.mkdirSync(TTS_DIR, { recursive: true });

let state = {
  fleetVersion: FLEET_VERSION,
  updatedAt: Date.now(),
  buses: buildInitialBuses(Date.now())
};

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      const ageMs = Date.now() - Number(parsed && parsed.updatedAt || 0);
      const validVersion = parsed && Number(parsed.fleetVersion) === FLEET_VERSION;
      if (validVersion && Array.isArray(parsed.buses) && parsed.buses.length > 0 && ageMs < 4 * 3600 * 1000) {
        state = parsed;
      } else {
        // Auto-purge stale/outdated state.json from earlier builds
        try { fs.unlinkSync(STATE_FILE); } catch (_) {}
      }
    }
  } catch (err) {
    console.warn('Could not load saved state, using fresh fleet:', err.message);
    try { fs.unlinkSync(STATE_FILE); } catch (_) {}
  }
}


function hashPasskey(passkey) {
  return crypto.createHash('sha256').update('namma_bus_v3_salt::' + String(passkey || '')).digest('hex');
}

function normalizeUsername(u) {
  return String(u || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
}

let crewAccounts = {};

function seedDemoCrewAccounts() {
  const demos = [
    { username: 'demo1', passkey: '1234', crewRole: 'Driver', crewName: 'Suresh Poojary', crewPhone: '9845231904', busNumber: 'KA-19-D-1109', routeNo: '3A', from: 'Moodushedde', to: 'State Bank' },
    { username: 'demo2', passkey: '1234', crewRole: 'Driver', crewName: 'Prakash Gowda', crewPhone: '9880445120', busNumber: 'KA-19-D-4182', routeNo: '12A', from: 'Polali', to: 'State Bank' },
    { username: 'demo3', passkey: '1234', crewRole: 'Driver', crewName: 'Sharath Karkera', crewPhone: '9845099812', busNumber: 'KA-19-G-4422', routeNo: '51A', from: 'Konaje', to: 'State Bank' },
    { username: 'demo4', passkey: '1234', crewRole: 'Driver', crewName: 'Ramesh Shetty', crewPhone: '9845120341', busNumber: 'KA-19-F-2045', routeNo: '3', from: 'Moodushedde', to: 'State Bank' },
    { username: 'demo5', passkey: '1234', crewRole: 'Conductor', crewName: 'Harish Kulal', crewPhone: '9901556782', busNumber: 'KA-19-B-8830', routeNo: '12B', from: 'Kolthamajal', to: 'State Bank' },
    { username: 'exp_puttur', passkey: '1234', crewRole: 'Driver', crewName: 'Rajesh Hegde', crewPhone: '9845612900', busNumber: 'KA-19-AA-7012', routeNo: 'EXP-PTR', from: 'State Bank', to: 'Puttur' },
    { username: 'exp_moodbidri', passkey: '1234', crewRole: 'Driver', crewName: 'Kiran Kamath', crewPhone: '9741289450', busNumber: 'KA-19-AA-8104', routeNo: 'EXP-MDB', from: 'State Bank', to: 'Moodbidri' },
    { username: 'exp_karkala', passkey: '1234', crewRole: 'Conductor', crewName: 'Mahesh Bhat', crewPhone: '9880317642', busNumber: 'KA-20-AB-9205', routeNo: 'EXP-KRL', from: 'State Bank', to: 'Karkala' }
  ];
  for (const d of demos) {
    if (!crewAccounts[d.username]) {
      crewAccounts[d.username] = {
        username: d.username,
        passHash: hashPasskey(d.passkey),
        verified: true,
        crewRole: d.crewRole,
        crewName: d.crewName,
        crewPhone: d.crewPhone,
        busNumber: d.busNumber,
        routeNo: d.routeNo,
        from: d.from,
        to: d.to,
        createdAt: Date.now()
      };
    }
  }
}

function loadCrewAccounts() {
  try {
    if (fs.existsSync(CREW_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CREW_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') crewAccounts = parsed;
    }
  } catch (err) {
    console.warn('Could not load crew_accounts.json:', err.message);
  }
  seedDemoCrewAccounts();
}

function saveCrewAccounts() {
  try {
    fs.writeFileSync(CREW_FILE, JSON.stringify(crewAccounts, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist crew_accounts.json:', err.message);
  }
  if (firebaseStore.isEnabled()) {
    firebaseStore.saveCrewAccounts(crewAccounts).catch(() => {});
  }
}

function saveState() {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist state:', err.message);
  }
  if (firebaseStore.isEnabled()) {
    firebaseStore.saveState(state).catch(() => {});
  }
}

async function hydrateFromFirebase() {
  if (!firebaseStore.isEnabled()) return;
  const remoteState = await firebaseStore.loadState();
  if (remoteState && Number(remoteState.fleetVersion) === FLEET_VERSION && Array.isArray(remoteState.buses) && remoteState.buses.length) {
    state = remoteState;
    console.log(`[Firebase] Loaded ${state.buses.length} buses from Firestore (${firebaseStore.projectId})`);
  } else {
    await firebaseStore.saveState(state);
    console.log(`[Firebase] Seeded ${state.buses.length} Mangaluru routes to Firestore (${firebaseStore.projectId})`);
  }
  const remoteCrew = await firebaseStore.loadCrewAccounts();
  if (remoteCrew && typeof remoteCrew === 'object') {
    crewAccounts = { ...crewAccounts, ...remoteCrew };
    seedDemoCrewAccounts();
    try { fs.writeFileSync(CREW_FILE, JSON.stringify(crewAccounts, null, 2), 'utf8'); } catch (_) {}
    console.log(`[Firebase] Loaded ${Object.keys(crewAccounts).length} verified crew accounts from Firestore`);
  } else {
    await firebaseStore.saveCrewAccounts(crewAccounts);
  }
  const remoteHist = await firebaseStore.loadTripHistory();
  if (Array.isArray(remoteHist) && remoteHist.length) {
    aiPredictor.setTripHistory(remoteHist);
    console.log(`[Firebase] Loaded ${remoteHist.length} AI trip records from Firestore`);
  } else {
    await firebaseStore.saveTripHistory(aiPredictor.loadTripHistory());
  }
}

loadState();
loadCrewAccounts();
hydrateFromFirebase().catch(() => {});

const sseClients = new Set();

function broadcast(eventName, payload) {
  const msg = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(msg);
    } catch (_) {
      sseClients.delete(res);
    }
  }
}

const heartbeatTimer = setInterval(() => {
  for (const res of sseClients) {
    try {
      res.write(': heartbeat\n\n');
    } catch (_) {
      sseClients.delete(res);
    }
  }
}, 20000);

// Real-time fleet clock: live active buses genuinely move along their route in real time
const liveClockTimer = setInterval(() => {
  const nowMs = Date.now();
  let changed = false;
  for (const bus of state.buses) {
    if (!bus.tripActive || bus.notRunningToday || bus.isStationary || bus.status === 'not_running' || bus.status === 'off_hours' || bus.status === 'completed' || bus.delayReason === 'Bus Breakdown' || (bus.delayReason === 'Delayed Start' && (bus.stopIndex || 0) === 0 && (bus.segmentProgress || 0) <= 0.02)) continue;
    const maxIdx = Math.max(0, (bus.stops ? bus.stops.length : 1) - 1);
    if ((bus.stopIndex || 0) >= maxIdx) continue;

    const pos = computeEffectivePosition(bus, nowMs, state.updatedAt);
    if (pos.stopIndex !== bus.stopIndex || Math.abs(pos.segmentProgress - (bus.segmentProgress || 0)) >= 0.001) {
      bus.stopIndex = pos.stopIndex;
      bus.segmentProgress = pos.segmentProgress;
      bus.lastUpdated = nowMs;
      changed = true;
    }
  }
  if (changed) {
    state.updatedAt = nowMs;
    if (sseClients.size > 0) {
      broadcast('buses_updated', { fleetVersion: FLEET_VERSION, updatedAt: state.updatedAt, buses: state.buses });
    }
  }
}, 2000);

function sendJSON(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'no-referrer-when-downgrade'
  });
  res.end(JSON.stringify(data));
}

function isValidImageDataUrl(val) {
  if (typeof val !== 'string') return false;
  if (val === '') return true;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val) && val.length <= 2500000;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 3.5e6) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function buildCustomStops(fromName, toName, nowMs) {
  const baseMin = Math.floor(nowMs / 60000);
  const fmt = (m) => new Date((baseMin + m) * 60000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  for (const b of state.buses) {
    const iFrom = b.stops.findIndex((s) => s.name.toLowerCase() === fromName.toLowerCase());
    const iTo = b.stops.findIndex((s) => s.name.toLowerCase() === toName.toLowerCase());
    if (iFrom !== -1 && iTo !== -1 && iFrom !== iTo) {
      const slice = iFrom < iTo ? b.stops.slice(iFrom, iTo + 1) : b.stops.slice(iTo, iFrom + 1).reverse();
      const baseKm = slice[0].km;
      let cumMin = 0;
      return slice.map((st, idx) => {
        const kmVal = Number(Math.abs(st.km - baseKm).toFixed(1));
        if (idx > 0) {
          const prevKm = Number(Math.abs(slice[idx - 1].km - baseKm).toFixed(1));
          cumMin += calcSegmentMinutes(Math.abs(kmVal - prevKm));
        }
        return {
          name: st.name,
          km: kmVal,
          offsetMin: cumMin,
          schedTime: fmt(cumMin)
        };
      });
    }
  }
  const names = [fromName, 'Vamanjoor', 'Kulshekar', 'Nanthoor', toName].filter((v, i, arr) =>
    v && arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === i
  );
  if (names.length < 2) names.push(toName || 'State Bank');
  let cumMin = 0;
  return names.map((name, idx) => {
    const kmVal = Number((idx * 2.8).toFixed(1));
    if (idx > 0) cumMin += calcSegmentMinutes(2.8);
    return {
      name,
      km: kmVal,
      offsetMin: cumMin,
      schedTime: fmt(cumMin)
    };
  });
}

function applyBusUpdate(payload, defaultSource) {
  const busId = payload.id;
  const normNo = normalizeBusNo(payload.busNumber);
  const rNo = String(payload.routeNo || '').trim().toLowerCase();
  let bus = state.buses.find((b) => (busId && b.id === busId) || (normNo && normalizeBusNo(b.busNumber) === normNo));
  if (!bus && rNo) {
    bus = state.buses.find((b) => String(b.routeNo || '').toLowerCase() === rNo);
  }
  if (!bus && defaultSource === 'driver_gps' && normNo && payload.from && payload.to) {
    const nowMs = Date.now();
    bus = {
      id: busId || ('bus_' + normNo.toLowerCase().replace(/[^a-z0-9]/g, '_')),
      routeNo: String(payload.routeNo || 'LOCAL').trim().toUpperCase(),
      busNumber: normNo,
      name: `${payload.from} â€“ ${payload.to}`,
      from: String(payload.from).trim(),
      to: String(payload.to).trim(),
      status: 'scheduled',
      tripActive: false,
      stopIndex: 0,
      segmentProgress: 0,
      delayMins: 0,
      delayReason: '',
      delayNote: '',
      crowd: 'Seats Available',
      crewRole: payload.crewRole === 'Conductor' ? 'Conductor' : 'Driver',
      crewName: String(payload.crewName || 'Bus Crew').trim(),
      crewPhone: String(payload.crewPhone || '').trim(),
      crewPhoto: '',
      busImage: '',
      source: 'driver_gps',
      passengerBeacons: 0,
      lastUpdated: nowMs,
      stops: buildCustomStops(String(payload.from).trim(), String(payload.to).trim(), nowMs)
    };
    state.buses.unshift(bus);
  }
  if (!bus) return null;

  if (payload.reverseTrip === true && Array.isArray(bus.stops) && bus.stops.length >= 2) {
    const revStops = [...bus.stops].reverse();
    const totalKm = Number(revStops[0].km || 0);
    const nowMin = Math.floor(Date.now() / 60000);
    const fmtClock = (m) => new Date((nowMin + m) * 60000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    let cumMin = 0;
    bus.stops = revStops.map((st, idx) => {
      const kmVal = Number(Math.max(0, Math.abs(totalKm - Number(st.km || 0))).toFixed(1));
      if (idx > 0) {
        const prevKm = Number(Math.max(0, Math.abs(totalKm - Number(revStops[idx - 1].km || 0))).toFixed(1));
        cumMin += calcSegmentMinutes(Math.abs(kmVal - prevKm));
      }
      return { name: st.name, km: kmVal, offsetMin: cumMin, schedTime: fmtClock(cumMin) };
    });
    const oldFrom = bus.from;
    bus.from = bus.to;
    bus.to = oldFrom;
    bus.name = `${bus.from} â€“ ${bus.to}`;
    bus.stopIndex = 0;
    bus.segmentProgress = 0;
    bus.tripActive = true;
    bus.status = 'live';
    bus.delayMins = 0;
    bus.delayReason = '';
    bus.delayNote = '';
    bus.notRunningToday = false;
    bus.notRunningReason = '';
    bus.isStationary = false;
  }
  if (payload.joined === true) {
    bus.passengerBeacons = Math.max(1, (bus.passengerBeacons || 0) + 1);
  }
  if (payload.left === true) {
    bus.passengerBeacons = Math.max(0, (bus.passengerBeacons || 1) - 1);
  }
  if (typeof payload.notRunningToday === 'boolean') {
    bus.notRunningToday = payload.notRunningToday;
    if (payload.notRunningToday) {
      bus.tripActive = false;
      bus.isStationary = true;
      bus.status = 'not_running';
      bus.notRunningReason = String(payload.notRunningReason || 'Not Scheduled Today').trim();
      bus.delayReason = 'Not Running Today';
      if (typeof payload.delayNote === 'string') bus.delayNote = payload.delayNote.trim();
      else if (!bus.delayNote) bus.delayNote = 'This bus is not going today.';
    } else {
      bus.notRunningReason = '';
      bus.isStationary = false;
      if (bus.delayReason === 'Not Running Today') bus.delayReason = '';
      if (bus.status === 'not_running') bus.status = 'scheduled';
      if (typeof bus.delayNote === 'string' && bus.delayNote.toLowerCase().includes('not going today')) bus.delayNote = '';
    }
  }
  if (typeof payload.notRunningReason === 'string' && bus.notRunningToday) {
    bus.notRunningReason = payload.notRunningReason.trim();
  }
  if (typeof payload.isStationary === 'boolean') {
    bus.isStationary = payload.isStationary;
  }
  if (payload.startTrip === true && !(defaultSource === 'passenger_crowd' && bus.notRunningToday)) {
    bus.tripActive = true;
    bus.manualOverrideLive = true;
    bus.notRunningToday = false;
    bus.notRunningReason = '';
    bus.isStationary = false;
    if (bus.status === 'scheduled' || bus.status === 'completed' || bus.status === 'not_running' || bus.status === 'off_hours') {
      bus.status = 'live';
    }
    if (bus.delayReason === 'Not Running Today') bus.delayReason = '';
    if (bus.delayNote && /not started|not going today|not moving yet|last bus departed|first bus starts/i.test(bus.delayNote)) {
      bus.delayNote = '';
    }
  }
  if (typeof payload.tripActive === 'boolean' && !(defaultSource === 'passenger_crowd' && bus.notRunningToday)) {
    bus.tripActive = payload.tripActive;
    if (!bus.tripActive) {
      bus.manualOverrideLive = false;
      if (!bus.notRunningToday) bus.status = 'completed';
    } else {
      bus.manualOverrideLive = true;
      bus.notRunningToday = false;
      bus.notRunningReason = '';
      if (bus.delayReason === 'Not Running Today') bus.delayReason = '';
      if (bus.delayNote && /not started|not going today|not moving yet|last bus departed|first bus starts/i.test(bus.delayNote)) {
        bus.delayNote = '';
      }
      bus.status = (bus.delayMins >= 30 || bus.delayReason === 'Bus Breakdown') ? 'delayed' : 'live';
    }
  }
  if (typeof payload.stopIndex === 'number' && !(defaultSource === 'passenger_crowd' && bus.notRunningToday)) {
    bus.stopIndex = Math.max(0, Math.min(bus.stops.length - 1, Math.floor(payload.stopIndex)));
    if (defaultSource === 'passenger_crowd') bus.tripActive = true;
  }
  if (typeof payload.segmentProgress === 'number') {
    bus.segmentProgress = Math.max(0, Math.min(0.9999, Number(payload.segmentProgress)));
    if (bus.stopIndex >= bus.stops.length - 1) bus.segmentProgress = 0;
  }
  if (typeof payload.delayMins === 'number') {
    bus.delayMins = Math.max(0, Math.min(360, Math.floor(payload.delayMins)));
  }
  if (typeof payload.delayReason === 'string') {
    bus.delayReason = payload.delayReason.trim();
  }
  if (typeof payload.delayNote === 'string') {
    bus.delayNote = payload.delayNote.trim();
  }
  if (typeof payload.crowd === 'string' && payload.crowd.trim()) {
    bus.crowd = payload.crowd.trim();
  }
  if (payload.gps && typeof payload.gps.lat === 'number' && typeof payload.gps.lng === 'number') {
    bus.gps = payload.gps;
  }

  if (bus.notRunningToday) {
    bus.status = 'not_running';
    bus.tripActive = false;
  } else if (bus.tripActive) {
    bus.status = (bus.delayMins >= 30 || bus.delayReason === 'Bus Breakdown') ? 'delayed' : 'live';
  }

  if (!payload.left) {
    bus.source = payload.source || defaultSource || 'driver_gps';
  } else if ((bus.passengerBeacons || 0) === 0 && bus.source === 'passenger_crowd') {
    bus.source = 'driver_gps';
  }

  // Track real ping time separately from silent server clock ticks so signal aging works accurately
  const nowTs = Date.now();
  bus.lastUpdated = nowTs;
  if (!payload.left) {
    bus.lastPingAt = typeof payload.pingTimeMs === 'number' ? payload.pingTimeMs : nowTs;
  }
  state.updatedAt = nowTs;

  // Verify Co-Pilot geofence when GPS coordinates are attached
  let geofenceVerified = false;
  if (defaultSource === 'passenger_crowd' && payload.gps && typeof payload.gps.lat === 'number' && typeof payload.gps.lng === 'number') {
    const match = matchGpsToRouteStop(bus.stops, payload.gps.lat, payload.gps.lng, bus.stopIndex);
    if (match && match.matched && match.distanceMeters <= 450 && Math.abs(match.stopIndex - bus.stopIndex) <= 1) {
      geofenceVerified = true;
    }
  }

  // Self-learning AI hook: record stop check-ins & delay observations (with outlier + trust guards)
  const hasObservation = !payload.left && (typeof payload.stopIndex === 'number' || typeof payload.delayMins === 'number' || typeof payload.observedDelayMin === 'number');
  if (hasObservation) {
    const rawDelay = typeof payload.observedDelayMin === 'number'
      ? payload.observedDelayMin
      : (typeof payload.delayMins === 'number' ? payload.delayMins : (bus.delayMins || 0));
    const isRainy = typeof payload.isRainy === 'boolean'
      ? payload.isRainy
      : /rain|monsoon/i.test(String(bus.delayReason || '') + ' ' + String(bus.delayNote || ''));

    bus._lastAiObservation = aiPredictor.recordTripObservation({
      routeId: bus.id,
      routeNo: bus.routeNo,
      stopIndex: bus.stopIndex,
      delayMin: rawDelay,
      isRainy,
      hour: typeof payload.hour === 'number' ? payload.hour : undefined,
      isWeekend: typeof payload.isWeekend === 'boolean' ? payload.isWeekend : undefined,
      source: defaultSource || 'driver_gps',
      geofenceVerified,
      timestampMs: nowTs
    });
  } else {
    bus._lastAiObservation = { saved: false, reason: 'no_observation_fields' };
  }

  return bus;
}


const ttsMemCache = new Map();

function fetchTtsAudioBuffer(langCode, text) {
  return new Promise((resolve, reject) => {
    const cleanText = String(text || '').trim().slice(0, 195);
    const tl = langCode === 'kn' ? 'kn' : 'en';
    if (!cleanText) return reject(new Error('Empty text'));

    const hash = crypto.createHash('sha1').update(`${tl}|${cleanText}`).digest('hex');
    if (ttsMemCache.has(hash)) return resolve(ttsMemCache.get(hash));

    const cacheFile = path.join(TTS_DIR, `${hash}.mp3`);
    if (fs.existsSync(cacheFile)) {
      try {
        const buf = fs.readFileSync(cacheFile);
        if (buf.length > 200) {
          ttsMemCache.set(hash, buf);
          return resolve(buf);
        }
      } catch (_) {}
    }

    const reqUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(cleanText)}`;
    const req = https.get(reqUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Referer': 'https://translate.google.com/'
      },
      timeout: 5500
    }, (upstream) => {
      if (upstream.statusCode !== 200) {
        upstream.resume();
        return reject(new Error(`Upstream TTS HTTP ${upstream.statusCode}`));
      }
      const chunks = [];
      upstream.on('data', (c) => chunks.push(c));
      upstream.on('end', () => {
        const buf = Buffer.concat(chunks);
        if (buf.length < 200) return reject(new Error('Empty TTS audio'));
        if (ttsMemCache.size > 150) {
          const firstKey = ttsMemCache.keys().next().value;
          ttsMemCache.delete(firstKey);
        }
        ttsMemCache.set(hash, buf);
        try {
          const existing = fs.readdirSync(TTS_DIR);
          if (existing.length > 120) {
            existing.slice(0, existing.length - 100).forEach((fn) => {
              try { fs.unlinkSync(path.join(TTS_DIR, fn)); } catch (_) {}
            });
          }
          fs.writeFileSync(cacheFile, buf);
        } catch (_) {}
        resolve(buf);
      });
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('TTS timeout')); });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};


const rateLimitMap = new Map();
function isRateLimited(req) {
  if (req.method !== 'POST') return false;
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local').split(',')[0].trim();
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now - entry.windowStart > 60000) {
    rateLimitMap.set(ip, { windowStart: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > 120;
}

const server = http.createServer(async (req, res) => {
  if (isRateLimited(req)) return sendJSON(res, 429, { ok: false, error: 'Too many requests. Please slow down.' });
  let pathname = '/';
  try {
    pathname = new URL(req.url || '/', 'http://localhost').pathname;
  } catch (_) {
    return sendJSON(res, 400, { ok: false, error: 'Invalid request URL' });
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }


  if (pathname === '/api/ai/fleet-summary' && req.method === 'GET') {
    const nowMs = Date.now();
    const aiStats = aiPredictor.getHealthMetrics();
    let liveCount = 0, onTimeCount = 0, delayedCount = 0, notRunningCount = 0, notMovingCount = 0;
    for (const b of state.buses) {
      if (b.notRunningToday || b.status === 'not_running') { notRunningCount++; continue; }
      if (!b.tripActive || b.isStationary || b.delayReason === 'Bus Breakdown') notMovingCount++;
      if (b.tripActive) liveCount++;
      if ((b.delayMins || 0) >= 15 || b.delayReason === 'Bus Breakdown') delayedCount++;
      else onTimeCount++;
    }
    const onTimePct = state.buses.length ? Math.round((onTimeCount / state.buses.length) * 100) : 100;
    return sendJSON(res, 200, {
      ok: true,
      generatedAt: nowMs,
      totalRoutes: state.buses.length,
      liveBuses: liveCount,
      onTimePercent: onTimePct,
      delayedBuses: delayedCount,
      notRunningToday: notRunningCount,
      notMovingBuses: notMovingCount,
      learnedTrips: aiStats.historyCount,
      pranksBlocked: (aiStats.rejectedOutliers || 0) + (aiStats.rejectedUnverified || 0)
    });
  }

  if (pathname === '/api/health' && req.method === 'GET') {
    const aiStats = aiPredictor.getHealthMetrics();
    return sendJSON(res, 200, {
      ok: true,
      serverTime: Date.now(),
      connectedClients: sseClients.size,
      busCount: state.buses.length,
      historyCount: aiStats.historyCount,
      rejectedOutliers: aiStats.rejectedOutliers,
      rejectedUnverified: aiStats.rejectedUnverified,
      firebaseEnabled: firebaseStore.isEnabled()
    });
  }

  if (pathname === '/api/network-info' && req.method === 'GET') {
    const ifaces = getNetworkInterfaces();
    const primaryIp = ifaces.length > 0 ? ifaces[0].address : '';
    const fwdProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const hostOnly = reqHost.split(':')[0].toLowerCase();
    const isLocalHost = !hostOnly || hostOnly === 'localhost' || hostOnly === '127.0.0.1' || hostOnly === '::1';
    const isPrivateIp = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(hostOnly);
    const isPublicHost = Boolean(reqHost && !isLocalHost && !isPrivateIp);
    const proto = fwdProto || (isPublicHost ? 'https' : 'http');
    const publicOrigin = isPublicHost ? `${proto}://${reqHost}` : '';
    const lanOrigin = primaryIp ? `http://${primaryIp}:${PORT}` : '';
    const recommendedBase = publicOrigin || lanOrigin || `http://localhost:${PORT}`;
    return sendJSON(res, 200, {
      ok: true,
      port: PORT,
      hostname: os.hostname(),
      primaryIp,
      isPublicHost,
      publicOrigin,
      recommendedBase,
      interfaces: ifaces,
      urls: {
        hub: `${recommendedBase}/`,
        student: `${recommendedBase}/student.html`,
        driver: `${recommendedBase}/driver.html`,
        qr: `${recommendedBase}/qr`
      }
    });
  }


  if (pathname === '/api/tts' && req.method === 'GET') {
    try {
      const fullUrl = new URL(req.url || '/', 'http://localhost');
      const tl = fullUrl.searchParams.get('tl') === 'kn' ? 'kn' : 'en';
      const q = (fullUrl.searchParams.get('q') || '').trim();
      if (!q) return sendJSON(res, 400, { ok: false, error: 'Missing text q' });
      const audioBuf = await fetchTtsAudioBuffer(tl, q);
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuf.length,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400'
      });
      return res.end(audioBuf);
    } catch (err) {
      return sendJSON(res, 502, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/buses' && req.method === 'GET') {
    try {
      const fullUrl = new URL(req.url || '/', 'http://localhost');
      const since = Number(fullUrl.searchParams.get('since') || 0);
      if (since > 0 && since >= state.updatedAt) {
        return sendJSON(res, 200, {
          ok: true,
          unchanged: true,
          fleetVersion: FLEET_VERSION,
          serverTime: Date.now(),
          updatedAt: state.updatedAt
        });
      }
    } catch (_) {}
    return sendJSON(res, 200, {
      ok: true,
      fleetVersion: FLEET_VERSION,
      serverTime: Date.now(),
      updatedAt: state.updatedAt,
      stops: STOP_CATALOG,
      buses: state.buses
    });
  }

  const predictMatch = pathname.match(/^\/api\/route\/([^/]+)\/predict$/);
  if (predictMatch && req.method === 'GET') {
    try {
      const rawRouteId = decodeURIComponent(predictMatch[1] || '').trim();
      const lowId = rawRouteId.toLowerCase();
      const bus = state.buses.find((b) =>
        String(b.id || '').toLowerCase() === lowId ||
        String(b.routeNo || '').toLowerCase() === lowId ||
        normalizeBusNo(b.busNumber).toLowerCase() === lowId
      );
      if (!bus) {
        return sendJSON(res, 404, { ok: false, error: `Route "${rawRouteId}" not found` });
      }

      const fullUrl = new URL(req.url || '/', 'http://localhost');
      const qp = fullUrl.searchParams;
      const nowMs = Date.now();
      const pos = computeEffectivePosition(bus, nowMs, state.updatedAt);

      const opts = { nowMs };
      if (qp.has('rainy')) {
        const rv = String(qp.get('rainy') || '').toLowerCase();
        opts.isRainy = (rv === '1' || rv === 'true' || rv === 'yes');
      }
      if (qp.has('weekend')) {
        const wv = String(qp.get('weekend') || '').toLowerCase();
        opts.isWeekend = (wv === '1' || wv === 'true' || wv === 'yes');
      }
      if (qp.has('hour') && qp.get('hour') !== '') {
        const hNum = Number(qp.get('hour'));
        if (Number.isFinite(hNum)) opts.hour = hNum;
      }
      if (qp.has('minsSincePing') && qp.get('minsSincePing') !== '') {
        const mNum = Number(qp.get('minsSincePing'));
        if (Number.isFinite(mNum) && mNum >= 0) opts.minsSincePing = mNum;
      }
      if (qp.has('offline')) {
        const ov = String(qp.get('offline') || '').toLowerCase();
        opts.isOffline = (ov === '1' || ov === 'true' || ov === 'yes');
      }
      if (qp.has('liveDelay') && qp.get('liveDelay') !== '') {
        const ldNum = Number(qp.get('liveDelay'));
        if (Number.isFinite(ldNum) && ldNum >= 0) opts.liveDelayMin = ldNum;
      }

      const prediction = aiPredictor.predictRouteETAs(bus, pos, opts);
      return sendJSON(res, 200, { ok: true, ...prediction });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }


  if (pathname === '/api/stream' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'X-Accel-Buffering': 'no'
    });
    sseClients.add(res);
    res.write(`event: snapshot\ndata: ${JSON.stringify({ fleetVersion: FLEET_VERSION, serverTime: Date.now(), updatedAt: state.updatedAt, buses: state.buses, stops: STOP_CATALOG })}\n\n`);
    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  if (pathname === '/api/driver/login' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const authMode = String(body.mode || 'register').toLowerCase();
      const username = normalizeUsername(body.username);
      const passkey = String(body.passkey || '').trim();

      if (!username || username.length < 3) {
        return sendJSON(res, 400, { ok: false, error: 'Enter a valid Username (at least 3 letters/numbers).' });
      }
      if (!passkey || passkey.length < 4) {
        return sendJSON(res, 400, { ok: false, error: 'Enter a permanent Passkey (at least 4 characters).' });
      }

      const passHash = hashPasskey(passkey);
      let role, crewName, crewPhone, busNumber, routeNo, from, to;

      if (authMode === 'signin') {
        const acct = crewAccounts[username];
        if (!acct) {
          return sendJSON(res, 401, { ok: false, error: `Username "${username}" not found. Switch to "Verify & Create Passkey" first.` });
        }
        if (acct.passHash !== passHash) {
          return sendJSON(res, 401, { ok: false, error: 'Incorrect Passkey for this Username. Please try again.' });
        }
        role = acct.crewRole;
        crewName = acct.crewName;
        crewPhone = acct.crewPhone;
        busNumber = normalizeBusNo(acct.busNumber);
        routeNo = acct.routeNo;
        from = acct.from;
        to = acct.to;
      } else {
        const existing = crewAccounts[username];
        if (existing && existing.passHash !== passHash) {
          return sendJSON(res, 409, { ok: false, error: `Username "${username}" is already registered with a different Passkey. Use Sign In or pick a new Username.` });
        }
        role = body.crewRole === 'Conductor' ? 'Conductor' : 'Driver';
        crewName = String(body.crewName || '').trim();
        crewPhone = String(body.crewPhone || '').replace(/\D/g, '').slice(0, 10);
        busNumber = normalizeBusNo(body.busNumber);
        routeNo = String(body.routeNo || '').trim().toUpperCase();
        from = String(body.from || '').trim();
        to = String(body.to || '').trim();

        if (!crewName || crewPhone.length < 10 || !busNumber || !from || !to) {
          return sendJSON(res, 400, { ok: false, error: 'Please fill Name, 10-digit Phone, Bus Number, Start Point, and End Point.' });
        }
        if (from.toLowerCase() === to.toLowerCase()) {
          return sendJSON(res, 400, { ok: false, error: 'Start Point and End Point must be different stops.' });
        }
        crewAccounts[username] = {
          ...(existing || {}),
          username,
          passHash,
          verified: true,
          crewRole: role,
          crewName,
          crewPhone,
          busNumber,
          routeNo,
          from,
          to,
          licenseNo: (existing && existing.licenseNo) || '',
          shiftSlot: (existing && existing.shiftSlot) || 'Morning (6 AM â€“ 2 PM)',
          profilePhoto: (existing && existing.profilePhoto) || '',
          busImage: (existing && existing.busImage) || '',
          createdAt: existing ? existing.createdAt : Date.now(),
          updatedAt: Date.now()
        };
        saveCrewAccounts();
      }

      let bus = state.buses.find((b) => normalizeBusNo(b.busNumber) === busNumber);
      const nowMs = Date.now();

      const savedAcctPhoto = crewAccounts[username] || {};
      if (bus) {
        bus.crewRole = role;
        bus.crewName = crewName;
        bus.crewPhone = crewPhone;
        if (typeof savedAcctPhoto.profilePhoto === 'string') bus.crewPhoto = savedAcctPhoto.profilePhoto;
        if (typeof savedAcctPhoto.busImage === 'string' && savedAcctPhoto.busImage) bus.busImage = savedAcctPhoto.busImage;
        if (routeNo) bus.routeNo = routeNo;
        if (bus.from.toLowerCase() !== from.toLowerCase() || bus.to.toLowerCase() !== to.toLowerCase()) {
          bus.from = from;
          bus.to = to;
          bus.name = `${from} â€“ ${to}`;
          bus.stops = buildCustomStops(from, to, nowMs);
          bus.stopIndex = 0;
          bus.segmentProgress = 0;
        }
        bus.lastUpdated = nowMs;
      } else {
        const stops = buildCustomStops(from, to, nowMs);
        bus = {
          id: 'bus_' + busNumber.toLowerCase().replace(/[^a-z0-9]/g, '_'),
          routeNo: routeNo || 'LOCAL',
          busNumber,
          name: `${from} â€“ ${to}`,
          from,
          to,
          status: 'scheduled',
          tripActive: false,
          stopIndex: 0,
          segmentProgress: 0,
          delayMins: 0,
          delayReason: '',
          delayNote: '',
          crowd: 'Seats Available',
          crewRole: role,
          crewName,
          crewPhone,
          source: 'driver_gps',
          passengerBeacons: 0,
          lastUpdated: nowMs,
          stops
        };
        state.buses.unshift(bus);
      }

      state.updatedAt = nowMs;
      saveState();
      broadcast('buses_updated', { fleetVersion: FLEET_VERSION, updatedAt: state.updatedAt, buses: state.buses });
      const acctRef = crewAccounts[username] || {};
      const profile = {
        username,
        crewRole: acctRef.crewRole || bus.crewRole,
        crewName: acctRef.crewName || bus.crewName,
        crewPhone: acctRef.crewPhone || bus.crewPhone,
        licenseNo: acctRef.licenseNo || '',
        shiftSlot: acctRef.shiftSlot || 'Morning (6 AM â€“ 2 PM)',
        profilePhoto: acctRef.profilePhoto || '',
        busImage: acctRef.busImage || bus.busImage || '',
        busNumber: bus.busNumber,
        routeNo: bus.routeNo,
        from: bus.from,
        to: bus.to
      };
      return sendJSON(res, 200, { ok: true, username, verified: true, profile, bus, buses: state.buses });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/driver/profile' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const username = normalizeUsername(body.username) || 'crew_live';
      if (typeof body.profilePhoto === 'string' && !isValidImageDataUrl(body.profilePhoto)) {
        return sendJSON(res, 400, { ok: false, error: 'Profile picture must be a valid JPG, PNG, or WEBP image.' });
      }
      if (typeof body.busImage === 'string' && !isValidImageDataUrl(body.busImage)) {
        return sendJSON(res, 400, { ok: false, error: 'Bus image must be a valid JPG, PNG, or WEBP image.' });
      }
      if (!crewAccounts[username]) {
        crewAccounts[username] = {
          username,
          passHash: hashPasskey('1234'),
          verified: true,
          crewRole: body.crewRole === 'Conductor' ? 'Conductor' : 'Driver',
          crewName: String(body.crewName || username).trim(),
          crewPhone: String(body.crewPhone || '').replace(/\D/g, '').slice(0, 10),
          busNumber: normalizeBusNo(body.busNumber || ''),
          routeNo: String(body.routeNo || '').trim().toUpperCase(),
          from: String(body.from || '').trim(),
          to: String(body.to || '').trim(),
          licenseNo: '',
          shiftSlot: 'Morning (6 AM â€“ 2 PM)',
          profilePhoto: '',
          busImage: '',
          createdAt: Date.now()
        };
      }
      const acct = crewAccounts[username];
      if (typeof body.crewName === 'string' && body.crewName.trim()) acct.crewName = body.crewName.trim();
      if (typeof body.crewPhone === 'string' && body.crewPhone.replace(/\D/g, '').length >= 10) {
        acct.crewPhone = body.crewPhone.replace(/\D/g, '').slice(0, 10);
      }
      if (body.crewRole === 'Driver' || body.crewRole === 'Conductor') acct.crewRole = body.crewRole;
      if (typeof body.licenseNo === 'string') acct.licenseNo = body.licenseNo.trim().slice(0, 40);
      if (typeof body.shiftSlot === 'string') acct.shiftSlot = body.shiftSlot.trim().slice(0, 50);
      if (typeof body.profilePhoto === 'string') acct.profilePhoto = body.profilePhoto;
      if (typeof body.busImage === 'string') acct.busImage = body.busImage;
      acct.updatedAt = Date.now();
      saveCrewAccounts();

      const normNo = normalizeBusNo(body.busNumber || acct.busNumber);
      const bus = state.buses.find((b) => (body.busId && b.id === body.busId) || (normNo && normalizeBusNo(b.busNumber) === normNo));
      if (bus) {
        bus.crewName = acct.crewName;
        bus.crewPhone = acct.crewPhone;
        bus.crewRole = acct.crewRole;
        if (typeof body.profilePhoto === 'string') bus.crewPhoto = body.profilePhoto;
        if (typeof body.busImage === 'string') bus.busImage = body.busImage;
        bus.lastUpdated = Date.now();
        state.updatedAt = Date.now();
        saveState();
        broadcast('buses_updated', { fleetVersion: FLEET_VERSION, updatedAt: state.updatedAt, buses: state.buses });
      }
      const profile = {
        username,
        crewRole: acct.crewRole,
        crewName: acct.crewName,
        crewPhone: acct.crewPhone,
        licenseNo: acct.licenseNo || '',
        shiftSlot: acct.shiftSlot || 'Morning (6 AM â€“ 2 PM)',
        profilePhoto: acct.profilePhoto || '',
        busImage: acct.busImage || (bus && bus.busImage) || '',
        busNumber: acct.busNumber,
        routeNo: acct.routeNo,
        from: acct.from,
        to: acct.to
      };
      return sendJSON(res, 200, { ok: true, profile, bus: bus || null });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/driver/change-passkey' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const username = normalizeUsername(body.username);
      const currentPasskey = String(body.currentPasskey || '').trim();
      const newPasskey = String(body.newPasskey || '').trim();
      if (!username || !crewAccounts[username]) {
        return sendJSON(res, 404, { ok: false, error: 'Crew account not found.' });
      }
      if (crewAccounts[username].passHash !== hashPasskey(currentPasskey)) {
        return sendJSON(res, 401, { ok: false, error: 'Current passkey is incorrect.' });
      }
      if (newPasskey.length < 4) {
        return sendJSON(res, 400, { ok: false, error: 'New passkey must be at least 4 characters.' });
      }
      crewAccounts[username].passHash = hashPasskey(newPasskey);
      crewAccounts[username].updatedAt = Date.now();
      saveCrewAccounts();
      return sendJSON(res, 200, { ok: true });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/driver/update' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      // Optional dryRun mode (used by Judge Demo Lab to verify outlier/prank guard without mutating live fleet state)
      if (body && body.dryRun === true) {
        const busId = body.id;
        const normNo = normalizeBusNo(body.busNumber);
        const bus = state.buses.find((b) => (busId && b.id === busId) || (normNo && normalizeBusNo(b.busNumber) === normNo)) || state.buses[0];
        if (!bus) return sendJSON(res, 404, { ok: false, error: 'Bus not found' });
        const rawDelay = typeof body.observedDelayMin === 'number' ? body.observedDelayMin : Number(body.delayMins);
        const aiObservation = aiPredictor.recordTripObservation({
          routeId: bus.id,
          routeNo: bus.routeNo,
          stopIndex: typeof body.stopIndex === 'number' ? body.stopIndex : bus.stopIndex,
          delayMin: rawDelay,
          isRainy: Boolean(body.isRainy),
          source: body.source === 'passenger_crowd' ? 'passenger_crowd' : 'driver_gps',
          geofenceVerified: Boolean(body.geofenceVerified),
          timestampMs: Date.now()
        });
        const aiStats = aiPredictor.getHealthMetrics();
        return sendJSON(res, 200, { ok: true, dryRun: true, busId: bus.id, aiObservation, aiStats });
      }
      const bus = applyBusUpdate(body, 'driver_gps');
      if (!bus) return sendJSON(res, 404, { ok: false, error: 'Bus not found' });
      const aiObservation = bus._lastAiObservation || { saved: false };
      delete bus._lastAiObservation;
      saveState();
      broadcast('buses_updated', { fleetVersion: FLEET_VERSION, updatedAt: state.updatedAt, buses: state.buses });
      return sendJSON(res, 200, { ok: true, bus, aiObservation, updatedAt: state.updatedAt });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/driver/sync-batch' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const items = Array.isArray(body.updates) ? body.updates : [];
      let applied = 0;
      for (const item of items) {
        const b = applyBusUpdate(item, 'driver_gps');
        if (b) { delete b._lastAiObservation; applied++; }
      }
      saveState();
      broadcast('buses_updated', { fleetVersion: FLEET_VERSION, updatedAt: state.updatedAt, buses: state.buses });
      return sendJSON(res, 200, { ok: true, applied, updatedAt: state.updatedAt, buses: state.buses });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/student/beacon' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const bus = applyBusUpdate(body, 'passenger_crowd');
      if (!bus) return sendJSON(res, 404, { ok: false, error: 'Bus not found' });
      const aiObservation = bus._lastAiObservation || { saved: false };
      delete bus._lastAiObservation;
      saveState();
      broadcast('buses_updated', { fleetVersion: FLEET_VERSION, updatedAt: state.updatedAt, buses: state.buses });
      return sendJSON(res, 200, { ok: true, bus, aiObservation, updatedAt: state.updatedAt });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/student/beacon-batch' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const items = Array.isArray(body.updates) ? body.updates : [];
      let applied = 0;
      for (const item of items) {
        const b = applyBusUpdate(item, 'passenger_crowd');
        if (b) { delete b._lastAiObservation; applied++; }
      }
      saveState();
      broadcast('buses_updated', { fleetVersion: FLEET_VERSION, updatedAt: state.updatedAt, buses: state.buses });
      return sendJSON(res, 200, { ok: true, applied, updatedAt: state.updatedAt, buses: state.buses });
    } catch (err) {
      return sendJSON(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/reset' && req.method === 'POST') {
    state = { fleetVersion: FLEET_VERSION, updatedAt: Date.now(), buses: buildInitialBuses(Date.now()) };
    saveState();
    broadcast('buses_updated', { fleetVersion: FLEET_VERSION, updatedAt: state.updatedAt, buses: state.buses });
    return sendJSON(res, 200, { ok: true, buses: state.buses });
  }

  let filePath = pathname;
  if (filePath === '/') filePath = '/index.html';
  else if (filePath === '/student') filePath = '/student.html';
  else if (filePath === '/driver') filePath = '/driver.html';
  else if (filePath === '/map' || filePath === '/map.html') filePath = '/student.html';
  else if (filePath === '/copilot') filePath = '/copilot.html';
  else if (filePath === '/qr') filePath = '/qr.html';

  const safePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }

  const ext = path.extname(fullPath);
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN'
  };
  if (path.basename(fullPath) === 'sw.js') {
    headers['Service-Worker-Allowed'] = '/';
  }
  res.writeHead(200, headers);
  fs.createReadStream(fullPath).pipe(res);
});

function getNetworkInterfaces() {
  const nets = os.networkInterfaces();
  const list = [];
  const virtualRe = /vethernet|wsl|hyper-v|virtualbox|vmware|docker|vbox|tailscale|zerotier|hamachi|loopback|utun/i;
  const wifiRe = /wi-?fi|wlan|wireless|hotspot|local area connection\* /i;

  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      const fam = typeof net.family === 'string' ? net.family : String(net.family);
      if ((fam === 'IPv4' || fam === '4') && !net.internal && net.address && !net.address.startsWith('169.254.')) {
        const isVirtual = virtualRe.test(name);
        const isWifi = wifiRe.test(name);
        const is192 = net.address.startsWith('192.168.');
        let rank = 50;
        if (!isVirtual) rank += 40;
        if (isWifi) rank += 25;
        if (is192) rank += 15;
        list.push({ name, address: net.address, isVirtual, rank });
      }
    }
  }
  list.sort((a, b) => b.rank - a.rank);
  const seen = new Set();
  return list.filter((x) => {
    if (seen.has(x.address)) return false;
    seen.add(x.address);
    return true;
  }).map(({ name, address, isVirtual }) => ({ name, address, isVirtual }));
}

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`\n[ERROR] Port ${PORT} is already in use. Close the previous server window or run: PORT=3001 node server.js\n`);
    process.exit(1);
  }
  console.error('[SERVER ERROR]', err && err.message ? err.message : err);
});

server.listen(PORT, '0.0.0.0', () => {
  const ifaces = getNetworkInterfaces();
  const primary = ifaces[0];
  console.log('\n====================================================');
  console.log('  NAMMA BUS â€” MANGALURU REAL-TIME TRANSPORT SERVER');
  console.log('====================================================');
  console.log(`  Live QR Codes    : http://localhost:${PORT}/qr`);
  console.log(`  Home Hub (index) : http://localhost:${PORT}/`);
  console.log(`  Student App      : http://localhost:${PORT}/student`);
  console.log(`  Driver Portal    : http://localhost:${PORT}/driver`);
  if (ifaces.length > 0) {
    console.log('----------------------------------------------------');
    console.log('  Open on Phones (Same Wi-Fi / Mobile Hotspot):');
    for (const iface of ifaces) {
      console.log(`  [${iface.name}]`);
      console.log(`    Student Phone  : http://${iface.address}:${PORT}/student`);
      console.log(`    Driver Phone   : http://${iface.address}:${PORT}/driver`);
    }
    if (primary) {
      const stuUrl = `http://${primary.address}:${PORT}/student`;
      const drvUrl = `http://${primary.address}:${PORT}/driver`;
      try {
        console.log('----------------------------------------------------');
        console.log(`  SCAN STUDENT APP QR (${stuUrl}):`);
        console.log(NammaQR.renderTerminal(stuUrl));
        console.log(`  SCAN DRIVER PORTAL QR (${drvUrl}):`);
        console.log(NammaQR.renderTerminal(drvUrl));
      } catch (_) {}
    }
  }
  console.log('====================================================\n');
});

function shutdown() {
  clearInterval(heartbeatTimer);
  clearInterval(liveClockTimer);
  saveState();
  for (const res of sseClients) {
    try { res.end(); } catch (_) {}
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);


// === Namma Bus v7.4.2 Announcement Relay ===
const nbBusAnnouncements = new Map();
app.post('/api/announce', (req, res) => {
  const { id, busId, busNumber, currentStop, nextStop, lang } = req.body || {};
  const key = String(busId || busNumber || '').trim().toLowerCase();
  if (!key) return res.status(400).json({ ok: false, error: 'busId required' });
  const record = {
    id: id || String(Date.now()),
    busId: key,
    busNumber: busNumber || key,
    currentStop: currentStop || 'Current stop',
    nextStop: nextStop || 'Next stop',
    lang: lang === 'kn-IN' ? 'kn-IN' : 'en-IN',
    updatedAt: Date.now()
  };
  nbBusAnnouncements.set(key, record);
  res.json({ ok: true, announcement: record });
});
app.get('/api/announcements/:busId', (req, res) => {
  const key = String(req.params.busId || '').trim().toLowerCase();
  res.json({ ok: true, announcement: nbBusAnnouncements.get(key) || null });
});
