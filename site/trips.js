/* "Trips on my phone": opens what the car sent (TripShare.java). The secret is in the link after "#", which
   browsers don't send; with the password it makes the key. Everything is unlocked here, on the phone. */
(function () {
  "use strict";
  var app = document.getElementById("app"), F = window.FuelTrips, enc = new TextEncoder();
  var secret = null, key = null, D = null, trips = [], months = [], month = "", open = 0, tab = "trips", routes = {}, lang = /^ar/.test(navigator.language || "") ? "ar" : "en", err = "", busy = false, shown = 60;
  try { lang = localStorage.getItem("trips.lang") || lang; } catch (e) { /* private mode */ }
  var S = {
    title: ["My trips", "رحلاتي"], other: ["العربية", "English"], pass: ["Your password", "كلمة المرور"], unlock: ["Open", "فتح"], stay: ["Stay signed in on this phone", "ابق مسجلًا على هذا الهاتف"], opening: ["Opening…", "جارٍ الفتح…"],
    intro: ["Enter the password you chose on the car's screen.", "أدخل كلمة المرور التي اخترتها على شاشة السيارة."], priv: ["Your trips are unlocked on this phone only. The website stores them locked and can't read them.", "تُفتح رحلاتك على هذا الهاتف فقط. يحفظها الموقع مقفلة ولا يستطيع قراءتها."],
    noLink: ["Scan the code on your car's screen to open your trips: MK settings, Trips on my phone.", "امسح الرمز على شاشة السيارة لفتح رحلاتك: إعدادات MK، الرحلات على هاتفي."],
    wrong: ["That password doesn't open these trips.", "كلمة المرور لا تفتح هذه الرحلات."], none: ["There are no trips online for this code. The car hasn't sent any yet, or this was turned off on its screen.", "لا توجد رحلات على الإنترنت لهذا الرمز. لم ترسل السيارة شيئًا بعد، أو أُوقفت الميزة من شاشتها."],
    setup: ["The website's storage isn't switched on yet.", "لم يُفعّل التخزين في الموقع بعد."], net: ["Couldn't reach the website. Check your internet and try again.", "تعذر الوصول إلى الموقع. تحقق من الإنترنت وحاول مرة أخرى."],
    sent: ["Sent by the car", "أرسلتها السيارة"], refresh: ["Refresh", "تحديث"], out: ["Sign out", "تسجيل الخروج"], csv: ["Download all (CSV)", "تنزيل الكل (CSV)"],
    cost: ["Fuel cost", "تكلفة الوقود"], km: ["Driven", "المسافة"], fuel: ["Fuel used", "الوقود المستهلك"], perKm: ["Cost per km", "التكلفة لكل كم"], noPrice: ["No price set for this month", "لم يُحدد سعر لهذا الشهر"], noL: ["Fuel used isn't known", "الوقود المستهلك غير معروف"], about: ["about", "حوالي"], paid: ["Paid at the pump", "المدفوع في المحطة"], diesel: ["Diesel", "ديزل"],
    list: ["Trips", "الرحلات"], noTrips: ["No trips this month", "لا توجد رحلات هذا الشهر"], all: ["Month by month", "شهرًا بشهر"], now: ["Now", "الآن"], more: ["Show more", "عرض المزيد"],
    time: ["Duration", "المدة"], moving: ["Moving", "أثناء الحركة"], avg: ["Average speed", "متوسط السرعة"], max: ["Top speed", "أقصى سرعة"], use: ["Fuel use", "الاستهلاك"], idle: ["Fuel used standing", "وقود أثناء التوقف"], accel: ["Hard accelerations", "تسارع قوي"], brake: ["Hard braking", "فرملة قوية"], from: ["Counted by", "المصدر"], gps: ["GPS", "GPS"], car: ["The car (OBD)", "السيارة (OBD)"],
    noRoute: ["No route was recorded for this trip.", "لم يُسجّل مسار لهذه الرحلة."], drawing: ["Drawing the route…", "جارٍ رسم المسار…"], save: ["Save picture", "حفظ الصورة"], noMap: ["The map couldn't be loaded, so only the route is shown.", "تعذر تحميل الخريطة، لذلك يظهر المسار فقط."],
    osm: ["Map pictures come from OpenStreetMap, which can see the area on the map but not your trips.", "صور الخريطة من OpenStreetMap، ويمكنها معرفة المنطقة المعروضة وليس رحلاتك."], tCar: ["My car", "سيارتي"], min: ["min", "د"], h: ["h", "س"]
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

  /* ---- the page ---- */
  function head() {
    var h = el("header", "", null, el("h1", "", t("title")), btn(t("other"), function () { lang = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("trips.lang", lang); } catch (e) { /* private mode */ } render(); }));
    return h;
  }
  function render() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; document.title = t("title") + " · MK Launcher";
    var y = window.scrollY;
    app.textContent = "";
    app.appendChild(head());
    if (!secret) { app.appendChild(el("div", "card", null, el("p", "", t("noLink")))); return; }
    if (!D) { lock(); return; }
    var tabs = el("nav", "tabs");
    [["trips", "list"], ["car", "tCar"]].forEach(function (x) { var b = btn(t(x[1]), function () { tab = x[0]; render(); window.scrollTo(0, 0); }); if (tab === x[0]) b.setAttribute("aria-current", "page"); tabs.appendChild(b); });
    app.appendChild(tabs);
    if (tab === "car") CarLink.show(app, HELP); else book();
    window.scrollTo(0, y);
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
  function book() {
    if (err) app.appendChild(el("p", "bad", t(err)));
    app.appendChild(el("p", "dim", t("sent") + " " + day(D.at) + " " + iso(hm(D.at))));
    var m = months.find(function (x) { return x.key === month; }) || { km: 0, litres: 0, cost: null, price: 0, trips: 0, paid: 0, perKm: null }, ab = m.est && m.litres ? t("about") + " " : "";
    var first = months.length ? months[months.length - 1].key : month, last = months.length && months[0].key > F.monthKey(Date.now()) ? months[0].key : F.monthKey(Date.now());
    var go = function (k) { return function () { month = k; open = 0; shown = 60; render(); }; };
    var prev = btn("‹", go(F.step(month, -1))), next = btn("›", go(F.step(month, 1)));
    prev.setAttribute("aria-label", mName(F.step(month, -1))); next.setAttribute("aria-label", mName(F.step(month, 1)));
    prev.disabled = month <= first; next.disabled = month >= last;
    app.appendChild(el("div", "card", null, el("div", "nav", null, prev, el("b", "", mName(month)), next), el("div", "tiles", null,
      tile(t("cost"), m.cost == null ? "–" : money(m.cost), m.price ? (m.cost == null ? t("noL") : ab + iso(m.litres.toFixed(1) + " L") + " × " + price(m)) : t("noPrice")),
      tile(t("km"), kms(m.km), t("list") + ": " + m.trips),
      tile(t("fuel"), m.litres ? iso(m.litres.toFixed(1) + " L") : "–", m.litres && m.km ? ab + iso((m.litres / m.km * 100).toFixed(1) + " L/100 km") : ""),
      tile(t("perKm"), m.perKm == null ? "–" : money(m.perKm), m.paid ? t("paid") + ": " + money(m.paid) : ""))));

    app.appendChild(el("h2", "", t("list")));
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
    app.appendChild(list);

    app.appendChild(el("h2", "", t("all")));
    var all = el("div", "list");
    months.forEach(function (x) {
      var r = el("button", "row", null, el("span", "", null, el("b", "", mName(x.key)), el("span", "dim", kms(x.km) + (x.price ? " · " + price(x) : ""))), el("span", "", null, el("b", "", x.cost == null ? "–" : money(x.cost))));
      r.type = "button"; r.addEventListener("click", function () { go(x.key)(); window.scrollTo(0, 0); }); all.appendChild(r);
    });
    app.appendChild(all);
    app.appendChild(el("div", "acts", null, btn(t("refresh"), load), btn(t("csv"), csv), btn(t("out"), function () { CarLink.out(); saved(null); key = null; D = null; err = ""; routes = {}; trips = []; render(); })));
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
    key = secret && saved(); D = null; err = ""; month = "";
    if (key) load(); else render();
  }
  window.addEventListener("hashchange", begin);
  begin();
})();
