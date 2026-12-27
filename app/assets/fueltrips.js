/* Trips and what they cost, worked out the same way in the car (car.js) and on the phone (site/trips.js).
   d = { fuel: fill-ups [{at, cost, litres, km}], prices: {"2026-12": {t: "95", p: {"95": 2.58}}}, car: trips counted
   by the car's OBD adapter, gps: trips counted by GPS, now: the GPS trip in progress or null }.
   A month's cost only ever uses that month's own price. */
(function (root) {
  "use strict";
  const DAY = 864e5;
  const monthKey = (t) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  const step = (key, n) => { const [y, m] = key.split("-").map(Number); return monthKey(new Date(y, m - 1 + n, 1)); };

  /** The litre price of a month: the one set for it, else the average of that month's own fill-ups with litres. */
  function rate(d, key) {
    const s = (d.prices || {})[key], p = s && s.p && +s.p[s.t];
    if (p > 0) return { price: p, type: s.t, set: true };
    const f = (d.fuel || []).filter((x) => x.litres > 0 && x.cost > 0 && monthKey(x.at) === key), l = f.reduce((a, x) => a + x.litres, 0);
    return l ? { price: f.reduce((a, x) => a + x.cost, 0) / l, type: s ? s.t : "", set: false } : null;
  }
  /** Litres of a fill-up: typed in, else the amount paid at the price set for its month. */
  function litres(d, f) {
    if (f.litres > 0) return f.litres;
    const r = rate(d, monthKey(f.at));
    return r && r.set && f.cost > 0 ? f.cost / r.price : 0;
  }
  /** L/100 km: tank to tank (what went in after the first fill-up, over the km between), else what the adapter measured. */
  function usage(d) {
    const l = (d.fuel || []).filter((f) => f.km > 0).sort((a, b) => a.km - b.km);
    if (l.length > 1) {
      const km = l[l.length - 1].km - l[0].km, put = l.slice(1).map((f) => litres(d, f));
      if (km >= 50 && put.every((x) => x > 0)) return { use: put.reduce((a, x) => a + x, 0) / km * 100, from: "tank" };
    }
    const t = (d.car || []).filter((x) => x.fuel > 0 && x.km > 1), km = t.reduce((a, x) => a + x.km, 0);
    return km >= 20 ? { use: t.reduce((a, x) => a + x.fuel, 0) / km * 100, from: "car" } : null;
  }
  /** One list, newest first. A GPS trip the car's adapter also counted is left out; its route goes with the car's trip.
      routes: the starts of the GPS trips whose recorded way belongs to it. */
  function merge(d) {
    const car = (d.car || []).filter((t) => t && t.start > 0 && t.km > 0).map((t) => ({ ...t, routes: [] })), days = {};
    const each = (t, f) => { for (let k = Math.floor(t.start / DAY); k <= Math.floor(t.last / DAY); k++) if (f(k)) return true; return false; };
    for (const c of car) each(c, (k) => { (days[k] = days[k] || []).push(c); });
    const seen = (g) => each(g, (k) => { const c = (days[k] || []).find((x) => Math.min(x.last, g.last) - Math.max(x.start, g.start) > 0.5 * (g.last - g.start)); if (c) c.routes.push(g.start); return !!c; });
    const gps = (d.gps || []).concat(d.now ? [d.now] : []).filter((g) => g && g.start > 0 && g.km > 0).map((g) => { const last = g.end || g.last; return { start: g.start, last, km: g.km, max: g.max || 0, sec: (last - g.start) / 1000, moveSec: (g.moving || 0) / 1000, fuel: 0, gps: true, now: g === d.now, routes: [g.start] }; });
    return car.concat(gps.filter((g) => !seen(g))).sort((a, b) => b.start - a.start);
  }
  /** Litres a trip used: measured, else its km at the usual use (est). */
  function burnt(t, u) { return t.fuel > 0 ? { l: t.fuel, est: false } : u && t.km > 0 ? { l: t.km * u.use / 100, est: true } : { l: 0, est: true }; }
  /** What a trip cost at the price of the month it started in (0: not known). */
  function cost(d, t, u) { const r = rate(d, monthKey(t.start)); return r ? burnt(t, u === undefined ? usage(d) : u).l * r.price : 0; }

  /** Every month with trips, fill-ups or a price, newest first. cost is null while the month has no price or no litres. */
  function months(d, list) {
    const u = usage(d), out = {}, at = (k) => out[k] || (out[k] = { key: k, trips: 0, km: 0, litres: 0, est: false, paid: 0, sec: 0 });
    for (const t of list || merge(d)) {
      const m = at(monthKey(t.start)), b = burnt(t, u);
      m.trips++; m.km += t.km; m.sec += t.sec || 0; m.litres += b.l; if (b.est) m.est = true;
    }
    for (const f of d.fuel || []) at(monthKey(f.at)).paid += f.cost || 0;
    for (const k of Object.keys(d.prices || {})) if (rate(d, k)) at(k);
    for (const m of Object.values(out)) {
      const r = rate(d, m.key);
      m.price = r ? r.price : 0; m.type = r ? r.type : ""; m.set = !!r && r.set;
      m.cost = r && m.litres > 0 ? m.litres * r.price : null;
      m.perKm = m.cost != null && m.km > 0 ? m.cost / m.km : null;
    }
    return Object.values(out).sort((a, b) => (a.key < b.key ? 1 : -1));
  }
  const api = { monthKey, step, rate, litres, usage, merge, burnt, cost, months };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.FuelTrips = api;
})(typeof window !== "undefined" ? window : this);
