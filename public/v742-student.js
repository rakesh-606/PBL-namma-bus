/* Namma Bus v7.4.2 Student Map, GPS & Matched Announce */
(function () {
  let nbUserGpsMarker = null;
  let nbLastAnnounceId = null;

  function nbGetActiveStudentBusId() {
    const b = window.currentSelectedBus || window.selectedBus || {};
    return String(b.id || b.busId || b.busNumber || '').trim().toLowerCase();
  }

  function nbShowAnnounceBanner(message) {
    let bar = document.getElementById('nbAnnounceBanner');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'nbAnnounceBanner';
      bar.className = 'announce-banner';
      document.body.appendChild(bar);
    }
    bar.textContent = message;
    bar.style.display = 'block';
    clearTimeout(window._nbBannerTimer);
    window._nbBannerTimer = setTimeout(() => { bar.style.display = 'none'; }, 6000);
  }

  window.nbLocateMyGps = function () {
    if (!navigator.geolocation) {
      nbShowAnnounceBanner('GPS is not supported on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        window.nbUserCoords = { lat, lng };
        if (window.leafletMap && typeof L !== 'undefined') {
          window.leafletMap.setView([lat, lng], 15, { animate: true });
          if (nbUserGpsMarker) window.leafletMap.removeLayer(nbUserGpsMarker);
          nbUserGpsMarker = L.circleMarker([lat, lng], {
            radius: 9, color: '#ffffff', weight: 3, fillColor: '#2563eb', fillOpacity: 1
          }).addTo(window.leafletMap).bindPopup('You are here').openPopup();
          setTimeout(() => window.leafletMap && window.leafletMap.invalidateSize(), 150);
        }
        nbShowAnnounceBanner(`Your location: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      },
      (err) => {
        nbShowAnnounceBanner(
          err.code === 1
            ? 'Location permission blocked. Allow GPS in browser settings.'
            : 'Unable to fetch GPS signal right now.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  function nbSpeakConciseAnnouncement(payload) {
    if (!payload || payload.id === nbLastAnnounceId) return;
    const studentBus = nbGetActiveStudentBusId();
    const driverBus = String(payload.busId || payload.busNumber || '').trim().toLowerCase();
    if (!studentBus || !driverBus || studentBus !== driverBus) return;

    nbLastAnnounceId = payload.id;
    const lang = payload.lang === 'kn-IN' ? 'kn-IN' : 'en-IN';
    const text = lang === 'kn-IN'
      ? `ಬಸ್ ಈಗ ${payload.currentStop} ನಲ್ಲಿದೆ. ಮುಂದಿನ ನಿಲ್ದಾಣ ${payload.nextStop}.`
      : `Bus is now at ${payload.currentStop}. Next stop is ${payload.nextStop}.`;

    nbShowAnnounceBanner(text);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      window.speechSynthesis.speak(utter);
    }
  }

  setInterval(async () => {
    const busId = nbGetActiveStudentBusId();
    if (!busId) return;
    try {
      const res = await fetch(`/api/announcements/${encodeURIComponent(busId)}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.announcement) nbSpeakConciseAnnouncement(data.announcement);
    } catch (_) {}
  }, 3000);
})();

/* Namma Bus v7.4.3 Clock-Aware Status Fix */
(function () {
  function nbParseMinutes(val) {
    if (!val || typeof val !== "string") return null;
    const m = val.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const mer = (m[3] || "").toUpperCase();
    if (mer === "PM" && h < 12) h += 12;
    if (mer === "AM" && h === 12) h = 0;
    return h * 60 + min;
  }
  function nbNormalizeBusLabels() {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    document.querySelectorAll("[data-bus-card], .bus-card, .status-badge, .trip-status").forEach((el) => {
      const txt = (el.textContent || "").trim();
      if (/not started|starts from\s*6[:.]?00/i.test(txt)) {
        const sched = el.getAttribute("data-start-time") || "06:00";
        const startMin = nbParseMinutes(sched);
        if (startMin !== null && nowMin >= startMin) {
          el.textContent = txt.replace(/bus has not started|not started/i, "Scheduled / Awaiting GPS");
          el.setAttribute("data-clock-synced", "1");
        }
      }
    });
  }
  document.addEventListener("DOMContentLoaded", nbNormalizeBusLabels);
  setInterval(nbNormalizeBusLabels, 15000);
})();

