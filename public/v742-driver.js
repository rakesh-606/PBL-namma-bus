/* Namma Bus v7.4.2 Driver Announce & Always-On Voice */
(function () {
  let nbVoiceRec = null;
  let nbVoiceKeepAlive = true;

  function nbGetDriverBusInfo() {
    const sessionBusId = (() => {
      try {
        return typeof safeGetStorage === 'function' && typeof STORAGE_SESSION_KEY !== 'undefined'
          ? (JSON.parse(safeGetStorage(STORAGE_SESSION_KEY, 'null'))?.busId || '')
          : '';
      } catch (_) { return ''; }
    })();
    const fleetList = Array.isArray(window.fleet) ? window.fleet : (Array.isArray(window.buses) ? window.buses : []);
    const bus =
      window.currentDriverBus ||
      window.activeBus ||
      window.__nbSessionBus ||
      fleetList.find((b) => String(b?.id || b?.busId || b?.busNumber || '') === String(sessionBusId)) ||
      { id: sessionBusId, busId: sessionBusId };

    const stops = Array.isArray(bus.stops) ? bus.stops : [];
    const idx = Math.max(0, Math.min(stops.length - 1, Number(bus.currentStopIndex) || 0));
    const currentStop = (stops[idx]?.name || stops[idx] || bus.currentStop || 'Current stop');
    const nextStop = (stops[Math.min(stops.length - 1, idx + 1)]?.name || stops[Math.min(stops.length - 1, idx + 1)] || 'Final stop');
    return {
      busId: String(bus.id || bus.busId || bus.busNumber || '').trim().toLowerCase(),
      busNumber: bus.busNumber || '',
      stops,
      currentStop,
      nextStop
    };
  }

  function nbDetectKannada(text) {
    return /[\u0C80-\u0CFF]/.test(text) || /\bkannada\b/i.test(text);
  }

  function nbMatchPlaceToStopIndex(transcript, stops) {
    const q = transcript.toLowerCase();
    const idx = stops.findIndex((s) => {
      const name = String(typeof s === 'string' ? s : (s?.name || '')).toLowerCase();
      return name && q.includes(name.split(' ')[0]);
    });
    return idx >= 0 ? idx : null;
  }

  window.nbTriggerDriverAnnounce = async function (overrideText = '') {
    const info = nbGetDriverBusInfo();
    if (!info.busId) return;

    const isKn = nbDetectKannada(overrideText);
    const matchedIdx = overrideText ? nbMatchPlaceToStopIndex(overrideText, info.stops) : null;
    let currentStop = info.currentStop;
    let nextStop = info.nextStop;

    if (matchedIdx !== null) {
      currentStop = typeof info.stops[matchedIdx] === 'string' ? info.stops[matchedIdx] : info.stops[matchedIdx].name;
      const nxt = info.stops[Math.min(info.stops.length - 1, matchedIdx + 1)];
      nextStop = typeof nxt === 'string' ? nxt : (nxt?.name || currentStop);
      if (window.currentDriverBus) window.currentDriverBus.currentStopIndex = matchedIdx;
    }

    await fetch('/api/announce', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        busId: info.busId,
        busNumber: info.busNumber,
        currentStop,
        nextStop,
        lang: isKn ? 'kn-IN' : 'en-IN'
      })
    }).catch(() => {});
  };

  function nbStartAlwaysOnVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || nbVoiceRec) return;
    nbVoiceRec = new SR();
    nbVoiceRec.continuous = true;
    nbVoiceRec.interimResults = false;
    nbVoiceRec.lang = 'en-IN';
    nbVoiceRec.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      const transcript = (last?.[0]?.transcript || '').trim();
      if (!transcript) return;
      if (/announce|ಘೋಷಣೆ|ಹೇಳು/i.test(transcript) || nbMatchPlaceToStopIndex(transcript, nbGetDriverBusInfo().stops) !== null) {
        window.nbTriggerDriverAnnounce(transcript);
      }
    };
    nbVoiceRec.onend = () => {
      nbVoiceRec = null;
      if (nbVoiceKeepAlive) setTimeout(nbStartAlwaysOnVoice, 600);
    };
    try { nbVoiceRec.start(); } catch (_) {}
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btnAnnounce')?.addEventListener('click', () => window.nbTriggerDriverAnnounce());
    nbStartAlwaysOnVoice();
  });
})();
