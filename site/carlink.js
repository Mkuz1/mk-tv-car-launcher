/* "My car" on the phone page: what the car last reported, and commands for it (Remote.java in the car).
   What the car reports opens with the trips password. Commands are locked here with keys from the same password (a 2.14.0 car: from its control password);
   the website passes them on and can read neither. trips.js shows this page and hands over its helpers. */
(function () {
  "use strict";
  // Which cards each page has.
  var PAGES = { where: ["where"], health: ["health"], log: ["log"], dest: ["dest"], msg: ["msg"], music: ["music"], places: ["places"], driving: ["driving"], papers: ["papers"], app: ["care"] }, SENDS = /dest|msg|music|places|driving|papers|app/;
  var S = {
    off: ["Control is off in the car. Turn it on there: MK settings, Trips on my phone, Control from my phone.", "التحكم متوقف في السيارة. شغّله من هناك: إعدادات MK، الرحلات على هاتفي، التحكم من هاتفي."],
    net: ["Couldn't reach the website. Check your internet.", "تعذر الوصول إلى الموقع. تحقق من الإنترنت."], setup: ["The website's storage isn't switched on yet.", "لم يُفعّل التخزين في الموقع بعد."], wrong: ["The password was changed in the car. Sign out in Settings, App, and enter the new one.", "تغيّرت كلمة المرور في السيارة. سجّل الخروج من الإعدادات، التطبيق، ثم أدخل الجديدة."],
    loading: ["Opening…", "جارٍ الفتح…"], live: ["The car is on and connected", "السيارة تعمل ومتصلة"], away: ["The car is off or has no internet. Last heard", "السيارة مطفأة أو بلا إنترنت. آخر اتصال"], later: ["What you send now waits for the next drive.", "ما ترسله الآن ينتظر حتى تعمل السيارة."],
    ctl: ["Control password", "كلمة مرور التحكم"], ctlWhy: ["Your car still uses the second password. Update its launcher to 2.15.0 and one password does everything.", "ما زالت سيارتك تستخدم كلمة المرور الثانية. حدّث المشغّل إلى 2.15.0 لتكفي كلمة مرور واحدة."], unlock: ["Unlock control", "فتح التحكم"], keep: ["Remember it on this phone", "تذكّرها على هذا الهاتف"], unlocked: ["Control is unlocked", "التحكم مفتوح"], lock: ["Lock", "قفل"],
    bad: ["That isn't the control password.", "هذه ليست كلمة مرور التحكم."], many: ["Too many wrong tries. Wait 15 minutes.", "محاولات خاطئة كثيرة. انتظر 15 دقيقة."], full: ["20 commands are already waiting. Take some back first.", "هناك 20 أمرًا بالانتظار. ألغِ بعضها أولًا."], need: ["Enter the control password", "أدخل كلمة مرور التحكم"], held: ["Not sent yet. Enter the control password and it will be sent.", "لم يُرسل بعد. أدخل كلمة مرور التحكم وسيُرسل."], num: ["Write a number, for example 2.58", "اكتب رقمًا، مثل 2.58"], soon: ["Waiting for the car", "بانتظار السيارة"],
    dest: ["Send a destination", "إرسال وجهة"], find: ["Place, address or coordinates", "مكان أو عنوان أو إحداثيات"], search: ["Search", "بحث"], none: ["Nothing found. Try another name.", "لا نتائج. جرّب اسمًا آخر."], link: ["That short link can't be read here. Open it, then paste the coordinates or the long link.", "لا يمكن قراءة هذا الرابط القصير هنا. افتحه ثم الصق الإحداثيات أو الرابط الطويل."],
    toCar: ["Send to the car", "إرسال إلى السيارة"], asHome: ["Set as Home", "حفظ كالبيت"], asWork: ["Set as Work", "حفظ كالعمل"], asPlace: ["Add to places", "إضافة إلى الأماكن"], point: ["Point on the map", "نقطة على الخريطة"], mine: ["Your places", "أماكنك"], findHint: ["The car asks before it starts. Search by Photon (OpenStreetMap).", "تسألك السيارة قبل أن تبدأ. البحث من Photon (OpenStreetMap)."],
    msg: ["Message to the screen", "رسالة إلى الشاشة"], msgPh: ["For example: Buy milk", "مثلًا: اشترِ حليب"], send: ["Send", "إرسال"], msgHint: ["Shown when the car is stopped.", "تظهر عندما تتوقف السيارة."],
    music: ["Music and volume", "الموسيقى والصوت"], nothing: ["Nothing is playing", "لا شيء يعمل الآن"], prev: ["Previous", "السابق"], play: ["Play", "تشغيل"], pause: ["Pause", "إيقاف مؤقت"], next: ["Next", "التالي"], vol: ["Volume", "الصوت"], volMax: ["Up to", "حتى"],
    where: ["Where the car is", "مكان السيارة"], seen: ["Seen here", "شوهدت هنا"], driving: ["Driving", "تسير"], walk: ["Walk there", "المشي إليها"], noLoc: ["The car hasn't sent a location yet.", "لم ترسل السيارة موقعًا بعد."], osm: ["Map picture from OpenStreetMap", "صورة الخريطة من OpenStreetMap"],
    health: ["Car health", "حالة السيارة"], noObd: ["No readings yet. They come from the OBD adapter.", "لا قراءات بعد. تأتي من قطعة OBD."], batt: ["Battery", "البطارية"], fuel: ["Fuel level", "مستوى الوقود"], cool: ["Engine temperature", "حرارة المحرك"], fine: ["No problems found", "لا توجد مشاكل"], codes: ["Fault codes", "رموز الأعطال"], read: ["Read at", "قُرئت"], todo: ["What to do", "ما العمل"], pending: ["not confirmed yet", "لم يتأكد بعد"],
    set: ["Your places", "أماكنك"], driving2: ["Speed and fuel", "السرعة والوقود"], papers2: ["Papers and service", "الأوراق والصيانة"], setHint: ["Changes are made when the car is stopped.", "تُطبّق التغييرات عندما تتوقف السيارة."], home: ["Home", "البيت"], work: ["Work", "العمل"], mosque: ["Mosque", "المسجد"], fuelB: ["Petrol", "محطة وقود"], remove: ["Remove", "حذف"], notSet: ["Not set. Search for it in Send, Destination.", "غير محدد. ابحث عنه في إرسال، الوجهة."],
    limit: ["Speed warning (km/h, 0 is off)", "تنبيه السرعة (كم/س، 0 للإيقاف)"], price: ["Fuel price this month", "سعر الوقود هذا الشهر"], reg: ["Mulkiah expires", "انتهاء الملكية"], ins: ["Insurance expires", "انتهاء التأمين"], insp: ["Inspection expires", "انتهاء الفحص"], service: ["Next service at (km)", "الصيانة القادمة عند (كم)"], odo: ["The car is at", "عداد السيارة"], save: ["Save", "حفظ"], diesel: ["Diesel", "ديزل"],
    care: ["Launcher", "المشغّل"], ver: ["Installed", "المثبّت"], upd: ["Update the launcher", "تحديث المشغّل"], updHint: ["Downloads the newest version when the car is stopped. Finish by tapping Install on its screen.", "ينزّل أحدث إصدار عندما تتوقف السيارة. أكمل بالضغط على تثبيت في شاشتها."], report: ["Launcher report", "تقرير المشغّل"], copy: ["Copy the report", "نسخ التقرير"], copied: ["Copied", "تم النسخ"],
    log: ["Recent commands", "آخر الأوامر"], noLog: ["None yet", "لا يوجد بعد"], undo: ["Take back", "إلغاء"], sending: ["Sending…", "جارٍ الإرسال…"], waiting: ["Waiting for the car", "بانتظار السيارة"], got: ["In the car, waiting", "في السيارة، بالانتظار"], done: ["Done", "تم"], no: ["Not now", "ليس الآن"], late: ["Arrived too late", "وصل متأخرًا"], refused: ["Refused by the car", "رفضته السيارة"], refresh: ["Refresh", "تحديث"], unknown: ["Unknown command", "أمر غير معروف"], sent: ["Sent", "تم الإرسال"]
  };
  var KIND = { dest: "dest", msg: "msg", media: "", volume: "vol", update: "upd", "set.fav": "", "set.favDel": "remove", "set.place": "asPlace", "set.placeDel": "remove", "set.limit": "limit", "set.price": "price", "set.paper": "", "set.service": "service" };
  var H, box, page = "where", ctl = null, state = null, at = 0, seen = 0, skew = 0, waiting = [], mine = [], held = [], pend = [], err = "", timer = 0, parts = {}, picOf = "", asked = 0, enc = new TextEncoder();
  function t(k) { return S[k][H.lang() === "ar" ? 1 : 0]; }
  function hex(b) { return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join(""); }
  function b64u(b) { return H.b64(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  async function sha(b) { return new Uint8Array(await crypto.subtle.digest("SHA-256", b)); }
  function when(x) { return H.day(x) + " " + H.iso(H.hm(x)); }
  function now() { return Date.now() + skew; }

  /* ---- the same steps as Remote.java ---- */
  async function own() { return { cmd: await sha(H.join("mk-car-cmd", H.key())), proof: b64u(await sha(H.join("mk-car-auth", H.key()))), one: true }; } // from the one password
  async function control(pass) {
    var k = await crypto.subtle.importKey("raw", enc.encode(H.plain(pass)), "PBKDF2", false, ["deriveBits"]);
    var m = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: H.join("mk-car-key", H.secret()), iterations: 310000 }, k, 256));
    return { cmd: await sha(H.join("mk-car-cmd", m)), proof: b64u(await sha(H.join("mk-car-auth", m))) };
  }
  function store(v) { // in this tab only, unless "remember" was ticked
    try {
      var s = H.b64(H.secret());
      if (v === undefined) { var x = JSON.parse(sessionStorage.getItem("car.key") || localStorage.getItem("car.key") || "null"); return x && x.s === s ? { cmd: H.un64(x.c), proof: x.p } : null; }
      sessionStorage.removeItem("car.key"); localStorage.removeItem("car.key");
      if (v) (v.keep ? localStorage : sessionStorage).setItem("car.key", JSON.stringify({ s: s, c: H.b64(v.cmd), p: v.proof }));
    } catch (e) { /* private mode */ }
    return null;
  }
  function call(id, q, method, body) { return fetch("/api/car/" + id + q, { method: method, headers: { "X-Control": ctl.proof }, body: body, cache: "no-store" }); }
  async function answer(r) {
    if (r.status === 200) return "";
    if (r.status === 403) { var one = ctl && ctl.one; ctl = null; if (!one) store(null); return one ? "wrong" : "bad"; }
    return r.status === 429 ? "many" : r.status === 409 ? "full" : r.status === 404 ? "off" : "net";
  }
  async function send(o, life, d) {
    if (!ctl) { // kept until the password is typed, except what is only meant for now
      var keepIt = o.k === "set" || o.k === "dest" || o.k === "msg", same = function (x) { return x.o.k + x.o.what + (x.o.key || x.o.f || x.o.month || "") === o.k + o.what + (o.key || o.f || o.month || "") && x.o.what !== "place" && x.o.what !== "placeDel"; };
      if (keepIt) held = held.filter(function (x) { return !same(x); }).concat({ o: o, life: life, d: d });
      if (parts.pass) { parts.pass.scrollIntoView({ block: "center" }); parts.pass.focus(); }
      say(keepIt ? "held" : "need", false); return keepIt;
    }
    var n = hex(crypto.getRandomValues(new Uint8Array(8))), id = await H.place("car"), iv = crypto.getRandomValues(new Uint8Array(12));
    o.exp = now() + life * 60000; if (d) o.d = String(d).slice(0, 60);
    var me = { n: n, k: o.k === "set" ? "set." + o.what : o.k, d: o.d || o.text || "", st: "sending", at: now() };
    if (o.k !== "refresh") { mine.unshift(me); mine = mine.slice(0, 20); drawLog(); }
    var k = await crypto.subtle.importKey("raw", ctl.cmd, "AES-GCM", false, ["encrypt"]);
    var c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(id + ":" + n) }, k, enc.encode(JSON.stringify(o))));
    var b = new Uint8Array(13 + c.length); b[0] = 1; b.set(iv, 1); b.set(c, 13);
    var e = "net";
    try { e = await answer(await call(id, "?n=" + n, "POST", b)); } catch (x) { /* offline */ }
    if (e) { mine = mine.filter(function (x) { return x !== me; }); say(e); drawCtl(); drawLog(); return false; }
    if (o.k === "set") { pend.push({ n: n, o: o, at: now() }); keepPend(); }
    me.st = "waiting"; waiting.push(n); if (o.k === "set") drawSet(); say("sent", true); drawLog(); soon(4000);
    return true;
  }
  async function sendHeld() { var l = held; held = []; for (var j = 0; j < l.length; j++) await send(l[j].o, l[j].life, l[j].d); }
  async function undo(n) {
    try { var e = await answer(await call(await H.place("car"), "?n=" + n, "DELETE")); if (e) { say(e); return; } mine = mine.filter(function (x) { return x.n !== n; }); pend = pend.filter(function (x) { return x.n !== n; }); keepPend(); drawSet(); waiting = waiting.filter(function (x) { return x !== n; }); } catch (x) { say("net"); }
    drawLog(); soon(500);
  }
  /* Settings sent but not made yet: the form shows them, also after the page is opened again. Kept locked. */
  async function keepPend() {
    try {
      if (!pend.length) { localStorage.removeItem("car.pend"); return; }
      var iv = crypto.getRandomValues(new Uint8Array(12)), k = await crypto.subtle.importKey("raw", H.key(), "AES-GCM", false, ["encrypt"]);
      localStorage.setItem("car.pend", JSON.stringify({ i: H.b64(iv), b: H.b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, k, enc.encode(JSON.stringify(pend)))) }));
    } catch (e) { /* private mode */ }
  }
  async function readPend() {
    try {
      var x = JSON.parse(localStorage.getItem("car.pend") || "null"); if (!x || pend.length) return;
      var k = await crypto.subtle.importKey("raw", H.key(), "AES-GCM", false, ["decrypt"]);
      pend = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: H.un64(x.i) }, k, H.un64(x.b))));
    } catch (e) { pend = []; }
  }
  function settle() { // the car answered, or it ran out
    var over = (state && state.log || []).filter(function (x) { return x.st !== "waiting"; }).map(function (x) { return x.n; }), n = pend.length;
    pend = pend.filter(function (x) { return over.indexOf(x.n) < 0 && now() < x.o.exp; });
    if (pend.length !== n) keepPend();
  }
  function wanted() { // the car's settings with those changes in them
    var s = JSON.parse(JSON.stringify(state.set || {}));
    s.favs = s.favs || {}; s.places = s.places || []; s.papers = s.papers || {}; s.prices = s.prices || {};
    pend.forEach(function (x) {
      var o = x.o, p = o.place;
      if (o.what === "fav") s.favs[o.f] = p; else if (o.what === "favDel") delete s.favs[o.f];
      else if (o.what === "place" || o.what === "placeDel") { var name = p ? p.n : o.name; s.places = s.places.filter(function (y) { return y.name !== name; }); if (p) s.places.push({ name: p.n, lat: p.lat, lon: p.lon }); }
      else if (o.what === "limit") s.limit = o.v; else if (o.what === "service") s.serviceKm = o.v;
      else if (o.what === "paper") { if (o.date) s.papers[o.key] = o.date; else delete s.papers[o.key]; }
      else if (o.what === "price") { var m = s.prices[o.month] = s.prices[o.month] || { p: {} }; m.t = o.type; m.p = m.p || {}; m.p[o.type] = o.v; }
    });
    return s;
  }
  function waits(what, key) { return pend.some(function (x) { return x.o.what === what && (!key || x.o.key === key); }); }
  // 2.58, 2,58 or ٢٫٥٨
  function num(s) { s = H.plain(String(s)).replace(/[,\u066B]/g, "."); return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? +s : NaN; }
  var sayT = 0;
  function say(k, good) { var p = parts.say; if (!p) return; p.textContent = t(k); p.className = "say" + (good ? "" : " bad"); p.hidden = false; clearTimeout(sayT); sayT = setTimeout(function () { p.hidden = true; }, 5000); }

  async function look() {
    var id = await H.place("car"), was = err, first = !state;
    err = "";
    try {
      var r = await fetch("/api/car/" + id, { cache: "no-store" });
      if (r.status === 404) { err = "off"; state = null; }
      else if (r.status === 503) err = "setup";
      else if (!r.ok) err = "net";
      else {
        var o = await r.json(), b = H.un64(o.state), k = await crypto.subtle.importKey("raw", H.key(), "AES-GCM", false, ["decrypt"]);
        skew = o.now - Date.now(); seen = o.seen; waiting = o.waiting;
        if (o.at !== at || !state) try { state = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(1, 13), additionalData: enc.encode(id) }, k, b.slice(13)))); at = o.at; first = true; settle(); ctl = state.one ? await own() : ctl && !ctl.one ? ctl : store(); } catch (e) { err = "wrong"; state = null; }
      }
    } catch (e) { err = "net"; }
    if (!box || !box.isConnected) return;
    if (!!parts.body !== !!state || (!state && was !== err)) build(); else if (first) draw(); else { drawTop(); drawLog(); }
    if (ctl && ctl.one) await sendHeld();
    soon(waiting.length || mine.some(function (m) { return m.st === "waiting"; }) ? 5000 : 15000);
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(function () { if (!box || !box.isConnected) return; if (document.hidden) return soon(3000); look(); }, ms); }

  /* ---- the page: forms are built once, what the car reports is drawn again when it changes ---- */
  function field(type, label, value) { var i = H.el("input"); i.type = type; i.setAttribute("aria-label", label); if (value != null) i.value = value; return i; }
  function part(title, id) { var d = H.el("section", "card " + id); if (title) d.appendChild(H.el("h2", "", t(title))); parts[id] = H.el("div"); d.appendChild(parts[id]); parts.body.appendChild(d); return d; }
  function form(input, label, f) { var w = H.el("form", "line", null, input, H.el("button", "main", t(label))); w.addEventListener("submit", function (e) { e.preventDefault(); f(); }); return w; }
  function build() {
    parts = {}; picOf = ""; box.textContent = "";
    parts.say = H.el("p", "say"); parts.say.hidden = true; parts.say.setAttribute("role", "status"); box.appendChild(parts.say);
    if (!state) { box.appendChild(H.el("p", "card" + (err && err !== "off" ? " bad" : ""), t(err || "loading"))); return; }
    parts.body = H.el("div"); box.appendChild(parts.body);
    parts.top = H.el("p", "status dim"); parts.body.appendChild(parts.top);
    if (!state.one && SENDS.test(page)) part("", "ctl");
    PAGES[page].forEach(function (k) { if (k === "dest") destPart(); else if (k === "msg") msgPart(); else part({ places: "set", driving: "driving2", papers: "papers2" }[k] || k, k); });
    draw();
  }
  function destPart() {
    var d = part("dest", "found"), q = field("text", t("find"));
    q.placeholder = t("find"); q.autocomplete = "off"; d.insertBefore(form(q, "search", function () { q.blur(); find(q.value.trim()); }), parts.found);
    d.appendChild(H.el("p", "dim", t("findHint")));
  }
  function msgPart() {
    var d = part("msg", "msg"), m = field("text", t("msg")); m.maxLength = 140; m.placeholder = t("msgPh"); m.dir = "auto";
    parts.msg.appendChild(form(m, "send", async function () { var x = m.value.trim(); if (x && await send({ k: "msg", text: x }, 3 * 1440)) m.value = ""; })); d.appendChild(H.el("p", "dim", t("msgHint")));
  }
  function draw() { drawTop(); drawCtl(); drawFound(null); drawMusic(); drawWhere(); drawHealth(); drawSet(); if (parts.care) drawCare(); drawLog(); }
  function drawTop() {
    var p = parts.top; if (!p) return;
    var on = now() - seen < 120000;
    p.className = "status dim" + (on ? " on" : "");
    p.textContent = err ? t(err) : on ? t("live") : t("away") + " " + when(seen) + ". " + (SENDS.test(page) ? t("later") : "");
  }
  function drawCtl() {
    var p = parts.ctl; if (!p) return;
    if (!ctl && parts.pass && parts.pass.isConnected) return; // being typed
    p.textContent = "";
    if (ctl) { p.appendChild(H.el("div", "line", null, H.el("b", "ok", t("unlocked")), H.btn(t("lock"), function () { ctl = null; store(null); drawCtl(); }))); return; }
    var i = field("password", t("ctl")), keep = field("checkbox", t("keep")), f, bad = H.el("p", "bad");
    i.autocomplete = "off"; parts.pass = i; bad.setAttribute("role", "alert");
    f = form(i, "unlock", async function () {
      var b = f.querySelector("button"); if (!i.value || b.disabled) return;
      b.disabled = true; bad.textContent = "";
      var e = "net", c = await control(i.value); ctl = c;
      try { e = await answer(await call(await H.place("car"), "?check", "POST")); } catch (x) { /* offline */ }
      b.disabled = false;
      if (e) { ctl = null; bad.textContent = t(e); return; }
      c.keep = keep.checked; store(c); parts.pass = null; drawCtl(); drawLog();
      await sendHeld();
    });
    p.appendChild(H.el("h2", "", t("ctl"))); p.appendChild(H.el("p", "dim", t("ctlWhy"))); p.appendChild(f); p.appendChild(bad); p.appendChild(H.el("label", "ck", null, keep, H.el("span", "", t("keep"))));
  }

  /* Destinations */
  function coords(s) {
    var m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(s) || /[?&](?:q|query|destination|ll|daddr)=(?:loc:)?(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i.exec(s) || /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(s) || /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(s);
    if (!m || Math.abs(m[1]) > 90 || Math.abs(m[2]) > 180) return null;
    var n = /\/place\/([^/@]+)/.exec(s), name = "";
    try { name = n ? decodeURIComponent(n[1].replace(/\+/g, " ")) : ""; } catch (e) { /* not text */ }
    return { lat: +m[1], lon: +m[2], n: (name || t("point")).slice(0, 60), sub: (+m[1]).toFixed(5) + ", " + (+m[2]).toFixed(5) };
  }
  async function find(s) {
    if (!s) { drawFound(null); return; }
    var c = coords(s.replace(/[\u0660-\u0669]/g, function (x) { return x.charCodeAt(0) - 0x660; }));
    if (c) { drawFound([c], c); return; }
    if (/^https?:\/\//i.test(s)) { drawFound([], null, "link"); return; }
    var no = ++asked, l = state.loc, u = "https://photon.komoot.io/api/?limit=8&q=" + encodeURIComponent(s) + (H.lang() === "en" && !/[\u0600-\u06ff]/.test(s) ? "&lang=en" : "") + (l ? "&lat=" + l.lat.toFixed(1) + "&lon=" + l.lon.toFixed(1) : ""); // roughly where, for the nearer ones first
    drawFound([], null, "loading");
    try {
      var o = await (await fetch(u, { referrerPolicy: "no-referrer" })).json();
      if (no !== asked) return;
      var r = o.features.map(function (f) { var p = f.properties, a = [p.street && p.name ? p.street : "", p.district, p.city, p.state, p.country].filter(function (x, i, all) { return x && x !== p.name && all.indexOf(x) === i; }).slice(0, 3); return { lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], n: String(p.name || [p.street, p.housenumber].filter(Boolean).join(" ") || a[0] || t("point")).slice(0, 60), sub: a.join(", ") }; });
      drawFound(r, null, r.length ? "" : "none");
    } catch (e) { if (no === asked) drawFound([], null, "net"); }
  }
  var results = null, openAt = null;
  function drawFound(list, open, note) {
    if (!parts.found) return;
    if (list) { results = list; openAt = open || null; } else if (results) return; // the search stays while the car reports
    var p = parts.found; p.textContent = "";
    if (note) p.appendChild(H.el("p", note === "loading" ? "dim" : "bad", t(note)));
    var s = state.set || {}, f = s.favs || {}, l = results || [];
    if (!results) { ["home", "work"].forEach(function (k) { if (f[k] && f[k].lat != null) l.push({ lat: f[k].lat, lon: f[k].lon, n: t(k), sub: f[k].n && f[k].n !== t(k) ? f[k].n : "", own: true }); }); (s.places || []).slice(-8).reverse().forEach(function (x) { if (x.lat != null) l.push({ lat: x.lat, lon: x.lon, n: x.name, sub: "", own: true }); }); if (l.length) p.appendChild(H.el("p", "dim", t("mine"))); }
    var ul = H.el("div", "list");
    l.forEach(function (x) {
      var r = H.btn("", function () { openAt = openAt === x ? null : x; drawOpen(); }, "row"), a = H.el("div", "acts"), pl = { lat: x.lat, lon: x.lon, n: x.n };
      r.appendChild(H.el("span", "", null, H.el("b", "", x.n), x.sub ? H.el("span", "dim", x.sub) : null));
      a.appendChild(H.btn(t("toCar"), function () { send({ k: "dest", place: pl }, 3 * 1440, x.n); }, "main"));
      if (!x.own) { [["asHome", "home"], ["asWork", "work"]].forEach(function (y) { a.appendChild(H.btn(t(y[0]), function () { send({ k: "set", what: "fav", f: y[1], place: pl }, 7 * 1440, t(y[1]) + ": " + x.n); })); }); a.appendChild(H.btn(t("asPlace"), function () { send({ k: "set", what: "place", place: pl }, 7 * 1440, x.n); })); }
      a.of = x; r.of = x; ul.appendChild(r); ul.appendChild(a);
    });
    if (l.length) p.appendChild(ul);
    function drawOpen() { Array.from(ul.children).forEach(function (e) { if (e.tagName === "DIV") e.hidden = e.of !== openAt; else e.setAttribute("aria-expanded", e.of === openAt); }); }
    drawOpen();
  }

  function drawMusic() {
    var p = parts.music; if (!p) return;
    var m = state.media, v = field("range", t("vol"), state.vol), o = H.el("b", "", H.iso(state.vol + "%")), go = function (c, label) { return H.btn(t(c), function () { send({ k: "media", cmd: label }, 3, t(c)); }); };
    if (p.contains(document.activeElement)) return;
    p.textContent = "";
    p.appendChild(H.el("p", m && m.title ? "" : "dim", m && m.title ? m.title + (m.artist ? " · " + m.artist : "") : t("nothing")));
    p.appendChild(H.el("div", "acts", null, go("prev", "previous"), m && m.playing ? go("pause", "pause") : go("play", "play"), go("next", "next")));
    v.min = 0; v.max = state.volMax || 70; v.step = 5; v.addEventListener("input", function () { o.textContent = H.iso(v.value + "%"); }); v.addEventListener("change", function () { v.blur(); send({ k: "volume", v: +v.value }, 3, v.value + "%"); });
    p.appendChild(H.el("div", "line vol", null, H.el("span", "", t("vol")), v, o)); p.appendChild(H.el("p", "dim", t("volMax") + " " + H.iso(v.max + "%")));
  }

  function drawWhere() {
    var p = parts.where; if (!p) return;
    var l = state.loc;
    if (!l) { p.textContent = ""; p.appendChild(H.el("p", "dim", t("noLoc"))); return; }
    var key = l.lat + "," + l.lon, txt = p.querySelector(".when");
    if (key !== picOf) {
      picOf = key; p.textContent = "";
      p.appendChild(H.el("p", "when")); var c = H.el("canvas", "pic"); c.setAttribute("role", "img"); c.setAttribute("aria-label", t("where")); p.appendChild(c);
      RouteMap.draw(c, [[[l.lat, l.lon], [l.lat, l.lon]]], { w: 688, h: 380, scale: 2, tile: H.tile }).catch(function () { /* the dot alone */ });
      var a = H.el("a", "go", t("walk")); a.href = "https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" + l.lat + "%2C" + l.lon; a.target = "_blank"; a.rel = "noopener noreferrer"; p.appendChild(H.el("div", "acts", null, a)); p.appendChild(H.el("p", "dim", t("osm")));
      txt = p.querySelector(".when");
    }
    txt.textContent = l.kmh > 5 && now() - seen < 120000 ? t("driving") + ", " + H.iso(l.kmh + " km/h") : t("seen") + " " + when(l.at);
  }

  function drawHealth() {
    var p = parts.health; if (!p) return;
    var o = state.obd; p.textContent = "";
    if (!o || !o.values) { p.appendChild(H.el("p", "dim", t("noObd"))); return; }
    var v = o.values, b = v.battery != null ? v.battery : v.ecuVolt, g = H.el("div", "tiles"), add = function (k, x) { if (x) g.appendChild(H.el("div", "", null, H.el("span", "", t(k)), H.el("b", "", H.iso(x)))); };
    add("batt", b > 0 && b.toFixed(1) + " V"); add("fuel", v.fuel > 0 && Math.round(v.fuel) + "%"); add("cool", v.coolant != null && Math.round(v.coolant) + " °C");
    p.appendChild(g);
    var l = window.OBD_INFO ? OBD_INFO.issues(o, H.lang()) : [];
    if (!l.length) p.appendChild(H.el("p", "ok", t("fine")));
    l.forEach(function (i) {
      var d = H.el("details", "issue " + i.sev), todo = H.el("ul");
      d.appendChild(H.el("summary", "", null, H.el("b", "", (i.code ? i.code + " · " : "") + i.title), H.el("span", "dim", OBD_INFO.SEV[i.sev][H.lang()] + (i.pending ? ", " + t("pending") : ""))));
      d.appendChild(H.el("p", "", i.means)); d.appendChild(H.el("p", "", i.drive));
      (i.todo || []).forEach(function (x) { todo.appendChild(H.el("li", "", x)); });
      if (todo.children.length) { d.appendChild(H.el("b", "", t("todo"))); d.appendChild(todo); }
      p.appendChild(d);
    });
    if (o.at) p.appendChild(H.el("p", "dim", t("read") + " " + when(o.at)));
  }

  function drawSet() {
    var p = parts[page]; if (!/places|driving|papers/.test(page) || !p) return;
    var typed = Array.from(p.querySelectorAll("input")).some(function (i) { return i.value !== i.defaultValue && i.dataset.sent !== i.value; });
    if (typed || /INPUT|SELECT/.test(p.contains(document.activeElement) ? document.activeElement.tagName : "")) return; // never over what is being typed
    var s = wanted(), f = s.favs, papers = s.papers;
    p.textContent = ""; p.appendChild(H.el("p", "dim", t("setHint")));
    var set = function (what, o, d) { o.k = "set"; o.what = what; return send(o, 7 * 1440, d); }, ul = H.el("div", "list");
    var row = function (n, sub, del) { ul.appendChild(H.el("div", "row", null, H.el("span", "", null, H.el("b", "", n), H.el("span", "dim", sub)), del ? H.btn(t("remove"), del) : null)); };
    if (page === "places") {
    [["home", "home"], ["work", "work"], ["mosque", "mosque"], ["fuel", "fuelB"]].forEach(function (x) { var q = f[x[0]]; if (q || x[0] === "home" || x[0] === "work") row(t(x[1]), q ? q.n || q.addr || q.lat + ", " + q.lon : t("notSet"), q && function () { set("favDel", { f: x[0] }, t(x[1])); }); });
    (s.places || []).forEach(function (x) { row(x.name, x.addr || "", function () { set("placeDel", { name: x.name }, x.name); }); });
    p.appendChild(ul); return;
    }
    var one = function (label, input, f2, wait) {
      input.defaultValue = input.value; p.appendChild(H.el("label", "", t(label)));
      p.appendChild(form(input, "save", function () { input.dataset.sent = input.value; input.blur(); f2(); }));
      if (wait) p.appendChild(H.el("p", "wait", t("soon"))); return input;
    }, good = function (i, lo, hi) { var v = num(i.value); if (v >= lo && v <= hi) return v; delete i.dataset.sent; say("num"); i.focus(); return null; };
    if (page === "driving") {
    var lim = one("limit", field("text", t("limit"), s.limit || 0), function () { var v = good(lim, 0, 240); if (v != null) set("limit", { v: v }, H.iso(v + " km/h")); }, waits("limit")); lim.inputMode = "numeric";
    var d0 = new Date(), month = d0.getFullYear() + "-" + String(d0.getMonth() + 1).padStart(2, "0"), pm = (s.prices || {})[month], ty = String((pm && pm.t) || s.fuelType || "95"), sel = H.el("select"), pr = field("text", t("price"), pm && pm.p && pm.p[ty] || "");
    ["98", "95", "91", "diesel"].forEach(function (x) { var o = H.el("option", "", x === "diesel" ? t("diesel") : x); o.value = x; o.selected = x === ty; sel.appendChild(o); }); sel.setAttribute("aria-label", t("price")); pr.inputMode = "decimal"; pr.placeholder = s.ccy || "";
    one("price", pr, function () { var v = good(pr, 0.01, 999); if (v != null) set("price", { month: month, type: sel.value, v: v }, H.iso(v + " " + (s.ccy || "")) + " (" + sel.value + ")"); }, waits("price"));
    sel.addEventListener("change", function () { if (pr.value === pr.defaultValue) pr.value = pr.defaultValue = pm && pm.p && pm.p[sel.value] || ""; sel.blur(); });
    pr.parentNode.insertBefore(sel, pr); return;
    }
    ["reg", "ins", "insp"].forEach(function (k) { var i = one(k, field("date", t(k), papers[k] || ""), function () { set("paper", { key: k, date: i.value }, t(k) + ": " + (i.value || "–")); }, waits("paper", k)); });
    var sv = one("service", field("text", t("service"), s.serviceKm || ""), function () { var v = sv.value.trim() ? good(sv, 0, 1999999) : 0; if (v != null) set("service", { v: v }, H.iso(v.toLocaleString("en-US") + " km")); }, waits("service")); sv.inputMode = "numeric";
    if (s.odo && s.odo.km) p.appendChild(H.el("p", "dim", t("odo") + " " + H.iso(Math.round(s.odo.km + Math.max(0, (s.gpsKm || 0) - (s.odo.gps || 0))).toLocaleString("en-US") + " km")));
  }

  function drawCare() {
    var p = parts.care, was = p.querySelector("details"), open = was && was.open, d = H.el("details"), pre = H.el("pre", "", state.report || ""); p.textContent = "";
    p.appendChild(H.el("p", "", t("ver") + ": " + H.iso("Launcher " + (state.ver || "?") + (state.helper ? ", Car Helper " + state.helper : ""))));
    p.appendChild(H.el("div", "acts", null, H.btn(t("upd"), function () { send({ k: "update" }, 3 * 1440); })));
    p.appendChild(H.el("p", "dim", t("updHint")));
    pre.dir = "ltr"; d.open = open; d.appendChild(H.el("summary", "", t("report"))); d.appendChild(pre);
    d.appendChild(H.btn(t("copy"), async function () { try { await navigator.clipboard.writeText(state.report || ""); say("copied", true); } catch (e) { /* not allowed */ } }));
    p.appendChild(d);
  }

  function drawLog() {
    var p = parts.log; if (!p) return;
    var l = (state && state.log || []).slice(), ids = l.map(function (x) { return x.n; }), ul = H.el("div", "list");
    mine = mine.filter(function (x) { return ids.indexOf(x.n) < 0; });
    var here = mine.map(function (x) { return x.n; });
    waiting.forEach(function (n) { if (ids.indexOf(n) < 0 && here.indexOf(n) < 0) l.unshift({ n: n, k: "?", d: "", st: "waiting", out: true, at: 0 }); });
    l = mine.map(function (x) { return { n: x.n, k: x.k, d: x.d, st: x.st, at: x.at, out: x.st === "waiting" && waiting.indexOf(x.n) >= 0 }; }).concat(l);
    p.textContent = "";
    if (!l.length) p.appendChild(H.el("p", "dim", t("noLog")));
    l.slice(0, 15).forEach(function (x) {
      var there = x.st === "waiting" && !x.out && ids.indexOf(x.n) >= 0;
      ul.appendChild(H.el("div", "row", null, H.el("span", "", null, H.el("b", "", (KIND[x.k] ? t(KIND[x.k]).replace(/ \(.*/, "") : "") + (x.d ? (KIND[x.k] ? ": " : "") + x.d : "") || t("unknown")), H.el("span", "dim " + (x.st === "refused" || x.st === "late" ? "bad" : ""), t(there ? "got" : S[x.st] ? x.st : "waiting") + (x.at ? " · " + when(x.at) : ""))), x.out && ctl ? H.btn(t("undo"), function () { undo(x.n); }) : null));
    });
    if (l.length) p.appendChild(ul);
    p.appendChild(H.el("div", "acts", null, H.btn(t("refresh"), function () { if (ctl && now() - seen < 120000) send({ k: "refresh" }, 5); look(); })));
  }

  window.CarLink = {
    show: function (where, helpers, which) { H = helpers; page = which; box = H.el("div"); where.appendChild(box); results = null; build(); readPend().then(look); },
    leave: function () { clearTimeout(timer); state = null; ctl = null; at = 0; pend = []; err = ""; box = null; },
    out: function () { clearTimeout(timer); if (H) store(null); ctl = null; state = null; at = 0; mine = []; waiting = []; held = []; pend = []; try { localStorage.removeItem("car.pend"); } catch (e) { /* private mode */ } err = ""; box = null; }
  };
})();
