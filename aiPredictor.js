'use strict';

const fs = require('fs');
const path = require('path');
const firebaseStore = require(path.join(__dirname, 'firebaseStore.js'));

const HISTORY_FILE = path.join(__dirname, 'trip_history.json');
const K_NEIGHBORS = 5;
const MIN_HIST_VAR = 2.25; // Floor variance (sigma >= 1.5 min)
const MIN_VALID_DELAY = -10;
const MAX_VALID_DELAY = 45;
const MAX_HISTORY_RECORDS = 2000;


// Real-world Mangaluru corridor bottleneck weights (extra congestion sensitivity during peak/rain)
const BOTTLENECK_WEIGHTS = {
  'pumpwell': 1.45,
  'nanthoor': 1.40,
  'kuloor': 1.38,
  'gurupura': 1.32,
  'kottara chowki': 1.30,
  'kottara cross': 1.25,
  'thokkottu': 1.30,
  'vamanjoor': 1.22,
  'kaikamba': 1.26,
  'jyothi circle': 1.24,
  'state bank': 1.20,
  'bunts hostel': 1.18,
  'kpt': 1.22,
  'bc road': 1.38,
  'kalladka': 1.35,
  'farangipete': 1.24,
  'moodbidri': 1.26,
  'puttur': 1.22,
  'karkala': 1.20
};

function getStopBottleneckWeight(stopName) {
  const key = String(stopName || '').trim().toLowerCase();
  return BOTTLENECK_WEIGHTS[key] || 1.0;
}

let historyCache = null;
let rejectedOutliers = 0;
let rejectedUnverified = 0;

function loadTripHistory() {
  if (Array.isArray(historyCache)) return historyCache;
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        historyCache = parsed;
        return historyCache;
      }
    }
  } catch (err) {
    console.warn('[AI Predictor] Could not read trip_history.json:', err.message);
  }
  historyCache = [];
  return historyCache;
}

function saveTripHistory(records) {
  try {
    const tmpFile = HISTORY_FILE + '.tmp';
    fs.writeFileSync(tmpFile, JSON.stringify(records, null, 2), 'utf8');
    fs.renameSync(tmpFile, HISTORY_FILE);
    return true;
  } catch (err) {
    try {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify(records, null, 2), 'utf8');
      return true;
    } catch (err2) {
      console.warn('[AI Predictor] Could not write trip_history.json:', err2.message);
      return false;
    }
  }
}

