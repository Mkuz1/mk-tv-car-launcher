// TV home extras: MK settings, the art wall, the tasbih counter and the optional prayer-time screen.
// Opened from the top bar (home.js calls TVX.top); while one is open it has the remote's keys.
(function () {
  const C = window.CONFIG;
  const TV = window.TV || window.MOCK_TV;
  const D = window.DASH;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const store = {
    get(k, d) { try { const v = JSON.parse(TV.getPref(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { TV.setPref(k, JSON.stringify(v)); } catch (e) {} },
  };
  const prefs = store.get("tv.prefs", {});
  function setPref(k, v) {
    prefs[k] = v;
    C[k] = v;
    store.set("tv.prefs", prefs);
  }
  if (C.prayerScreen == null) C.prayerScreen = "off";
  if (C.artSeconds == null) C.artSeconds = 60;

  let open = null; // "set" | "art" | "tasbih"
  function show(id) {
    open = id;
    document.body.classList.toggle("tvx-full", id !== "set");
    $(id === "set" ? "tvSet" : id).hidden = false;
    requestAnimationFrame(() => $(id === "set" ? "tvSet" : id).classList.add("on"));
  }
  function hide() {
    if (!open) return;
    const el = $(open === "set" ? "tvSet" : open);
    el.classList.remove("on");
    setTimeout(() => { el.hidden = true; }, 350);
    if (open === "art") stopArt();
    document.body.classList.remove("tvx-full");
    if (open === "set" && window.onTvResume) window.onTvResume(); // clock, Hijri date, message
    open = null;
  }

  /* ---------------- keys ---------------- */
  const NAMED = { ArrowLeft: "left", ArrowUp: "up", ArrowRight: "right", ArrowDown: "down", Enter: "ok", Escape: "back", GoBack: "back" };
  const CODES = { 37: "left", 38: "up", 39: "right", 40: "down", 13: "ok", 23: "ok", 66: "ok", 27: "back", 8: "back", 4: "back" };
  addEventListener("keydown", (e) => {
    if (!open || window.__tvxPrompt) return;
    const k = NAMED[e.key] || CODES[e.keyCode];
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!k || (e.repeat && k === "ok")) return;
    if (k === "back") return hide();
    if (open === "set") setKey(k);
    else if (open === "art") artKey(k);
    else if (open === "tasbih") tasbihKey(k);
  }, true);
  addEventListener("keyup", (e) => { if (open) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  const prevBack = window.onTvBack;
  window.onTvBack = () => { if (open) return hide(); if (prevBack) prevBack(); };
  const prevHome = window.onTvHome;
  window.onTvHome = () => { if (open) hide(); if (prevHome) prevHome(); };

  /* ---------------- MK settings ---------------- */
  let row = 0;
  const hijriFmt = (() => { try { return new Intl.DateTimeFormat("ar-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return null; } })();
  const ROWS = [
    { k: "hour24", en: "Clock", ar: "الساعة", opts: [[false, "12-hour"], [true, "24-hour"]] },
    { k: "hijriOffset", en: "Hijri date", ar: "التاريخ الهجري", opts: [[-1, "−1 day"], [0, "As calculated"], [1, "+1 day"]],
      note: () => (hijriFmt ? hijriFmt.format(D.hijriDate(new Date())) : "") },
    { k: "occasions", en: "Occasions countdown", ar: "العد التنازلي للمناسبات", opts: [[true, "On"], [false, "Off"]],
      note: () => "Ramadan, Eid, Arafah, Hijri new year, National Day" },
    { k: "familyMessage", en: "Family message", ar: "رسالة للعائلة", type: "text", note: () => C.familyMessage || "Press OK to write one" },
    { k: "prayerScreen", en: "Prayer-time screen", ar: "شاشة وقت الصلاة", opts: [["off", "Off"], ["tone", "On, with a soft tone"], ["silent", "On, silent"]],
      note: () => "“It's time for Asr” over the whole screen at each prayer" },
    { k: "overlay", en: "Show over other apps", ar: "الظهور فوق التطبيقات", type: "action", when: () => C.prayerScreen !== "off",
      note: () => (canOverlay() ? "Allowed: the prayer screen also opens over YouTube and other apps" : "Press OK and allow MK TV Launcher, so the prayer screen opens over other apps") },
    { k: "ramadanMode", en: "Ramadan mode", ar: "وضع رمضان", opts: [["auto", "In Ramadan"], ["on", "Always (voluntary fasts)"], ["off", "Off"]],
      note: () => ramadanNote() },
    { k: "imsakMinutes", en: "Imsak", ar: "الإمساك", when: () => value({ k: "ramadanMode" }) !== "off",
      opts: [[0, "At Fajr"], [5, "5 min before Fajr"], [10, "10 min before Fajr"], [15, "15 min before Fajr"], [20, "20 min before Fajr"]],
      note: () => "When suhoor ends; a reminder 15 minutes before it" },
    { k: "screensaverPictures", en: "Screensaver pictures", ar: "صور شاشة التوقف", opts: [["nature", "Nature (as now)"], ["heritage", "Heritage"], ["both", "Nature + heritage"], ["photos", "My photos"]],
      note: () => "My photos: your shared albums; nature is used until there are some" },
    { k: "artSeconds", en: "Art wall", ar: "معرض الصور", opts: [[30, "New picture every 30 s"], [60, "Every minute"], [300, "Every 5 minutes"]] },
    { k: "android", en: "Android settings", ar: "إعدادات أندرويد", type: "action", note: () => "Wi-Fi, display, sound, apps" },
    { k: "app:com.mushaf.myapp", en: "Mushaf app", ar: "تطبيق المصحف", type: "action", app: true,
      note: () => "Our Madinah Mushaf (Hafs, 604 pages) with reciters · free on Google Play" },
    { k: "app:com.koussa.islamicazkar", en: "Islamic Azkar app", ar: "تطبيق أذكار إسلامية", type: "action", app: true,
      note: () => "Our Hisn al-Muslim azkar, prayer times and widgets · free on Google Play" },
    { k: "about", en: "About", ar: "حول", type: "info",
      note: () => `MK Launcher ${appVersion()} by Koussa · all our apps at koussa.net · please download and share them` },
  ];
  const appVersion = () => { try { return JSON.parse(TV.appVersion()).version || ""; } catch (e) { return ""; } };
  const hasApp = (p) => { try { return TV.hasApp(p); } catch (e) { return false; } };
  function ramadanNote() {
    const mode = value({ k: "ramadanMode" });
    if (mode === "off") return "Iftar and suhoor countdowns, and reminders before Maghrib and Imsak";
    const r = D.ramadan(new Date(), todayTimes(), C);
    const now = r ? r.chip.replace(/<[^>]+>/g, " ").split("  ").pop().trim() : "";
    return mode === "auto" && !D.inRamadan(new Date()) ? "Starts by itself on 1 Ramadan: Iftar and suhoor countdowns and reminders" : now || "Countdowns on the home screen and screensaver";
  }
  const todayTimes = () => (typeof window.prayerTimes === "function" ? window.prayerTimes(new Date(), C) : null);
  const canOverlay = () => { try { return TV.canOverlay(); } catch (e) { return false; } };
  const rows = () => ROWS.filter((r) => !r.when || r.when());
  const DEFAULTS = { screensaverPictures: "nature", hour24: false, hijriOffset: 0, occasions: true, prayerScreen: "off", artSeconds: 60, ramadanMode: "auto", imsakMinutes: 10 };
  function value(r) {
    const v = C[r.k] == null ? DEFAULTS[r.k] : C[r.k];
    return r.k === "occasions" ? v !== false : r.k === "hour24" ? !!v : v;
  }
  function renderSet() {
    const list = rows();
    row = Math.min(row, list.length - 1);
    $("tsRows").innerHTML = list.map((r, i) => {
      let val = "";
      if (r.opts) { const o = r.opts.find(([v]) => v === value(r)) || r.opts[0]; val = `<span class="ts-arrows">‹</span>${esc(o[1])}<span class="ts-arrows">›</span>`; }
      else if (r.type === "text") val = C.familyMessage ? "Edit" : "Write";
      else if (r.app) val = hasApp(r.k.slice(4)) ? "Open" : "Get it on Google Play";
      else if (r.type === "info") val = "koussa.net";
      else val = "Open";
      const note = r.note ? r.note() : "";
      return `<div class="ts-row${i === row ? " focused" : ""}"><div class="ts-l"><b>${esc(r.en)}</b><span class="ar">${esc(r.ar)}</span>${note ? `<small>${esc(note)}</small>` : ""}</div><div class="ts-v">${val}</div></div>`;
    }).join("");
    const f = $("tsRows").querySelector(".focused");
    if (f) f.scrollIntoView({ block: "nearest" });
  }
  function setKey(k) {
    const list = rows(), r = list[row];
    if (k === "up") row = Math.max(0, row - 1);
    else if (k === "down") row = Math.min(list.length - 1, row + 1);
    else if (r.opts && (k === "left" || k === "right" || k === "ok")) {
      const i = r.opts.findIndex(([v]) => v === value(r));
      const n = (i + (k === "left" ? -1 : 1) + r.opts.length) % r.opts.length;
      setPref(r.k, r.opts[n][0]);
      if (r.k === "prayerScreen" || r.k === "ramadanMode" || r.k === "imsakMinutes") schedulePrayers();
      if (r.k === "ramadanMode" || r.k === "imsakMinutes") { try { window.onTvResume && window.onTvResume(); } catch (e) {} }
      if (r.k === "hour24") { try { $("clock").textContent = D.hm(new Date()); } catch (e) {} }
    } else if (k === "ok" && r.type === "text") {
      window.__tvxPrompt = true;
      window.onPrompt = (text) => {
        window.__tvxPrompt = false;
        if (text != null) setPref("familyMessage", String(text).trim().slice(0, 120));
        renderSet();
      };
      try { TV.promptText("Family message (shown on the home screen)", C.familyMessage || ""); } catch (e) { window.__tvxPrompt = false; }
    } else if (k === "ok" && r.k === "overlay") { try { TV.overlaySettings(); } catch (e) {} }
    else if (k === "ok" && r.k === "android") { try { TV.openSettings(); } catch (e) {} }
    else if (k === "ok" && r.app) {
      const pkg = r.k.slice(4);
      if (!(hasApp(pkg) && (() => { try { return TV.launch(pkg); } catch (e) { return false; } })())) { try { TV.openStore(pkg); } catch (e) {} }
    } else if (k === "ok" && r.type === "info") { try { TV.openUrl("https://www.koussa.net"); } catch (e) {} }
    renderSet();
  }
  function openSet() { row = 0; renderSet(); show("set"); }

  /* ---------------- prayer-time screen ---------------- */
  // Each of the five prayers today and tomorrow, as alarms; PrayerAlert opens PrayerScreen.
  // Ramadan mode adds two silent reminders a day: 10 minutes before Iftar and 15 before Imsak.
  function schedulePrayers() {
    if (typeof window.prayerTimes !== "function") return;
    const screen = C.prayerScreen !== "off", rm = value({ k: "ramadanMode" });
    const imsakMin = value({ k: "imsakMinutes" });
    const fasting = (d) => rm === "on" || (rm === "auto" && D.inRamadan(d));
    const now = new Date(), list = [];
    for (let i = 0; i < 2; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
      const t = window.prayerTimes(day, C);
      if (screen) for (const [k, en, ar] of D.PRAYERS) {
        if (k === "sunrise" || !t[k] || t[k] <= now) continue;
        list.push({ at: +t[k], minutes: 0, screen: true, tone: C.prayerScreen === "tone",
          title: `It's time for ${en}`, text: `حان الآن وقت صلاة ${ar}`,
          ar: `صلاة ${ar}`, en: `It's time for ${en} prayer`, sub: `${D.hm(t[k])} ${D.ampm(t[k])}${C.city ? "  ·  " + C.city : ""}` });
      }
      if (rm !== "off" && fasting(day) && t.maghrib && t.fajr) {
        const iftar = +t.maghrib - 10 * 60000, imsak = +t.fajr - imsakMin * 60000, preImsak = imsak - 15 * 60000;
        if (iftar > +now) list.push({ at: iftar, minutes: 10, title: `Iftar in 10 minutes · ${D.hm(t.maghrib)} ${D.ampm(t.maghrib)}`, text: "باقٍ عشر دقائق على الإفطار" });
        if (preImsak > +now) list.push({ at: preImsak, minutes: 15, title: `Suhoor ends in 15 minutes · Imsak ${D.hm(new Date(imsak))} ${D.ampm(new Date(imsak))}`, text: "باقٍ ربع ساعة على الإمساك" });
      }
    }
    try { TV.schedulePrayerAlerts(JSON.stringify(list)); } catch (e) {}
  }
  setTimeout(schedulePrayers, 3000);
  setInterval(schedulePrayers, 6 * 3600000);

  /* ---------------- art wall ---------------- */
  // Full-screen pictures, slowly drifting; ◀ ▶ to browse, OK for the categories.
  // Nature (the screensaver's own backgrounds) first, as before; then the drawn heritage pictures.
  const CATS = [
    { id: "nature", en: "Nature", ar: "طبيعة", list: () => C.scenes.map((u) => ({ src: () => u })) },
    { id: "heritage", en: "Heritage", ar: "تراث", list: () => window.HERITAGE_ART.list },
    { id: "photos", en: "My photos", ar: "صوري", list: () => {
      let pushed = [], album = { photos: [] };
      try { pushed = JSON.parse(TV.photos()) || []; } catch (e) {}
      try { album = JSON.parse(TV.albumPhotos()) || album; } catch (e) {}
      return album.photos.map((u) => u + "=w2560-h1440").concat(pushed).map((u) => ({ src: () => u }));
    } },
  ];
  let cat = store.get("art.cat2", 0), pics = [], idx = 0, front = "artA", artTimer = null, catPick = -1;
  function loadCat() {
    pics = CATS[cat].list();
    if (!pics.length) { cat = 0; pics = CATS[0].list(); }
    idx = 0;
  }
  function showPic() {
    const p = pics[idx];
    if (!p) return;
    const back = front === "artA" ? "artB" : "artA", el = $(back);
    el.onload = () => {
      el.style.transformOrigin = `${20 + Math.random() * 60}% ${20 + Math.random() * 60}%`;
      el.style.setProperty("--drift", (C.artSeconds + 4) + "s");
      el.classList.remove("drift"); void el.offsetWidth; el.classList.add("drift");
      el.classList.add("front"); $(front).classList.remove("front");
      front = back;
    };
    el.src = p.src();
    const c = CATS[cat];
    $("artCap").innerHTML = `<b>${esc(p.en || c.en)}</b>${p.ar || c.ar ? `<span class="ar">${esc(p.ar || c.ar)}</span>` : ""}<span>${idx + 1} / ${pics.length}</span>`;
    $("artCap").classList.add("on");
    clearTimeout(showPic.capT);
    showPic.capT = setTimeout(() => $("artCap").classList.remove("on"), 5000);
    clearTimeout(artTimer);
    artTimer = setTimeout(() => { idx = (idx + 1) % pics.length; showPic(); }, C.artSeconds * 1000);
  }
  function stopArt() { clearTimeout(artTimer); catPick = -1; $("artCats").hidden = true; }
  function renderCats() {
    $("artCats").innerHTML = `<div class="ac-t">Choose pictures</div>` + CATS.map((c, i) => `<div class="ac-i${i === catPick ? " focused" : ""}${i === cat ? " cur" : ""}"><b>${esc(c.en)}</b><span class="ar">${esc(c.ar)}</span></div>`).join("");
  }
  function artKey(k) {
    if (catPick >= 0) {
      if (k === "left" || k === "up") catPick = (catPick + CATS.length - 1) % CATS.length;
      else if (k === "right" || k === "down") catPick = (catPick + 1) % CATS.length;
      else if (k === "ok") { cat = catPick; store.set("art.cat2", cat); catPick = -1; $("artCats").hidden = true; loadCat(); return showPic(); }
      return renderCats();
    }
    if (k === "right") { idx = (idx + 1) % pics.length; showPic(); }
    else if (k === "left") { idx = (idx + pics.length - 1) % pics.length; showPic(); }
    else if (k === "ok" || k === "up" || k === "down") { catPick = cat; renderCats(); $("artCats").hidden = false; }
  }
  function openArt() { loadCat(); show("art"); showPic(); }

  /* ---------------- tasbih ---------------- */
  // OK counts one; after the 33 / 33 / 34 of the tasbih after prayer it moves on by itself.
  const DHIKR = [
    ["سُبْحَانَ اللهِ", "SubhanAllah", 33, true], ["الْحَمْدُ لِلَّهِ", "Alhamdulillah", 33, true], ["اللهُ أَكْبَرُ", "Allahu Akbar", 34],
    ["لَا إِلَهَ إِلَّا اللهُ", "La ilaha illallah", 100], ["أَسْتَغْفِرُ اللهَ", "Astaghfirullah", 100],
    ["اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ", "Salawat on the Prophet ﷺ", 100],
    ["سُبْحَانَ اللهِ وَبِحَمْدِهِ", "SubhanAllahi wa bihamdih", 100],
    ["لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ", "La hawla wa la quwwata illa billah", 100],
  ];
  let tz = store.get("tasbih", { i: 0, counts: [] }), downAt = 0;
  const RING = 2 * Math.PI * 88;
  function renderTasbih(pulse) {
    const [ar, en, target] = DHIKR[tz.i], n = tz.counts[tz.i] || 0;
    $("tbText").textContent = ar;
    $("tbEn").textContent = en;
    $("tbNum").textContent = n;
    $("tbOf").textContent = n >= target ? `× ${Math.floor(n / target)}  ·  ${target}` : `of ${target}`;
    const done = n > 0 && n % target === 0;
    $("tbProg").style.strokeDasharray = RING;
    $("tbProg").style.strokeDashoffset = RING * (1 - (done ? 1 : (n % target) / target));
    $("tasbih").classList.toggle("done", done);
    $("tbDots").innerHTML = DHIKR.map((d, i) => `<i class="${i === tz.i ? "on" : ""}"></i>`).join("");
    if (pulse) { const el = $("tbNum"); el.classList.remove("pulse"); void el.offsetWidth; el.classList.add("pulse"); }
  }
  let audio = null;
  function ding() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; o.type = "sine";
      g.gain.setValueAtTime(0.0001, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 1.2);
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + 1.3);
    } catch (e) {}
  }
  function tasbihKey(k) {
    if (k === "ok") {
      tz.counts[tz.i] = (tz.counts[tz.i] || 0) + 1;
      const [, , target, next] = DHIKR[tz.i];
      if (tz.counts[tz.i] % target === 0) {
        ding();
        if (next && tz.counts[tz.i] === target) setTimeout(() => { if (open === "tasbih") { tz.i++; tz.counts[tz.i] = 0; store.set("tasbih", tz); renderTasbih(); } }, 1200);
      }
    } else if (k === "right") tz.i = (tz.i + 1) % DHIKR.length;
    else if (k === "left") tz.i = (tz.i + DHIKR.length - 1) % DHIKR.length;
    else if (k === "down") {
      if (Date.now() - downAt < 2000) { tz.counts[tz.i] = 0; downAt = 0; } else downAt = Date.now();
    }
    store.set("tasbih", tz);
    renderTasbih(k === "ok");
  }
  function openTasbih() { renderTasbih(); show("tasbih"); }

  window.TVX = {
    top(id) {
      if (id === "tbArt") { openArt(); return true; }
      if (id === "tbTasbih") { openTasbih(); return true; }
      if (id === "tbSettings") { openSet(); return true; }
      return false;
    },
    openArt, openTasbih, openSet,
  };
})();
