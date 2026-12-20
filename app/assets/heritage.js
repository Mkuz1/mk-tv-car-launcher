// Pictures drawn on the TV itself (no downloads): minarets at dusk, desert night, Sadu weave,
// Najdi house, palms at sunset, eight-point star. Used by the art wall and the screensaver.
window.HERITAGE_ART = (function () {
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
  const cache = {};
  return {
    list: HERITAGE.map(([en, ar], i) => ({ en, ar, src: () => cache[i] || (cache[i] = canvas(HERITAGE[i][2])) })),
  };
})();