// Accurate Abramowitz & Stegun 7.1.26 erf approximation (max error < 1.5e-7)
function erf(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly = (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
  return sign * (1 - poly * Math.exp(-ax * ax));
}

function normalCDF(z) {
  if (!Number.isFinite(z)) return z > 0 ? 1 : 0;
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

function circularHourDist(h1, h2) {
  const a = ((Number(h1) || 0) % 24 + 24) % 24;
  const b = ((Number(h2) || 0) % 24 + 24) % 24;
  const diff = Math.abs(a - b);
  return Math.min(diff, 24 - diff);
}

/**
 * Weighted k-Nearest Neighbors (k = 5) historical delay & variance estimator.
 * Matches: routeId, stopIndex, circular hour of day, isWeekend, isRainy.
 */
function estimateHistoricalDelay(query) {
  const records = loadTripHistory();
  if (!records.length) {
    return { histMean: 2.0, histVar: MIN_HIST_VAR, neighborsUsed: 0 };
  }

  const qRouteId = String(query.routeId || '').toLowerCase();
  const qRouteNo = String(query.routeNo || '').toLowerCase();
  const qStopIdx = Number(query.stopIndex) || 0;
  const qHour = ((Number(query.hour) || 0) % 24 + 24) % 24;
  const qWeekend = Boolean(query.isWeekend);
  const qRainy = Boolean(query.isRainy);

  const scored = [];
  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    if (!rec || typeof rec.delayMin !== 'number' || !Number.isFinite(rec.delayMin)) continue;

    const rId = String(rec.routeId || '').toLowerCase();
    const rNo = String(rec.routeNo || '').toLowerCase();

    let routeDist = 2.6;
    if (qRouteId && rId === qRouteId) routeDist = 0;
    else if (qRouteNo && rNo && rNo === qRouteNo) routeDist = 1.1;

    const stopDist = Math.min(2.4, Math.abs((Number(rec.stopIndex) || 0) - qStopIdx) * 0.35);
    const hourDist = circularHourDist(rec.hour, qHour) * 0.45;
    const weekendDist = Boolean(rec.isWeekend) === qWeekend ? 0 : 1.5;
    const rainyDist = Boolean(rec.isRainy) === qRainy ? 0 : 3.4;

    const dist = Math.sqrt(
      routeDist * routeDist +
      stopDist * stopDist +
      hourDist * hourDist +
      weekendDist * weekendDist +
      rainyDist * rainyDist
    );

    const weight = 1 / (dist * dist + 0.12);
    scored.push({ delayMin: rec.delayMin, dist, weight });
  }

  if (!scored.length) {
    return { histMean: 2.0, histVar: MIN_HIST_VAR, neighborsUsed: 0 };
  }

  scored.sort((a, b) => a.dist - b.dist);
  const topK = scored.slice(0, Math.min(K_NEIGHBORS, scored.length));

  let wSum = 0;
  let meanNum = 0;
  for (let i = 0; i < topK.length; i++) {
    wSum += topK[i].weight;
    meanNum += topK[i].weight * topK[i].delayMin;
  }
  const histMean = wSum > 0 ? meanNum / wSum : 2.0;

  let varNum = 0;
  for (let i = 0; i < topK.length; i++) {
    const diff = topK[i].delayMin - histMean;
    varNum += topK[i].weight * diff * diff;
  }
  const rawVar = wSum > 0 ? varNum / wSum : MIN_HIST_VAR;
  const histVar = Math.max(MIN_HIST_VAR, rawVar);

  return {
    histMean: Number(histMean.toFixed(2)),
    histVar: Number(histVar.toFixed(2)),
    neighborsUsed: topK.length
  };
}

/**
 * Predict ETA probability distribution for a single stop.
 */
function predictStopETA(params) {
  const nowMs = Number(params.nowMs || Date.now());
  const baseScheduledTimeMs = Number(params.baseScheduledTimeMs || nowMs);
  const liveDelayMin = Number(params.liveDelayMin || 0);
  const minsSincePing = Math.max(0, Number(params.minsSincePing || 0));
  const isOffline = Boolean(params.isOffline);
  const isPassed = Boolean(params.isPassed);

  const hist = estimateHistoricalDelay({
    routeId: params.routeId,
    routeNo: params.routeNo,
    stopIndex: params.stopIndex,
    hour: params.hour,
    isWeekend: params.isWeekend,
    isRainy: params.isRainy
  });

  // Exponential time-decay blending between live signal and historical AI baseline
  const alpha = 0.75 * Math.exp(-minsSincePing / 20);
  const predictedDelayMin = alpha * liveDelayMin + (1 - alpha) * hist.histMean;

  // Growing uncertainty as live signal ages
  const sigma = Math.sqrt(hist.histVar + Math.pow(0.15 * minsSincePing, 2));

  // Gaussian Normal CDF probabilities
  // confidencePercent: P(|X - predictedDelay| <= 3 min)
  const confProb = Math.max(0, Math.min(1, 2 * normalCDF(3 / sigma) - 1));
  const confidencePercent = Math.round(confProb * 100);

  // lateRiskPercent: P(X > 10 min) = 1 - Phi((10 - predictedDelay) / sigma)
  const lateProb = Math.max(0, Math.min(1, 1 - normalCDF((10 - predictedDelayMin) / sigma)));
  const lateRiskPercent = Math.round(lateProb * 100);

  let predictedTimeMs = Math.round(baseScheduledTimeMs + predictedDelayMin * 60000);
  if (!isPassed && predictedTimeMs < nowMs + 30000) {
    predictedTimeMs = nowMs + 30000;
  }

  // Arrival uncertainty window (±1 sigma, min ±1 min)
  const halfWindowMs = Math.max(60000, Math.round(sigma * 60000));
  const windowStartMs = isPassed
    ? predictedTimeMs - halfWindowMs
    : Math.max(nowMs, predictedTimeMs - halfWindowMs);
  const windowEndMs = predictedTimeMs + halfWindowMs;

  let confidenceLabel = 'Medium';
  if (isOffline || minsSincePing >= 15) {
    confidenceLabel = 'Estimated (Offline AI)';
  } else if (confidencePercent >= 70) {
    confidenceLabel = 'High';
  }

  let statusLabel = 'Likely On Time';
  if (lateRiskPercent >= 35 || predictedDelayMin >= 10) {
    statusLabel = 'High Delay Risk';
  } else if (lateRiskPercent >= 15 || predictedDelayMin >= 4) {
    statusLabel = 'Slight Delay';
  }

  return {
    predictedDelayMin: Number(predictedDelayMin.toFixed(1)),
    predictedTimeMs,
    windowStartMs,
    windowEndMs,
    confidencePercent,
    lateRiskPercent,
    confidenceLabel,
    statusLabel,
    histMeanMin: hist.histMean,
    sigmaMin: Number(sigma.toFixed(2)),
    alpha: Number(alpha.toFixed(3)),
    minsSincePing: Number(minsSincePing.toFixed(1)),
    neighborsUsed: hist.neighborsUsed
  };
}

/**
 * Predict AI ETA objects for all stops on a route/bus.
 */
function predictRouteETAs(bus, pos, options) {
  const opts = options || {};
  const nowMs = Number(opts.nowMs || Date.now());
  // Compute Mangaluru IST (UTC+5:30) cleanly even if hosted on a UTC cloud server like Render
  const istDate = new Date(nowMs + 330 * 60000);
  const hour = typeof opts.hour === 'number' && Number.isFinite(opts.hour)
    ? ((Math.floor(opts.hour) % 24) + 24) % 24
    : istDate.getUTCHours();
  const minute = typeof opts.hour === 'number' && Number.isFinite(opts.hour)
    ? 0
    : istDate.getUTCMinutes();
  const isWeekend = typeof opts.isWeekend === 'boolean'
    ? opts.isWeekend
    : (istDate.getUTCDay() === 0 || istDate.getUTCDay() === 6);
  const isRainy = typeof opts.isRainy === 'boolean'
    ? opts.isRainy
    : /rain|monsoon/i.test(String(bus.delayReason || '') + ' ' + String(bus.delayNote || ''));

  const lastPingMs = Number(bus.lastPingAt || bus.lastUpdated || nowMs);
  const minsSincePing = typeof opts.minsSincePing === 'number' && Number.isFinite(opts.minsSincePing)
    ? Math.max(0, opts.minsSincePing)
    : Math.max(0, (nowMs - lastPingMs) / 60000);
  const isOffline = Boolean(opts.isOffline) || minsSincePing >= 15;

  const stops = Array.isArray(bus.stops) ? bus.stops : [];
  const safeIdx = Math.max(0, Math.min(stops.length - 1, Math.floor((pos && pos.stopIndex) || 0)));
  const safeProg = safeIdx >= stops.length - 1 ? 0 : Math.max(0, Math.min(0.9999, Number((pos && pos.segmentProgress) || 0)));

  const curBase = stops.length ? (stops[safeIdx].offsetMin || 0) : 0;
  const nextBase = safeIdx < stops.length - 1 ? (stops[safeIdx + 1].offsetMin || curBase) : curBase;
  const curOff = curBase + (nextBase - curBase) * safeProg;

  const liveDelayMin = (typeof opts.liveDelayMin === 'number' && Number.isFinite(opts.liveDelayMin))
    ? Math.max(0, opts.liveDelayMin)
    : Math.max(0, Number(bus.delayMins || 0));

  const predictedStops = stops.map((st, idx) => {
    const isPassed = Boolean(bus.tripActive) && (idx < safeIdx || (idx === safeIdx && safeProg > 0.12));
    let baseScheduledTimeMs;
    if (!bus.tripActive && bus.status === 'scheduled') {
      baseScheduledTimeMs = nowMs + Math.max(1, Number(st.offsetMin || 0)) * 60000;
    } else {
      const rawDiffMins = (st.offsetMin || 0) - curOff;
      baseScheduledTimeMs = nowMs + rawDiffMins * 60000;
    }

    const ai = predictStopETA({
      routeId: bus.id,
      routeNo: bus.routeNo,
      stopIndex: idx,
      hour,
      isWeekend,
      isRainy,
      liveDelayMin,
      minsSincePing,
      isOffline,
      isPassed,
      nowMs,
      baseScheduledTimeMs
    });

    return {
      stopIndex: idx,
      name: st.name,
      km: st.km,
      schedTime: st.schedTime,
      isPassed,
      ai
    };
  });

  const insights = buildRouteAiInsights(bus, safeIdx, hour, minute, isWeekend, isRainy, liveDelayMin, minsSincePing, predictedStops);

  return {
    routeId: bus.id,
    routeNo: bus.routeNo,
    busNumber: bus.busNumber,
    name: bus.name,
    from: bus.from,
    to: bus.to,
    tripActive: Boolean(bus.tripActive),
    status: bus.status,
    notRunningToday: Boolean(bus.notRunningToday || bus.status === 'not_running'),
    isStationary: Boolean(bus.isStationary),
    currentStopIndex: safeIdx,
    segmentProgress: safeProg,
    liveDelayMin,
    context: {
      hour,
      minute,
      isWeekend,
      isRainy,
      minsSincePing: Number(minsSincePing.toFixed(1)),
      historySize: loadTripHistory().length
    },
    generatedAt: nowMs,
    reliabilityScore: insights.reliabilityScore,
    trendLabel: insights.trendLabel,
    driftDelta: insights.driftDelta,
    bestTravelSlot: insights.bestTravelSlot,
    nextBottleneck: insights.nextBottleneck,
    bottleneckAlertEn: insights.bottleneckAlertEn,
    bottleneckAlertKn: insights.bottleneckAlertKn,
    driverAdvisory: insights.driverAdvisory,
    hourlyProfile: insights.hourlyProfile,
    insightEn: insights.insightEn,
    insightKn: insights.insightKn,
    stops: predictedStops
  };
}

/**
 * Self-learning log writer with Outlier Guard & Source Trust Guard.
 * - Rejects delays < -10 min or > +45 min.
 * - Only saves official Driver check-ins ('driver_gps') OR geofence-verified Co-Pilot updates ('passenger_crowd' + geofenceVerified === true).
 */

/**
 * Compute 9-slot commuter Hourly Delay Risk Profile (7 AM to 8 PM) for visual AI heatmap
 * plus overall Route Reliability Index (0-100) and plain-language bilingual insight.
 */
function buildRouteAiInsights(bus, currentStopIdx, hour, minute, isWeekend, isRainy, liveDelayMin, minsSincePing, predictedStops) {
  const sampleHours = [7, 8, 9, 11, 13, 15, 17, 18, 20];
  const hourlyProfile = sampleHours.map((h) => {
    const est = estimateHistoricalDelay({
      routeId: bus.id,
      routeNo: bus.routeNo,
      stopIndex: currentStopIdx,
      hour: h,
      isWeekend,
      isRainy
    });
    const d = Number(Math.max(0, est.histMean).toFixed(1));
    const level = d >= 10 ? 'high' : (d >= 4.5 ? 'med' : 'low');
    const lbl = h === 12 ? '12P' : (h > 12 ? `${h - 12}P` : `${h}A`);
    return { hour: h, label: lbl, avgDelayMin: d, level };
  });

  let bestSlot = hourlyProfile[0];
  for (const s of hourlyProfile) {
    if (s.avgDelayMin < bestSlot.avgDelayMin) bestSlot = s;
  }
  const bestTravelSlot = bestSlot
    ? { label: bestSlot.label, hour: bestSlot.hour, avgDelayMin: bestSlot.avgDelayMin }
    : { label: '11A', hour: 11, avgDelayMin: 1.5 };

  const records = loadTripHistory();
  const routeRecs = records.filter((r) =>
    String(r.routeId || '').toLowerCase() === String(bus.id || '').toLowerCase() ||
    String(r.routeNo || '').toLowerCase() === String(bus.routeNo || '').toLowerCase()
  );
  let reliabilityScore = 86;
  if (routeRecs.length >= 2) {
    const onTimeCount = routeRecs.filter((r) => Number(r.delayMin) <= 6).length;
    const avgAbs = routeRecs.reduce((acc, r) => acc + Math.max(0, Number(r.delayMin) || 0), 0) / routeRecs.length;
    reliabilityScore = Math.max(42, Math.min(98, Math.round((onTimeCount / routeRecs.length) * 55 + Math.max(0, 45 - avgAbs * 1.9))));
  } else {
    reliabilityScore = Math.max(55, Math.min(94, Math.round(90 - liveDelayMin * 1.1)));
  }

  const baseEst = estimateHistoricalDelay({
    routeId: bus.id,
    routeNo: bus.routeNo,
    stopIndex: currentStopIdx,
    hour,
    isWeekend,
    isRainy
  });
  const driftDelta = Number((liveDelayMin - baseEst.histMean).toFixed(1));
  let trendLabel = 'Steady';
  if (bus.delayReason === 'Bus Breakdown' || driftDelta >= 4.5) trendLabel = 'Worsening';
  else if (driftDelta <= -2.5 && liveDelayMin <= 3) trendLabel = 'Recovering';

  const stops = Array.isArray(bus.stops) ? bus.stops : [];
  let nextBottleneck = null;
  const totalMins = (hour * 60) + (Number(minute) || 0);
  const isMorningCollegePeak = !isWeekend && totalMins >= 450 && totalMins <= 585;   // 7:30 AM – 9:45 AM
  const isAfternoonCollege = !isWeekend && totalMins >= 930 && totalMins <= 1005;    // 3:30 PM – 4:45 PM
  const isEveningCommute = totalMins >= 1020 && totalMins <= 1170;                   // 5:00 PM – 7:30 PM (NOT college peak)
  const isEarlyMorning = totalMins < 420;                                            // Before 7:00 AM (e.g. 5:50 AM)
  const isPeak = isMorningCollegePeak || isAfternoonCollege || isEveningCommute;
  for (let i = Math.max(0, currentStopIdx + 1); i < stops.length; i++) {
    const w = getStopBottleneckWeight(stops[i].name);
    if (w >= 1.22) {
      const extraMin = Math.round((w - 1) * (isRainy ? 22 : (isPeak ? 16 : 8)));
      const stopPred = Array.isArray(predictedStops) && predictedStops[i] && predictedStops[i].ai ? predictedStops[i].ai.predictedDelayMin : liveDelayMin;
      nextBottleneck = {
        stopIndex: i,
        name: stops[i].name,
        stopsAhead: i - currentStopIdx,
        weight: w,
        predictedDelayMin: Math.max(extraMin, Math.round(stopPred))
      };
      break;
    }
  }

  const bottleneckAlertEn = nextBottleneck && (isPeak || isRainy || liveDelayMin >= 5)
    ? `Bottleneck ahead: ${nextBottleneck.name} (${nextBottleneck.stopsAhead} stop${nextBottleneck.stopsAhead === 1 ? '' : 's'} away, ~+${nextBottleneck.predictedDelayMin}m risk)`
    : '';
  const bottleneckAlertKn = nextBottleneck && (isPeak || isRainy || liveDelayMin >= 5)
    ? `ಮುಂದೆ ಸಂಚಾರ ದಟ್ಟಣೆ: ${nextBottleneck.name} (${nextBottleneck.stopsAhead} ನಿಲ್ದಾಣ ದೂರ, ~+${nextBottleneck.predictedDelayMin} ನಿ. ವಿಳಂಬ)`
    : '';

  const suggestedDelayBroadcastMin = nextBottleneck && nextBottleneck.predictedDelayMin >= 10
    ? (nextBottleneck.predictedDelayMin >= 25 ? 30 : 15)
    : 0;
  let driverActionEn = `Corridor smooth (${reliabilityScore}% reliable). Maintain steady schedule pacing.`;
  let driverActionKn = `ಮಾರ್ಗ ಸುಗಮವಾಗಿದೆ (${reliabilityScore}% ವಿಶ್ವಾಸಾರ್ಹ). ಸರಿಯಾದ ವೇಗದಲ್ಲಿ ಚಲಿಸಿ.`;
  if (bus.delayReason === 'Bus Breakdown') {
    driverActionEn = 'Breakdown active — keep students updated or clear status once spare bus starts.';
    driverActionKn = 'ಬಸ್ ಕೆಟ್ಟುಹೋಗಿದೆ — ಬದಲಿ ಬಸ್ ಹೊರಟ ತಕ್ಷಣ ಸ್ಥಿತಿ ನವೀಕರಿಸಿ.';
  } else if (nextBottleneck && (isPeak || isRainy || nextBottleneck.predictedDelayMin >= 8)) {
    driverActionEn = `Congestion predicted at ${nextBottleneck.name} (+${nextBottleneck.predictedDelayMin}m). Tap below to alert waiting students early.`;
    driverActionKn = `${nextBottleneck.name} ಬಳಿ ಸಂಚಾರ ದಟ್ಟಣೆ (+${nextBottleneck.predictedDelayMin} ನಿ.). ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಮುಂಚಿತವಾಗಿ ತಿಳಿಸಿ.`;
  } else if (liveDelayMin >= 10) {
    driverActionEn = `Running +${liveDelayMin}m behind schedule — AI has auto-widened student ETA windows.`;
    driverActionKn = `+${liveDelayMin} ನಿಮಿಷ ವಿಳಂಬವಾಗಿದೆ — AI ವಿದ್ಯಾರ್ಥಿಗಳ ಸಮಯವನ್ನು ಹೊಂದಿಸಿದೆ.`;
  }

  let insightEn = '';
  let insightKn = '';
  if (bus.notRunningToday || bus.status === 'not_running') {
    insightEn = `Bus ${bus.routeNo} is not running / not scheduled today (${bus.notRunningReason || 'Service Suspended'}).`;
    insightKn = `ಬಸ್ ${bus.routeNo} ಇಂದು ಸಂಚರಿಸುತ್ತಿಲ್ಲ / ನಿಗದಿಯಾಗಿಲ್ಲ.`;
  } else if (bus.isStationary || (bus.delayReason === 'Delayed Start' && currentStopIdx === 0)) {
    insightEn = `Bus ${bus.routeNo} is currently stationary / not moving at ${stops[currentStopIdx] ? stops[currentStopIdx].name : bus.from}.`;
    insightKn = `ಬಸ್ ${bus.routeNo} ಪ್ರಸ್ತುತ ನಿಂತಿದೆ — ಇನ್ನೂ ಚಲಿಸುತ್ತಿಲ್ಲ.`;
  } else if (minsSincePing >= 15) {
    insightEn = `Signal silent for ${Math.round(minsSincePing)}m — AI switched to historical kNN dead-reckoning.`;
    insightKn = `${Math.round(minsSincePing)} ನಿಮಿಷ ಸಿಗ್ನಲ್ ಇಲ್ಲ — AI ಹಿಂದಿನ ಡೇಟಾದಿಂದ ಸಮಯ ಅಂದಾಜಿಸುತ್ತಿದೆ.`;
  } else if (bus.delayReason === 'Bus Breakdown') {
    insightEn = `Breakdown reported on Route ${bus.routeNo} — AI recommends switching to the next available bus.`;
    insightKn = `ಬಸ್ ಕೆಟ್ಟುಹೋಗಿದೆ — ಮುಂದಿನ ಲಭ್ಯವಿರುವ ಬಸ್ ಆಯ್ಕೆಮಾಡಲು AI ಸಲಹೆ ನೀಡುತ್ತದೆ.`;
  } else if (isRainy && isPeak) {
    insightEn = `Monsoon + rush-hour pattern detected — expect +12–18m congestion along this corridor.`;
    insightKn = `ಮಳೆ ಮತ್ತು ಪೀಕ್ ಅವಧಿ — ಈ ಮಾರ್ಗದಲ್ಲಿ +12–18 ನಿಮಿಷ ವಿಳಂಬ ಸಾಧ್ಯತೆ.`;
  } else if (liveDelayMin >= 10) {
    insightEn = `Live delay (+${liveDelayMin}m) blended with kNN history — arrival window widened automatically.`;
    insightKn = `ಲೈವ್ ವಿಳಂಬ (+${liveDelayMin} ನಿ.) ಗಮನಿಸಿ AI ಆಗಮನ ಸಮಯವನ್ನು ಹೊಂದಿಸಿದೆ.`;
  } else if (isMorningCollegePeak) {
    insightEn = `Morning college & office peak (7:30–9:45 AM) — minor junction slowdown expected; Reliability ${reliabilityScore}%.`;
    insightKn = `ಬೆಳಗಿನ ಕಾಲೇಜು ಮತ್ತು ಕಚೇರಿ ಪೀಕ್ ಸಮಯ — ಜಂಕ್ಷನ್‌ಗಳಲ್ಲಿ ಸ್ವಲ್ಪ ನಿಧಾನವಾಗಬಹುದು; ವಿಶ್ವಾಸಾರ್ಹತೆ ${reliabilityScore}%.`;
  } else if (isAfternoonCollege) {
    insightEn = `Afternoon college dispersal window (3:30–4:45 PM) — moderate stop crowds expected; Reliability ${reliabilityScore}%.`;
    insightKn = `ಮಧ್ಯಾಹ್ನದ ಕಾಲೇಜು ಬಿಡುವ ಸಮಯ — ನಿಲ್ದಾಣಗಳಲ್ಲಿ ಸ್ವಲ್ಪ ದಟ್ಟಣೆ ಇರಬಹುದು; ವಿಶ್ವಾಸಾರ್ಹತೆ ${reliabilityScore}%.`;
  } else if (isEveningCommute) {
    insightEn = `Evening commute traffic (off college hours) — steady city flow; Reliability ${reliabilityScore}%.`;
    insightKn = `ಸಂಜೆಯ ಸಾಮಾನ್ಯ ಸಂಚಾರ ಸಮಯ — ನಗರದ ಮಾರ್ಗದಲ್ಲಿ ಸುಗಮ ಚಲನೆ; ವಿಶ್ವಾಸಾರ್ಹತೆ ${reliabilityScore}%.`;
  } else if (isEarlyMorning) {
    insightEn = `Early morning off-peak — clear road flow on Route ${bus.routeNo} (${reliabilityScore}% reliable).`;
    insightKn = `ಬೆಳಗಿನ ಜಾವದ ಸುಗಮ ಸಂಚಾರ — ಬಸ್ ${bus.routeNo} ಸರಿಯಾದ ಸಮಯಕ್ಕೆ ಬರುತ್ತಿದೆ (${reliabilityScore}% ವಿಶ್ವಾಸಾರ್ಹ).`;
  } else {
    insightEn = `Off-peak clear corridor right now — Route ${bus.routeNo} is running smoothly (${reliabilityScore}% reliable).`;
    insightKn = `ಮಾರ್ಗ ಸುಗಮವಾಗಿದೆ — ಬಸ್ ${bus.routeNo} ಸರಿಯಾದ ಸಮಯಕ್ಕೆ ಬರುತ್ತಿದೆ (${reliabilityScore}% ವಿಶ್ವಾಸಾರ್ಹ).`;
  }

  return {
    hourlyProfile,
    reliabilityScore,
    trendLabel,
    driftDelta,
    bestTravelSlot,
    nextBottleneck,
    bottleneckAlertEn,
    bottleneckAlertKn,
    driverAdvisory: {
      corridorStatus: (bus.delayReason === 'Bus Breakdown' || liveDelayMin >= 15 || (isRainy && isPeak)) ? 'Congested' : ((liveDelayMin >= 5 || isPeak) ? 'Moderate' : 'Smooth'),
      nextBottleneck,
      suggestedDelayBroadcastMin,
      actionEn: driverActionEn,
      actionKn: driverActionKn
    },
    insightEn,
    insightKn
  };
}

function recordTripObservation(obs) {
  if (!obs || typeof obs !== 'object') {
    return { saved: false, reason: 'invalid_payload' };
  }

  const source = String(obs.source || '');
  const isOfficialDriver = source === 'driver_gps';
  const isVerifiedCoPilot = source === 'passenger_crowd' && obs.geofenceVerified === true;

  if (!isOfficialDriver && !isVerifiedCoPilot) {
    rejectedUnverified += 1;
    return { saved: false, reason: 'unverified_source', rejectedUnverified, rejectedOutliers };
  }

  const delayMin = Number(obs.delayMin);
  if (!Number.isFinite(delayMin) || delayMin < MIN_VALID_DELAY || delayMin > MAX_VALID_DELAY) {
    rejectedOutliers += 1;
    return { saved: false, reason: 'outlier_rejected', rejectedOutliers, rejectedUnverified };
  }

  const routeId = String(obs.routeId || '').trim();
  const stopIndex = Math.floor(Number(obs.stopIndex));
  if (!routeId || !Number.isFinite(stopIndex) || stopIndex < 0) {
    return { saved: false, reason: 'missing_route_or_stop' };
  }

  const tsMs = Number(obs.timestampMs || Date.now());
  const d = new Date(tsMs);
  // Compute IST (UTC+5:30) consistently even on UTC cloud hosts like Render
  const istD = new Date(tsMs + 330 * 60000);
  const hour = typeof obs.hour === 'number' && Number.isFinite(obs.hour)
    ? ((Math.floor(obs.hour) % 24) + 24) % 24
    : istD.getUTCHours();
  const isWeekend = typeof obs.isWeekend === 'boolean'
    ? obs.isWeekend
    : (istD.getUTCDay() === 0 || istD.getUTCDay() === 6);
  const isRainy = Boolean(obs.isRainy);

  const entry = {
    routeId,
    routeNo: String(obs.routeNo || '').trim(),
    stopIndex,
    hour,
    isWeekend,
    isRainy,
    delayMin: Number(delayMin.toFixed(1)),
    source,
    timestamp: d.toISOString()
  };

  const records = loadTripHistory();
  records.push(entry);
  if (records.length > MAX_HISTORY_RECORDS) {
    records.splice(0, records.length - MAX_HISTORY_RECORDS);
  }
  historyCache = records;
  saveTripHistory(records);
  if (firebaseStore.isEnabled()) firebaseStore.saveTripHistory(records).catch(() => {});

  return { saved: true, entry, totalRecords: records.length };
}


function setTripHistory(records) {
  if (Array.isArray(records) && records.length) {
    historyCache = records.slice(-MAX_HISTORY_RECORDS);
    saveTripHistory(historyCache);
  }
}

function getHealthMetrics() {
  return {
    historyCount: loadTripHistory().length,
    rejectedOutliers,
    rejectedUnverified
  };
}

module.exports = {
  HISTORY_FILE,
  loadTripHistory,
  setTripHistory,
  normalCDF,
  circularHourDist,
  estimateHistoricalDelay,
  predictStopETA,
  predictRouteETAs,
  recordTripObservation,
  getHealthMetrics
};
