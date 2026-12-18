'use strict';

/**
 * Zero-dependency Firebase Firestore REST API Bridge for Namma Bus v3.0.
 * Set FIREBASE_PROJECT_ID and FIREBASE_API_KEY in Render Environment Variables.
 * Automatically falls back to local JSON if not configured (for offline hotspot demos).
 */
const PROJECT_ID = String(process.env.FIREBASE_PROJECT_ID || '').trim();
const API_KEY = String(process.env.FIREBASE_API_KEY || '').trim();
const ENABLED = Boolean(PROJECT_ID && API_KEY && typeof fetch === 'function');

const BASE_URL = ENABLED
  ? `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/(default)/documents`
  : '';

function docUrl(collection, docId) {
  return `${BASE_URL}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}?key=${encodeURIComponent(API_KEY)}`;
}

async function saveDocJson(collection, docId, obj) {
  if (!ENABLED) return false;
  try {
    const body = {
      fields: {
        payload: { stringValue: JSON.stringify(obj) },
        updatedAt: { integerValue: String(Date.now()) }
      }
    };
    const res = await fetch(docUrl(collection, docId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return res.ok;
  } catch (err) {
    console.warn(`[Firebase] saveDocJson(${collection}/${docId}) failed:`, err.message);
    return false;
  }
}

async function loadDocJson(collection, docId) {
  if (!ENABLED) return null;
  try {
    const res = await fetch(docUrl(collection, docId), { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data && data.fields && data.fields.payload && data.fields.payload.stringValue;
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[Firebase] loadDocJson(${collection}/${docId}) failed:`, err.message);
    return null;
  }
}

module.exports = {
  isEnabled: () => ENABLED,
  projectId: PROJECT_ID,
  saveState: (stateObj) => saveDocJson('namma_bus', 'fleet_state', stateObj),
  loadState: () => loadDocJson('namma_bus', 'fleet_state'),
  saveTripHistory: (records) => saveDocJson('namma_bus', 'trip_history', { records }),
  loadTripHistory: async () => {
    const doc = await loadDocJson('namma_bus', 'trip_history');
    return doc && Array.isArray(doc.records) ? doc.records : null;
  },
  saveCrewAccounts: (accounts) => saveDocJson('namma_bus', 'crew_accounts', { accounts }),
  loadCrewAccounts: async () => {
    const doc = await loadDocJson('namma_bus', 'crew_accounts');
    return doc && doc.accounts && typeof doc.accounts === 'object' ? doc.accounts : null;
  }
};
