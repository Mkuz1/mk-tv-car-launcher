// Stand-in for the Android "TV" bridge when previewing in a desktop browser.
(function () {
  if (window.TV) return;
  const banner = (label, bg, fg = "#fff") => "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="${bg}"/><text x="160" y="104" font-family="Helvetica" font-weight="700" font-size="38" fill="${fg}" text-anchor="middle">${label}</text></svg>`);
  let apps = [
    ["com.google.android.youtube.tv", "YouTube", "#FFFFFF", "#FF0033"], ["com.netflix.ninja", "Netflix", "#000", "#E50914"],
    ["com.amazon.amazonvideo.livingroom", "Prime Video", "#0F171E", "#00A8E1"], ["co.learn_quran.tv_mushaf", "Mushaf", "#0E3B2E", "#E2BC74"],
    ["com.digitalseva.iptvplayer", "IPTV", "#1B1B3A"], ["com.google.android.youtube.tvmusic", "YT Music", "#111", "#FF0033"],
    ["com.google.android.videos", "Google TV", "#202124"], ["com.android.vending", "Play Store", "#1F2A2E"],
    ["com.sony.dtv.tvx", "TV", "#101820"], ["com.tcl.browser", "Browser", "#23395B"],
    ["com.lonelycatgames.Xplore", "X-plore", "#2D2D2D", "#F5C66B"], ["com.mushaf.myapp", "Quran", "#163A2F"],
    ["com.sony.dtv.timers", "Timers", "#333"], ["com.mk.homedash", "MK TV & Car Launcher", "#0E2A2B"],
  ].map(([pkg, label, bg, fg]) => ({ pkg, label, banner: true, system: pkg.startsWith("com.sony") || pkg === "com.android.vending", icon: banner(label, bg, fg) }));
  // Car build: square app icons, like the head unit's launcher apps.
  const flavor = /car\.html$/.test(location.pathname) || /flavor=car/.test(location.search) ? "car"
    : /phone\.html$/.test(location.pathname) ? "phone" : "tv";
  if (flavor === "car" || flavor === "phone") {
    const square = (label, bg, fg = "#fff") => "data:image/svg+xml," + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><rect width="192" height="192" fill="${bg}"/><text x="96" y="${label.length > 2 ? 112 : 124}" font-family="Helvetica" font-weight="700" font-size="${label.length > 2 ? 44 : 72}" fill="${fg}" text-anchor="middle">${label}</text></svg>`);
    apps = [
      ["com.google.android.apps.maps", "Maps", "Maps", "#34A853"], ["com.waze", "Waze", "W", "#33CCFF"],
      ["com.spotify.music", "Spotify", "S", "#1DB954", "#000"], ["com.google.android.apps.youtube.music", "YT Music", "▶", "#FF0033"],
      ["com.google.android.dialer", "Phone", "☎", "#34C759"], ["com.google.android.apps.messaging", "Messages", "✉", "#1A73E8"],
      ["com.whatsapp", "WhatsApp", "W", "#25D366"], ["co.learn_quran.mushaf", "Quran", "ق", "#0E3B2E", "#E2BC74"],
      ["com.google.android.apps.podcasts", "Podcasts", "P", "#8E44AD"], ["com.android.chrome", "Chrome", "C", "#FBBC04", "#202124"],
      ["com.android.vending", "Play Store", "▲", "#01875F"], ["com.google.android.youtube", "YouTube", "▶", "#FFFFFF", "#FF0033"],
      ["com.netflix.mediaclient", "Netflix", "N", "#000", "#E50914"], ["com.android.settings", "Settings", "⚙", "#5F6368"],
      ["com.google.android.calendar", "Calendar", "25", "#4285F4"], ["com.android.fmradio", "Radio", "FM", "#C2185B"],
      ["com.audible.application", "Audible", "A", "#F7991C", "#000"], ["com.google.android.apps.photos", "Photos", "✿", "#EA4335"],
      ["com.android.documentsui", "Files", "F", "#1E88E5"], ["com.android.camera2", "Camera", "◉", "#37474F"],
      ["com.mk.carlauncher", "MK TV & Car Launcher", "MK", "#0E2A2B"],
    ].concat(flavor === "phone" ? [
      ["com.android.chrome2", "Gmail", "M", "#EA4335"], ["com.instagram.android", "Instagram", "◎", "#C13584"],
      ["com.snapchat.android", "Snapchat", "☺", "#FFFC00", "#000"], ["com.twitter.android", "X", "X", "#000"],
      ["com.android.calculator2", "Calculator", "=", "#FF9500"], ["com.android.deskclock", "Clock", "◷", "#222"],
      ["com.google.android.keep", "Keep", "K", "#FBBC04", "#202124"], ["com.android.contacts", "Contacts", "☻", "#4285F4"],
      ["com.careem.acma", "Careem", "C", "#4CAF50"], ["com.talabat", "Talabat", "t", "#FF5A00"],
      ["com.emiratesnbd.android", "Emirates NBD", "E", "#0B2D71"], ["ae.gov.dubaipolice", "Dubai Police", "P", "#00563F"],
      ["com.android.camera", "Gallery", "▣", "#6A1B9A"], ["com.zoom.us", "Zoom", "Z", "#2D8CFF"],
    ] : []).map(([pkg, label, mark, bg, fg]) => ({ pkg, label, banner: false, small: false, system: /android\.(settings|fmradio|camera2|documentsui|vending)/.test(pkg), icon: square(mark, bg, fg) }));
  }
  const q = new URLSearchParams(location.search).get("photos");
  window.MOCK_TV = {
    apps: () => JSON.stringify(apps),
    flavor: () => flavor,
    appsStamp: () => 0,
    setBrightness: (v) => console.log("brightness", v),
    appWidgetProviders: () => JSON.stringify([
      { prov: "com.google.android.gm/.Widget", label: "Gmail", pkg: "com.google.android.gm", app: "Gmail", w: 250, h: 180 },
      { prov: "com.google.android.calendar/.Month", label: "Month", pkg: "com.google.android.calendar", app: "Calendar", w: 250, h: 250, cw: 4, ch: 4 },
      { prov: "com.spotify.music/.Small", label: "Player", pkg: "com.spotify.music", app: "Spotify", w: 250, h: 60 },
    ]),
    appWidgetPreview: () => "",
    bindAppWidget: (prov) => setTimeout(() => window.onAppWidgetBound && window.onAppWidgetBound(Math.floor(Math.random() * 1000), true), 300),
    placeAppWidgets: (json) => { window.__aw = json; },
    appWidgetShot: () => {},
    deleteAppWidget: (id) => console.log("delete widget", id),
    mediaState: () => JSON.stringify(/media=0/.test(location.search) ? {} : { pkg: "com.spotify.music", title: "Al-Fatiha Recitation", artist: "Mishary Rashid Alafasy", album: "Quran", duration: 245000, state: 3, speed: 1, position: 61000, positionAt: Date.now() - 5000 }),
    transferState: () => JSON.stringify(window.__xs || { on: false, ips: ["172.20.10.3"], storage: true }),
    transferStart: () => { window.__xs = { on: true, port: 8080, key: "a1b2c3d4e5f6", ips: ["172.20.10.3"], storage: true, hotspot: window.__hot || null }; return JSON.stringify(window.__xs); },
    transferStop: () => { window.__xs = { on: false, ips: ["172.20.10.3"], storage: true }; },
    hotspot: (on) => { window.__hot = on ? { ssid: "DIRECT-MK-Car", pass: "x7k2m9q4" } : null; if (window.__xs) window.__xs.hotspot = window.__hot; setTimeout(() => window.onHotspot(null), 200); },
    notifications: () => JSON.stringify([
      { key: "1", pkg: "com.whatsapp", app: "WhatsApp", title: "Mum", text: "Are you coming for dinner tonight? We're making machboos", time: Date.now() - 120000, clear: true },
      { key: "2", pkg: "com.google.android.apps.maps", app: "Maps", title: "Traffic on E11", text: "Heavy traffic ahead, 12 min delay", time: Date.now() - 1500000, clear: true },
      { key: "3", pkg: "com.spotify.music", app: "Spotify", title: "Al-Fatiha Recitation", text: "Mishary Rashid Alafasy", time: Date.now() - 4000000, clear: false },
    ]),
    appVersion: () => JSON.stringify({ can: !/noupdate/.test(location.search), version: "2.8.3", code: 31, all: /manual=1/.test(location.search) }),
    checkUpdate: () => setTimeout(() => window.onUpdateInfo(/latest/.test(location.search)
      ? { tag: "v2.8.3", self: { package: "com.mk.carlauncher", current: "2.8.3", name: "2.8.3", newer: false } }
      : { tag: "v2.8.4", self: { package: "com.mk.carlauncher", current: "2.8.3", name: "2.8.4", newer: true }, helper: { package: "com.mk.splithelper", current: "1.3.1", name: "1.3.2", newer: true } }), 300),
    installUpdate: (w) => { console.log("install", w); if (w === "all" && /manual=1/.test(location.search)) { window.onUpdateStatus({ state: "step", detail: "1/2/com.mk.splithelper" }); setTimeout(() => window.onUpdateStatus({ state: "step", detail: "2/2/com.mk.carlauncher" }), 500); setTimeout(() => window.onUpdateStatus({ state: "saved", detail: "/storage/emulated/0/Download/mk-split-helper-v2.10.6.apk\n/storage/emulated/0/Download/mk-car-launcher-v2.10.6.apk" }), 1000); return; } let p = 0; const t = setInterval(() => { p += 25; window.onUpdateStatus({ state: "downloading", detail: String(p) }); if (p >= 100) { clearInterval(t); if (/manual=1/.test(location.search)) return window.onUpdateStatus({ state: "saved", detail: "/storage/emulated/0/Download/" + (w === "helper" ? "mk-split-helper-v2.9.1.apk" : "mk-car-launcher-v2.9.1.apk") }); window.onUpdateStatus({ state: "installing" }); setTimeout(() => window.onUpdateStatus({ state: "done" }), 400); } }, 100); },
    checkOnline: () => setTimeout(() => window.onOnline(!/offline=1/.test(location.search)), 200),
    mapsShortcut: (w) => { console.log("maps shortcut", w); return !/noshortcut/.test(location.search); },
    online: () => !/offline=1/.test(location.search),
    systemShade: () => console.log("system shade"),
    notifCommand: (c, k) => console.log("notif", c, k),
    quickState: () => JSON.stringify({ wifi: true, bt: 0, volume: 9, maxVolume: 15, brightness: 0.6, canWrite: false }),
    setWifi: (on) => { console.log("wifi", on); return true; },
    setBluetooth: (on) => { console.log("bt", on); return true; },
    // Car status (OBD2): ?obd=nodevice|connecting|noecu|off|none shows the other screens.
    obdSupport: () => (/obd=none/.test(location.search) ? 0 : /oldhelper/.test(location.search) ? 3 : 4),
    obdState: () => JSON.stringify(window.__obd || (window.__obd = {
      status: (location.search.match(/obd=(\w+)/) || [])[1] || "connected", stage: /obd=connecting/.test(location.search) ? "link" : "", elm: "ELM327 V1.5", error: /obd=error/.test(location.search) ? "the adapter refused the connection: is it powered (ignition on) and not connected to another phone or app?" : "", log: /obd=(connecting|error)/.test(location.search) ? ["13:28:01  opening Bluetooth to 00:10:CC:4F:36:03 (paired)", "13:28:01  try 1 of 3 (secure)", "13:28:16  try 1 failed: no answer from the adapter in 15 s", "13:28:16  try 2 of 3 (insecure)"] : [], mil: !/ok/.test(location.search), vin: "JTMHV05J804123456", voice: true,
      scannedAt: Date.now() - 4 * 60000, cleared: "", at: Date.now(), address: "00:1D:A5:68:98:8B", device: "OBDII",
      values: Object.assign({ speed: /drive/.test(location.search) ? 72 : 0, rpm: /drive/.test(location.search) ? 2150 : 760, coolant: /ok/.test(location.search) ? 88 : 104, oil: 98, battery: 14.2, load: 22, intake: 41, ambient: 37, throttle: 14, runtime: 1260, sinceCleared: 340, odometer: 84213,
        maf: /drive/.test(location.search) ? 14.2 : 3.9, map: 34, timing: 11.5, stft: 1.6, ltft: -2.3, baro: 101, ecuVolt: 14.1, lph: /drive/.test(location.search) ? 4.7 : 1.3 }, /nofuel/.test(location.search) ? {} : { fuel: 18 }, /drive/.test(location.search) ? { lp100: 6.5 } : {}),
      pids: ["04","05","06","07","0B","0C","0D","0E","0F","10","11","1F","21","31","33","42","46","5C","A6"].concat(/nofuel/.test(location.search) ? [] : ["2F"]),
      protocol: "ISO 15765-4 (CAN 11/500)", elm: "ELM327 V1.5",
      trip: { start: Date.now() - 38 * 60000, last: Date.now(), km: 24.6, fuel: 1.92, max: 118, sec: 2280, moveSec: 1890, idleSec: 390, idleFuel: 0.12, highSec: 14, hot: 96, accel: 2, brake: 1 },
      trips: [[6, 7, 18.2, 1.5, 104, 1500, 1260, 1, 0], [5, 8, 41.7, 2.9, 121, 2400, 2280, 3, 2], [4, 18, 9.4, 1.1, 82, 1620, 900, 9, 7], [3, 9, 63.1, 4.2, 124, 2940, 2820, 1, 1], [2, 19, 12.8, 1.2, 96, 1380, 1020, 2, 1], [1, 7, 28.4, 2.1, 119, 1980, 1740, 4, 1]]
        .map(([d, h, km, fuel, max, sec, moveSec, accel, brake]) => { const t = new Date(); t.setDate(t.getDate() - d); t.setHours(h, 12, 0, 0); return { start: +t, last: +t + sec * 1000, km, fuel, max, sec, moveSec, idleSec: sec - moveSec, idleFuel: 0.0003 * (sec - moveSec), highSec: accel * 5, hot: 95, accel, brake }; }),
      batt: Array.from({ length: 14 }, (_, i) => { const t = new Date(Date.now() - (13 - i) * 864e5); return { day: t.toISOString().slice(0, 10), rest: 12.5 - i * 0.012 - (i === 6 ? 0.45 : 0), charge: 14.1 }; }),
      seen: [{ code: "P0420", first: Date.now() - 9 * 864e5, last: Date.now() }, { code: "P0113", first: Date.now() - 40 * 864e5, last: Date.now() - 38 * 864e5 }],
      monitors: ["misfire", "fuelsys", "components", "cat", "evap", "o2", "o2heater", "egr"].map((k) => ({ k, done: k !== "evap" && k !== "cat" })), fuelFrom: "maf",
      totals: { fuel: 412.6, km: 5210 }, parkedAt: /parked/.test(location.search) ? Date.now() : 0, race: { state: "", at: 0, t60: 0, t100: 0 },
      freeze: { code: "P0420", speed: 96, rpm: 2310, coolant: 92, load: 41, throttle: 22 }, cfg: { coolantMax: 110, fuelMin: 10, engineL: 0, fuelKind: "", batteryAlert: true, fuelFactor: 1 },
      codes: /ok/.test(location.search) ? [] : [{ code: "P0420", kind: "stored" }, { code: "P0171", kind: "pending" }],
      devices: [{ name: "OBDII", address: "00:1D:A5:68:98:8B" }, { name: "Galaxy Buds", address: "A4:C1:38:00:11:22" }, { name: "V-LINK", address: "11:22:33:44:55:66" }],
    })),
    obdCommand: (c, a) => { console.log("obd", c, a); (window.__cmds = window.__cmds || []).push(c + " " + a);
      if (c === "race") { const r = window.__obd.race, st = (x) => { Object.assign(r, x); window.onObd && window.onObd(); }; st({ state: "ready" }); setTimeout(() => st({ state: "go", at: Date.now(), t60: 0, t100: 0 }), 700); setTimeout(() => st({ t60: 1.2 }), 1900); setTimeout(() => st({ state: "done", t100: 2.1 }), 2800); }
      if (c === "scanBle") { window.__obd.bleScan = "scanning"; setTimeout(() => { window.__obd.ble = [{ name: "IOS-Vlink", address: "11:22:33:44:55:66", rssi: -60, obd: true }]; window.__obd.bleScan = "done"; window.onObd && window.onObd(); }, 1500); } if (c === "clear") { window.__obd.codes = []; window.__obd.mil = false; window.__obd.cleared = "ok"; setTimeout(() => window.onObd && window.onObd(), 300); } },
    safeMode: () => /safe=1/.test(location.search) && !sessionStorage.getItem("left"), leaveSafe: () => sessionStorage.setItem("left", 1),
    deviceReport: () => "Launcher 2.10.12   Helper 1.5.6   Split service on   Android 9\nmemory 412 of 1874 MB free\n25 Dec 13:20:41  CLOSED BY ANDROID, other apps on screen, memory low (80)  [on 14 min, memory 96 of 1874 MB free, LOW]\n25 Dec 13:06:02  the screen was switched on  [on 0 min, memory 803 of 1874 MB free]",
    // Trips on my phone: ?share=1 on, ?share=err storage not set up. Cards: ?card=0 not allowed.
    shareState: () => JSON.stringify(window.__share || (window.__share = /share=/.test(location.search) ? { on: true, busy: false, at: /share=err/.test(location.search) ? 0 : Date.now() - 6 * 60000, error: /share=err/.test(location.search) ? "setup" : "", url: "https://mklnchr.pages.dev/trips#AAECAwQFBgcICQoLDA0ODw" } : { on: false })),
    shareStart: () => { window.__share = { on: true, busy: true, at: 0, url: "https://mklnchr.pages.dev/trips#AAECAwQFBgcICQoLDA0ODw" }; setTimeout(() => { Object.assign(window.__share, { busy: false, at: Date.now() }); window.onShare(); }, 900); },
    shareSync: () => {}, shareStop: () => { window.__share = { on: false }; window.onShare(); },
    cardWay: () => (/card=0/.test(location.search) ? 0 : 1), checkCard: () => {}, allowCard: () => console.log("allow card"),
    routes: () => JSON.stringify(window.__routes || {}), deleteRoute: (s) => console.log("delete route", s),
    mapTile: (k) => setTimeout(() => window.onTile(k, window.__tile || ""), 50),
    lastProblem: () => (/problem/.test(location.search) ? "24 Dec 18:20:11  2.10.10  closed (main)\njava.lang.IllegalStateException: example\n  MainActivity.onResume:210\n  android.app.Activity.performResume:7300" : ""),
    openIn: (u, p) => { console.log('openIn', u, p); return true; },
    speedLimitChanged: () => {},
    obdSetup: () => console.log("obdSetup"),
    bluetoothSettings: () => console.log("btSettings"),
    setVolume: (v) => console.log("volume", v),
    setSystemBrightness: (f) => false,
    openWriteSettings: () => console.log("write settings"),
    mediaAccess: () => JSON.stringify({ helper: /helper=0/.test(location.search) ? 0 : 4, access: !/access=0/.test(location.search) }),
    mediaCommand: (c, v) => console.log("media", c, v),
    openMediaAccess: () => console.log("media access settings"),
    backupLayout: (json) => { window.__backup = json; return true; },
    restoreLayout: () => setTimeout(() => window.onLayoutPicked && window.onLayoutPicked(window.__backup || "{}"), 200),
    isDefaultHome: () => /home=1/.test(location.search),
    requestDefaultHome: () => console.log("requestDefaultHome"),
    insets: () => JSON.stringify({ top: 32, bottom: 18, left: 0, right: 0 }),
    carLocation: () => JSON.stringify({ lat: 25.2048, lon: 55.2708, city: "Dubai", country: "AE", at: Date.now() }),
    schedulePrayerAlerts: (json) => console.log("alerts", json),
    carMotion: () => { const t = (Date.now() / 1000) % 600; return JSON.stringify({ bearing: 120, speed: /park/.test(location.search) ? 0 : 14, at: Date.now(), lat: 25.2048 - t * 0.00006, lon: 55.2708 + t * 0.0001 }); },
    openMaps: (uri) => { console.log("maps", uri); return true; },
    notifyTravelDua: (title) => console.log("travel dua", title),
    launchSplit: (a, b) => { console.log("split", a, b); return "tried"; },
    splitHelperOn: () => false,
    splitHelperInstalled: () => false,
    openAccessibilitySettings: () => console.log("accessibility settings"),
    launch: (p) => { console.log("launch", p); return true; },
    openUrl: (u) => console.log("url", u),
    hasApp: (p) => /installed/.test(location.search) && p === "com.mushaf.myapp",
    openStore: (p) => console.log("store", p),
    uninstall: (p) => { apps = apps.filter((a) => a.pkg !== p); setTimeout(() => window.onTvResume && window.onTvResume(), 300); },
    openSettings: () => console.log("settings"),
    openWifiSettings: () => console.log("wifi settings"),
    network: () => JSON.stringify({ type: "wifi", level: 3 }),
    photos: () => JSON.stringify(q ? q.split(",") : []),
    photoFolder: () => "",
    settings: () => "null",
    location: () => JSON.stringify({ lat: 25.3463, lon: 55.4209, city: "Sharjah", country: "AE", at: Date.now() }),
    locate: () => {},
    promptText: (title, value) => setTimeout(() => window.onPrompt && window.onPrompt(prompt(title, value)), 0),
    albums: () => "[]",
    albumPhotos: () => JSON.stringify({ at: Date.now(), photos: [] }),
    refreshAlbums: () => {},
    getPref: (k) => localStorage.getItem("pref." + k),
    setPref: (k, v) => localStorage.setItem("pref." + k, v),
  };
})();
