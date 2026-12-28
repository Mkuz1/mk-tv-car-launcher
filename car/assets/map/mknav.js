// The car's own map: routes and turns, without anything on screen. A route is
// {pts: [[lon, lat]..], cum: [metres..], secs: [seconds..], steps: [{i, at, t, exit, name}..], dist, dur, offline}.
(function (root) {
  const R = Math.PI / 180;
  const dist = (a, b) => Math.hypot((b[0] - a[0]) * 111320 * Math.cos(a[1] * R), (b[1] - a[1]) * 110540);
  const cumOf = (pts) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + dist(pts[i - 1], pts[i])); return c; };

  // OSRM's turns: which of them are worth showing, and as what.
  function osrmTurn(m) {
    const side = /left/.test(m.modifier || "") ? "left" : /right/.test(m.modifier || "") ? "right" : "";
    const way = m.modifier === "uturn" ? "uturn" : /^slight/.test(m.modifier || "") ? "slight-" + side : /^sharp/.test(m.modifier || "") ? "sharp-" + side : side;
    switch (m.type) {
      case "arrive": return "arrive";
      case "roundabout": case "rotary": case "roundabout turn": return "round";
      case "off ramp": return side ? "exit-" + side : "straight";
      case "fork": case "on ramp": case "merge": return side ? "keep-" + side : "";
      case "turn": case "end of road": return way || "straight";
      case "continue": return way;
      default: return ""; // depart, new name, notification, leaving a roundabout
    }
  }
  const OFF = { 2: "left", 3: "slight-left", 4: "sharp-left", 5: "right", 6: "slight-right", 7: "sharp-right", 8: "keep-left", 9: "keep-right", 10: "uturn", 11: "uturn", 13: "round", 14: "round", 15: "uturn", 17: "exit-left", 18: "exit-right" };

  function parse(raw) {
    if (!raw || raw.error) return null;
    const pts = [], secs = [], steps = [];
    if (raw.osrm) {
      const leg = raw.osrm.routes[0].legs[0];
      let t = 0;
      for (const s of leg.steps) {
        const g = s.geometry.coordinates, i = Math.max(0, pts.length - 1), turn = osrmTurn(s.maneuver);
        if (turn) steps.push({ i, t: turn, exit: s.maneuver.exit || 0, name: s.name || s.ref || "" });
        const c = cumOf(g), all = c[c.length - 1] || 1;
        g.forEach((p, k) => { if (k || !pts.length) { pts.push(p); secs.push(t + s.duration * c[k] / all); } });
        t += s.duration;
      }
    } else if (raw.off) {
      raw.off.pts.forEach((p, i) => { pts.push(p); secs.push(raw.off.times[i] || 0); });
      for (const [i, c, exit] of raw.off.turns) if (OFF[c]) steps.push({ i, t: OFF[c], exit, name: "" });
      steps.push({ i: pts.length - 1, t: "arrive", exit: 0, name: "" });
    }
    if (pts.length < 2) return null;
    const cum = cumOf(pts);
    for (const s of steps) s.at = cum[s.i];
    return { pts, cum, secs, steps, dist: cum[cum.length - 1], dur: secs[secs.length - 1], offline: !!raw.off, last: 0 };
  }

  // Where the car is on the route: metres along it, metres beside it, the point on it, the next turn.
  function follow(r, lat, lon, bearing) {
    const kx = 111320 * Math.cos(lat * R), ky = 110540;
    const look = (from, to) => {
      let best = null;
      for (let i = Math.max(0, from); i < Math.min(r.pts.length - 1, to); i++) {
        const a = r.pts[i], b = r.pts[i + 1], ax = (a[0] - lon) * kx, ay = (a[1] - lat) * ky, dx = (b[0] - a[0]) * kx, dy = (b[1] - a[1]) * ky, l = dx * dx + dy * dy;
        const u = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0, d = Math.hypot(ax + u * dx, ay + u * dy);
        const dir = (Math.atan2(dx, dy) / R + 360) % 360;
        // Two directions of one road lie side by side: the one going our way.
        const against = bearing >= 0 && l > 1 && Math.abs(((dir - bearing) % 360 + 540) % 360 - 180) > 100;
        const score = d + (against ? 60 : 0);
        if (!best || score < best.score) best = { score, d: against ? d + 60 : d, i, u, dir };
      }
      return best;
    };
    // A little back and well ahead of the last place first; the whole route only when that fails.
    let ahead = r.last; while (ahead < r.pts.length - 1 && r.cum[ahead] < r.cum[r.last] + 1500) ahead++;
    let b = look(r.last - 3, ahead + 1);
    if (!b || b.d > 40) { const w = look(0, r.pts.length); if (w && (!b || w.d < b.d - 15)) b = w; }
    r.last = b.i;
    const seg = r.cum[b.i + 1] - r.cum[b.i], along = r.cum[b.i] + b.u * seg, at = r.secs[b.i] + b.u * (r.secs[b.i + 1] - r.secs[b.i]);
    const k = r.steps.findIndex((s) => s.at > along + 8), n = k < 0 ? r.steps.length - 1 : k, p = r.pts[b.i], q = r.pts[b.i + 1];
    return { off: b.d, along, dir: b.dir, i: b.i, at: [p[0] + (q[0] - p[0]) * b.u, p[1] + (q[1] - p[1]) * b.u], step: r.steps[n], then: r.steps[n + 1], toTurn: Math.max(0, r.steps[n].at - along), left: r.dist - along, secs: r.dur - at };
  }

  const TEXT = {
    en: { left: "Turn left", right: "Turn right", "slight-left": "Slight left", "slight-right": "Slight right", "sharp-left": "Sharp left", "sharp-right": "Sharp right", "keep-left": "Keep left", "keep-right": "Keep right",
      "exit-left": "Take the exit on the left", "exit-right": "Take the exit on the right", uturn: "Make a U-turn", straight: "Go straight", arrive: "Arrive at your destination" },
    ar: { left: "انعطف يسارًا", right: "انعطف يمينًا", "slight-left": "انحرف قليلًا إلى اليسار", "slight-right": "انحرف قليلًا إلى اليمين", "sharp-left": "انعطف بشدة يسارًا", "sharp-right": "انعطف بشدة يمينًا", "keep-left": "الزم اليسار", "keep-right": "الزم اليمين",
      "exit-left": "اسلك المخرج على اليسار", "exit-right": "اسلك المخرج على اليمين", uturn: "استدر للخلف", straight: "تابع إلى الأمام", arrive: "الوصول إلى وجهتك" },
  };
  const AR_NTH = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن"];
  function text(s, lang, name) {
    const ar = lang === "ar";
    if (s.t === "round") {
      const n = s.exit, nth = n > 0 ? (ar ? AR_NTH[n] || n : n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th")) : "";
      const t = ar ? (nth ? `عند الدوّار اسلك المخرج ${nth}` : "ادخل الدوّار") : nth ? `At the roundabout take the ${nth} exit` : "Enter the roundabout";
      return name ? `${t} · ${name}` : t;
    }
    const t = TEXT[ar ? "ar" : "en"][s.t] || "";
    return name && s.t !== "arrive" ? `${t} · ${name}` : t;
  }
  // The arrow for a turn, as an SVG path in a 48 box.
  function icon(t) {
    const line = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const mirror = (d) => `<g transform="matrix(-1 0 0 1 48 0)">${d}</g>`;
    const right = { right: '<path d="M15 42V24a7 7 0 0 1 7-7h16M30 8l9 9-9 9"/>', "slight-right": '<path d="M18 43V29l16-16M22 12h13v13"/>', "sharp-right": '<path d="M14 43V12l20 20M35 19v14H21"/>',
      "keep-right": '<path d="M24 43V31c0-6 9-8 9-17M24 9l9-4 7 7"/><path d="M24 31c0-5-8-8-9-15" opacity=".4"/>', "exit-right": '<path d="M17 43V6" opacity=".4"/><path d="M17 36c0-10 19-8 19-22M27 20l9-9 8 9"/>' };
    if (right[t]) return line(right[t]);
    const m = t.replace("left", "right");
    if (right[m]) return line(mirror(right[m]));
    if (t === "uturn") return line('<path d="M34 43V18a10 10 0 0 0-20 0v14M5 24l9 9 9-9"/>');
    if (t === "round") return line('<circle cx="24" cy="21" r="9"/><path d="M24 43V30M31 15l8-8M29 6h11v11"/>');
    if (t === "arrive") return '<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 4a15 15 0 0 0-15 15c0 11 15 25 15 25s15-14 15-25A15 15 0 0 0 24 4zm0 21a6 6 0 1 1 0-12 6 6 0 0 1 0 12z"/></svg>';
    return line('<path d="M24 43V8M12 19L24 7l12 12"/>');
  }
  root.MkNav = { parse, follow, text, icon, dist };
})(typeof window !== "undefined" ? window : globalThis);
