/* A trip's way as one picture: a canvas with map pictures (OpenStreetMap) under the line, and the start and
   end marked. The car (car.js) and the phone page (site/trips.js) give it their own way to load a map picture. */
(function (root) {
  "use strict";
  // Google's encoded polyline, 5 decimals → [[lat, lon]].
  function decode(s) {
    const out = [];
    let i = 0, la = 0, lo = 0;
    const next = () => { let r = 0, sh = 1, b; do { b = s.charCodeAt(i++) - 63; r += (b & 31) * sh; sh *= 32; } while (b >= 32 && i < s.length); return r % 2 ? -(r + 1) / 2 : r / 2; };
    while (i < s.length) { la += next(); lo += next(); out.push([la / 1e5, lo / 1e5]); }
    return out.filter((p) => isFinite(p[0]) && isFinite(p[1]));
  }
  // Web Mercator, in pixels at zoom z.
  const X = (lon, z) => (lon + 180) / 360 * 256 * Math.pow(2, z);
  const Y = (lat, z) => { const r = Math.max(-85, Math.min(85, lat)) * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 256 * Math.pow(2, z); };

  /** ways: [[[lat, lon]]]. o: {w, h (css px), scale, dark, tile(z, x, y) → Promise of an image or null}. Resolves with the number of map pictures drawn. */
  function draw(canvas, ways, o) {
    const w = o.w, h = o.h, sc = o.scale || 1, g = canvas.getContext("2d"), all = [].concat(...ways);
    canvas.width = Math.round(w * sc); canvas.height = Math.round(h * sc);
    g.setTransform(sc, 0, 0, sc, 0, 0);
    g.fillStyle = o.dark ? "#1b2027" : "#e9ecef"; g.fillRect(0, 0, w, h);
    if (!all.length) return Promise.resolve(0);
    const min = (f) => all.reduce((a, p) => Math.min(a, f(p)), Infinity), max = (f) => all.reduce((a, p) => Math.max(a, f(p)), -Infinity);
    const x0 = min((p) => X(p[1], 0)), x1 = max((p) => X(p[1], 0)), y0 = min((p) => Y(p[0], 0)), y1 = max((p) => Y(p[0], 0)), pad = Math.min(w, h) * 0.13;
    const z = Math.max(1, Math.min(16, Math.floor(Math.log2(Math.min((w - 2 * pad) / Math.max(x1 - x0, 1e-9), (h - 2 * pad) / Math.max(y1 - y0, 1e-9))))));
    const k = Math.pow(2, z), ox = (x0 + x1) / 2 * k - w / 2, oy = (y0 + y1) / 2 * k - h / 2;
    const line = () => {
      g.lineJoin = g.lineCap = "round";
      for (const [c, lw] of [["rgba(255,255,255,0.95)", 9], ["#0a66d6", 5.5]]) {
        g.strokeStyle = c; g.lineWidth = lw;
        for (const way of ways) { g.beginPath(); way.forEach((p, i) => g[i ? "lineTo" : "moveTo"](X(p[1], z) - ox, Y(p[0], z) - oy)); g.stroke(); }
      }
      const dot = (p, c) => { g.beginPath(); g.arc(X(p[1], z) - ox, Y(p[0], z) - oy, 8, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke(); };
      dot(all[0], "#1f9d55"); dot(all[all.length - 1], "#d93025");
      if (drawn) { g.font = "13px sans-serif"; const t = "© OpenStreetMap contributors", tw = g.measureText(t).width; g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(w - tw - 34, h - 32, tw + 12, 20); g.fillStyle = "#333"; g.textAlign = "left"; g.direction = "ltr"; g.fillText(t, w - tw - 28, h - 17); }
    };
    let drawn = 0;
    const jobs = [], n = Math.pow(2, z);
    for (let tx = Math.floor(ox / 256); tx * 256 < ox + w; tx++) for (let ty = Math.floor(oy / 256); ty * 256 < oy + h; ty++) {
      if (ty < 0 || ty >= n || !o.tile) continue;
      jobs.push(Promise.resolve(o.tile(z, ((tx % n) + n) % n, ty)).then((img) => { if (img) { g.drawImage(img, tx * 256 - ox, ty * 256 - oy, 256.5, 256.5); drawn++; } }, () => {}));
    }
    line(); // at once, without waiting for the map
    return Promise.all(jobs).then(() => { line(); return drawn; });
  }
  root.RouteMap = { decode, draw };
})(window);