/* Namma Bus v7.4.4 Anti-Overlap & Pronunciation Engine */
(function () {
  if (!("speechSynthesis" in window) || window.__nbSpeechPatched) return;
  window.__nbSpeechPatched = true;

  const STATION_PHONETICS = [
    [/\bKolthamajal\b/gi, "Koltha mah jal"],
    [/\bHampankatta\b/gi, "Hum pun katta"],
    [/\bKankanady\b/gi, "Kun ka naa dee"],
    [/\bSurathkal\b/gi, "Soo rut kul"],
    [/\bMoodabidri\b|\bMoodbidri\b/gi, "Moo da bid ree"],
    [/\bVamanjoor\b/gi, "Vaa mun joor"],
    [/\bThokkottu\b/gi, "Thok kot tu"],
    [/\bDeralakatte\b/gi, "Deh ra la kat teh"],
    [/\bFarangipete\b/gi, "Fa run gi peh teh"],
    [/\bKaikamba\b/gi, "Kai kum baa"],
    [/\bKinnigoli\b/gi, "Kin ni go lee"],
    [/\bBantwal\b/gi, "Bunt waal"],
    [/\bBC\s*Road\b/gi, "B C Road"],
    [/\bKottara\b/gi, "Kot taa raa"],
    [/\bBejai\b/gi, "Beh jai"],
    [/\bDerebail\b/gi, "Deh reh bail"],
    [/\bBondel\b/gi, "Bon del"],
    [/\bKavoor\b/gi, "Kaa voor"],
    [/\bBajpe\b/gi, "Buj peh"],
    [/\bUllal\b/gi, "Ul laal"],
    [/\bKonaje\b/gi, "Ko naa jeh"],
    [/\bMudipu\b/gi, "Moo dee poo"],
    [/\bAdyar\b/gi, "Ud yaar"],
    [/\bPadil\b/gi, "Paa dil"],
    [/\bNagori\b/gi, "Naa go ree"],
    [/\bJeppu\b/gi, "Jep poo"],
    [/\bMangaluru\b/gi, "Mun ga loo roo"],
    [/\bPolali\b/gi, "Po laa lee"],
    [/\bGurupura\b/gi, "Goo roo poo raa"],
    [/\bKateel\b/gi, "Kaa teel"],
    [/\bMulki\b/gi, "Mul kee"],
    [/\bPuttur\b/gi, "Put toor"],
    [/\bKarkala\b/gi, "Kaar ka laa"],
    [/\bSJEC\b/gi, "Saint Joseph Engineering College"]
  ];

  function applyPronunciation(text, lang) {
    if (!text || (lang && lang.toLowerCase().startsWith("kn"))) return text;
    let out = String(text);
    for (const [pattern, phonetic] of STATION_PHONETICS) {
      out = out.replace(pattern, phonetic);
    }
    return out;
  }

  const synth = window.speechSynthesis;
  const origSpeak = synth.speak.bind(synth);
  let lastSpokenText = "";
  let lastSpokenAt = 0;
  let speakTimer = null;

  synth.speak = function (utterance) {
    if (!utterance || !utterance.text) return;
    const raw = String(utterance.text).trim();
    const now = Date.now();

    // Block duplicate announcements triggered within 3 seconds
    if (raw === lastSpokenText && now - lastSpokenAt < 3000) return;
    lastSpokenText = raw;
    lastSpokenAt = now;

    // Fix English pronunciation of Mangaluru/Karnataka station names
    utterance.text = applyPronunciation(raw, utterance.lang);

    // Hard-cancel any previous voice so two voices never overlap
    if (speakTimer) clearTimeout(speakTimer);
    try { synth.cancel(); } catch (_) {}

    speakTimer = setTimeout(() => {
      try { origSpeak(utterance); } catch (_) {}
    }, 60);
  };
})();
