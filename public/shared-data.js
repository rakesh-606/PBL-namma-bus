(function (globalScope) {
  'use strict';

  const FLEET_VERSION = 25;
  const ACTIVE_CACHE_KEY = 'wimb_student_cache_v6';

  const STOP_CATALOG = [
    // Central Mangaluru Hub & City Core
    { id: "state_bank", lat: 12.8647, lng: 74.8375, name: "State Bank", kn: "ಸ್ಟೇಟ್ ಬ್ಯಾಂಕ್", area: "Central Bus Stand, Mangaluru", aliases: ["mangalore", "mangaluru", "hampankatta", "sb", "city"] },
    { id: "falnir", lat: 12.8685, lng: 74.8505, name: "Falnir", kn: "ಫಲ್ನೀರ್", area: "Falnir Road", aliases: ["kankanady cross", "falnir road"] },
    { id: "jyothi", lat: 12.8712, lng: 74.8442, name: "Jyothi Circle", kn: "ಜ್ಯೋತಿ ಸರ್ಕಲ್", area: "Ambedkar Circle, Balmatta", aliases: ["ambedkar circle", "balmatta", "jyoti"] },
    { id: "bunts_hostel", lat: 12.8748, lng: 74.8465, name: "Bunts Hostel", kn: "ಬಂಟ್ಸ್ ಹಾಸ್ಟೆಲ್", area: "Bunts Hostel Circle", aliases: ["bunt hostel", "pvs"] },
    { id: "pvs_circle", lat: 12.8768, lng: 74.8415, name: "PVS Circle", kn: "ಪಿವಿಎಸ್ ಸರ್ಕಲ್", area: "Kodialbail / Besant Road", aliases: ["pvs", "kodialbail", "empire mall"] },
    { id: "ballalbagh", lat: 12.8832, lng: 74.8398, name: "Ballalbagh", kn: "ಬಲ್ಲಾಳ್‌ಬಾಗ್", area: "MG Road, Mangaluru", aliases: ["ballal bagh", "mg road"] },
    { id: "lalbagh", lat: 12.8886, lng: 74.839, name: "Lalbagh", kn: "ಲಾಲ್‌ಬಾಗ್", area: "Lalbagh / Pabbas Junction", aliases: ["lal bagh", "bharat mall", "bejai cross"] },
    { id: "ksrtc_bejai", lat: 12.8878, lng: 74.8435, name: "KSRTC Bejai", kn: "ಕೆಎಸ್‌ಆರ್‌ಟಿಸಿ ಬಿಜೈ", area: "Bejai KSRTC Bus Stand", aliases: ["ksrtc", "bejai", "bejai bus stand"] },
    { id: "ladyhill", lat: 12.8935, lng: 74.8342, name: "Ladyhill", kn: "ಲೇಡಿಹಿಲ್", area: "Ladyhill Circle / Chilimbi", aliases: ["lady hill", "chilimbi", "urwa"] },
    { id: "urva_store", lat: 12.8982, lng: 74.8328, name: "Urva Store", kn: "ಉರ್ವ ಸ್ಟೋರ್", area: "Urva Stores Junction", aliases: ["urwa store", "urva stores", "ashoknagar"] },
    { id: "kottara_cross", lat: 12.899, lng: 74.8412, name: "Kottara Cross", kn: "ಕೊಟ್ಟಾರ ಕ್ರಾಸ್", area: "Kottara / Kuntikana NH-66", aliases: ["kottara", "kottara chowki", "kuntikana"] },
    { id: "kottara_chowki", lat: 12.9052, lng: 74.838, name: "Kottara Chowki", kn: "ಕೊಟ್ಟಾರ ಚೌಕಿ", area: "Kottara Chowki Flyover", aliases: ["chowki", "kottara flyover"] },
    { id: "kuntikana", lat: 12.8988, lng: 74.8495, name: "Kuntikana", kn: "ಕುಂಟಿಕಾನ", area: "Kuntikana / AJ Hospital", aliases: ["kuntikan", "aj hospital"] },
    { id: "bendoorwell", lat: 12.874, lng: 74.8548, name: "Bendoorwell", kn: "ಬೆಂದೂರ್‌ವೆಲ್", area: "St Agnes / Bendoor", aliases: ["bendoor", "st agnes"] },
    { id: "kankanady", lat: 12.868, lng: 74.8588, name: "Kankanady", kn: "ಕಂಕನಾಡಿ", area: "Kankanady / Father Muller", aliases: ["kankanadi", "father muller", "fmmc"] },
    { id: "pumpwell", lat: 12.8672, lng: 74.8682, name: "Pumpwell", kn: "ಪಂಪ್‌ವೆಲ್", area: "Mahaveer Circle / Pumpwell", aliases: ["mahaveer circle", "pump well", "indiana"] },
    { id: "mallikatte", lat: 12.8792, lng: 74.8536, name: "Mallikatte", kn: "ಮಲ್ಲಿಕಟ್ಟೆ", area: "Kadri Market Road", aliases: ["mallikatta", "kadri market"] },
    { id: "kadri", lat: 12.8842, lng: 74.8565, name: "Kadri", kn: "ಕದ್ರಿ", area: "Kadri Park / Shivbagh", aliases: ["kadri park", "shivbagh"] },
    { id: "nanthoor", lat: 12.8884, lng: 74.8615, name: "Nanthoor", kn: "ನಂತೂರು", area: "Nanthoor Junction NH-66", aliases: ["nanthur", "nantoor", "circle"] },

    // Vamanjoor / Moodushedde / Gurupura / Polali / Permanki Corridor
    { id: "bikarnakatte", lat: 12.8902, lng: 74.8698, name: "Bikarnakatte", kn: "ಬಿಕರ್ನಕಟ್ಟೆ", area: "Kaikamba / Infant Jesus Shrine", aliases: ["bikkarnakatta", "bikkarnakatte", "bikarnakatta"] },
    { id: "kulshekar", lat: 12.8936, lng: 74.8785, name: "Kulshekar", kn: "ಕುಲಶೇಖರ", area: "Kulshekar Chowki / Church", aliases: ["kulashekara", "kulshekara", "chowki"] },
    { id: "kudupu", lat: 12.9022, lng: 74.892, name: "Kudupu", kn: "ಕುಡುಪು", area: "Kudupu Temple Junction", aliases: ["kudpu", "kudupu temple"] },
    { id: "vamanjoor", lat: 12.9098, lng: 74.9022, name: "Vamanjoor", kn: "ವಾಮಂಜೂರು", area: "Vamanjoor Junction / College Road", aliases: ["vamanjur", "vamanjoor gate", "vamanjoor junction", "college"] },
    { id: "moodushedde", lat: 12.9278, lng: 74.8992, name: "Moodushedde", kn: "ಮೂಡುಶೆಡ್ಡೆ", area: "Pilikula / Moodushedde Village", aliases: ["moodshedde", "pilikula", "mudushedde"] },
    { id: "ulaibettu", lat: 12.9225, lng: 74.922, name: "Ulaibettu", kn: "ಉಳಾಯಿಬೆಟ್ಟು", area: "Ulaibettu School Road", aliases: ["ulaibetu", "ulayibettu"] },
    { id: "permanki", lat: 12.931, lng: 74.938, name: "Permanki", kn: "ಪೆರ್ಮಂಕಿ", area: "Permanki Rural Terminus", aliases: ["parmanki"] },
    { id: "gurupura", lat: 12.9315, lng: 74.9338, name: "Gurupura", kn: "ಗುರುಪುರ", area: "Gurupura Bridge / Town", aliases: ["gurpur", "gurupur"] },
    { id: "kaikamba", lat: 12.9462, lng: 74.9565, name: "Kaikamba", kn: "ಕೈಕಂಬ", area: "Gurupura Kaikamba Cross", aliases: ["gurupura kaikamba", "bc road cross"] },
    { id: "addoor", lat: 12.934, lng: 74.9628, name: "Addoor", kn: "ಅಡ್ಡೂರು", area: "Addoor Village Bridge", aliases: ["addur", "adoor"] },
    { id: "polali", lat: 12.9255, lng: 74.9788, name: "Polali", kn: "ಪೊಳಲಿ", area: "Polali Temple / Kariangala", aliases: ["polali temple", "kariangala"] },
    { id: "kolthamajal", lat: 12.912, lng: 75.002, name: "Kolthamajal", kn: "ಕೊಳ್ತಮಜಲು", area: "Kolthamajal Rural Stop", aliases: ["koltamajal"] },

    // Bondel / KPT / Kavoor / Bajpe Airport Corridor
    { id: "kpt", lat: 12.8972, lng: 74.8572, name: "KPT", kn: "ಕೆಪಿಟಿ", area: "KPT Junction NH-66", aliases: ["kpt junction", "karnataka polytechnic"] },
    { id: "yeyyadi", lat: 12.9082, lng: 74.8618, name: "Yeyyadi", kn: "ಯೆಯ್ಯಾಡಿ", area: "Yeyyadi Industrial Area", aliases: ["yeyadi", "maryhill"] },
    { id: "konchadi", lat: 12.9158, lng: 74.8625, name: "Konchadi", kn: "ಕೊಂಚಾಡಿ", area: "Konchadi / Derebail Cross", aliases: ["konchady", "derebail"] },
    { id: "bondel", lat: 12.925, lng: 74.8635, name: "Bondel", kn: "ಬೊಂದೆಲ್", area: "Bondel Church / Junction", aliases: ["bondel junction", "padangady"] },
    { id: "kavoor", lat: 12.9242, lng: 74.851, name: "Kavoor", kn: "ಕಾವೂರು", area: "Kavoor Junction", aliases: ["kavur", "mullakadu"] },
    { id: "maravoor", lat: 12.9482, lng: 74.8612, name: "Maravoor", kn: "ಮರವೂರು", area: "Maravoor Bridge / Airport Road", aliases: ["maravur", "maravoor bridge"] },
    { id: "bajpe", lat: 12.9718, lng: 74.891, name: "Bajpe", kn: "ಬಜ್ಪೆ", area: "Bajpe Town Bus Stand", aliases: ["bajpe town"] },
    { id: "bajpe_airport", lat: 12.9613, lng: 74.89, name: "Bajpe Airport", kn: "ಬಜ್ಪೆ ಏರ್‌ಪೋರ್ಟ್", area: "Mangaluru International Airport", aliases: ["airport", "ixe", "kenjar"] },

    // Surathkal / Kuloor / Panambur North Corridor
    { id: "kuloor", lat: 12.923, lng: 74.8285, name: "Kuloor", kn: "ಕೂಳೂರು", area: "Kuloor Bridge / NH-66", aliases: ["kulur", "kuloor bridge"] },
    { id: "baikampady", lat: 12.9522, lng: 74.8125, name: "Baikampady", kn: "ಬೈಕಂಪಾಡಿ", area: "Baikampady Industrial Area", aliases: ["baikampadi", "nmpt"] },
    { id: "panambur", lat: 12.9442, lng: 74.8058, name: "Panambur", kn: "ಪಣಂಬೂರು", area: "Panambur Beach / Port Gate", aliases: ["panamboor", "panambur beach"] },
    { id: "surathkal", lat: 12.9885, lng: 74.8022, name: "Surathkal", kn: "ಸುರತ್ಕಲ್", area: "Surathkal / NITK Junction", aliases: ["suratkal", "nitk", "krishnapura"] },

    // Pumpwell / Thokkottu / Ullal / Deralakatte / Konaje / Adyar South & East Corridors
    { id: "nagori", lat: 12.8665, lng: 74.8782, name: "Nagori", kn: "ನಾಗೋರಿ", area: "Nagori / Kankanady Bypass", aliases: ["naguri", "garodi"] },
    { id: "padil", lat: 12.8685, lng: 74.893, name: "Padil", kn: "ಪಡೀಲ್", area: "Padil / Mangaluru Junction Railway", aliases: ["mangalore junction", "padil junction"] },
    { id: "adyar", lat: 12.8672, lng: 74.9225, name: "Adyar", kn: "ಅಡ್ಯಾರ್", area: "Adyar / Sahyadri Campus", aliases: ["adyar katte", "sahyadri"] },
    { id: "thokkottu", lat: 12.8165, lng: 74.8595, name: "Thokkottu", kn: "ತೊಕ್ಕೊಟ್ಟು", area: "Thokkottu Overpass Junction", aliases: ["tokkottu", "thokottu"] },
    { id: "ullal", lat: 12.8052, lng: 74.8475, name: "Ullal", kn: "ಉಳ್ಳಾಲ", area: "Ullal Town / Beach Road", aliases: ["ullala", "ullal beach"] },
    { id: "someshwar", lat: 12.7892, lng: 74.8555, name: "Someshwar", kn: "ಸೋಮೇಶ್ವರ", area: "Someshwar Temple / Uchila", aliases: ["someshwara", "uchila"] },
    { id: "deralakatte", lat: 12.8122, lng: 74.8895, name: "Deralakatte", kn: "ದೇರಳಕಟ್ಟೆ", area: "Deralakatte / Yenepoya & KS Hegde", aliases: ["derlakatte", "yenepoya", "ks hegde"] },
    { id: "mangalore_uni", lat: 12.815, lng: 74.9228, name: "Mangalore University", kn: "ಮಂಗಳೂರು ವಿಶ್ವವಿದ್ಯಾಲಯ", area: "Mangalagangothri Campus", aliases: ["university", "mangalagangothri", "mu"] },
    { id: "konaje", lat: 12.821, lng: 74.932, name: "Konaje", kn: "ಕೊಣಾಜೆ", area: "Konaje / Infosys & PA College", aliases: ["konaje cross", "pa college", "mudipu"] },
    // Extended Mangaluru Corridors (v2.0 — 65 Stops)
    { id: "mukka", lat: 13.0218, lng: 74.7945, name: "Mukka", kn: "ಮುಕ್ಕ", area: "Mukka / Srinivas Hospital NH-66", aliases: ["nitk mukka", "srinivas"] },
    { id: "katipalla", lat: 12.9965, lng: 74.8355, name: "Katipalla", kn: "ಕಟಿಪಳ್ಳ", area: "Katipalla Town / Kaikamba", aliases: ["katipala", "krishnapura cross"] },
    { id: "chelairpadavu", lat: 13.0110, lng: 74.8410, name: "Chelairpadavu", kn: "ಚೆಳೈರುಪದವು", area: "Chelairpadavu Rural Terminus", aliases: ["chelair"] },
    { id: "tibar", lat: 13.0040, lng: 74.8550, name: "Tibar", kn: "ತಿಬಾರ್", area: "Tibar Rural Stop", aliases: ["tibar cross"] },
    { id: "talapady", lat: 12.7652, lng: 74.8648, name: "Talapady", kn: "ತಲಪಾಡಿ", area: "Talapady Border NH-66", aliases: ["talapadi", "kerala border"] },
    { id: "kunjathbail", lat: 12.9365, lng: 74.8495, name: "Kunjathbail", kn: "ಕುಂಜತ್‌ಬೈಲ್", area: "Kunjathbail / Kavoor North", aliases: ["kunjathabail"] },
    { id: "shaktinagar", lat: 12.8998, lng: 74.8725, name: "Shaktinagar", kn: "ಶಕ್ತಿನಗರ", area: "Shaktinagar / Gopalakrishna Temple", aliases: ["shakthinagar"] },
    { id: "sulthan_battery", lat: 12.8888, lng: 74.8192, name: "Sulthan Battery", kn: "ಸುಲ್ತಾನ್ ಬತ್ತೇರಿ", area: "Boloor / Sulthan Battery Ferry", aliases: ["sultan battery", "boloor"] },
    { id: "kodikal", lat: 12.9058, lng: 74.8282, name: "Kodikal", kn: "ಕೋಡಿಕಲ್", area: "Kodikal Cross / Urva", aliases: ["kodikal cross"] },
    { id: "car_street", lat: 12.8718, lng: 74.8358, name: "Car Street", kn: "ಕಾರ್ ಸ್ಟ್ರೀಟ್", area: "Venkataramana Temple / Car Street", aliases: ["rathabeedi", "carstreet"] },
    { id: "mannagudda", lat: 12.8812, lng: 74.8325, name: "Mannagudda", kn: "ಮಣ್ಣಗುಡ್ಡೆ", area: "Mannagudda / Barke", aliases: ["barke", "gandhinagar"] },
    { id: "kudroli", lat: 12.8775, lng: 74.8295, name: "Kudroli", kn: "ಕುದ್ರೋಳಿ", area: "Kudroli Gokarnanatha Temple", aliases: ["kudroli temple"] },

    // Puttur Express Corridor (NH-75 / NH-275)
    { id: "farangipete", lat: 12.8742, lng: 74.9605, name: "Farangipete", kn: "ಫರಂಗಿಪೇಟೆ", area: "Farangipete NH-75", aliases: ["farangipet", "parangipete"] },
    { id: "bc_road", lat: 12.8805, lng: 75.0358, name: "BC Road", kn: "ಬಿ.ಸಿ. ರೋಡ್", area: "BC Road Junction / Bantwal Cross", aliases: ["b c road", "bcroad", "bantwal cross"] },
    { id: "bantwal", lat: 12.8915, lng: 75.0412, name: "Bantwal", kn: "ಬಂಟ್ವಾಳ", area: "Bantwal Town Bus Stand", aliases: ["bantwala", "panemangalore"] },
    { id: "kalladka", lat: 12.8515, lng: 75.0752, name: "Kalladka", kn: "ಕಲ್ಲಡ್ಕ", area: "Kalladka Highway Junction", aliases: ["kalladka cross"] },
    { id: "mani", lat: 12.8152, lng: 75.1188, name: "Mani", kn: "ಮಾಣಿ", area: "Mani NH-75 / Puttur Fork", aliases: ["mani junction", "mani cross"] },
    { id: "kabaka", lat: 12.7858, lng: 75.1885, name: "Kabaka", kn: "ಕಬಕ", area: "Kabaka Puttur Road", aliases: ["kabaka cross"] },
    { id: "puttur", lat: 12.7687, lng: 75.2071, name: "Puttur", kn: "ಪುತ್ತೂರು", area: "Puttur KSRTC & Private Bus Stand", aliases: ["puttur bus stand", "darbe", "puttur express"] },

    // Moodbidri & Karkala Express Corridor (NH-169)
    { id: "ganjimutt", lat: 12.9688, lng: 74.9622, name: "Ganjimutt", kn: "ಗಂಜಿಮಠ", area: "Ganjimutt NH-169", aliases: ["ganjimata", "ganjimatta"] },
    { id: "yedapadavu", lat: 12.9995, lng: 74.9742, name: "Yedapadavu", kn: "ಎಡಪದವು", area: "Yedapadavu Junction", aliases: ["edapadavu", "yedapadav"] },
    { id: "mijar", lat: 13.0352, lng: 74.9825, name: "Mijar", kn: "ಮಿಜಾರ್", area: "Mijar / MITE & Alva's Engineering", aliases: ["mite", "alvas engineering", "mijaru"] },
    { id: "moodbidri", lat: 13.0686, lng: 74.9963, name: "Moodbidri", kn: "ಮೂಡುಬಿದಿರೆ", area: "Moodbidri Bus Stand / Alva's Campus", aliases: ["moodabidri", "mudabidri", "moodubidire", "alvas", "moodbidre"] },
    { id: "belvai", lat: 13.1285, lng: 74.9875, name: "Belvai", kn: "ಬೆಳುವಾಯಿ", area: "Belvai NH-169", aliases: ["beluvai", "belwai"] },
    { id: "sanoor", lat: 13.1768, lng: 74.9892, name: "Sanoor", kn: "ಸಾಣೂರು", area: "Sanoor Cross / Karkala Road", aliases: ["sanur"] },
    { id: "karkala", lat: 13.2151, lng: 74.9978, name: "Karkala", kn: "ಕಾರ್ಕಳ", area: "Karkala Bus Stand / Bandimath", aliases: ["karkal", "karkala bus stand", "nitte cross"] }
  ];

  // Dedicated demo quick-fill profiles for BOTH Drivers (6) and Conductors (6)
  const CREW_DEMO_PROFILES = [
    { username: "demo1", passkey: "1234", role: "Driver", label: "On Time (Live)", name: "Suresh Poojary", phone: "9845231904", busNumber: "KA-19-D-1109", routeNo: "3A", from: "Moodushedde", to: "State Bank", demoDelay: 0, demoReason: "" },
    { username: "demo2", passkey: "1234", role: "Driver", label: "Traffic Jam (+15m)", name: "Prakash Gowda", phone: "9880445120", busNumber: "KA-19-D-4182", routeNo: "12A", from: "Polali", to: "State Bank", demoDelay: 15, demoReason: "Traffic Jam" },
    { username: "demo3", passkey: "1234", role: "Driver", label: "Rain / Block (+30m)", name: "Sharath Karkera", phone: "9845099812", busNumber: "KA-19-G-4422", routeNo: "51A", from: "Konaje", to: "State Bank", demoDelay: 30, demoReason: "Roadblock / Rain" },
    { username: "demo4", passkey: "1234", role: "Driver", label: "Breakdown (+2h)", name: "Ramesh Shetty", phone: "9845120341", busNumber: "KA-19-F-2045", routeNo: "3", from: "Moodushedde", to: "State Bank", demoDelay: 120, demoReason: "Bus Breakdown" },
    { username: "demo5", passkey: "1234", role: "Conductor", label: "Delayed Start (+15m)", name: "Harish Kulal", phone: "9901556782", busNumber: "KA-19-B-8830", routeNo: "12B", from: "Kolthamajal", to: "State Bank", demoDelay: 15, demoReason: "Delayed Start" },
    { username: "exp_puttur", passkey: "1234", role: "Driver", label: "Puttur Express", name: "Rajesh Hegde", phone: "9845612900", busNumber: "KA-19-AA-7012", routeNo: "EXP-PTR", from: "State Bank", to: "Puttur", demoDelay: 0, demoReason: "" },
    { username: "exp_moodbidri", passkey: "1234", role: "Driver", label: "Moodbidri Express", name: "Kiran Kamath", phone: "9741289450", busNumber: "KA-19-AA-8104", routeNo: "EXP-MDB", from: "State Bank", to: "Moodbidri", demoDelay: 0, demoReason: "" },
    { username: "exp_karkala", passkey: "1234", role: "Conductor", label: "Karkala Express", name: "Mahesh Bhat", phone: "9880317642", busNumber: "KA-20-AB-9205", routeNo: "EXP-KRL", from: "State Bank", to: "Karkala", demoDelay: 0, demoReason: "" }
  ];

  function estimateFareRs(km) {
    const d = Math.max(1, Number(km) || 1);
    if (d <= 4) return 10;
    if (d <= 9) return 15;
    if (d <= 16.5) return 20;
    if (d <= 24) return 25;
    if (d <= 32) return 35;
    if (d <= 42) return 45;
    if (d <= 50) return 55;
    return 65;
  }

  function calcSegmentMinutes(kmDelta) {
    const d = Math.max(0.25, Number(kmDelta || 0));
    return Number(Math.max(0.5, d * 1.25).toFixed(2));
  }


  // Haversine distance in meters between two WGS84 coordinates
  function haversineMeters(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Automatic GPS station geofencing matcher for Driver Portal
  // Locks onto a stop within 220m, or projects along route segments within 2.5km of the corridor
  function matchGpsToRouteStop(stops, lat, lng, prevStopIndex) {
    if (!Array.isArray(stops) || stops.length < 2 || typeof lat !== 'number' || typeof lng !== 'number') {
      return { matched: false };
    }
    const pts = stops.map((st, idx) => {
      const cat = STOP_CATALOG.find((c) => c.name.toLowerCase() === String(st.name || '').toLowerCase());
      return cat && typeof cat.lat === 'number' && typeof cat.lng === 'number'
        ? { idx, name: st.name, lat: cat.lat, lng: cat.lng }
        : null;
    });

    let bestIdx = -1;
    let bestDist = Infinity;
    for (const p of pts) {
      if (!p) continue;
      const d = haversineMeters(lat, lng, p.lat, p.lng);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = p.idx;
      }
    }
    if (bestIdx === -1 || bestDist > 3500) {
      return { matched: false, distanceMeters: Math.round(bestDist) };
    }

    // Inside station geofence (<= 220m): lock cleanly onto the arrived station!
    if (bestDist <= 220) {
      return {
        matched: true,
        stopIndex: bestIdx,
        segmentProgress: 0,
        nearestStopName: stops[bestIdx].name,
        distanceMeters: Math.round(bestDist),
        atStation: true
      };
    }

    // Otherwise project cleanly onto the closest route segment (forward-biased near prevStopIndex)
    let bestSegIdx = bestIdx;
    let bestSegProg = 0;
    let bestSegDist = Infinity;
    const minSearch = typeof prevStopIndex === 'number' ? Math.max(0, prevStopIndex - 1) : 0;

    for (let i = minSearch; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (!a || !b) continue;
      const abLat = b.lat - a.lat;
      const abLng = b.lng - a.lng;
      const abSq = abLat * abLat + abLng * abLng;
      if (abSq < 1e-12) continue;
      const tRaw = ((lat - a.lat) * abLat + (lng - a.lng) * abLng) / abSq;
      const t = Math.max(0, Math.min(0.98, tRaw));
      const projLat = a.lat + abLat * t;
      const projLng = a.lng + abLng * t;
      const dProj = haversineMeters(lat, lng, projLat, projLng);
      if (dProj < bestSegDist) {
        bestSegDist = dProj;
        bestSegIdx = i;
        bestSegProg = Number(t.toFixed(4));
      }
    }

    if (bestSegDist <= 2500) {
      return {
        matched: true,
        stopIndex: bestSegIdx,
        segmentProgress: bestSegIdx >= stops.length - 1 ? 0 : bestSegProg,
        nearestStopName: stops[bestIdx].name,
        distanceMeters: Math.round(bestDist),
        atStation: false
      };
    }
    return { matched: false, distanceMeters: Math.round(bestDist) };
  }

  // Traffic slowdown multiplier shared identically by movement AND ETA math
  function getTrafficSlowdown(bus) {
    if (!bus) return 1;
    if (bus.delayReason === 'Bus Breakdown') return 1;
    if (bus.delayReason === 'Delayed Start') return 1;
    const mins = Math.max(0, Number(bus.delayMins || 0));
    if (mins <= 0) return 1;
    return Number((1 + Math.min(0.35, mins / 50)).toFixed(3));
  }

  // Advance bus position accurately along segment durations (zero stall before stations!)
  function advancePositionByMinutes(stops, startIdx, startProg, elapsedMins) {
    if (!Array.isArray(stops) || stops.length === 0) return { stopIndex: 0, segmentProgress: 0 };
    const maxIdx = Math.max(0, stops.length - 1);
    let idx = Math.max(0, Math.min(maxIdx, Math.floor(Number(startIdx) || 0)));
    let prog = idx >= maxIdx ? 0 : Math.max(0, Math.min(0.9999, Number(startProg) || 0));
    let rem = Math.max(0, Number(elapsedMins) || 0);

    while (rem > 1e-6 && idx < maxIdx) {
      const segDur = Math.max(0.4, ((stops[idx + 1].offsetMin || 0) - (stops[idx].offsetMin || 0)) || 2);
      const timeLeftInSeg = segDur * (1 - prog);
      if (rem >= timeLeftInSeg - 1e-6) {
        rem = Math.max(0, rem - timeLeftInSeg);
        idx += 1;
        prog = 0;
      } else {
        prog = prog + rem / segDur;
        if (prog >= 0.9995) {
          idx += 1;
          prog = 0;
        }
        rem = 0;
      }
    }
    return { stopIndex: idx, segmentProgress: idx >= maxIdx ? 0 : Number(prog.toFixed(5)) };
  }

  // Real-time position calculator used across Server, Student, Map, Co-Pilot, and Driver
  function computeEffectivePosition(bus, nowMs, fallbackSyncMs) {
    const stops = (bus && Array.isArray(bus.stops)) ? bus.stops : [];
    if (!stops.length) return { stopIndex: 0, segmentProgress: 0 };
    const maxIdx = Math.max(0, stops.length - 1);
    let idx = Math.max(0, Math.min(maxIdx, Math.floor(Number(bus.stopIndex) || 0)));
    let prog = idx >= maxIdx ? 0 : Math.max(0, Math.min(0.9999, Number(bus.segmentProgress) || 0));

    const isHaltedStart = bus && bus.delayReason === 'Delayed Start' && idx === 0 && prog <= 0.02;
    const isMoving = bus && bus.tripActive && !bus.notRunningToday && !bus.isStationary && bus.status !== 'not_running' && bus.status !== 'off_hours' && bus.status !== 'completed' && bus.delayReason !== 'Bus Breakdown' && !isHaltedStart && stops.length > 1 && idx < maxIdx;
    if (isMoving) {
      const refTime = Number(bus.lastUpdated || fallbackSyncMs || nowMs) || nowMs;
      const elapsedMins = Math.max(0, (nowMs - refTime) / 60000);
      if (elapsedMins > 0) {
        const slowdown = getTrafficSlowdown(bus);
        const adv = advancePositionByMinutes(stops, idx, prog, elapsedMins / slowdown);
        idx = adv.stopIndex;
        prog = adv.segmentProgress;
      }
    }
    return { stopIndex: idx, segmentProgress: idx >= maxIdx ? 0 : prog };
  }

  // Exact millisecond ETA to any stop index (zero premature minute rounding!)
  function computeStopEtaMs(bus, pos, targetIdx) {
    const stops = (bus && Array.isArray(bus.stops)) ? bus.stops : [];
    if (!stops.length || targetIdx < 0 || targetIdx >= stops.length) return 0;
    const safeIdx = Math.max(0, Math.min(stops.length - 1, Math.floor((pos && pos.stopIndex) || 0)));
    const safeProg = safeIdx >= stops.length - 1 ? 0 : Math.max(0, Math.min(0.9999, Number((pos && pos.segmentProgress) || 0)));
    const delay = Math.max(0, Number(bus.delayMins || 0));

    if (!bus.tripActive && bus.status === 'scheduled') {
      return Math.max(60000, Math.round(((stops[targetIdx].offsetMin || 0) + delay) * 60000));
    }

    const curBase = stops[safeIdx].offsetMin || 0;
    const nextBase = safeIdx < stops.length - 1 ? (stops[safeIdx + 1].offsetMin || curBase) : curBase;
    const curOff = curBase + (nextBase - curBase) * safeProg;
    const rawDiffMins = (stops[targetIdx].offsetMin || 0) - curOff;

    if (bus.delayReason === 'Bus Breakdown') {
      return Math.round((rawDiffMins + delay) * 60000);
    }

    const slowdown = getTrafficSlowdown(bus);
    return Math.round(rawDiffMins * slowdown * 60000);
  }

  // Exact 1:1 ETA minutes (round cleanly with min 1m for future stops so 62s never inflates to 2m!)
  function computeStopEtaMinutes(bus, pos, targetIdx) {
    const ms = computeStopEtaMs(bus, pos, targetIdx);
    if (ms > 0) return Math.max(1, Math.round(ms / 60000));
    return Math.round(ms / 60000);
  }

  // Real-time synchronized clock Date for any stop:
  // - Passed/current stops (etaMs <= 0): exact clock minute the bus passed/reached
  // - Upcoming stops (etaMs > 0): rounds to nearest clock minute (minimum nowMin + 1 so an approaching stop
  //   never shows the current minute, and 60-75s never gets inflated to +2 minutes!)
  function getStopClockDate(nowMs, etaMs) {
    const targetMs = Number(nowMs || Date.now()) + Number(etaMs || 0);
    if (etaMs <= 0) return new Date(targetMs);
    const nowMin = Math.floor(nowMs / 60000);
    const roundedMin = Math.round(targetMs / 60000);
    return new Date(Math.max(nowMin + 1, roundedMin) * 60000);
  }

  function formatClockAtDate(d) {
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function formatKannadaTimeAtDate(d) {
    let h = d.getHours() % 12;
    if (h === 0) h = 12;
    const m = d.getMinutes();
    if (m === 0) return `${h} ಗಂಟೆ`;
    return `${h} ಗಂಟೆ ${m} ನಿಮಿಷ`;
  }

  // Authentic Mangaluru Operating Hours by Route Category (IST, UTC+5:30)
  // Rural feeder routes: 6:00 AM - 8:00 PM / 8:30 PM | City trunk routes: 5:45 AM - 9:00 PM | Puttur Express: 5:30 AM - 10:00 PM
  const ROUTE_SERVICE_HOURS = {
    '12A': { startMin: 360, endMin: 1260, label: '6:00 AM – 8:00 PM' },
    '12B': { startMin: 360, endMin: 1260, label: '6:15 AM – 7:30 PM' },
    '12C': { startMin: 360, endMin: 1260, label: '6:30 AM – 7:00 PM' },
    '3D':  { startMin: 360, endMin: 1260, label: '6:15 AM – 8:00 PM' },
    '3A':  { startMin: 360, endMin: 1260, label: '6:00 AM – 8:30 PM' },
    '3':   { startMin: 360, endMin: 1260, label: '6:00 AM – 8:15 PM' },
    '22':  { startMin: 360, endMin: 1260, label: '6:15 AM – 8:00 PM' },
    '14A': { startMin: 360, endMin: 1260, label: '5:45 AM – 9:00 PM' },
    '14B': { startMin: 360, endMin: 1260, label: '5:45 AM – 9:00 PM' },
    '15':  { startMin: 360, endMin: 1260, label: '5:45 AM – 9:00 PM' },
    '45':  { startMin: 360, endMin: 1260, label: '5:45 AM – 9:00 PM' },
    '45C': { startMin: 360, endMin: 1260, label: '5:45 AM – 9:00 PM' },
    '51':  { startMin: 360, endMin: 1260, label: '6:00 AM – 9:30 PM' },
    '51A': { startMin: 360, endMin: 1260, label: '6:00 AM – 9:30 PM' },
    '44A': { startMin: 360, endMin: 1260, label: '6:00 AM – 9:00 PM' },
    '47B': { startMin: 360, endMin: 1260, label: '6:00 AM – 9:00 PM' },
    '10A': { startMin: 360, endMin: 1260, label: '6:15 AM – 8:15 PM' },
    '64':  { startMin: 360, endMin: 1260, label: '6:30 AM – 7:30 PM' },
    '42':  { startMin: 360, endMin: 1260, label: '5:45 AM – 9:30 PM' },
    '2':   { startMin: 360, endMin: 1260, label: '6:00 AM – 8:30 PM' },
    '41A': { startMin: 360, endMin: 1260, label: '6:15 AM – 8:00 PM' },
    '17':  { startMin: 360, endMin: 1260, label: '6:00 AM – 8:30 PM' },
    '6A':  { startMin: 360, endMin: 1260, label: '6:00 AM – 9:00 PM' },
    '16A': { startMin: 360, endMin: 1260, label: '6:15 AM – 8:15 PM' },
    '1B':  { startMin: 360, endMin: 1260, label: '6:00 AM – 9:00 PM' },
    'EXP-PTR': { startMin: 360, endMin: 1260, label: '5:30 AM – 10:00 PM' },
    'EXP-MDB': { startMin: 360, endMin: 1260, label: '6:00 AM – 8:30 PM' },
    'EXP-KRL': { startMin: 360, endMin: 1260, label: '6:05 AM – 8:30 PM' }
  };

  function getIstMinutesOfDay(ms) {
    const ist = new Date((typeof ms === 'number' ? ms : Date.now()) + 330 * 60000);
    return ist.getUTCHours() * 60 + ist.getUTCMinutes();
  }

  function formatMinsOfDay12h(minsOfDay) {
    const m = ((Math.round(minsOfDay) % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60);
    const min = m % 60;
    const ap = h24 >= 12 ? 'pm' : 'am';
    const h12 = h24 % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${ap}`;
  }

  function getRouteServiceWindow(bus) {
    const rNo = String((bus && bus.routeNo) || '').toUpperCase();
    const spec = ROUTE_SERVICE_HOURS[rNo];
    const startMin = (bus && typeof bus.serviceStartMin === 'number') ? bus.serviceStartMin : (spec ? spec.startMin : 360);
    const endMin = (bus && typeof bus.serviceEndMin === 'number') ? bus.serviceEndMin : (spec ? spec.endMin : 1230);
    const label = (bus && bus.serviceHoursLabel) || (spec ? spec.label : `${formatMinsOfDay12h(startMin).toUpperCase()} – ${formatMinsOfDay12h(endMin).toUpperCase()}`);
    return {
      startMin,
      endMin,
      label,
      firstBusStr: formatMinsOfDay12h(startMin).toUpperCase(),
      lastBusStr: formatMinsOfDay12h(endMin).toUpperCase()
    };
  }

  // 33 Preloaded Authentic Mangaluru Rural, City & Express Buses (with Realistic IST Operating Hours)
  function buildInitialBuses(nowMs) {
    // Snap base schedule clock to clean 5-minute marks (no artificial :13 or :47 departures!)
    const rawBaseMin = Math.floor(nowMs / 60000);
    const baseMin = Math.floor(rawBaseMin / 5) * 5;
    const istNowMin = getIstMinutesOfDay(nowMs);
    const fmt = (offsetMins) => {
      const d = new Date((baseMin + Math.round(offsetMins)) * 60000);
      return d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
    };
    const makeStops = (stopDefs, startOffsetMin) => {
      const snappedStart = Math.round(startOffsetMin / 5) * 5;
      return stopDefs.map((s) => ({
        name: s[0],
        km: s[1],
        offsetMin: snappedStart + s[2],
        schedTime: fmt(snappedStart + s[2])
      }));
    };

    const rawFleet = [
      {
        id: "bus_12A",
        routeNo: "12A",
        busNumber: "KA-19-D-4182",
        name: "Polali – State Bank Express",
        from: "Polali",
        to: "State Bank",
        status: "live",
        tripActive: true,
        stopIndex: 3,
        segmentProgress: 0.4,
        delayMins: 5,
        delayReason: "Traffic Jam",
        delayNote: "Slow bridge crossing near Gurupura",
        crowd: "Standing Room",
        crewRole: "Driver",
        crewName: "Prakash Gowda",
        crewPhone: "9880445120",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Polali", 0, 0], ["Addoor", 4.2, 5.2], ["Kaikamba", 7.8, 9.8], ["Gurupura", 11.0, 13.8],
          ["Vamanjoor", 15.6, 19.5], ["Kudupu", 17.8, 22.2], ["Kulshekar", 20.1, 25.1], ["Bikarnakatte", 22.0, 27.5],
          ["Nanthoor", 23.4, 29.2], ["Kadri", 24.9, 31.1], ["Mallikatte", 26.0, 32.5], ["Bunts Hostel", 27.2, 34],
          ["Jyothi Circle", 28.1, 35.1], ["State Bank", 29.8, 37.2]
        ], -16)
      },
      {
        id: "bus_12A_ret",
        routeNo: "12A",
        busNumber: "KA-19-D-4215",
        name: "State Bank – Vamanjoor – Polali",
        from: "State Bank",
        to: "Polali",
        status: "live",
        tripActive: true,
        stopIndex: 4,
        segmentProgress: 0.3,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Vijay Acharya",
        crewPhone: "9845771203",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 2.1], ["Bunts Hostel", 2.6, 3.2], ["Mallikatte", 3.8, 4.8],
          ["Kadri", 4.9, 6.1], ["Nanthoor", 6.4, 8], ["Bikarnakatte", 7.8, 9.8], ["Kulshekar", 9.7, 12.1],
          ["Kudupu", 12.0, 15], ["Vamanjoor", 14.2, 17.8], ["Gurupura", 18.8, 23.5], ["Kaikamba", 22.0, 27.5],
          ["Addoor", 25.6, 32], ["Polali", 29.8, 37.2]
        ], -10)
      },
      {
        id: "bus_3D",
        routeNo: "3D",
        busNumber: "KA-19-C-7742",
        name: "Permanki – State Bank Local",
        from: "Permanki",
        to: "State Bank",
        status: "live",
        tripActive: true,
        stopIndex: 1,
        segmentProgress: 0.5,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Conductor",
        crewName: "Naveen Rai",
        crewPhone: "9741082231",
        source: "driver_gps",
        passengerBeacons: 1,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Permanki", 0, 0], ["Ulaibettu", 3.4, 4.2], ["Vamanjoor", 6.8, 8.5], ["Kudupu", 9.0, 11.2],
          ["Kulshekar", 11.3, 14.1], ["Bikarnakatte", 13.2, 16.5], ["Nanthoor", 14.6, 18.2], ["Kadri", 16.1, 20.1],
          ["Bunts Hostel", 17.8, 22.2], ["Jyothi Circle", 18.7, 23.4], ["State Bank", 20.4, 25.5]
        ], -6)
      },
      {
        id: "bus_3A",
        routeNo: "3A",
        busNumber: "KA-19-D-1109",
        name: "Moodushedde – State Bank",
        from: "Moodushedde",
        to: "State Bank",
        status: "live",
        tripActive: true,
        stopIndex: 5,
        segmentProgress: 0.35,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Full",
        crewRole: "Driver",
        crewName: "Suresh Poojary",
        crewPhone: "9845231904",
        source: "driver_gps",
        passengerBeacons: 4,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Moodushedde", 0, 0], ["Vamanjoor", 3.5, 4.4], ["Kudupu", 5.7, 7.1], ["Kulshekar", 8.0, 10],
          ["Bikarnakatte", 9.9, 12.4], ["Nanthoor", 11.3, 14.1], ["Kadri", 12.8, 16], ["Mallikatte", 13.9, 17.4],
          ["Bendoorwell", 15.1, 18.9], ["Jyothi Circle", 16.3, 20.4], ["State Bank", 18.0, 22.5]
        ], -16)
      },
      {
        id: "bus_3",
        routeNo: "3",
        busNumber: "KA-19-F-2045",
        name: "Moodushedde – Falnir – State Bank",
        from: "Moodushedde",
        to: "State Bank",
        status: "delayed",
        tripActive: true,
        stopIndex: 0,
        segmentProgress: 0.15,
        delayMins: 120,
        delayReason: "Bus Breakdown",
        delayNote: "Clutch cable issue near Moodushedde; spare bus arranged",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Ramesh Shetty",
        crewPhone: "9845120341",
        source: "driver_gps",
        passengerBeacons: 0,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Moodushedde", 0, 0], ["Vamanjoor", 3.5, 4.4], ["Kudupu", 5.7, 7.1], ["Kulshekar", 8.0, 10],
          ["Bikarnakatte", 9.9, 12.4], ["Nanthoor", 11.3, 14.1], ["Kadri", 12.8, 16], ["Mallikatte", 13.9, 17.4],
          ["Bendoorwell", 15.1, 18.9], ["Falnir", 16.5, 20.6], ["State Bank", 18.2, 22.8]
        ], -1)
      },
      {
        id: "bus_22",
        routeNo: "22",
        busNumber: "KA-19-G-5521",
        name: "Bajpe – Vamanjoor – State Bank",
        from: "Bajpe",
        to: "State Bank",
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.25,
        delayMins: 20,
        delayReason: "Traffic Jam",
        delayNote: "Heavy lorry queue at Kaikamba cross",
        crowd: "Standing Room",
        crewRole: "Driver",
        crewName: "Dinesh Alva",
        crewPhone: "9845671239",
        source: "driver_gps",
        passengerBeacons: 1,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Bajpe", 0, 0], ["Kaikamba", 5.4, 6.8], ["Gurupura", 8.6, 10.8], ["Vamanjoor", 13.2, 16.5],
          ["Kulshekar", 17.7, 22.1], ["Bikarnakatte", 19.6, 24.5], ["Nanthoor", 21.0, 26.2], ["Mallikatte", 23.6, 29.5],
          ["Bunts Hostel", 24.8, 31], ["Jyothi Circle", 25.7, 32.1], ["State Bank", 27.4, 34.2]
        ], -12)
      },
      {
        id: "bus_12B",
        routeNo: "12B",
        busNumber: "KA-19-B-8830",
        name: "Kolthamajal – Polali – State Bank",
        from: "Kolthamajal",
        to: "State Bank",
        status: "scheduled",
        tripActive: false,
        notRunningToday: false,
        notRunningReason: "",
        isStationary: true,
        scheduledDepartMs: (baseMin - 5) * 60000,
        stopIndex: 0,
        segmentProgress: 0,
        delayMins: 0,
        delayReason: "",
        delayNote: "Scheduled today — scheduled service active (awaiting GPS) / not moving yet from Kolthamajal",
        crowd: "Seats Available",
        crewRole: "Conductor",
        crewName: "Harish Kulal",
        crewPhone: "9901556782",
        source: "schedule",
        passengerBeacons: 0,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Kolthamajal", 0, 0], ["Polali", 3.8, 4.8], ["Addoor", 8.0, 10], ["Kaikamba", 11.6, 14.5],
          ["Gurupura", 14.8, 18.5], ["Vamanjoor", 19.4, 24.2], ["Kudupu", 21.6, 27], ["Kulshekar", 23.9, 29.9],
          ["Bikarnakatte", 25.8, 32.2], ["Nanthoor", 27.2, 34], ["Kadri", 28.7, 35.9], ["Mallikatte", 29.8, 37.2],
          ["Bunts Hostel", 31.0, 38.8], ["Jyothi Circle", 31.9, 39.9], ["State Bank", 33.6, 42]
        ], -5)
      },
      {
        id: "bus_12C",
        routeNo: "12C",
        busNumber: "KA-19-B-8899",
        name: "Polali – Gurupura – State Bank (Special)",
        from: "Polali",
        to: "State Bank",
        status: "not_running",
        tripActive: false,
        notRunningToday: true,
        notRunningReason: "Not Scheduled Today",
        isStationary: true,
        stopIndex: 0,
        segmentProgress: 0,
        delayMins: 0,
        delayReason: "Not Running Today",
        delayNote: "Holiday / maintenance — this special trip is not going today. Take Route 12A instead.",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Service Suspended",
        crewPhone: "9800000012",
        source: "schedule",
        passengerBeacons: 0,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Polali", 0, 0], ["Addoor", 4.2, 5.2], ["Kaikamba", 7.8, 9.8], ["Gurupura", 11.0, 13.8],
          ["Vamanjoor", 15.6, 19.5], ["Kudupu", 17.8, 22.2], ["Kulshekar", 20.1, 25.1], ["Bikarnakatte", 22.0, 27.5],
          ["Nanthoor", 23.4, 29.2], ["Kadri", 24.9, 31.1], ["Bunts Hostel", 27.2, 34], ["Jyothi Circle", 28.1, 35.1],
          ["State Bank", 29.8, 37.2]
        ], 0)
      },
      {
        id: "bus_3A_ret",
        routeNo: "3A",
        busNumber: "KA-19-E-6310",
        name: "State Bank – Vamanjoor – Moodushedde",
        from: "State Bank",
        to: "Moodushedde",
        status: "live",
        tripActive: true,
        stopIndex: 3,
        segmentProgress: 0.5,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Standing Room",
        crewRole: "Conductor",
        crewName: "Santosh Devadiga",
        crewPhone: "9611245890",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 2.1], ["Bendoorwell", 2.9, 3.6], ["Mallikatte", 4.1, 5.1],
          ["Kadri", 5.2, 6.5], ["Nanthoor", 6.7, 8.4], ["Bikarnakatte", 8.1, 10.1], ["Kulshekar", 10.0, 12.5],
          ["Kudupu", 12.3, 15.4], ["Vamanjoor", 14.5, 18.1], ["Moodushedde", 18.0, 22.5]
        ], -8)
      },
      {
        id: "bus_14A",
        routeNo: "14A",
        busNumber: "KA-19-C-3018",
        name: "State Bank – KPT – Bondel",
        from: "State Bank",
        to: "Bondel",
        status: "live",
        tripActive: true,
        stopIndex: 3,
        segmentProgress: 0.4,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Conductor",
        crewName: "Roshan D'Souza",
        crewPhone: "9844761205",
        source: "driver_gps",
        passengerBeacons: 3,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 2.1], ["Bendoorwell", 2.9, 3.6], ["Mallikatte", 4.1, 5.1],
          ["Kadri", 5.2, 6.5], ["Nanthoor", 6.7, 8.4], ["KPT", 8.0, 10], ["Yeyyadi", 9.6, 12],
          ["Konchadi", 11.2, 14], ["Bondel", 13.0, 16.2]
        ], -8)
      },
      {
        id: "bus_14B",
        routeNo: "14B",
        busNumber: "KA-19-C-3024",
        name: "Bondel – KPT – State Bank",
        from: "Bondel",
        to: "State Bank",
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.45,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Standing Room",
        crewRole: "Driver",
        crewName: "Nitesh Salian",
        crewPhone: "9741903312",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Bondel", 0, 0], ["Konchadi", 1.8, 2.2], ["Yeyyadi", 3.4, 4.2], ["KPT", 5.0, 6.2],
          ["Nanthoor", 6.3, 7.9], ["Kadri", 7.8, 9.8], ["Mallikatte", 8.9, 11.1], ["Bendoorwell", 10.1, 12.6],
          ["Falnir", 11.4, 14.2], ["State Bank", 13.0, 16.2]
        ], -7)
      },
      {
        id: "bus_15",
        routeNo: "15",
        busNumber: "KA-19-F-8812",
        name: "State Bank – Kuloor – Surathkal",
        from: "State Bank",
        to: "Surathkal",
        status: "live",
        tripActive: true,
        stopIndex: 3,
        segmentProgress: 0.55,
        delayMins: 10,
        delayReason: "Traffic Jam",
        delayNote: "Slow moving traffic near Kuloor Bridge",
        crowd: "Standing Room",
        crewRole: "Driver",
        crewName: "Mahesh Amin",
        crewPhone: "9845812240",
        source: "driver_gps",
        passengerBeacons: 5,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["PVS Circle", 1.8, 2.2], ["Ballalbagh", 3.1, 3.9], ["Lalbagh", 4.3, 5.4],
          ["Ladyhill", 5.6, 7], ["Kuloor", 9.0, 11.2], ["Baikampady", 13.4, 16.8], ["Panambur", 15.8, 19.8],
          ["Surathkal", 19.6, 24.5]
        ], -10)
      },
      {
        id: "bus_45",
        routeNo: "45",
        busNumber: "KA-19-F-9104",
        name: "Surathkal – Panambur – State Bank",
        from: "Surathkal",
        to: "State Bank",
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.3,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Conductor",
        crewName: "Umesh Suvarna",
        crewPhone: "9740118923",
        source: "driver_gps",
        passengerBeacons: 3,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Surathkal", 0, 0], ["Panambur", 3.8, 4.8], ["Baikampady", 6.2, 7.8], ["Kuloor", 10.6, 13.2],
          ["Kottara Chowki", 12.8, 16], ["Urva Store", 14.0, 17.5], ["Ladyhill", 15.1, 18.9], ["Lalbagh", 16.4, 20.5],
          ["PVS Circle", 18.2, 22.8], ["State Bank", 20.0, 25]
        ], -11)
      },
      {
        id: "bus_51",
        routeNo: "51",
        busNumber: "KA-19-G-4410",
        name: "State Bank – Deralakatte – Konaje",
        from: "State Bank",
        to: "Konaje",
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.6,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Full",
        crewRole: "Driver",
        crewName: "Ganesh Kotian",
        crewPhone: "9900412388",
        source: "driver_gps",
        passengerBeacons: 6,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 2.1], ["Kankanady", 3.4, 4.2], ["Pumpwell", 4.9, 6.1],
          ["Thokkottu", 10.2, 12.8], ["Deralakatte", 14.8, 18.5], ["Mangalore University", 17.6, 22], ["Konaje", 19.5, 24.4]
        ], -8)
      },
      {
        id: "bus_51A",
        routeNo: "51A",
        busNumber: "KA-19-G-4422",
        name: "Konaje – Mangalore Univ – State Bank",
        from: "Konaje",
        to: "State Bank",
        status: "live",
        tripActive: true,
        stopIndex: 1,
        segmentProgress: 0.5,
        delayMins: 15,
        delayReason: "Roadblock / Rain",
        delayNote: "Heavy rain & slow traffic near Pumpwell flyover",
        crowd: "Standing Room",
        crewRole: "Driver",
        crewName: "Sharath Karkera",
        crewPhone: "9845099812",
        source: "driver_gps",
        passengerBeacons: 4,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Konaje", 0, 0], ["Mangalore University", 1.9, 2.4], ["Deralakatte", 4.7, 5.9], ["Thokkottu", 9.3, 11.6],
          ["Pumpwell", 14.6, 18.2], ["Kankanady", 16.1, 20.1], ["Jyothi Circle", 17.8, 22.2], ["State Bank", 19.5, 24.4]
        ], -6)
      },
      {
        id: "bus_44A",
        routeNo: "44A",
        busNumber: "KA-19-B-6120",
        name: "State Bank – Thokkottu – Ullal – Someshwar",
        from: "State Bank",
        to: "Someshwar",
        status: "live",
        tripActive: true,
        stopIndex: 3,
        segmentProgress: 0.25,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Conductor",
        crewName: "Iqbal Ullal",
        crewPhone: "9741332018",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 2.1], ["Kankanady", 3.4, 4.2], ["Pumpwell", 4.9, 6.1],
          ["Thokkottu", 10.2, 12.8], ["Ullal", 13.4, 16.8], ["Someshwar", 16.2, 20.2]
        ], -10)
      },
      {
        id: "bus_47B",
        routeNo: "47B",
        busNumber: "KA-19-D-7501",
        name: "State Bank – Kavoor – Bajpe Airport",
        from: "State Bank",
        to: "Bajpe Airport",
        status: "live",
        tripActive: true,
        stopIndex: 4,
        segmentProgress: 0.4,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Jagadish Bangera",
        crewPhone: "9845328871",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["PVS Circle", 1.8, 2.2], ["Lalbagh", 3.9, 4.9], ["KSRTC Bejai", 5.0, 6.2],
          ["Kottara Cross", 7.4, 9.2], ["Kuntikana", 8.6, 10.8], ["Kavoor", 11.4, 14.2], ["Maravoor", 14.5, 18.1],
          ["Bajpe", 17.8, 22.2], ["Bajpe Airport", 20.1, 25.1]
        ], -14)
      },
      {
        id: "bus_10A",
        routeNo: "10A",
        busNumber: "KA-19-E-5190",
        name: "State Bank – Pumpwell – Padil – Adyar",
        from: "State Bank",
        to: "Adyar",
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.35,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Standing Room",
        crewRole: "Conductor",
        crewName: "Lohith Poojary",
        crewPhone: "9611784320",
        source: "driver_gps",
        passengerBeacons: 1,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 2.1], ["Kankanady", 3.4, 4.2], ["Pumpwell", 4.9, 6.1],
          ["Nagori", 6.4, 8], ["Padil", 8.9, 11.1], ["Adyar", 12.6, 15.8]
        ], -7)
      },
      {
        id: "bus_64",
        routeNo: "64",
        busNumber: "KA-19-F-6409",
        name: "Moodushedde – Vamanjoor – Bondel – Surathkal",
        from: "Moodushedde",
        to: "Surathkal",
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.45,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Conductor",
        crewName: "Deepak Bhandary",
        crewPhone: "9886234109",
        source: "driver_gps",
        passengerBeacons: 3,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Moodushedde", 0, 0], ["Vamanjoor", 3.5, 4.4], ["Kudupu", 5.7, 7.1], ["Bikarnakatte", 9.9, 12.4],
          ["Nanthoor", 11.3, 14.1], ["KPT", 12.6, 15.8], ["Yeyyadi", 14.2, 17.8], ["Bondel", 16.5, 20.6],
          ["Kavoor", 18.8, 23.5], ["Kuloor", 22.1, 27.6], ["Panambur", 26.8, 33.5], ["Surathkal", 30.6, 38.2]
        ], -9)
            },
      {
        id: "bus_42",
        routeNo: "42",
        busNumber: "KA-19-G-4201",
        name: "Talapady – Thokkottu – State Bank",
        from: "Talapady",
        to: "State Bank",
        freqMin: 10,
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.4,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Standing Room",
        crewRole: "Driver",
        crewName: "Route 42 Crew",
        crewPhone: "9800000042",
        source: "driver_gps",
        passengerBeacons: 4,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Talapady", 0, 0], ["Someshwar", 3.4, 4.5], ["Thokkottu", 7.1, 9.2], ["Pumpwell", 12.4, 15.8],
          ["Kankanady", 13.9, 17.8], ["Jyothi Circle", 15.6, 20.0], ["State Bank", 17.3, 22.2]
        ], -9)
      },
      {
        id: "bus_45C",
        routeNo: "45C",
        busNumber: "KA-19-F-4512",
        name: "Katipalla – Surathkal – State Bank",
        from: "Katipalla",
        to: "State Bank",
        freqMin: 10,
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.35,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Conductor",
        crewName: "Route 45C Crew",
        crewPhone: "9800000045",
        source: "driver_gps",
        passengerBeacons: 3,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Katipalla", 0, 0], ["Surathkal", 4.1, 5.2], ["Panambur", 7.9, 10.0], ["Kuloor", 14.5, 18.2],
          ["Kottara Chowki", 16.7, 21.0], ["Lalbagh", 20.3, 25.5], ["PVS Circle", 22.1, 27.8], ["State Bank", 23.9, 30.0]
        ], -10)
      },
      {
        id: "bus_2",
        routeNo: "2",
        busNumber: "KA-19-D-0209",
        name: "Mukka NITK – Surathkal – State Bank",
        from: "Mukka",
        to: "State Bank",
        freqMin: 120,
        status: "live",
        tripActive: true,
        stopIndex: 1,
        segmentProgress: 0.5,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Route 2 Crew",
        crewPhone: "9800000002",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Mukka", 0, 0], ["Surathkal", 4.2, 5.4], ["Baikampady", 10.4, 13.0], ["Kuloor", 14.8, 18.5],
          ["Ladyhill", 18.2, 22.8], ["Lalbagh", 19.5, 24.4], ["State Bank", 23.4, 29.5]
        ], -6)
      },
      {
        id: "bus_41A",
        routeNo: "41A",
        busNumber: "KA-19-F-4108",
        name: "Chelairpadavu – Surathkal – State Bank",
        from: "Chelairpadavu",
        to: "State Bank",
        freqMin: 30,
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.25,
        delayMins: 5,
        delayReason: "Traffic Jam",
        delayNote: "Slow highway merge near Kuloor",
        crowd: "Standing Room",
        crewRole: "Driver",
        crewName: "Route 41A Crew",
        crewPhone: "9800000041",
        source: "driver_gps",
        passengerBeacons: 1,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Chelairpadavu", 0, 0], ["Katipalla", 3.2, 4.2], ["Surathkal", 7.3, 9.4], ["Kuloor", 17.9, 22.5],
          ["Kottara Cross", 20.5, 25.8], ["Lalbagh", 23.1, 29.0], ["State Bank", 27.0, 34.0]
        ], -11)
      },
      {
        id: "bus_17",
        routeNo: "17",
        busNumber: "KA-19-C-1704",
        name: "Kunjathbail – Kavoor – State Bank",
        from: "Kunjathbail",
        to: "State Bank",
        freqMin: 30,
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.4,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Route 17 Crew",
        crewPhone: "9800000017",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Kunjathbail", 0, 0], ["Kavoor", 2.2, 3.0], ["Kuntikana", 5.0, 6.5], ["KSRTC Bejai", 7.4, 9.5],
          ["Lalbagh", 8.5, 11.0], ["PVS Circle", 10.6, 13.6], ["State Bank", 12.4, 16.0]
        ], -8)
      },
      {
        id: "bus_6A",
        routeNo: "6A",
        busNumber: "KA-19-C-0612",
        name: "Shaktinagar – Kulshekar – State Bank",
        from: "Shaktinagar",
        to: "State Bank",
        freqMin: 15,
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.45,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Standing Room",
        crewRole: "Conductor",
        crewName: "Route 6A Crew",
        crewPhone: "9800000006",
        source: "driver_gps",
        passengerBeacons: 3,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Shaktinagar", 0, 0], ["Kulshekar", 2.1, 2.8], ["Bikarnakatte", 4.0, 5.2], ["Nanthoor", 5.4, 7.0],
          ["Kadri", 6.9, 9.0], ["Mallikatte", 8.0, 10.4], ["Jyothi Circle", 10.1, 13.0], ["State Bank", 11.8, 15.2]
        ], -6)
      },
      {
        id: "bus_16A",
        routeNo: "16A",
        busNumber: "KA-19-B-1609",
        name: "Sulthan Battery – Kudroli – State Bank",
        from: "Sulthan Battery",
        to: "State Bank",
        freqMin: 30,
        status: "live",
        tripActive: true,
        stopIndex: 1,
        segmentProgress: 0.6,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Route 16A Crew",
        crewPhone: "9800000016",
        source: "driver_gps",
        passengerBeacons: 1,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Sulthan Battery", 0, 0], ["Mannagudda", 2.0, 2.8], ["Kudroli", 3.1, 4.4], ["Car Street", 4.3, 6.0],
          ["State Bank", 5.6, 8.0]
        ], -4)
      },
      {
        id: "bus_1B",
        routeNo: "1B",
        busNumber: "KA-19-B-0118",
        name: "Kodikal – Ladyhill – State Bank",
        from: "Kodikal",
        to: "State Bank",
        freqMin: 15,
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.35,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Route 1B Crew",
        crewPhone: "9800000001",
        source: "driver_gps",
        passengerBeacons: 2,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Kodikal", 0, 0], ["Urva Store", 1.6, 2.2], ["Ladyhill", 2.7, 3.8], ["Lalbagh", 4.0, 5.5],
          ["Ballalbagh", 5.2, 7.0], ["PVS Circle", 6.5, 8.8], ["State Bank", 8.3, 11.2]
        ], -5)
      },
      {
        id: "bus_EXP_PTR",
        routeNo: "EXP-PTR",
        busNumber: "KA-19-AA-7012",
        name: "Mangaluru – BC Road – Puttur Express",
        from: "State Bank",
        to: "Puttur",
        isExpress: true,
        freqMin: 15,
        status: "live",
        tripActive: true,
        stopIndex: 7,
        segmentProgress: 0.35,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Rajesh Hegde",
        crewPhone: "9845612900",
        source: "driver_gps",
        passengerBeacons: 5,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 3.0], ["Kankanady", 3.4, 5.5], ["Pumpwell", 4.9, 8.0],
          ["Nagori", 6.4, 10.5], ["Padil", 8.9, 14.0], ["Adyar", 12.6, 19.0], ["Farangipete", 16.5, 24.0],
          ["BC Road", 24.8, 34.0], ["Bantwal", 26.6, 37.0], ["Kalladka", 32.8, 45.0], ["Mani", 39.2, 53.0],
          ["Kabaka", 49.0, 65.0], ["Puttur", 52.4, 70.0]
        ], -26)
      },
      {
        id: "bus_EXP_PTR_ret",
        routeNo: "EXP-PTR",
        busNumber: "KA-19-AA-7018",
        name: "Puttur – BC Road – Mangaluru Express",
        from: "Puttur",
        to: "State Bank",
        isExpress: true,
        freqMin: 15,
        status: "live",
        tripActive: true,
        stopIndex: 3,
        segmentProgress: 0.45,
        delayMins: 5,
        delayReason: "Traffic Jam",
        delayNote: "Highway flyover work near Kalladka",
        crowd: "Standing Room",
        crewRole: "Conductor",
        crewName: "Praveen Rai",
        crewPhone: "9845612918",
        source: "driver_gps",
        passengerBeacons: 4,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Puttur", 0, 0], ["Kabaka", 3.4, 5.0], ["Mani", 13.2, 17.0], ["Kalladka", 19.6, 25.0],
          ["Bantwal", 25.8, 33.0], ["BC Road", 27.6, 36.0], ["Farangipete", 35.9, 46.0], ["Adyar", 39.8, 51.0],
          ["Padil", 43.5, 56.0], ["Nagori", 46.0, 59.5], ["Pumpwell", 47.5, 62.0], ["Kankanady", 49.0, 64.5],
          ["Jyothi Circle", 50.7, 67.0], ["State Bank", 52.4, 70.0]
        ], -28)
      },
      {
        id: "bus_EXP_MDB",
        routeNo: "EXP-MDB",
        busNumber: "KA-19-AA-8104",
        name: "Mangaluru – Vamanjoor – Moodbidri Express",
        from: "State Bank",
        to: "Moodbidri",
        isExpress: true,
        freqMin: 10,
        status: "live",
        tripActive: true,
        stopIndex: 8,
        segmentProgress: 0.4,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Driver",
        crewName: "Kiran Kamath",
        crewPhone: "9741289450",
        source: "driver_gps",
        passengerBeacons: 4,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 2.5], ["Bunts Hostel", 2.6, 4.0], ["Nanthoor", 6.4, 9.0],
          ["Bikarnakatte", 7.8, 11.0], ["Kulshekar", 9.7, 13.5], ["Kudupu", 12.0, 16.5], ["Vamanjoor", 14.2, 19.5],
          ["Gurupura", 18.8, 25.0], ["Kaikamba", 22.0, 29.0], ["Ganjimutt", 24.8, 33.0], ["Yedapadavu", 28.6, 38.0],
          ["Mijar", 31.8, 42.5], ["Moodbidri", 34.8, 47.0]
        ], -27)
      },
      {
        id: "bus_EXP_MDB_ret",
        routeNo: "EXP-MDB",
        busNumber: "KA-19-AA-8109",
        name: "Moodbidri – Vamanjoor – Mangaluru Express",
        from: "Moodbidri",
        to: "State Bank",
        isExpress: true,
        freqMin: 10,
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.35,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Standing Room",
        crewRole: "Conductor",
        crewName: "Dheeraj Jain",
        crewPhone: "9741289499",
        source: "driver_gps",
        passengerBeacons: 5,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Moodbidri", 0, 0], ["Mijar", 3.0, 4.5], ["Yedapadavu", 6.2, 9.0], ["Ganjimutt", 10.0, 14.0],
          ["Kaikamba", 12.8, 18.0], ["Gurupura", 16.0, 22.0], ["Vamanjoor", 20.6, 27.5], ["Kudupu", 22.8, 30.5],
          ["Kulshekar", 25.1, 33.5], ["Bikarnakatte", 27.0, 36.0], ["Nanthoor", 28.4, 38.0], ["Bunts Hostel", 32.2, 43.0],
          ["Jyothi Circle", 33.1, 44.5], ["State Bank", 34.8, 47.0]
        ], -10)
      },
      {
        id: "bus_EXP_KRL",
        routeNo: "EXP-KRL",
        busNumber: "KA-20-AB-9205",
        name: "Mangaluru – Moodbidri – Karkala Express",
        from: "State Bank",
        to: "Karkala",
        isExpress: true,
        freqMin: 15,
        status: "live",
        tripActive: true,
        stopIndex: 9,
        segmentProgress: 0.3,
        delayMins: 0,
        delayReason: "",
        delayNote: "",
        crowd: "Seats Available",
        crewRole: "Conductor",
        crewName: "Mahesh Bhat",
        crewPhone: "9880317642",
        source: "driver_gps",
        passengerBeacons: 6,
        lastUpdated: nowMs,
        stops: makeStops([
          ["State Bank", 0, 0], ["Jyothi Circle", 1.7, 2.5], ["Nanthoor", 6.4, 9.0], ["Kulshekar", 9.7, 13.5],
          ["Vamanjoor", 14.2, 19.5], ["Gurupura", 18.8, 25.0], ["Kaikamba", 22.0, 29.0], ["Ganjimutt", 24.8, 33.0],
          ["Yedapadavu", 28.6, 38.0], ["Mijar", 31.8, 42.5], ["Moodbidri", 34.8, 47.0], ["Belvai", 42.2, 56.5],
          ["Sanoor", 48.0, 64.0], ["Karkala", 53.2, 71.0]
        ], -44)
      },
      {
        id: "bus_EXP_KRL_ret",
        routeNo: "EXP-KRL",
        busNumber: "KA-20-AB-9211",
        name: "Karkala – Moodbidri – Mangaluru Express",
        from: "Karkala",
        to: "State Bank",
        isExpress: true,
        freqMin: 15,
        status: "live",
        tripActive: true,
        stopIndex: 2,
        segmentProgress: 0.4,
        delayMins: 5,
        delayReason: "Traffic Jam",
        delayNote: "Peak student boarding near Moodbidri & Mijar",
        crowd: "Standing Room",
        crewRole: "Driver",
        crewName: "Uday Shetty",
        crewPhone: "9880317690",
        source: "driver_gps",
        passengerBeacons: 4,
        lastUpdated: nowMs,
        stops: makeStops([
          ["Karkala", 0, 0], ["Sanoor", 5.2, 7.0], ["Belvai", 11.0, 14.5], ["Moodbidri", 18.4, 24.0],
          ["Mijar", 21.4, 28.5], ["Yedapadavu", 24.6, 33.0], ["Ganjimutt", 28.4, 38.0], ["Kaikamba", 31.2, 42.0],
          ["Gurupura", 34.4, 46.0], ["Vamanjoor", 39.0, 51.5], ["Kulshekar", 43.5, 57.5], ["Nanthoor", 46.8, 62.0],
          ["Jyothi Circle", 51.5, 68.5], ["State Bank", 53.2, 71.0]
        ], -16)
      }
    ];

    return rawFleet.map((b) => {
      const win = getRouteServiceWindow(b);
      b.serviceStartMin = win.startMin;
      b.serviceEndMin = win.endMin;
      b.serviceHoursLabel = win.label;
      b.crewPhoto = b.crewPhoto || '';
      b.busImage = b.busImage || '';

      // Enforce real Mangaluru operating hours (no fake 9:13 PM / midnight rural/city buses!)
      const isOutsideHours = (istNowMin < win.startMin) || (istNowMin > win.endMin);
      if (isOutsideHours && !b.notRunningToday) {
        b.tripActive = false;
        b.status = 'live';
        b.isStationary = true;
        b.stopIndex = 0;
        b.segmentProgress = 0;
        b.delayMins = 0;
        b.delayReason = '';
        b.delayNote = istNowMin > win.endMin
          ? `Last bus departed at ${win.lastBusStr}. Next bus tomorrow at ${win.firstBusStr}.`
          : `First bus starts today at ${win.firstBusStr} (${win.label}).`;
        // Set stop timetable cleanly to the next scheduled first bus departure
        if (Array.isArray(b.stops)) {
          const baseFirst = win.startMin;
          const originOff = Number(b.stops[0] ? b.stops[0].offsetMin : 0);
          b.stops = b.stops.map((st) => {
            const relMin = Math.max(0, Number(st.offsetMin || 0) - originOff);
            return { ...st, offsetMin: relMin, schedTime: formatMinsOfDay12h(baseFirst + relMin) };
          });
        }
      }
      return b;
    });
  }

  function safeGetStorage(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (_) { return fallback; }
  }

  function safeSetStorage(key, val) {
    try { localStorage.setItem(key, val); } catch (_) {}
  }

  function safeRemoveStorage(key) {
    try { localStorage.removeItem(key); } catch (_) {}
  }

  // Automatically remove old/unwanted cache data from earlier app versions
  function purgeLegacyCaches() {
    const keepKeys = new Set([
      ACTIVE_CACHE_KEY,
      'wimb_student_recents_v2',
      'wimb_server_url_v1',
      'wimb_voice_alerts_v1',
      'wimb_lang_v1',
      'wimb_driver_session_v2',
      'wimb_driver_session_v3',
      'wimb_local_crew_accounts_v1',
      'wimb_driver_offline_queue_v2',
      'wimb_student_beacon_queue_v2',
      'wimb_ai_predict_cache_v1',
      'wimb_qr_custom_base_v1',
      'wimb_sunlight_mode_v1',
      'wimb_large_text_v1',
      'wimb_crew_profiles_v1'
    ]);
    try {
      const keysToDelete = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('wimb_') && !keepKeys.has(k)) {
          keysToDelete.push(k);
        }
      }
      keysToDelete.forEach((k) => localStorage.removeItem(k));
    } catch (_) {}

    if (typeof caches !== 'undefined' && caches && typeof caches.keys === 'function') {
      caches.keys().then((names) => {
        names.forEach((name) => {
          if ((name.startsWith('where-is-my-bus-') || name.startsWith('namma-bus-')) && name !== 'namma-bus-v30') {
            caches.delete(name).catch(() => {});
          }
        });
      }).catch(() => {});
    }
  }

  const KN_LETTER_MAP = {
    A: 'ಎ', B: 'ಬಿ', C: 'ಸಿ', D: 'ಡಿ', E: 'ಇ', F: 'ಎಫ್', G: 'ಜಿ', H: 'ಎಚ್',
    I: 'ಐ', J: 'ಜೆ', K: 'ಕೆ', L: 'ಎಲ್', M: 'ಎಂ', N: 'ಎನ್', O: 'ಒ', P: 'ಪಿ',
    Q: 'ಕ್ಯೂ', R: 'ಆರ್', S: 'ಎಸ್', T: 'ಟಿ', U: 'ಯು', V: 'ವಿ', W: 'ಡಬ್ಲ್ಯೂ',
    X: 'ಎಕ್ಸ್', Y: 'ವೈ', Z: 'ಝೆಡ್'
  };

  // Converts route codes like "12A" -> "12 ಎ", "3D" -> "3 ಡಿ" so Kannada TTS stays 100% pure Kannada
  function formatRouteNoForKannada(routeNo) {
    return String(routeNo || '').trim().toUpperCase().replace(/([A-Z])/g, (_, ch) => ` ${KN_LETTER_MAP[ch] || ch}`).replace(/\s+/g, ' ').trim();
  }

  // Pure Kannada speech sanitizer: strips AM/PM, time-of-day words, and stray Latin letters
  function sanitizeKannadaSpeech(text) {
    return String(text || '')
      .replace(/\b(a\.?m\.?|p\.?m\.?)\b/gi, '')
      .replace(/(ಬೆಳಿಗ್ಗೆ|ಬೆಳಗ್ಗೆ|ರಾತ್ರಿ|ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ)/g, '')
      .replace(/\b([0-9]+)([A-Za-z])\b/g, (_, num, ch) => `${num} ${KN_LETTER_MAP[ch.toUpperCase()] || ''}`)
      .replace(/[A-Za-z]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Pure English speech sanitizer: strips any stray Kannada script characters so English TTS never mixes languages
  function sanitizeEnglishSpeech(text) {
    return String(text || '')
      .replace(/[\u0C80-\u0CFF]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function findBusesByNumber(busesList, rawQuery, preferredFrom) {
    const q = String(rawQuery || '').trim();
    if (!q || !Array.isArray(busesList)) return [];
    const qLow = q.toLowerCase();
    const qCompact = qLow.replace(/[^a-z0-9]/g, '');
    const prefLow = String(preferredFrom || '').trim().toLowerCase();

    return busesList
      .filter((b) => b && b.id && Array.isArray(b.stops) && b.stops.length >= 2)
      .map((b) => {
        const routeLow = String(b.routeNo || '').toLowerCase();
        const routeCompact = routeLow.replace(/[^a-z0-9]/g, '');
        const regLow = String(b.busNumber || '').toLowerCase();
        const regCompact = regLow.replace(/[^a-z0-9]/g, '');
        const nameLow = String(b.name || '').toLowerCase();
        let score = 0;

        if (regLow === qLow || (qCompact && regCompact === qCompact)) score = 130;
        else if (routeLow === qLow || (qCompact && routeCompact === qCompact)) score = 115;
        else if (qCompact.length >= 3 && regCompact.endsWith(qCompact)) score = 105;
        else if (qCompact && routeCompact.startsWith(qCompact)) score = 92;
        else if (qCompact.length >= 2 && regCompact.includes(qCompact)) score = 82;
        else if (nameLow.includes(qLow)) score = 74;
        else if (String(b.from || '').toLowerCase().includes(qLow) || String(b.to || '').toLowerCase().includes(qLow)) score = 70;

        if (score > 0 && prefLow && b.stops.some((st) => st.name.toLowerCase() === prefLow)) {
          score += 12;
        }
        return { bus: b, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
  }


  // Scroll-safe mobile tap handler for autocomplete dropdown lists:
  // Distinguishes vertical touch scrolling (>8px finger movement) from deliberate taps so
  // mobile users can scroll bus lists freely without accidentally clicking the wrong bus!
  function bindTapSafeSelection(container, itemSelector, onSelect) {
    if (!container || typeof onSelect !== 'function') return;
    let startX = 0;
    let startY = 0;
    let moved = false;

    container.querySelectorAll(itemSelector).forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        startX = e.clientX || 0;
        startY = e.clientY || 0;
        moved = false;
      }, { passive: true });

      el.addEventListener('pointermove', (e) => {
        if (Math.hypot((e.clientX || 0) - startX, (e.clientY || 0) - startY) > 8) {
          moved = true;
        }
      }, { passive: true });

      el.addEventListener('click', (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        onSelect(el, e);
      });
    });
  }

  function normalizeBusNo(str) {
    return String(str || '').trim().toUpperCase().replace(/\s+/g, '-');
  }

  // =========================================================================
  // PURE BILINGUAL VOICE PACK (Strict Kannada -> Pure English, ZERO Hindi!)
  // Automatically speaks pure Kannada first, then repeats in pure English.
  // =========================================================================
  const METRO_VOICE_ENABLED_KEY = 'wimb_voice_alerts_v1';
  const SERVER_URL_STORAGE_KEY = 'wimb_server_url_v1';

  const REASON_KN_MAP = {
    'Bus Breakdown': 'ಬಸ್ ಕೆಟ್ಟುಹೋಗಿದೆ',
    'Traffic Jam': 'ಸಂಚಾರ ದಟ್ಟಣೆ ಇದೆ',
    'Roadblock / Rain': 'ರಸ್ತೆ ತಡೆ ಅಥವಾ ಮಳೆ ಇದೆ',
    'Delayed Start': 'ಬಸ್ ತಡವಾಗಿ ಹೊರಟಿದೆ',
    'Not Running Today': 'ಇಂದು ಬಸ್ ಸಂಚಾರ ಇಲ್ಲ',
    'Not Scheduled Today': 'ಇಂದು ಬಸ್ ನಿಗದಿಯಾಗಿಲ್ಲ',
    'Holiday / Sunday': 'ರಜಾದಿನ ಕಾರಣ ಇಂದು ಬಸ್ ಇಲ್ಲ',
    'Maintenance / Repair': 'ದುರಸ್ತಿ ಕಾರಣ ಇಂದು ಬಸ್ ಇಲ್ಲ',
    'No Driver / Crew': 'ಚಾಲಕರು ಲಭ್ಯವಿಲ್ಲ',
    'Strike / Bandh': 'ಬಂದ್ ಕಾರಣ ಇಂದು ಬಸ್ ಇಲ್ಲ'
  };

  const NOTE_KN_MAP = {
    'Slow bridge crossing near Gurupura': 'ಗುರುಪುರ ಸೇತುವೆ ಬಳಿ ವಾಹನ ಸಂಚಾರ ನಿಧಾನವಾಗಿದೆ.',
    'Clutch cable issue near Moodushedde; spare bus arranged': 'ಮೂಡುಶೆಡ್ಡೆ ಬಳಿ ಕ್ಲಚ್ ಕೇಬಲ್ ಸಮಸ್ಯೆ ಆಗಿದೆ, ಬದಲಿ ಬಸ್ ವ್ಯವಸ್ಥೆ ಮಾಡಲಾಗಿದೆ.',
    'Heavy lorry queue at Kaikamba cross': 'ಕೈಕಂಬ ಕ್ರಾಸ್ ಬಳಿ ಲಾರಿಗಳ ಸಾಲು ನಿಂತಿದೆ.',
    'Traffic reported by student on board': 'ಮಾರ್ಗದಲ್ಲಿ ಸಂಚಾರ ದಟ್ಟಣೆ ವರದಿಯಾಗಿದೆ.',
    'Heavy traffic reported by student': 'ಮಾರ್ಗದಲ್ಲಿ ಭಾರೀ ಸಂಚಾರ ದಟ್ಟಣೆ ಇದೆ.',
    'Roadblock or heavy rain reported': 'ರಸ್ತೆ ತಡೆ ಅಥವಾ ಭಾರೀ ಮಳೆ ವರದಿಯಾಗಿದೆ.',
    'Bus breakdown reported by student on board': 'ಮಾರ್ಗದಲ್ಲಿ ಬಸ್ ತಾಂತ್ರಿಕ ದೋಷ ವರದಿಯಾಗಿದೆ.',
    'Slow moving traffic near Kuloor Bridge': 'ಕೂಳೂರು ಸೇತುವೆ ಬಳಿ ವಾಹನ ಸಂಚಾರ ನಿಧಾನವಾಗಿದೆ.',
    'Heavy rain & slow traffic near Pumpwell flyover': 'ಪಂಪ್‌ವೆಲ್ ಫ್ಲೈಓವರ್ ಬಳಿ ಮಳೆ ಹಾಗೂ ಸಂಚಾರ ದಟ್ಟಣೆ ಇದೆ.'
  };

  function getStopKannadaName(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    const found = STOP_CATALOG.find((x) => x.name.toLowerCase() === clean.toLowerCase());
    return found && found.kn ? found.kn : 'ನಿಲ್ದಾಣ';
  }

  function formatMetroDuration(mins, targetLang) {
    const m = Math.max(0, Math.round(mins || 0));
    const hrs = Math.floor(m / 60);
    const rem = m % 60;
    if (targetLang === 'kn') {
      if (hrs > 0 && rem > 0) return `${hrs} ಗಂಟೆ ${rem} ನಿಮಿಷ`;
      if (hrs > 0) return `${hrs} ಗಂಟೆ`;
      return `${m} ನಿಮಿಷ`;
    }
    if (hrs > 0 && rem > 0) return `${hrs} hour${hrs > 1 ? 's' : ''} and ${rem} minute${rem > 1 ? 's' : ''}`;
    if (hrs > 0) return `${hrs} hour${hrs > 1 ? 's' : ''}`;
    return `${m} minute${m !== 1 ? 's' : ''}`;
  }

  // Exact clock time in Kannada WITHOUT AM/PM (never says ratri or beligge)
  function formatKannadaTime(minsFromNow) {
    const d = new Date(Date.now() + Number(minsFromNow || 0) * 60000);
    let h = d.getHours() % 12;
    if (h === 0) h = 12;
    const m = d.getMinutes();
    if (m === 0) return `${h} ಗಂಟೆ`;
    return `${h} ಗಂಟೆ ${m} ನಿಮಿಷ`;
  }

  function buildMetroDelayPair(bus) {
    if (!bus || !(bus.delayMins > 0)) return { kn: '', en: '' };
    const durKn = formatMetroDuration(bus.delayMins, 'kn');
    const durEn = formatMetroDuration(bus.delayMins, 'en');
    const rKn = REASON_KN_MAP[bus.delayReason] || 'ಸಂಚಾರ ವಿಳಂಬ';
    const rEn = bus.delayReason || 'traffic delay';
    const rawNote = String(bus.delayNote || '').trim();
    const noteKn = NOTE_KN_MAP[rawNote] || '';
    const isUnstartedHint = rawNote.toLowerCase().includes('not started');
    const cleanNoteEn = (rawNote && !isUnstartedHint) ? ` ${rawNote}.` : '';
    const cleanNoteKn = (noteKn && !isUnstartedHint) ? ` ${noteKn}` : '';
    return {
      kn: `ಈ ಬಸ್ ${durKn} ವಿಳಂಬವಾಗಿದೆ. ಕಾರಣ: ${rKn}.${cleanNoteKn}`.trim(),
      en: `This bus is delayed by ${durEn} because of ${rEn}.${cleanNoteEn}`.trim()
    };
  }

  function splitIntoTtsChunks(text, maxLen) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const limit = maxLen || 160;
    if (clean.length <= limit) return [clean];
    const parts = clean.split(/(?<=[.!?।—])\s+|,\s+/);
    const chunks = [];
    let cur = '';
    for (const p of parts) {
      if (!p) continue;
      if ((cur ? cur.length + 1 : 0) + p.length <= limit) {
        cur = cur ? `${cur} ${p}` : p;
      } else {
        if (cur) chunks.push(cur);
        if (p.length <= limit) {
          cur = p;
        } else {
          const words = p.split(' ');
          cur = '';
          for (const w of words) {
            if ((cur ? cur.length + 1 : 0) + w.length <= limit) {
              cur = cur ? `${cur} ${w}` : w;
            } else {
              if (cur) chunks.push(cur);
              cur = w.slice(0, limit);
            }
          }
        }
      }
    }
    if (cur) chunks.push(cur);
    return chunks;
  }

  // Strictly block ALL Hindi voices so the app NEVER speaks Hindi!
  function isBlockedHindiVoice(v) {
    if (!v) return true;
    const langStr = String(v.lang || '').toLowerCase();
    const nameStr = String(v.name || '').toLowerCase();
    if (/^hi\b|^hi[-_]/.test(langStr)) return true;
    if (/hindi|हिन्दी|हिंदी|swara|madhur|hemant|kalpana|heera|lekha|neel/.test(nameStr)) return true;
    return false;
  }

  function createMetroVoiceController() {
    if (typeof window !== 'undefined' && window.__nammaBusVoiceSingleton) return window.__nammaBusVoiceSingleton;
    const hasWebSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
    const hasAudio = typeof window !== 'undefined' && typeof Audio !== 'undefined';
    const supported = hasWebSpeech || hasAudio;

    let voices = [];
    let seqToken = 0;
    let activeTimers = [];
    let keepAliveTimer = null;
    let activeUtter = null;
    let speakingNow = false;
    let lastSpokenKey = '';
    let lastSpokenAt = 0;
    let audioEl = hasAudio ? new Audio() : null;
    if (audioEl) {
      audioEl.preload = 'auto';
      audioEl.crossOrigin = 'anonymous';
    }

    function addTimer(id) { activeTimers.push(id); return id; }
    function clearAllTimers() {
      while (activeTimers.length) clearTimeout(activeTimers.pop());
      if (keepAliveTimer) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
    }

    function refreshVoices() {
      if (!hasWebSpeech) return [];
      try { voices = window.speechSynthesis.getVoices() || []; } catch (_) { voices = []; }
      return voices;
    }

    if (hasWebSpeech) {
      refreshVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    }

    function getTtsEndpointBase() {
      if (typeof window === 'undefined' || !window.location) return '';
      try {
        const saved = (localStorage.getItem(SERVER_URL_STORAGE_KEY) || '').trim().replace(/\/+$/, '');
        if (saved) return saved;
      } catch (_) {}
      if (location.protocol === 'http:' || location.protocol === 'https:') {
        return location.origin;
      }
      return '';
    }

    function isEnabled() {
      try { return localStorage.getItem(METRO_VOICE_ENABLED_KEY) !== '0'; } catch (_) { return true; }
    }

    function setEnabled(flag) {
      try { localStorage.setItem(METRO_VOICE_ENABLED_KEY, flag ? '1' : '0'); } catch (_) {}
      if (!flag) cancel();
    }

    function unlockAudio() {}

    function getNativePool(targetLang) {
      if (!voices.length) refreshVoices();
      if (targetLang === 'kn') {
        // Strictly genuine Kannada voices ONLY (never Hindi, never English)
        return voices.filter((v) => !isBlockedHindiVoice(v) && (/^kn\b|^kn[-_]/i.test(v.lang || '') || /kannada/i.test(v.name || '')));
      }
      // Strictly genuine English voices ONLY (never Hindi!)
      const pureEn = voices.filter((v) => !isBlockedHindiVoice(v) && /^en\b|^en[-_]/i.test(v.lang || ''));
      const enIn = pureEn.filter((v) => /^en[-_]IN/i.test(v.lang || ''));
      const enGb = pureEn.filter((v) => /^en[-_]GB/i.test(v.lang || ''));
      const enUs = pureEn.filter((v) => /^en[-_]US/i.test(v.lang || ''));
      const seen = new Set();
      return [...enIn, ...enGb, ...enUs, ...pureEn].filter((v) => {
        if (seen.has(v.voiceURI)) return false;
        seen.add(v.voiceURI);
        return true;
      });
    }

    function pickBestVoice(targetLang) {
      const langPool = getNativePool(targetLang);
      if (!langPool.length) return null;
      return langPool.find((v) => /neural|natural|google|online/i.test(v.name || '')) || langPool[0];
    }

    function stopHtmlAudio() {
      if (!audioEl) return;
      try {
        audioEl.onplaying = null;
        audioEl.onended = null;
        audioEl.onerror = null;
        audioEl.oncanplay = null;
        audioEl.muted = true;
        audioEl.pause();
        try { audioEl.currentTime = 0; } catch (_) {}
        audioEl.removeAttribute('src');
        audioEl.load();
      } catch (_) {}
    }

    function cancel() {
      seqToken++;
      clearAllTimers();
      if (activeUtter) {
        try {
          activeUtter.onstart = null;
          activeUtter.onend = null;
          activeUtter.onerror = null;
        } catch (_) {}
      }
      activeUtter = null;
      speakingNow = false;
      stopHtmlAudio();
      if (hasWebSpeech) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
    }

    function playViaServerTts(langCode, text, token, callbacks) {
      const base = getTtsEndpointBase();
      if (!base || !audioEl || !navigator.onLine) return false;
      const chunks = splitIntoTtsChunks(text, 160);
      if (!chunks.length) return false;

      let chunkIdx = 0;
      let anyStarted = false;

      const playChunk = () => {
        if (token !== seqToken || !isEnabled()) return;
        if (chunkIdx >= chunks.length) {
          callbacks.onDone();
          return;
        }
        const chunkText = chunks[chunkIdx++];
        const tl = langCode === 'kn' ? 'kn' : 'en';
        const url = `${base}/api/tts?tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunkText)}`;

        let settled = false;
        let chunkStarted = false;
        const failChunk = (reason) => {
          if (settled) return;
          settled = true;
          clearTimeout(startGuard);
          stopHtmlAudio();
          callbacks.onFail(reason);
        };

        const startGuard = addTimer(setTimeout(() => {
          if (!settled && !chunkStarted) failChunk('tts-timeout');
        }, 4500));

        try {
          stopHtmlAudio();
          audioEl.muted = false;
          if ('preservesPitch' in audioEl) audioEl.preservesPitch = true;
          audioEl.playbackRate = 1.0;

          audioEl.src = url;
          audioEl.onplaying = () => {
            if (token !== seqToken || !isEnabled()) { stopHtmlAudio(); return; }
            chunkStarted = true;
            clearTimeout(startGuard);
            if (!anyStarted) {
              anyStarted = true;
              callbacks.onStart();
            }
          };
          audioEl.onended = () => {
            if (settled) return;
            settled = true;
            clearTimeout(startGuard);
            if (token !== seqToken || !isEnabled()) return;
            addTimer(setTimeout(playChunk, 90));
          };
          audioEl.onerror = () => failChunk('audio-error');

          const p = audioEl.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              if (token !== seqToken || !isEnabled()) stopHtmlAudio();
            }).catch((err) => failChunk(err && err.name ? err.name : 'play-blocked'));
          }
        } catch (err) {
          failChunk(err);
        }
      };

      playChunk();
      return true;
    }

    function playViaWebSpeech(langCode, text, token, callbacks) {
      if (!hasWebSpeech) { callbacks.onFail('no-webspeech'); return; }
      const voice = pickBestVoice(langCode);
      // NEVER let WebSpeech fall back to an unverified OS default voice (which can be Hindi on Indian devices!)
      if (!voice) { callbacks.onFail('no-verified-voice'); return; }

      let started = false;
      let settled = false;
      const wordCount = Math.max(3, text.split(/\s+/).length);
      const maxDurationMs = Math.min(24000, wordCount * 950 + 4500);

      const startWatchdog = addTimer(setTimeout(() => {
        if (!started && !settled && token === seqToken) {
          settled = true;
          try { window.speechSynthesis.cancel(); } catch (_) {}
          callbacks.onFail('webspeech-no-start');
        }
      }, 1600));

      const endWatchdog = addTimer(setTimeout(() => {
        if (!settled && token === seqToken) {
          settled = true;
          try { window.speechSynthesis.cancel(); } catch (_) {}
          callbacks.onDone();
        }
      }, maxDurationMs));

      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(startWatchdog);
        clearTimeout(endWatchdog);
        if (token === seqToken) callbacks.onDone();
      };

      try {
        const u = new SpeechSynthesisUtterance(text);
        activeUtter = u;
        u.voice = voice;
        u.lang = voice.lang || (langCode === 'kn' ? 'kn-IN' : 'en-US');
        u.rate = 0.96;
        u.pitch = 1.0;

        u.onstart = () => {
          started = true;
          clearTimeout(startWatchdog);
          if (token === seqToken) callbacks.onStart();
        };
        u.onend = finish;
        u.onerror = (ev) => {
          if (settled) return;
          settled = true;
          clearTimeout(startWatchdog);
          clearTimeout(endWatchdog);
          if (token === seqToken) {
            callbacks.onFail(ev && ev.error ? ev.error : 'utter-error');
          }
        };

        window.speechSynthesis.speak(u);
        try { window.speechSynthesis.resume(); } catch (_) {}
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(startWatchdog);
          clearTimeout(endWatchdog);
          callbacks.onFail(err);
        }
      }
    }

    // Strict Bilingual Sequence:
    // Step 1: 100% Pure Kannada -> 380ms natural pause -> Step 2: 100% Pure English
    // ZERO Hindi voices, ZERO mixed-language garble!
    function speakBilingual(knText, enText, opts) {
      const options = opts || {};
      if (!supported || !isEnabled()) return;
      const kn = sanitizeKannadaSpeech(knText);
      const en = sanitizeEnglishSpeech(enText);
      if (!kn && !en) return;
      const dedupKey = `bi|${kn}|${en}`;
      if (!options.force && !options.fromGesture && dedupKey === lastSpokenKey && (Date.now() - lastSpokenAt) < 4500) return;
      lastSpokenKey = dedupKey;
      lastSpokenAt = Date.now();

      const token = ++seqToken;
      clearAllTimers();
      stopHtmlAudio();

      let neededCancelDelay = false;
      if (hasWebSpeech) {
        try {
          if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
            window.speechSynthesis.cancel();
            neededCancelDelay = true;
          }
        } catch (_) {}
      }

      const steps = [];
      if (kn) steps.push({ text: kn, lang: 'kn' });
      if (en) steps.push({ text: en, lang: 'en' });

      speakingNow = true;
      let startedNotified = false;
      let finishedAll = false;
      let blockedError = false;

      keepAliveTimer = setInterval(() => {
        if (token !== seqToken) return clearAllTimers();
        if (hasWebSpeech) {
          try { if (window.speechSynthesis.paused) window.speechSynthesis.resume(); } catch (_) {}
        }
      }, 3000);

      const finishAll = () => {
        if (finishedAll) return;
        finishedAll = true;
        speakingNow = false;
        clearAllTimers();
        activeUtter = null;
        if (!startedNotified && blockedError && typeof options.onError === 'function') {
          options.onError('not-allowed');
        }
        if (typeof options.onEnd === 'function') options.onEnd();
      };

      const runStep = (idx) => {
        if (token !== seqToken || !isEnabled()) {
          clearAllTimers();
          return;
        }
        if (idx >= steps.length) {
          finishAll();
          return;
        }

        const step = steps[idx];
        const notifyStart = () => {
          if (!startedNotified) {
            startedNotified = true;
            if (typeof options.onStart === 'function') options.onStart();
          }
        };
        const advanceNext = () => {
          if (token !== seqToken || !isEnabled()) return;
          if (idx + 1 < steps.length) {
            addTimer(setTimeout(() => runStep(idx + 1), 380));
          } else {
            finishAll();
          }
        };

        if (step.lang === 'kn') {
          const hasNativeKn = getNativePool('kn').length > 0;
          const tryServerKn = () => {
            const launched = playViaServerTts('kn', step.text, token, {
              onStart: notifyStart,
              onDone: advanceNext,
              onFail: (reason) => {
                if (reason === 'NotAllowedError' || String(reason).includes('play-blocked')) {
                  blockedError = true;
                  finishAll();
                  return;
                }
                // Never use phonetic English/Hindi fallback; move cleanly to pure English step!
                advanceNext();
              }
            });
            if (!launched) advanceNext();
          };

          if (hasNativeKn) {
            playViaWebSpeech('kn', step.text, token, {
              onStart: notifyStart,
              onDone: advanceNext,
              onFail: (reason) => {
                if (String(reason).includes('not-allowed')) {
                  blockedError = true;
                  finishAll();
                  return;
                }
                tryServerKn();
              }
            });
          } else {
            tryServerKn();
          }
        } else {
          // Pure English step: strictly verified English voice -> Server pure English MP3 fallback
          const tryServerEn = () => {
            const launched = playViaServerTts('en', step.text, token, {
              onStart: notifyStart,
              onDone: advanceNext,
              onFail: (reason) => {
                if (reason === 'NotAllowedError' || String(reason).includes('play-blocked')) {
                  blockedError = true;
                }
                advanceNext();
              }
            });
            if (!launched) advanceNext();
          };

          if (getNativePool('en').length > 0) {
            playViaWebSpeech('en', step.text, token, {
              onStart: notifyStart,
              onDone: advanceNext,
              onFail: (reason) => {
                if (String(reason).includes('not-allowed')) {
                  blockedError = true;
                  finishAll();
                  return;
                }
                tryServerEn();
              }
            });
          } else {
            tryServerEn();
          }
        }
      };

      if (neededCancelDelay || speakingNow) {
        addTimer(setTimeout(() => runStep(0), 140));
      } else {
        runStep(0);
      }
    }


    // Single-language speech (strictly Kannada ONLY or English ONLY — used by Voice Assistant & Crew Guide!)
    function speakSingle(langCode, text, opts) {
      const options = opts || {};
      const isKn = langCode === 'kn';
      if (isKn) {
        return speakBilingual(text, '', { ...options, force: true });
      }
      return speakBilingual('', text, { ...options, force: true });
    }

    // Reliable Auto-Start on App Open:
    // Attempts immediate playback, retries once voices load, and transparently fires on first touch/click if browser autoplay-locks a cold tab.
    function autoPlayOnStart(knText, enText, opts) {
      const options = opts || {};
      if (!supported || !isEnabled()) return;
      let started = false;
      let stopped = false;

      const shouldSkip = () => stopped || started || !isEnabled() || (typeof options.shouldSkip === 'function' && options.shouldSkip());

      const cleanup = () => {
        if (typeof window === 'undefined') return;
        ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach((evt) => {
          window.removeEventListener(evt, onFirstGesture, true);
        });
        if (hasWebSpeech && typeof window.speechSynthesis.removeEventListener === 'function') {
          window.speechSynthesis.removeEventListener('voiceschanged', onVoicesReady);
        }
      };

      const fire = (fromGesture) => {
        if (shouldSkip()) { cleanup(); return; }
        speakBilingual(knText, enText, {
          fromGesture: Boolean(fromGesture),
          onStart: () => {
            started = true;
            cleanup();
            if (typeof options.onStart === 'function') options.onStart();
          },
          onEnd: options.onEnd
        });
      };

      const onVoicesReady = () => {
        if (!started && !shouldSkip()) fire(false);
      };

      const onFirstGesture = (ev) => {
        const target = ev && ev.target && ev.target.closest ? ev.target : null;
        if (target && typeof options.ignoreSelector === 'string' && target.closest(options.ignoreSelector)) {
          stopped = true;
          cleanup();
          return;
        }
        cleanup();
        if (!shouldSkip()) fire(true);
      };

      if (typeof window !== 'undefined') {
        ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach((evt) => {
          window.addEventListener(evt, onFirstGesture, true);
        });
        if (hasWebSpeech && typeof window.speechSynthesis.addEventListener === 'function') {
          window.speechSynthesis.addEventListener('voiceschanged', onVoicesReady);
        }
      }

      // Immediate launch attempt right as app opens!
      fire(false);
      // Secondary retry after 350ms in case voices initialized right after DOMContentLoaded
      setTimeout(() => { if (!started && !shouldSkip() && !speakingNow) fire(false); }, 350);
    }

    const ctrl = {
      supported,
      refreshVoices,
      unlockAudio,
      isEnabled,
      setEnabled,
      isSpeaking: () => speakingNow,
      cancel,
      speakBilingual,
      speakSingle,
      autoPlayOnStart
    };
    if (typeof window !== 'undefined') window.__nammaBusVoiceSingleton = ctrl;
    return ctrl;
  }


  // Live IST Date & Time formatting (Mangaluru / Asia/Kolkata)
  function formatLiveIstDateTime(ms) {
    const d = new Date(typeof ms === 'number' ? ms : Date.now());
    try {
      const dateStr = d.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
      const timeStr = d.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }).toUpperCase();
      return { dateStr, timeStr, fullStr: `${dateStr} • ${timeStr} IST` };
    } catch (_) {
      const ist = new Date(d.getTime() + 330 * 60000);
      const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
      const mons = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const dateStr = `${days[ist.getUTCDay()]}, ${String(ist.getUTCDate()).padStart(2,'0')} ${mons[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
      let h = ist.getUTCHours();
      const ap = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      const timeStr = `${String(h).padStart(2,'0')}:${String(ist.getUTCMinutes()).padStart(2,'0')}:${String(ist.getUTCSeconds()).padStart(2,'0')} ${ap}`;
      return { dateStr, timeStr, fullStr: `${dateStr} • ${timeStr} IST` };
    }
  }

  function startLiveClockWidgets() {
    if (typeof document === 'undefined') return;
    if (typeof window !== 'undefined' && window.__nammaBusClockStarted) return;
    if (typeof window !== 'undefined') window.__nammaBusClockStarted = true;
    const tick = () => {
      const fmt = formatLiveIstDateTime(Date.now());
      document.querySelectorAll('[data-live-clock]').forEach((el) => {
        const mode = el.getAttribute('data-live-clock');
        el.textContent = mode === 'date' ? fmt.dateStr : (mode === 'time' ? `${fmt.timeStr} IST` : fmt.fullStr);
      });
    };
    tick();
    setInterval(tick, 1000);
  }

  function getBusServiceInfo(bus, nowMs) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    if (!bus) return { code: 'live', isNotRunning: false, isOffHours: false, isNotMoving: false, overdueMins: 0, labelEn: 'Live', labelKn: 'ಲೈವ್', reason: '' };
    const win = getRouteServiceWindow(bus);
    const istNowMin = getIstMinutesOfDay(now);
    const outsideWindow = (istNowMin < win.startMin) || (istNowMin > win.endMin);
    if (bus.notRunningToday || bus.status === 'not_running') {
      return {
        code: 'not_running',
        isNotRunning: true,
        isOffHours: false,
        isNotMoving: true,
        overdueMins: 0,
        labelEn: 'Not Going Today',
        labelKn: 'ಇಂದು ಬಸ್ ಸಂಚಾರ ಇಲ್ಲ',
        reason: bus.notRunningReason || bus.delayReason || 'Not Scheduled Today',
        serviceHours: win
      };
    }
    const _istDate = new Date(Date.now() + 330 * 60000);
  const _istMin = _istDate.getUTCHours() * 60 + _istDate.getUTCMinutes();
  const _isIstOffHours = _istMin < 360 || _istMin >= 1260;
  if (_isIstOffHours && !bus.manualOverrideLive) {
      const ended = istNowMin > win.endMin;
      return {
        code: 'off_hours',
        isNotRunning: true,
        isOffHours: true,
        isNotMoving: true,
        overdueMins: 0,
        labelEn: ended ? `Service Ended (Last ${win.lastBusStr})` : `Starts at ${win.firstBusStr}`,
        labelKn: ended ? `ಇಂದಿನ ಸೇವೆ ಮುಗಿದಿದೆ (ಕೊನೆಯ ಬಸ್ ${win.lastBusStr})` : `ಬೆಳಿಗ್ಗೆ ${win.firstBusStr} ಕ್ಕೆ ಆರಂಭ`,
        reason: ended
          ? `No overtime/night bus on this route (${win.label}). Next bus: ${win.firstBusStr}.`
          : `Operating hours: ${win.label}. First bus departs at ${win.firstBusStr}.`,
        serviceHours: win
      };
    }
    const maxIdx = Math.max(0, (Array.isArray(bus.stops) ? bus.stops.length : 1) - 1);
    if (!bus.tripActive && bus.status === 'scheduled') {
      let overdueMins = 0;
      if (typeof bus.scheduledDepartMs === 'number' && Number.isFinite(bus.scheduledDepartMs)) {
        overdueMins = Math.floor((now - bus.scheduledDepartMs) / 60000);
      } else if (bus.stops && bus.stops[0] && typeof bus.stops[0].offsetMin === 'number' && bus.stops[0].offsetMin < 0) {
        overdueMins = Math.max(1, Math.round(Math.abs(bus.stops[0].offsetMin)));
      }
      return {
        code: 'scheduled_not_moving',
        isNotRunning: false,
        isNotMoving: true,
        overdueMins: Math.max(0, overdueMins),
        labelEn: overdueMins >= 1 ? `Not Moving • ${overdueMins}m Overdue` : 'Scheduled Today • Not Moving Yet',
        labelKn: overdueMins >= 1 ? `ಬಸ್ ಚಲಿಸುತ್ತಿಲ್ಲ (${overdueMins} ನಿ. ತಡ)` : 'ಇಂದು ನಿಗದಿಯಾಗಿದೆ • ಇನ್ನೂ ಹೊರಟಿಲ್ಲ',
        reason: overdueMins >= 1 ? 'Scheduled departure passed — scheduled service active (awaiting GPS) moving' : 'Waiting at origin stop — trip not started yet'
      };
    }
    if (bus.delayReason === 'Bus Breakdown') {
      return {
        code: 'breakdown_stopped',
        isNotRunning: false,
        isNotMoving: true,
        overdueMins: 0,
        labelEn: 'Stopped • Bus Breakdown',
        labelKn: 'ಬಸ್ ನಿಂತಿದೆ • ತಾಂತ್ರಿಕ ದೋಷ',
        reason: bus.delayNote || 'Bus breakdown — not moving'
      };
    }
    if (bus.isStationary && bus.tripActive && (bus.stopIndex || 0) < maxIdx) {
      return {
        code: 'stationary',
        isNotRunning: false,
        isNotMoving: true,
        overdueMins: 0,
        labelEn: 'Halted • Not Moving',
        labelKn: 'ಬಸ್ ನಿಂತಿದೆ • ಚಲಿಸುತ್ತಿಲ್ಲ',
        reason: bus.delayNote || 'Driver marked bus as currently stationary'
      };
    }
    if (bus.delayReason === 'Delayed Start' && (bus.stopIndex || 0) === 0 && (bus.segmentProgress || 0) <= 0.02) {
      return {
        code: 'delayed_start',
        isNotRunning: false,
        isNotMoving: true,
        overdueMins: bus.delayMins || 0,
        labelEn: 'Delayed Start • Not Moving Yet',
        labelKn: 'ತಡವಾಗಿ ಹೊರಡುತ್ತಿದೆ • ಇನ್ನೂ ನಿಂತಿದೆ',
        reason: bus.delayNote || 'Delayed departure from origin stop'
      };
    }
    const pingMs = Number(bus.lastPingAt || bus.lastUpdated || now);
    const staleMins = Math.floor((now - pingMs) / 60000);
    if (bus.tripActive && (bus.stopIndex || 0) < maxIdx && staleMins >= 10) {
      return {
        code: 'signal_idle',
        isNotRunning: false,
        isNotMoving: true,
        overdueMins: staleMins,
        labelEn: `No Update (${staleMins}m) • May Be Stationary`,
        labelKn: `${staleMins} ನಿಮಿಷದಿಂದ ಅಪ್‌ಡೇಟ್ ಇಲ್ಲ`,
        reason: 'Live GPS/crew update delayed — verify with conductor'
      };
    }
    return { code: 'live', isNotRunning: false, isNotMoving: false, overdueMins: 0, labelEn: 'Moving Live', labelKn: 'ಚಲಿಸುತ್ತಿದೆ', reason: '' };
  }

  const exported = {
    FLEET_VERSION,
    ACTIVE_CACHE_KEY,
    purgeLegacyCaches,
    STOP_CATALOG,
    CREW_DEMO_PROFILES,
    getStopKannadaName,
    formatMetroDuration,
    formatKannadaTime,
    buildMetroDelayPair,
    createMetroVoiceController,
    estimateFareRs,
    calcSegmentMinutes,
    haversineMeters,
    matchGpsToRouteStop,
    getTrafficSlowdown,
    advancePositionByMinutes,
    computeEffectivePosition,
    computeStopEtaMs,
    computeStopEtaMinutes,
    getStopClockDate,
    formatClockAtDate,
    formatKannadaTimeAtDate,
    buildInitialBuses,
    safeGetStorage,
    safeSetStorage,
    safeRemoveStorage,
    formatRouteNoForKannada,
    sanitizeKannadaSpeech,
    sanitizeEnglishSpeech,
    escHtml,
    findBusesByNumber,
    bindTapSafeSelection,
    normalizeBusNo,
    formatLiveIstDateTime,
    startLiveClockWidgets,
    getBusServiceInfo,
    getRouteServiceWindow,
    getIstMinutesOfDay,
    formatMinsOfDay12h
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    globalScope.WIMBData = exported;
    if (typeof document !== 'undefined') {
      const bootSharedUi = () => {
        try {
          const sun = safeGetStorage('wimb_sunlight_mode_v1', '0') === '1';
          const lvl = Number(safeGetStorage('wimb_large_text_v1', '1'));
          const safeLvl = (Number.isFinite(lvl) && lvl >= 0 && lvl <= 4) ? lvl : 1;
          if (document.body) {
            document.body.classList.toggle('sunlight-mode', sun);
            document.body.setAttribute('data-text-scale', String(safeLvl));
            document.body.classList.toggle('large-text', safeLvl >= 2);
          }
          document.documentElement.setAttribute('data-text-scale', String(safeLvl));
        } catch (_) {}
        startLiveClockWidgets();
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootSharedUi);
      else bootSharedUi();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
