/* "Trips on my phone": opens what the car sent (TripShare.java). The secret is in the link after "#", which
   browsers don't send; with the password it makes the key. Everything is unlocked here, on the phone. */
(function () {
  "use strict";
  var app = document.getElementById("app"), F = window.FuelTrips, enc = new TextEncoder();
  var secret = null, key = null, D = null, trips = [], months = [], month = "", open = 0, tab = "trips", subs = { trips: "trips", car: "where", send: "dest", set: "places" }, routes = {}, lang = /^ar/.test(navigator.language || "") ? "ar" : "en", err = "", busy = false, shown = 60;
  try { lang = localStorage.getItem("trips.lang") || lang; } catch (e) { /* private mode */ }
  var S = {
    title: ["My car", "سيارتي"], other: ["العربية", "English"], pass: ["Your password", "كلمة المرور"], unlock: ["Open", "فتح"], stay: ["Stay signed in on this phone", "ابق مسجلًا على هذا الهاتف"], opening: ["Opening…", "جارٍ الفتح…"],
    intro: ["Enter the password you chose on the car's screen.", "أدخل كلمة المرور التي اخترتها على شاشة السيارة."], priv: ["Your trips are unlocked on this phone only. The website stores them locked and can't read them.", "تُفتح رحلاتك على هذا الهاتف فقط. يحفظها الموقع مقفلة ولا يستطيع قراءتها."],
    noLink: ["Scan the code on your car's screen: MK settings, Trips on my phone. Or paste its link here.", "امسح الرمز على شاشة السيارة: إعدادات MK، الرحلات على هاتفي. أو الصق رابطه هنا."], paste: ["Link from the code", "رابط الرمز"], badLink: ["That isn't the link from the car's code.", "هذا ليس رابط رمز السيارة."],
    wrong: ["That password doesn't open these trips.", "كلمة المرور لا تفتح هذه الرحلات."], none: ["There are no trips online for this code. The car hasn't sent any yet, or this was turned off on its screen.", "لا توجد رحلات على الإنترنت لهذا الرمز. لم ترسل السيارة شيئًا بعد، أو أُوقفت الميزة من شاشتها."],
    setup: ["The website's storage isn't switched on yet.", "لم يُفعّل التخزين في الموقع بعد."], net: ["Couldn't reach the website. Check your internet and try again.", "تعذر الوصول إلى الموقع. تحقق من الإنترنت وحاول مرة أخرى."],
    sent: ["Sent by the car", "أرسلتها السيارة"], refresh: ["Refresh", "تحديث"], out: ["Sign out", "تسجيل الخروج"], csv: ["Download all (CSV)", "تنزيل الكل (CSV)"],
    cost: ["Fuel cost", "تكلفة الوقود"], km: ["Driven", "المسافة"], fuel: ["Fuel used", "الوقود المستهلك"], perKm: ["Cost per km", "التكلفة لكل كم"], noPrice: ["No price set for this month", "لم يُحدد سعر لهذا الشهر"], noL: ["Fuel used isn't known. It needs the OBD adapter, or two fill-ups with the odometer.", "الوقود المستهلك غير معروف. يحتاج إلى قطعة OBD أو تعبئتين مع قراءة العداد."], about: ["about", "حوالي"], paid: ["Paid at the pump", "المدفوع في المحطة"], diesel: ["Diesel", "ديزل"],
    list: ["Trips", "الرحلات"], noTrips: ["No trips this month", "لا توجد رحلات هذا الشهر"], all: ["Month by month", "شهرًا بشهر"], now: ["Now", "الآن"], more: ["Show more", "عرض المزيد"],
    time: ["Duration", "المدة"], moving: ["Moving", "أثناء الحركة"], avg: ["Average speed", "متوسط السرعة"], max: ["Top speed", "أقصى سرعة"], use: ["Fuel use", "الاستهلاك"], idle: ["Fuel used standing", "وقود أثناء التوقف"], accel: ["Hard accelerations", "تسارع قوي"], brake: ["Hard braking", "فرملة قوية"], from: ["Counted by", "المصدر"], gps: ["GPS", "GPS"], car: ["The car (OBD)", "السيارة (OBD)"],
    noRoute: ["No route was recorded for this trip.", "لم يُسجّل مسار لهذه الرحلة."], drawing: ["Drawing the route…", "جارٍ رسم المسار…"], save: ["Save picture", "حفظ الصورة"], noMap: ["The map couldn't be loaded, so only the route is shown.", "تعذر تحميل الخريطة، لذلك يظهر المسار فقط."],
    osm: ["Map pictures come from OpenStreetMap, which can see the area on the map but not your trips.", "صور الخريطة من OpenStreetMap، ويمكنها معرفة المنطقة المعروضة وليس رحلاتك."], tCar: ["Car", "السيارة"], tSend: ["Send", "إرسال"], tSet: ["Settings", "الإعدادات"], months: ["Months", "الأشهر"], where: ["Location", "الموقع"], health: ["Health", "الحالة"], log: ["Commands", "الأوامر"], dest: ["Destination", "الوجهة"], msg: ["Message", "رسالة"], music: ["Music", "الموسيقى"], places: ["Places", "الأماكن"], driving: ["Driving", "القيادة"], papers: ["Papers", "الأوراق"], app: ["App", "التطبيق"],
    addT: ["Use this like an app", "استخدمها كتطبيق"], addW: ["Put it on your home screen to open it with one tap.", "أضفها إلى الشاشة الرئيسية لتفتحها بلمسة واحدة."], addB: ["Add to home screen", "إضافة إلى الشاشة الرئيسية"], addI: ["Open this page in Safari, tap Share, then Add to Home Screen. Enter your password once in the new app.", "افتح هذه الصفحة في Safari، اضغط مشاركة، ثم إضافة إلى الشاشة الرئيسية. أدخل كلمة المرور مرة واحدة في التطبيق الجديد."], addA: ["Open your browser's menu (⋮), then tap Add to Home screen.", "افتح قائمة المتصفح (⋮) ثم اضغط إضافة إلى الشاشة الرئيسية."], show: ["Show me how", "أرني الطريقة"], hide: ["Hide", "إخفاء"], added: ["This is on your home screen.", "هذه موجودة على شاشتك الرئيسية."], langT: ["Language", "اللغة"], acct: ["Your trips", "رحلاتك"], min: ["min", "د"], h: ["h", "س"]
  };
  function t(k) { return S[k][lang === "ar" ? 1 : 0]; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; for (var i = 3; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]); return e; }
  function btn(text, f, cls) { var b = el("button", cls, text); b.type = "button"; b.addEventListener("click", f); return b; }
  function iso(x) { return "\u2068" + x + "\u2069"; }
  function loc() { return lang === "ar" ? "ar-AE-u-nu-latn-ca-gregory" : "en-GB"; }
  function day(x) { return new Date(x).toLocaleDateString(loc(), { weekday: "short", day: "numeric", month: "short" }); }
  function hm(x) { return new Date(x).toLocaleTimeString(loc(), { hour: "numeric", minute: "2-digit" }); }
  function mName(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString(loc(), { month: "long", year: "numeric" }); }
  function dur(s) { var m = Math.max(0, Math.round((s || 0) / 60)); return m < 60 ? iso(m + " " + t("min")) : iso(Math.floor(m / 60) + " " + t("h") + " " + (m % 60) + " " + t("min")); }
  function money(n) { return iso((n >= 100 ? Math.round(n).toLocaleString("en-US") : n.toFixed(n < 1 ? 2 : 1)) + " " + D.ccy); }
  function kms(n) { return iso((n < 100 ? n.toFixed(1) : Math.round(n).toLocaleString("en-US")) + " km"); }
  function b64(b) { var s = ""; new Uint8Array(b).forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s); }
  function un64(s) { return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); }); }
  function join(label, b) { var l = enc.encode(label), o = new Uint8Array(l.length + b.length); o.set(l); o.set(b, l.length); return o; }

  /* ---- the same steps as TripShare.java ---- */
  function plain(p) { return p.trim().normalize("NFKC").replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 0x6F0; }); }
  async function makeKey(pass) {
    var k = await crypto.subtle.importKey("raw", enc.encode(plain(pass)), "PBKDF2", false, ["deriveBits"]);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: join("mk-trips-key", secret), iterations: 310000 }, k, 256));
  }
  async function place(part) { return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", join("mk-trips-id" + part, secret)))).slice(0, 16).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  async function get(part) {
    var id = await place(part), r;
    try { r = await fetch("/api/trips/" + id, { cache: "no-store" }); } catch (e) { throw new Error("net"); }
    if (r.status === 404) throw new Error("none");
    if (r.status === 503) throw new Error("setup");
    if (!r.ok) throw new Error("net");
    var b = new Uint8Array(await r.arrayBuffer());
    try {
      var k = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["decrypt"]);
      return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(1, 13), additionalData: enc.encode(id) }, k, b.slice(13))));
    } catch (e) { throw new Error("wrong"); }
  }
  function saved(v) { // the key kept on this phone, for this code only
    try {
      var name = "trips.key";
      if (v === undefined) { var x = JSON.parse(localStorage.getItem(name) || "null"); return x && x.s === b64(secret) ? un64(x.k) : null; }
      if (v) localStorage.setItem(name, JSON.stringify({ s: b64(secret), k: b64(v) })); else localStorage.removeItem(name);
    } catch (e) { /* private mode */ }
    return null;
  }
  async function load() {
    busy = true; err = ""; render();
    try {
      D = await get("");
      routes = {}; trips = F.merge(D); months = F.months(D, trips);
      if (!month) month = F.monthKey(Date.now());
    } catch (e) {
      err = e.message; if (!S[err]) err = "net";
      if (err === "wrong") { saved(null); key = null; D = null; }
    }
    busy = false; render();
  }

  // What the car sent since, without a word: when the page is looked at again, and each minute.
  var asking = false;
  async function fresh() {
    if (!D || busy || asking || document.hidden) return;
    asking = true;
    try { var d = await get(""); if (D && d.at !== D.at) { D = d; var pics = {}; trips.forEach(function (x) { if (x.pic && !x.now) pics[x.start] = x; }); trips = F.merge(D); trips.forEach(function (x) { var o = pics[x.start]; if (o && o.last === x.last) { x.pic = o.pic; x.map = o.map; } }); months = F.months(D, trips); delete routes[F.monthKey(Date.now())]; if (tab === "trips") render(); } } catch (e) { /* the next time */ }
    asking = false;
  }
  setInterval(fresh, 60000);
  document.addEventListener("visibilitychange", fresh);

  /* ---- the page ---- */
  var TABS = [["trips", "list", ["trips", "months"]], ["car", "tCar", ["where", "health", "log"]], ["send", "tSend", ["dest", "msg", "music"]], ["set", "tSet", ["places", "driving", "papers", "app"]]];
  // Phosphor icons: outline, and filled for the page that is open.
  var ICONS = { trips: ["M200,168a32.06,32.06,0,0,0-31,24H72a32,32,0,0,1,0-64h96a40,40,0,0,0,0-80H72a8,8,0,0,0,0,16h96a24,24,0,0,1,0,48H72a48,48,0,0,0,0,96h97a32,32,0,1,0,31-40Zm0,48a16,16,0,1,1,16-16A16,16,0,0,1,200,216Z", "M228,200a28,28,0,0,1-54.83,8H72a48,48,0,0,1,0-96h96a24,24,0,0,0,0-48H72a8,8,0,0,1,0-16h96a40,40,0,0,1,0,80H72a32,32,0,0,0,0,64H173.17A28,28,0,0,1,228,200Z"], car: ["M240,112H211.31L168,68.69A15.86,15.86,0,0,0,156.69,64H44.28A16,16,0,0,0,31,71.12L1.34,115.56A8.07,8.07,0,0,0,0,120v48a16,16,0,0,0,16,16H33a32,32,0,0,0,62,0h66a32,32,0,0,0,62,0h17a16,16,0,0,0,16-16V128A16,16,0,0,0,240,112ZM44.28,80H156.69l32,32H23ZM64,192a16,16,0,1,1,16-16A16,16,0,0,1,64,192Zm128,0a16,16,0,1,1,16-16A16,16,0,0,1,192,192Zm48-24H223a32,32,0,0,0-62,0H95a32,32,0,0,0-62,0H16V128H240Z", "M240,112H211.31L168,68.69A15.86,15.86,0,0,0,156.69,64H44.28A16,16,0,0,0,31,71.12L1.34,115.56A8.07,8.07,0,0,0,0,120v48a16,16,0,0,0,16,16H33a32,32,0,0,0,62,0h66a32,32,0,0,0,62,0h17a16,16,0,0,0,16-16V128A16,16,0,0,0,240,112ZM44.28,80H156.69l32,32H23ZM64,192a16,16,0,1,1,16-16A16,16,0,0,1,64,192Zm128,0a16,16,0,1,1,16-16A16,16,0,0,1,192,192Z"], send: ["M227.32,28.68a16,16,0,0,0-15.66-4.08l-.15,0L19.57,82.84a16,16,0,0,0-2.49,29.8L102,154l41.3,84.87A15.86,15.86,0,0,0,157.74,248q.69,0,1.38-.06a15.88,15.88,0,0,0,14-11.51l58.2-191.94c0-.05,0-.1,0-.15A16,16,0,0,0,227.32,28.68ZM157.83,231.85l-.05.14,0-.07-40.06-82.3,48-48a8,8,0,0,0-11.31-11.31l-48,48L24.08,98.25l-.07,0,.14,0L216,40Z", "M231.4,44.34s0,.1,0,.15l-58.2,191.94a15.88,15.88,0,0,1-14,11.51q-.69.06-1.38.06a15.86,15.86,0,0,1-14.42-9.15L107,164.15a4,4,0,0,1,.77-4.58l57.92-57.92a8,8,0,0,0-11.31-11.31L96.43,148.26a4,4,0,0,1-4.58.77L17.08,112.64a16,16,0,0,1,2.49-29.8l191.94-58.2.15,0A16,16,0,0,1,231.4,44.34Z"], set: ["M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm109.94-52.79a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A112.1,112.1,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.62a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21Zm-15,34.91-28.57,16.25a8,8,0,0,0-3,3c-.58,1-1.19,2.06-1.81,3.06a7.94,7.94,0,0,0-1.22,4.21l-.15,32.25a95.89,95.89,0,0,1-25.37,14.3L134,199.13a8,8,0,0,0-3.91-1h-.19c-1.21,0-2.43,0-3.64,0a8.08,8.08,0,0,0-4.1,1l-28.84,16.1A96,96,0,0,1,67.88,201l-.11-32.2a8,8,0,0,0-1.22-4.22c-.62-1-1.23-2-1.8-3.06a8.09,8.09,0,0,0-3-3.06l-28.6-16.29a90.49,90.49,0,0,1,0-28.26L61.67,97.63a8,8,0,0,0,3-3c.58-1,1.19-2.06,1.81-3.06a7.94,7.94,0,0,0,1.22-4.21l.15-32.25a95.89,95.89,0,0,1,25.37-14.3L122,56.87a8,8,0,0,0,4.1,1c1.21,0,2.43,0,3.64,0a8.08,8.08,0,0,0,4.1-1l28.84-16.1A96,96,0,0,1,188.12,55l.11,32.2a8,8,0,0,0,1.22,4.22c.62,1,1.23,2,1.8,3.06a8.09,8.09,0,0,0,3,3.06l28.6,16.29A90.49,90.49,0,0,1,222.9,142.12Z", "M237.94,107.21a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A111.92,111.92,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.63a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z"] };
  function icon(k, on) { var n = "http://www.w3.org/2000/svg", v = document.createElementNS(n, "svg"), p = document.createElementNS(n, "path"); v.setAttribute("viewBox", "0 0 256 256"); v.setAttribute("aria-hidden", "true"); p.setAttribute("d", ICONS[k][on ? 1 : 0]); v.appendChild(p); return v; }
  function setLang() { lang = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("trips.lang", lang); } catch (e) { /* private mode */ } render(); }
  function go(k, sub) { // Back returns to the page before
    if (k === tab && (!sub || sub === subs[k])) { window.scrollTo(0, 0); return; }
    tab = k; if (sub) subs[k] = sub;
    try { history.pushState({ tab: tab, sub: subs[k] }, ""); } catch (e) { /* too many */ }
    turn();
  }
  function turn() { app.classList.remove("in"); render(); void app.offsetWidth; app.classList.add("in"); window.scrollTo(0, 0); if (tab === "trips") fresh(); }
  window.addEventListener("popstate", function (e) { if (!D) return; tab = e.state && e.state.tab || "trips"; if (e.state && e.state.sub) subs[tab] = e.state.sub; turn(); });
  function render() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; document.title = t("title") + " · MK Launcher";
    var y = window.scrollY, me = TABS.find(function (x) { return x[0] === tab; }), h = el("header", "", null, el("h1", "", t(D ? me[1] : "title")));
    app.textContent = "";
    app.appendChild(h);
    if (!secret || !D) h.appendChild(btn(t("other"), setLang));
    if (!secret) { noLink(); return; }
    if (!D) { lock(); return; }
    var seg = el("div", "seg"), bar = el("nav", "bar"), view = el("div", "view");
    me[2].forEach(function (k) { var b = btn(t(k === "trips" ? "list" : k), function () { go(tab, k); }); b.setAttribute("aria-pressed", subs[tab] === k); seg.appendChild(b); });
    TABS.forEach(function (x) { var on = x[0] === tab, b = btn("", function () { go(x[0]); }); b.appendChild(icon(x[0], on)); b.appendChild(el("span", "", t(x[1]))); if (on) b.setAttribute("aria-current", "page"); bar.appendChild(b); });
    app.appendChild(seg); app.appendChild(view); app.appendChild(bar);
    if (tab === "trips") book(view, subs.trips === "months"); else { if (subs[tab] === "app" && tab === "set") appPage(view); CarLink.show(view, HELP, subs[tab]); }
    window.scrollTo(0, y);
  }
  function noLink() {
    var f = el("form", "card"), i = el("input"), e = el("p", "bad");
    i.type = "text"; i.setAttribute("aria-label", t("paste")); i.placeholder = t("paste"); i.autocomplete = "off"; e.setAttribute("role", "alert");
    f.appendChild(el("p", "", t("noLink"))); f.appendChild(el("div", "line", null, i, el("button", "main", t("unlock")))); f.appendChild(e);
    f.addEventListener("submit", function (ev) { ev.preventDefault(); var m = /(?:#|^)([\w-]{22})$/.exec(i.value.trim()); if (m) location.hash = m[1]; else e.textContent = t("badLink"); });
    app.appendChild(f);
  }

  /* On the home screen, like an app. An iPhone keeps the page's own address (with the code in it) only
     without a manifest; elsewhere the manifest opens /trips, and the code is in what this phone remembers. */
  var iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), installer = null;
  if (!iphone) { var ml = el("link"); ml.rel = "manifest"; ml.href = "/trips.webmanifest"; document.head.appendChild(ml); }
  function installed() { return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches; }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installer = e; if (D && tab !== "send") render(); });
  function add(where) {
    var c = el("section", "card", null, el("h2", "", t("addT")));
    if (installed()) c.appendChild(el("p", "", t("added")));
    else if (installer) { c.appendChild(el("p", "", t("addW"))); c.appendChild(el("div", "acts", null, btn(t("addB"), function () { var p = installer; installer = null; p.prompt(); render(); }, "main"))); }
    else c.appendChild(el("p", "", t(iphone ? "addI" : "addA")));
    where.appendChild(c);
  }
  function hint(where) { // once, until it's done or hidden
    var off = false; try { off = !!localStorage.getItem("trips.hint"); } catch (e) { off = true; }
    if (off || installed()) return;
    where.appendChild(el("section", "card", null, el("h2", "", t("addT")), el("p", "", t("addW")), el("div", "acts", null, btn(t(installer ? "addB" : "show"), function () { if (installer) { var p = installer; installer = null; p.prompt(); render(); } else go("set", "app"); }, "main"), btn(t("hide"), function () { try { localStorage.setItem("trips.hint", "1"); } catch (e) { /* private mode */ } render(); }))));
  }
  function appPage(where) {
    add(where);
    where.appendChild(el("section", "card", null, el("h2", "", t("langT")), el("div", "acts", null, btn(t("other"), setLang))));
    where.appendChild(el("section", "card", null, el("h2", "", t("acct")), el("div", "acts", null, btn(t("csv"), csv), btn(t("out"), function () { CarLink.out(); saved(null); key = null; D = null; err = ""; routes = {}; trips = []; tab = "trips"; render(); }))));
  }
  var HELP = { el: el, btn: btn, iso: iso, day: day, hm: hm, b64: b64, un64: un64, join: join, plain: plain, place: place, tile: mapTile, lang: function () { return lang; }, secret: function () { return secret; }, key: function () { return key; } };
  function lock() {
    var f = el("form", "card"), i = el("input"), stay = el("input"), l = el("label", "", t("pass")), e = el("p", "bad", err ? t(err) : ""), go = el("button", "main", t(busy ? "opening" : "unlock"));
    i.type = "password"; i.autocomplete = "current-password"; i.required = true; i.disabled = busy; stay.type = "checkbox"; stay.checked = true; go.type = "submit"; go.disabled = busy; e.setAttribute("role", "alert");
    l.appendChild(i);
    var c = el("label", "ck", null, stay, el("span", "", t("stay")));
    f.appendChild(el("p", "", t("intro"))); f.appendChild(l); f.appendChild(e); f.appendChild(c); f.appendChild(go);
    f.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      if (busy) return;
      var p = i.value, keep = stay.checked;
      busy = true; err = ""; render();
      key = await makeKey(p);
      await load();
      if (D && keep) saved(key);
    });
    app.appendChild(f);
    if (key && err && err !== "wrong") app.appendChild(el("div", "acts", null, btn(t("refresh"), load)));
    app.appendChild(el("p", "dim card", t("priv")));
    if (!busy) i.focus();
  }
  function tile(name, value, note) { return el("div", "", null, el("span", "", name), el("b", "", value), el("small", "", note || "")); }
  function type(x) { return x === "diesel" ? t("diesel") : x || ""; }
  function price(m) { return iso(m.price.toFixed(3).replace(/0$/, "") + " " + D.ccy + "/L") + (m.type ? " (" + type(m.type) + ")" : ""); }
  function book(where, all12) {
    if (err) where.appendChild(el("p", "bad", t(err)));
    where.appendChild(el("p", "dim status", t("sent") + " " + day(D.at) + " " + iso(hm(D.at))));
    if (all12) {
      var all = el("div", "list");
    months.forEach(function (x) {
      var r = el("button", "row", null, el("span", "", null, el("b", "", mName(x.key)), el("span", "dim", kms(x.km) + (x.price ? " · " + price(x) : ""))), el("span", "", null, el("b", "", x.cost == null ? "–" : money(x.cost))));
      r.type = "button"; r.addEventListener("click", function () { month = x.key; open = 0; shown = 60; go("trips", "trips"); }); all.appendChild(r);
    });
    where.appendChild(all);
      return;
    }
    hint(where);
    var m = months.find(function (x) { return x.key === month; }) || { km: 0, litres: 0, cost: null, price: 0, trips: 0, paid: 0, perKm: null }, ab = m.est && m.litres ? t("about") + " " : "";
    var first = months.length ? months[months.length - 1].key : month, last = months.length && months[0].key > F.monthKey(Date.now()) ? months[0].key : F.monthKey(Date.now());
    var pick = function (k) { return function () { month = k; open = 0; shown = 60; render(); }; };
    var prev = btn("‹", pick(F.step(month, -1))), next = btn("›", pick(F.step(month, 1)));
    prev.setAttribute("aria-label", mName(F.step(month, -1))); next.setAttribute("aria-label", mName(F.step(month, 1)));
    prev.disabled = month <= first; next.disabled = month >= last;
    where.appendChild(el("div", "card", null, el("div", "nav", null, prev, el("b", "", mName(month)), next), el("div", "tiles", null,
      tile(t("cost"), m.cost == null ? "–" : money(m.cost), m.price ? (m.cost == null ? price(m) + ". " + t("noL") : ab + iso(m.litres.toFixed(1) + " L") + " × " + price(m)) : t("noPrice")),
      tile(t("km"), kms(m.km), t("list") + ": " + m.trips),
      tile(t("fuel"), m.litres ? iso(m.litres.toFixed(1) + " L") : "–", m.litres && m.km ? ab + iso((m.litres / m.km * 100).toFixed(1) + " L/100 km") : ""),
      tile(t("perKm"), m.perKm == null ? "–" : money(m.perKm), m.paid ? t("paid") + ": " + money(m.paid) : ""))));

    var list = el("div", "list"), u = F.usage(D), mine = trips.filter(function (x) { return F.monthKey(x.start) === month; });
    if (!mine.length) list.appendChild(el("p", "row dim", t("noTrips")));
    mine.slice(0, shown).forEach(function (x) {
      var c = F.cost(D, x, u), r = el("button", "row", null, el("span", "", null, el("b", "", day(x.start) + (x.now && Date.now() - x.last < 6e5 ? " · " + t("now") : "")), el("span", "dim", iso(hm(x.start) + " – " + hm(x.last)))),
        el("span", "", null, el("b", "", kms(x.km)), el("span", "dim", c ? money(c) : dur(x.sec))));
      r.type = "button"; r.setAttribute("aria-expanded", open === x.start);
      r.addEventListener("click", function () { open = open === x.start ? 0 : x.start; render(); });
      list.appendChild(r);
      if (open === x.start) list.appendChild(detail(x, c, u));
    });
    if (mine.length > shown) list.appendChild(btn(t("more"), function () { shown += 100; render(); }, "row"));
    where.appendChild(list);

  }
  function detail(x, c, u) {
    var d = el("div", "more"), b = F.burnt(x, u), kv = function (k, v) { d.appendChild(el("div", "kv", null, el("span", "dim", k), el("b", "", v))); }, pic = el("div");
    d.appendChild(pic); way(x, pic);
    if (c) kv(t("cost"), (b.est ? t("about") + " " : "") + money(c));
    if (b.l) kv(t("fuel"), (b.est ? t("about") + " " : "") + iso(b.l.toFixed(2) + " L"));
    if (!b.est && x.km > 1) kv(t("use"), iso((x.fuel / x.km * 100).toFixed(1) + " L/100 km"));
    kv(t("time"), dur(x.sec)); if (x.moveSec) kv(t("moving"), dur(x.moveSec));
    if (x.moveSec > 30) kv(t("avg"), iso(Math.round(x.km / (x.moveSec / 3600)) + " km/h"));
    kv(t("max"), iso(Math.round(x.max || 0) + " km/h"));
    if (x.idleFuel) kv(t("idle"), iso(x.idleFuel.toFixed(2) + " L"));
    if (x.accel != null) { kv(t("accel"), String(x.accel)); kv(t("brake"), String(x.brake)); }
    kv(t("from"), t(x.gps ? "gps" : "car"));
    return d;
  }
  // Each month's routes are fetched once, when a trip of that month is opened.
  function monthRoutes(k) { return routes[k] || (routes[k] = (D.routes || []).indexOf(k) < 0 ? Promise.resolve({}) : get(k).catch(function (e) { if (e.message !== "none") delete routes[k]; return {}; })); }
  function mapTile(z, a, b) {
    return new Promise(function (ok) {
      var i = new Image(); i.crossOrigin = "anonymous"; i.referrerPolicy = "origin"; // the site's name only, as OpenStreetMap asks
      i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; setTimeout(function () { ok(null); }, 15000);
      i.src = "https://tile.openstreetmap.org/" + z + "/" + a + "/" + b + ".png";
    });
  }
  async function way(x, box) {
    if (x.pic) { show(x, box); return; }
    box.appendChild(el("p", "dim", t("drawing")));
    var ways = [];
    for (var s of x.routes || []) { var r = (await monthRoutes(F.monthKey(s)))[s]; if (r) { r = RouteMap.decode(r); if (r.length > 1) ways.push([s, r]); } }
    if (!ways.length) { box.textContent = ""; box.appendChild(el("p", "dim", t("noRoute"))); return; }
    var c = document.createElement("canvas");
    var n = await RouteMap.draw(c, ways.sort(function (a, b) { return a[0] - b[0]; }).map(function (w) { return w[1]; }), { w: 688, h: 520, scale: 2, tile: mapTile });
    x.pic = c.toDataURL("image/jpeg", 0.9); x.map = n > 0;
    show(x, box);
  }
  function show(x, box) {
    var i = el("img"); i.src = x.pic; i.alt = day(x.start) + ", " + kms(x.km);
    box.textContent = ""; box.appendChild(i); box.appendChild(el("p", "dim", t(x.map ? "osm" : "noMap")));
    var a = el("div", "acts", null, btn(t("save"), async function () {
      var name = "trip-" + new Date(x.start).toISOString().slice(0, 10) + ".jpg", f = new File([un64(x.pic.split(",")[1])], name, { type: "image/jpeg" });
      try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === "AbortError") return; }
      down(f, name);
    }));
    a.style.marginBottom = "10px"; box.appendChild(a);
  }
  function down(blob, name) { var a = el("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  function csv() {
    var u = F.usage(D), p = function (n) { return String(n).padStart(2, "0"); }, at = function (x) { var d = new Date(x); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()); };
    var l = ["Start,End,Km,Litres,Litres estimated,Price per litre,Cost (" + String(D.ccy).replace(/[^A-Z]/g, "") + "),Minutes,Top speed km/h,Source"];
    trips.forEach(function (x) { var b = F.burnt(x, u), r = F.rate(D, F.monthKey(x.start)), c = F.cost(D, x, u); l.push([at(x.start), at(x.last), x.km.toFixed(2), b.l ? b.l.toFixed(2) : "", b.l ? (b.est ? "yes" : "no") : "", r ? r.price.toFixed(3) : "", c ? c.toFixed(2) : "", Math.round(x.sec / 60), Math.round(x.max || 0), x.gps ? "GPS" : "OBD"].join(",")); });
    down(new Blob(["\ufeff" + l.join("\r\n")], { type: "text/csv" }), "my-trips.csv");
  }
  function begin() {
    var h = location.hash.slice(1);
    secret = /^[\w-]{22}$/.test(h) ? un64(h) : null;
    if (!secret) try { // opened from the home screen: the code this phone remembers
      var x = JSON.parse(localStorage.getItem("trips.key") || "null");
      if (x && x.s) { secret = un64(x.s); history.replaceState(null, "", "#" + x.s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")); }
    } catch (e) { /* private mode */ }
    key = secret && saved(); D = null; err = ""; month = ""; tab = "trips"; CarLink.leave();
    if (key) load(); else render();
  }
  window.addEventListener("hashchange", begin);
  begin();
})();
