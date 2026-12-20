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
    { k: "artSeconds", en: "Art wall", ar: "معرض الصور", opts: [[30, "New picture every 30 s"], [60, "Every minute"], [300, "Every 5 minutes"]] },
    { k: "android", en: "Android settings", ar: "إعدادات أندرويد", type: "action", note: () => "Wi-Fi, display, sound, apps" },
  ];
  const canOverlay = () => { try { return TV.canOverlay(); } catch (e) { return false; } };
  const rows = () => ROWS.filter((r) => !r.when || r.when());
  const DEFAULTS = { hour24: false, hijriOffset: 0, occasions: true, prayerScreen: "off", artSeconds: 60 };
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
      else val = "Open";
      const note = r.note ? r.note() : "";
      return `<div class="ts-row${i === row ? " focused" : ""}"><div class="ts-l"><b>${esc(r.en)}</b><span class="ar">${esc(r.ar)}</span>${note ? `<small>${esc(note)}</small>` : ""}</div><div class="ts-v">${val}</div></div>`;
    }).join("");
  }
  function setKey(k) {
    const list = rows(), r = list[row];
    if (k === "up") row = Math.max(0, row - 1);
    else if (k === "down") row = Math.min(list.length - 1, row + 1);
    else if (r.opts && (k === "left" || k === "right" || k === "ok")) {
      const i = r.opts.findIndex(([v]) => v === value(r));
      const n = (i + (k === "left" ? -1 : 1) + r.opts.length) % r.opts.length;
      setPref(r.k, r.opts[n][0]);
      if (r.k === "prayerScreen") schedulePrayers();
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
    renderSet();
  }
  function openSet() { row = 0; renderSet(); show("set"); }

  /* ---------------- prayer-time screen ---------------- */
  // Each of the five prayers today and tomorrow, as alarms; PrayerAlert opens PrayerScreen.
  function schedulePrayers() {
    if (C.prayerScreen === "off" || typeof window.prayerTimes !== "function") { try { TV.schedulePrayerAlerts("[]"); } catch (e) {} return; }
    const now = new Date(), list = [];
    for (let i = 0; i < 2; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
      const t = window.prayerTimes(day, C);
      for (const [k, en, ar] of D.PRAYERS) {
        if (k === "sunrise" || !t[k] || t[k] <= now) continue;
        list.push({ at: +t[k], minutes: 0, screen: true, tone: C.prayerScreen === "tone",
          title: `It's time for ${en}`, text: `حان الآن وقت صلاة ${ar}`,
          ar: `صلاة ${ar}`, en: `It's time for ${en} prayer`, sub: `${D.hm(t[k])} ${D.ampm(t[k])}${C.city ? "  ·  " + C.city : ""}` });
      }
    }
    try { TV.schedulePrayerAlerts(JSON.stringify(list)); } catch (e) {}
  }
  setTimeout(schedulePrayers, 3000);
  setInterval(schedulePrayers, 6 * 3600000);

  /* ---------------- art wall ---------------- */
  // Full-screen pictures, slowly drifting; ◀ ▶ to browse, OK for the categories.
  const W = 1920, H = 1080;
  function canvas(draw) {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    draw(g);
    return c.toDataURL("image/jpeg", 0.9);
  }
  const grad = (g, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; };
  function stars(g, n, maxY, seed = 7) {
    let s = seed;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < n; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.fillStyle = "#fff"; g.beginPath(); g.arc(r() * W, r() * maxY, r() * 1.8 + 0.4, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  function crescent(g, x, y, r) {
    g.save();
    g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    g.fillStyle = "#F4E3B5";
    g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x + r * 0.42, y - r * 0.18, r * 0.9, 0, 7); g.fill("evenodd");
    g.restore();
  }
  function minaret(g, x, base, h, w) {
    g.fillRect(x - w / 2, base - h, w, h);
    g.fillRect(x - w * 0.85, base - h * 0.62, w * 1.7, h * 0.04);
    g.fillRect(x - w * 0.75, base - h * 0.85, w * 1.5, h * 0.035);
    g.beginPath(); g.moveTo(x - w * 0.55, base - h); g.lineTo(x, base - h - w * 1.6); g.lineTo(x + w * 0.55, base - h); g.fill();
    g.fillRect(x - 1.5, base - h - w * 2.3, 3, w * 0.8);
  }
  function dome(g, cx, base, r) { g.beginPath(); g.ellipse(cx, base, r, r * 1.15, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 2, base - r * 1.15 - 40, 4, 40); }
  const HERITAGE = [
    ["Minarets at dusk", "مآذن عند الغروب", (g) => {
      g.fillStyle = grad(g, [[0, "#1B2A4A"], [0.55, "#B85C38"], [0.8, "#F2A65A"], [1, "#2A1A12"]]); g.fillRect(0, 0, W, H);
      stars(g, 120, 380); crescent(g, 1480, 220, 54);
      g.fillStyle = "#140D0A";
      dome(g, 960, 860, 230); dome(g, 700, 900, 110); dome(g, 1220, 900, 110);
      minaret(g, 520, 900, 520, 46); minaret(g, 1400, 900, 520, 46); minaret(g, 300, 940, 360, 34); minaret(g, 1640, 940, 360, 34);
      g.fillRect(0, 860, W, H - 860);
    }],
    ["Desert night", "ليل الصحراء", (g) => {
      g.fillStyle = grad(g, [[0, "#050914"], [0.6, "#16264A"], [1, "#3A3050"]]); g.fillRect(0, 0, W, H);
      stars(g, 420, 700, 3); crescent(g, 1500, 200, 70);
      const dune = (y, a, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x / 260 + a) * 50 + Math.sin(x / 90 + a * 2) * 12); g.lineTo(W, H); g.fill(); };
      dune(720, 0.5, "#5A3A2A"); dune(800, 2.2, "#7A4C32"); dune(900, 4.1, "#9A6040");
    }],
    ["Sadu weave", "نسيج السدو", (g) => {
      const red = "#9E1B1F", blk = "#1A1310", crm = "#EFE2C4", org = "#D9822B";
      g.fillStyle = red; g.fillRect(0, 0, W, H);
      const band = (y, h, bg, fg, kind) => {
        g.fillStyle = bg; g.fillRect(0, y, W, h);
        g.fillStyle = fg;
        const s = h;
        for (let x = 0; x < W + s; x += s) {
          g.beginPath();
          if (kind === "tri") { g.moveTo(x, y + h); g.lineTo(x + s / 2, y); g.lineTo(x + s, y + h); }
          else if (kind === "dia") { g.moveTo(x + s / 2, y + h * 0.1); g.lineTo(x + s * 0.9, y + h / 2); g.lineTo(x + s / 2, y + h * 0.9); g.lineTo(x + s * 0.1, y + h / 2); }
          else { g.rect(x + s * 0.3, y + h * 0.3, s * 0.4, h * 0.4); }
          g.fill();
        }
      };
      const plan = [[0, 70, blk, crm, "tri"], [70, 30, crm, red, "sq"], [100, 160, red, blk, "dia"], [260, 30, crm, blk, "sq"], [290, 80, blk, org, "tri"],
        [370, 340, crm, red, "dia"], [710, 80, blk, org, "tri"], [790, 30, crm, blk, "sq"], [820, 160, red, blk, "dia"], [980, 30, crm, red, "sq"], [1010, 70, blk, crm, "tri"]];
      plan.forEach((p) => band(...p));
      g.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    }],
    ["Najdi house", "البيت النجدي", (g) => {
      g.fillStyle = grad(g, [[0, "#7FB2D6"], [1, "#E8D2B0"]]); g.fillRect(0, 0, W, H);
      g.fillStyle = "#B9835A"; g.fillRect(260, 300, 1400, 780);
      g.fillStyle = "#A87250";
      for (let x = 260; x < 1660; x += 70) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x + 35, 240); g.lineTo(x + 70, 300); g.fill(); }
      g.fillStyle = "#3B2416";
      const tri = (x, y) => { g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x + 15, y); g.lineTo(x + 30, y + 30); g.fill(); };
      for (let x = 320; x < 1620; x += 60) tri(x, 360);
      for (let x = 340; x < 1600; x += 180) { g.fillRect(x, 470, 70, 110); g.fillRect(x, 700, 70, 110); }
      g.fillStyle = "#5A3520"; g.fillRect(880, 760, 160, 320);
      g.fillStyle = "#C9A15A"; for (let y = 780; y < 1060; y += 40) for (let x = 895; x < 1030; x += 40) g.fillRect(x, y, 18, 18);
      g.fillStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 4000; i++) g.fillRect(260 + Math.random() * 1400, 300 + Math.random() * 780, 2, 2);
    }],
    ["Palms at sunset", "نخيل عند الغروب", (g) => {
      g.fillStyle = grad(g, [[0, "#3A1E4A"], [0.45, "#D9534F"], [0.7, "#F6B35A"], [1, "#2A140C"]]); g.fillRect(0, 0, W, H);
      g.fillStyle = "#FBD88A"; g.beginPath(); g.arc(960, 700, 150, 0, 7); g.fill();
      g.fillStyle = "#170B07"; g.fillRect(0, 820, W, H);
      const palm = (x, h, lean) => {
        g.strokeStyle = "#170B07"; g.lineWidth = 22; g.lineCap = "round";
        g.beginPath(); g.moveTo(x, 830); g.quadraticCurveTo(x + lean, 830 - h / 2, x + lean * 1.4, 830 - h); g.stroke();
        const tx = x + lean * 1.4, ty = 830 - h;
        for (let a = 0; a < 11; a++) {
          const ang = -Math.PI * 0.97 + (a / 10) * Math.PI * 0.94, len = 170 + (a % 3) * 25, dx = Math.cos(ang), up = -Math.sin(ang);
          g.lineWidth = 9; g.beginPath(); g.moveTo(tx, ty);
          g.quadraticCurveTo(tx + dx * len * 0.55, ty - up * 70 - 30, tx + dx * len, ty + (1 - up) * 110 + 20); g.stroke();
        }
      };
      palm(380, 520, 40); palm(560, 400, -30); palm(1450, 560, -50); palm(1640, 420, 30);
    }],
    ["Eight-point star", "النجمة الثمانية", (g) => {
      g.fillStyle = "#0E3B37"; g.fillRect(0, 0, W, H);
      const s = 180;
      g.strokeStyle = "#E2BC74"; g.lineWidth = 3;
      for (let y = -s; y < H + s; y += s) for (let x = -s; x < W + s; x += s) {
        const cx = x + s / 2, cy = y + s / 2, r = s * 0.42;
        g.beginPath();
        for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, rr = i % 2 ? r * 0.62 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        g.closePath(); g.stroke();
        g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.strokeRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6); g.restore();
        g.beginPath(); g.moveTo(x, y + s / 2); g.lineTo(x + s * 0.08, y + s / 2); g.moveTo(x + s / 2, y); g.lineTo(x + s / 2, y + s * 0.08); g.stroke();
      }
      g.fillStyle = grad(g, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.45)"]], 0, 0, 0, H); g.fillRect(0, 0, W, H);
    }],
  ];
  const heritageCache = {};
  const CATS = [
    { id: "heritage", en: "Heritage", ar: "تراث", list: () => HERITAGE.map(([en, ar], i) => ({ src: () => heritageCache[i] || (heritageCache[i] = canvas(HERITAGE[i][2])), en, ar })) },
    { id: "nature", en: "Nature", ar: "طبيعة", list: () => C.scenes.map((u) => ({ src: () => u })) },
    { id: "photos", en: "My photos", ar: "صوري", list: () => {
      let pushed = [], album = { photos: [] };
      try { pushed = JSON.parse(TV.photos()) || []; } catch (e) {}
      try { album = JSON.parse(TV.albumPhotos()) || album; } catch (e) {}
      return album.photos.map((u) => u + "=w2560-h1440").concat(pushed).map((u) => ({ src: () => u }));
    } },
  ];
  let cat = store.get("art.cat", 0), pics = [], idx = 0, front = "artA", artTimer = null, catPick = -1;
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
      else if (k === "ok") { cat = catPick; store.set("art.cat", cat); catPick = -1; $("artCats").hidden = true; loadCat(); return showPic(); }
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
