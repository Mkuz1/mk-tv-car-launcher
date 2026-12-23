/* The mechanic's report from MK Car Launcher. Everything is in the link after "#", which browsers
   never send to a server; it is taken out of the address bar before anything else on the page runs. */
(function () {
  "use strict";
  var hash = location.hash.slice(1), link = location.href, data = null, lang = "en";
  try {
    if (hash) { sessionStorage.setItem("report", hash); history.replaceState(null, "", location.pathname); }
    else { hash = sessionStorage.getItem("report") || ""; link = location.origin + location.pathname + "#" + hash; }
  } catch (e) { /* private mode: the link just stays as it is */ }
  try { data = JSON.parse(atob(hash.replace(/-/g, "+").replace(/_/g, "/"))); } catch (e) { data = null; }
  if (data && data.l === "ar") lang = "ar";

  var S = {
    title: ["Car report", "تقرير السيارة"], made: ["Read from the car's OBD port on", "قُرئ من منفذ OBD في السيارة بتاريخ"], none: ["This link has no report in it. Scan the code in MK Car Launcher again.", "لا يوجد تقرير في هذا الرابط. امسح الرمز في التطبيق مرة أخرى."],
    odo: ["Odometer", "عداد المسافة"], mil: ["Check engine light", "لمبة فحص المحرك"], on: ["On", "مضاءة"], off: ["Off", "مطفأة"],
    codes: ["Fault codes now", "رموز الأعطال الحالية"], noCodes: ["No fault codes", "لا توجد رموز أعطال"], s: ["Stored", "مخزّن"], p: ["Pending", "معلّق"], m: ["Permanent", "دائم"],
    seen: ["Seen before, not present now", "ظهرت سابقًا وغير موجودة الآن"], freeze: ["When the fault was stored", "لحظة تخزين العطل"],
    live: ["Readings when the report was made", "القراءات وقت إعداد التقرير"], batt: ["Battery, engine off", "البطارية والمحرك مطفأ"], charge: ["Charging, engine running", "الشحن والمحرك يعمل"],
    mon: ["Self-checks not finished", "فحوصات ذاتية لم تكتمل"], monOk: ["All self-checks are complete", "كل الفحوصات الذاتية مكتملة"], monT: ["Emissions self-checks", "فحوصات الانبعاثات الذاتية"],
    service: ["Last services", "آخر الصيانات"], print: ["Print or save as PDF", "طباعة أو حفظ PDF"], share: ["Send", "إرسال"], other: ["العربية", "English"], copied: ["Link copied", "نُسخ الرابط"],
    foot: ["Made on the driver's screen with MK Car Launcher. It's in the link only; nothing was uploaded.", "أُعد على شاشة السائق بتطبيق MK Car Launcher. التقرير داخل الرابط فقط ولم يُرفع أي شيء."],
    speed: ["Speed", "السرعة"], rpm: ["Engine RPM", "دورات المحرك"], coolant: ["Engine temperature", "حرارة المحرك"], oil: ["Oil temperature", "حرارة الزيت"], battery: ["Voltage", "الجهد"], load: ["Engine load", "حمل المحرك"], throttle: ["Throttle", "فتحة الخانق"],
    stft: ["Short fuel trim", "تصحيح الوقود القصير"], ltft: ["Long fuel trim", "تصحيح الوقود الطويل"], maf: ["Air flow (MAF)", "تدفق الهواء (MAF)"], map: ["Intake pressure (MAP)", "ضغط السحب (MAP)"], intake: ["Intake air", "هواء السحب"], fuel: ["Fuel level", "مستوى الوقود"],
    sinceCleared: ["Distance since codes cleared", "المسافة منذ مسح الأعطال"], milDistance: ["Distance with the light on", "المسافة واللمبة مضاءة"],
    misfire: ["Misfire", "تقطيع المحرك"], fuelsys: ["Fuel system", "نظام الوقود"], components: ["Sensors and parts", "الحساسات والأجزاء"], cat: ["Catalytic converter", "دبة التلوث"], heatedcat: ["Heated catalyst", "الدبة المسخنة"], evap: ["Fuel vapour (EVAP)", "أبخرة الوقود (EVAP)"], air2: ["Secondary air", "الهواء الثانوي"], gpf: ["Particulate filter", "فلتر الجسيمات"], o2: ["Oxygen sensors", "حساسات الأكسجين"], o2heater: ["Oxygen sensor heaters", "سخانات حساس الأكسجين"], egr: ["EGR / valve timing", "تدوير العادم / توقيت الصمامات"], nmhc: ["Diesel catalyst", "محفز الديزل"], nox: ["NOx system", "نظام NOx"], boost: ["Turbo pressure", "ضغط التيربو"], exhaust: ["Exhaust sensors", "حساسات العادم"], dpf: ["Diesel particulate filter", "فلتر جسيمات الديزل"],
    main: ["Full service", "الصيانة الدورية"], "sv-oil": ["Oil and filter", "الزيت والفلتر"], rotate: ["Tyre rotation", "تدوير الإطارات"], cabin: ["AC (cabin) filter", "فلتر المكيف"], air: ["Engine air filter", "فلتر هواء المحرك"], brakes: ["Brake pads", "فحمات الفرامل"], tyres: ["New tyres", "تغيير الإطارات"], "sv-battery": ["Battery", "البطارية"], plugs: ["Spark plugs", "البواجي"], gear: ["Gearbox oil", "زيت القير"], "sv-coolant": ["Coolant", "ماء الرديتر"]
  };
  var UNIT = { speed: "km/h", rpm: "rpm", coolant: "°C", oil: "°C", battery: "V", load: "%", throttle: "%", stft: "%", ltft: "%", maf: "g/s", map: "kPa", intake: "°C", fuel: "%", sinceCleared: "km", milDistance: "km" };
  function t(k) { return Object.prototype.hasOwnProperty.call(S, k) ? S[k][lang === "ar" ? 1 : 0] : ""; }
  function arr(x) { return Array.isArray(x) ? x.slice(0, 20) : []; }
  function num(n) { return typeof n === "number" && isFinite(n) ? n.toLocaleString("en-US") : ""; }
  function code(c) { return /^[PCBU][0-9A-F]{4}$/.test(c) ? c : ""; }
  function day(d) { return typeof d === "number" ? new Date(d * 864e5).toLocaleDateString(lang === "ar" ? "ar-u-nu-latn-ca-gregory" : "en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; }
  // Everything from the link goes in as text, never as HTML.
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function ltr(text, cls) { var b = el("b", cls, text); b.dir = "ltr"; return b; }
  function sec(title) { var s = el("section"); s.appendChild(el("h2", "", title)); return s; }
  function row(s, label, value, cls) { var r = el("div", "row"); r.appendChild(typeof label === "string" ? el("span", "", label) : label); r.appendChild(typeof value === "string" ? ltr(value, cls) : value); s.appendChild(r); }
  function codeRow(s, c, note, cls) {
    c = code(c); if (!c) return;
    var d = el("div"), x = el("div", "code", c); x.dir = "ltr"; x.style.textAlign = "start"; d.appendChild(x);
    d.appendChild(el("div", "", window.dtcText ? window.dtcText(c, lang).text : ""));
    row(s, d, el("b", cls || "dim", note));
  }
  function render() {
    var m = document.getElementById("report"); m.textContent = "";
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = t("title") + " · MK Launcher";
    var h = el("header"), a = el("div"), other = el("button", "", t("other")); a.appendChild(el("h1", "", t("title"))); h.appendChild(a); h.appendChild(other); m.appendChild(h);
    other.onclick = function () { lang = lang === "ar" ? "en" : "ar"; render(); };
    if (!data || data.v !== 1) { m.appendChild(el("p", "", t("none"))); return; }
    a.appendChild(el("p", "dim", t("made") + " " + new Date(data.t * 60000).toLocaleString(lang === "ar" ? "ar-u-nu-latn-ca-gregory" : "en-GB", { dateStyle: "medium", timeStyle: "short" })));
    var s = sec(t("codes")); row(s, t("mil"), el("b", data.m ? "bad" : "", t(data.m ? "on" : "off"))); if (data.o) row(s, t("odo"), num(data.o) + " km");
    arr(data.c).forEach(function (c) { codeRow(s, c[0], t(/^[spm]$/.test(c[1]) ? c[1] : "s"), c[1] === "p" ? "warn" : "bad"); });
    if (!arr(data.c).length) s.appendChild(el("p", "dim", t("noCodes"))); m.appendChild(s);
    if (Array.isArray(data.f) && code(data.f[0])) { s = sec(t("freeze") + " (" + code(data.f[0]) + ")"); ["speed", "rpm", "coolant", "load", "throttle"].forEach(function (k, i) { var v = num(data.f[i + 1]); if (v) row(s, t(k), v + " " + UNIT[k]); }); m.appendChild(s); }
    if (arr(data.h).length) { s = sec(t("seen")); arr(data.h).forEach(function (c) { codeRow(s, c[0], day(c[1]) + (c[2] !== c[1] ? " – " + day(c[2]) : "")); }); m.appendChild(s); }
    s = sec(t("live")); var n = 0; Object.keys(UNIT).forEach(function (k) { var v = data.r && num(data.r[k]); if (v) { row(s, t(k), v + " " + UNIT[k]); n++; } });
    var b = arr(data.b); if (b[0]) { row(s, t("batt"), num(b[0]) + " V"); n++; } if (b[1]) { row(s, t("charge"), num(b[1]) + " V"); n++; } if (n) m.appendChild(s);
    if (data.d) { s = sec(t("monT")); s.appendChild(el("p", "", arr(data.n).length ? t("mon") + ": " + arr(data.n).map(t).filter(Boolean).join(lang === "ar" ? "، " : ", ") : t("monOk"))); m.appendChild(s); }
    if (arr(data.s).length) { s = sec(t("service")); arr(data.s).forEach(function (x) { var name = t("sv-" + x[0]) || t(x[0]); if (name) row(s, name, el("b", "", num(x[1]) + " km · " + day(x[2]))); }); m.appendChild(s); }
    var acts = el("div", "acts"), pr = el("button", "", t("print")), sh = el("button", "", t("share")); acts.appendChild(sh); acts.appendChild(pr); m.appendChild(acts);
    pr.onclick = function () { window.print(); };
    sh.onclick = function () { if (navigator.share) navigator.share({ title: t("title"), url: link }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { sh.textContent = t("copied"); }); };
    var f = el("p", "dim", t("foot")); f.style.marginTop = "16px"; m.appendChild(f);
  }
  document.addEventListener("DOMContentLoaded", render); // dtc.js (deferred) is ready by then
})();
