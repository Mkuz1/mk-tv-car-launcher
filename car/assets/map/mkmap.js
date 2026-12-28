// The car's own map: MapLibre with OpenStreetMap data in the OpenMapTiles layout. What it shows comes
// from https://mkmap.invalid, which OwnMap.java answers on the device (downloaded area or online).
(function () {
  const HOST = window.MKMAP_HOST || "https://mkmap.invalid";
  const DAY = { land: "#f3f1ec", town: "#ebe8e1", green: "#cfe6c4", sand: "#f4ead2", water: "#a5cdeb", build: "#dedad1", air: "#dfdde6", minor: "#ffffff", main: "#ffffff", big: "#ffd98a", high: "#f9b84e", edge: "#cfcac0", edge2: "#d9973a", rail: "#b9b5ad", text: "#3c4043", dim: "#6d7175", halo: "#ffffff", border: "#a89fb5", waterText: "#3b739c", poi: "#5b6770" };
  const NIGHT = { land: "#1b2027", town: "#1f252d", green: "#1c2f28", sand: "#26241f", water: "#0f2a3f", build: "#272e37", air: "#262b38", minor: "#36404b", main: "#434f5c", big: "#5c5a4c", high: "#86693a", edge: "#14181d", edge2: "#4a3a20", rail: "#3a424c", text: "#dfe4ea", dim: "#97a1ab", halo: "#14181d", border: "#5d5670", waterText: "#6aa3cc", poi: "#a3aeb9" };
  const z = (...s) => ["interpolate", ["exponential", 1.5], ["zoom"]].concat(s);

  function style(night, lang) {
    const C = night ? NIGHT : DAY;
    const name = lang === "ar" ? ["coalesce", ["get", "name:ar"], ["get", "name"], ["get", "name:latin"]] : ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]];
    const cls = (...c) => ["match", ["get", "class"], c, true, false], ramp = ["==", ["get", "ramp"], 1], all = (...f) => ["all"].concat(f);
    const layer = (id, type, sl, filter, paint, layout, min, max) => Object.assign({ id, type, source: "omt", "source-layer": sl, paint: paint || {}, layout: layout || {} }, filter ? { filter } : {}, min ? { minzoom: min } : {}, max ? { maxzoom: max } : {});
    const round = { "line-cap": "round", "line-join": "round" };
    const roads = [ // class filter, colour, edge, widths, from zoom
      ["service", cls("service", "track"), C.minor, C.edge, [14, 1, 16, 5, 19, 20], 14.5],
      ["minor", cls("minor", "busway"), C.minor, C.edge, [12.5, 0.8, 15, 5, 17, 13, 19, 36], 12.5],
      ["ramp", all(ramp, cls("motorway", "trunk", "primary", "secondary", "tertiary")), C.big, C.edge2, [11, 1, 14, 3.5, 16, 9, 19, 30], 11],
      ["tertiary", all(["!", ramp], cls("tertiary")), C.main, C.edge, [10, 0.8, 13, 3, 15, 8, 17, 17, 19, 44], 10],
      ["secondary", all(["!", ramp], cls("secondary")), C.main, C.edge, [9, 0.8, 13, 4, 15, 10, 17, 20, 19, 50], 9],
      ["primary", all(["!", ramp], cls("primary")), C.big, C.edge2, [7, 0.8, 11, 2.5, 14, 6.5, 16, 15, 19, 54], 7],
      ["trunk", all(["!", ramp], cls("trunk")), C.big, C.edge2, [6, 0.8, 10, 2.5, 13, 6, 16, 17, 19, 58], 6],
      ["motorway", all(["!", ramp], cls("motorway")), C.high, C.edge2, [5, 0.8, 9, 2.2, 13, 6.5, 16, 19, 19, 62], 5],
    ];
    const wide = (w, add) => z(...w.map((v, i) => (i % 2 ? v + add * Math.min(1, v / 3) : v)));
    const label = (size, color, bold, extra) => ({ layout: Object.assign({ "text-field": name, "text-font": [bold ? "Bold" : "Regular"], "text-size": size, "text-max-width": 8 }, extra || {}), paint: { "text-color": color, "text-halo-color": C.halo, "text-halo-width": 1.6 } });
    const sym = (id, sl, filter, l, min, max) => layer(id, "symbol", sl, filter, l.paint, l.layout, min, max);
    const layers = [
      { id: "land", type: "background", paint: { "background-color": C.land } },
      layer("landcover", "fill", "landcover", null, { "fill-color": ["match", ["get", "class"], ["wood", "grass", "farmland", "wetland"], C.green, "sand", C.sand, C.land], "fill-opacity": 0.7 }),
      layer("landuse", "fill", "landuse", cls("residential", "suburb", "neighbourhood", "commercial", "industrial", "retail"), { "fill-color": C.town }, null, 9),
      layer("park", "fill", "park", null, { "fill-color": C.green, "fill-opacity": 0.6 }, null, 8),
      layer("water", "fill", "water", ["!=", ["get", "brunnel"], "tunnel"], { "fill-color": C.water }),
      layer("waterway", "line", "waterway", null, { "line-color": C.water, "line-width": z(10, 0.6, 18, 8) }, null, 10),
      layer("aero", "fill", "aeroway", ["==", ["geometry-type"], "Polygon"], { "fill-color": C.air }, null, 11),
      layer("runway", "line", "aeroway", cls("runway", "taxiway"), { "line-color": C.air, "line-width": z(11, 2, 16, 30) }, null, 11),
      layer("building", "fill", "building", null, { "fill-color": C.build, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15.2, 0.9] }, null, 14),
    ].concat(
      [layer("tunnel", "line", "transportation", all(["==", ["get", "brunnel"], "tunnel"], cls("motorway", "trunk", "primary", "secondary", "tertiary", "minor")), { "line-color": C.edge, "line-width": z(10, 1, 14, 5, 17, 18), "line-dasharray": [0.6, 0.5] }, null, 11)],
      roads.map(([id, f, , edge, w, min]) => layer(id + "-edge", "line", "transportation", all(["!=", ["get", "brunnel"], "tunnel"], f), { "line-color": edge, "line-width": wide(w, 2.2) }, round, Math.max(min, 11))),
      roads.map(([id, f, color, , w, min]) => layer(id, "line", "transportation", all(["!=", ["get", "brunnel"], "tunnel"], f), { "line-color": color, "line-width": z(...w) }, round, min)),
      [
        layer("rail", "line", "transportation", cls("rail", "transit"), { "line-color": C.rail, "line-width": z(11, 0.8, 17, 3), "line-dasharray": [3, 2] }, null, 12),
        layer("border", "line", "boundary", all(["<=", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]), { "line-color": C.border, "line-width": ["match", ["get", "admin_level"], 2, 1.8, 0.8], "line-dasharray": [4, 2] }),
        { id: "route-edge", type: "line", source: "route", layout: round, paint: { "line-color": night ? "#0b3f8f" : "#0d47a1", "line-width": z(8, 5, 14, 10, 17, 17, 19, 30) } },
        { id: "route", type: "line", source: "route", layout: round, paint: { "line-color": night ? "#4c9bff" : "#2f7bf5", "line-width": z(8, 3.4, 14, 7, 17, 13, 19, 24) } },
        { id: "route-jam", type: "line", source: "route", filter: ["has", "jam"], layout: round, paint: { "line-color": ["match", ["get", "jam"], 1, "#ffb300", 2, "#ff6d1f", 3, "#e53935", "#7f1d1d"], "line-width": z(8, 3.4, 14, 7, 17, 13, 19, 24) } },
        sym("water-name", "water_name", null, label(14, C.waterText, false), 5),
        sym("road-name-s", "transportation_name", cls("minor", "service", "tertiary"), label(z(13, 12, 17, 16), C.dim, false, { "symbol-placement": "line" }), 14.5),
        sym("road-name", "transportation_name", cls("motorway", "trunk", "primary", "secondary"), label(z(11, 12, 17, 18), C.text, false, { "symbol-placement": "line", "symbol-spacing": 350 }), 11),
        sym("road-ref", "transportation_name", all(["has", "ref"], cls("motorway", "trunk", "primary")), { layout: { "text-field": ["get", "ref"], "text-font": ["Bold"], "text-size": 12, "symbol-placement": "line", "symbol-spacing": 450, "text-rotation-alignment": "viewport", "icon-image": "shield", "icon-text-fit": "both", "icon-text-fit-padding": [2, 5, 2, 5], "icon-rotation-alignment": "viewport" }, paint: { "text-color": "#ffffff" } }, 9),
        sym("poi", "poi", all(["has", "name"], ["<=", ["get", "rank"], 25], ["!", cls("bus", "place_of_worship", "fuel", "parking", "waste_basket", "bicycle_parking", "gate", "toilets")]), label(13, C.poi, false, { "icon-image": "dot", "text-anchor": "top", "text-offset": [0, 0.6] }), 15.5),
        sym("poi-main", "poi", cls("place_of_worship", "fuel"), label(13, C.poi, false, { "icon-image": ["match", ["get", "class"], "fuel", "fuel", ["match", ["coalesce", ["get", "subclass"], ""], ["christian", "hindu", "sikh", "buddhist", "jewish"], "dot", "mosque"]], "icon-size": ["interpolate", ["linear"], ["zoom"], 13, 0.6, 16, 0.95], "text-anchor": "top", "text-offset": [0, 1.1], "text-optional": true }), 13.5),
        sym("airport", "aerodrome_label", null, label(14, C.text, true), 9),
        sym("place-s", "place", cls("suburb", "quarter", "neighbourhood", "village", "hamlet", "island"), label(["interpolate", ["linear"], ["zoom"], 10, 12, 15, 17], C.dim, true), 10, 16),
        sym("place-town", "place", cls("town"), label(["interpolate", ["linear"], ["zoom"], 7, 12, 13, 20], C.text, true), 7, 15),
        sym("place-city", "place", cls("city"), label(["interpolate", ["linear"], ["zoom"], 5, 13, 12, 26], C.text, true), 4, 14),
        sym("country", "place", cls("country"), label(16, C.dim, true), 3, 7),
        { id: "pins", type: "symbol", source: "pins", layout: { "icon-image": ["get", "icon"], "icon-anchor": ["match", ["get", "icon"], "pin", "bottom", "center"], "icon-size": ["match", ["get", "icon"], "pin", 1, 1.15], "icon-allow-overlap": true, "text-field": ["get", "label"], "text-font": ["Bold"], "text-size": 15, "text-anchor": "top", "text-offset": [0, 1.2], "text-optional": true }, paint: { "text-color": C.text, "text-halo-color": C.halo, "text-halo-width": 2 } },
        { id: "car", type: "symbol", source: "car", layout: { "icon-image": "car", "icon-rotate": ["get", "dir"], "icon-rotation-alignment": "map", "icon-pitch-alignment": "map", "icon-allow-overlap": true, "icon-ignore-placement": true } },
      ]);
    const none = { type: "geojson", data: { type: "FeatureCollection", features: [] } };
    return { version: 8, glyphs: "mk://f/{fontstack}/{range}.pbf", layers, sources: {
      omt: { type: "vector", tiles: ["mk://t/{z}/{x}/{y}"], minzoom: 0, maxzoom: 14, attribution: "© OpenStreetMap" }, route: none, pins: none, car: none } };
  }

  // The few pictures the map needs, drawn here (2× for sharpness).
  function pictures(map) {
    const draw = (id, w, h, f, opt) => { const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2; const g = c.getContext("2d"); g.scale(2, 2); f(g); if (map.hasImage(id)) map.removeImage(id); map.addImage(id, g.getImageData(0, 0, w * 2, h * 2), Object.assign({ pixelRatio: 2 }, opt || {})); };
    const badge = (color, path) => (g) => { g.beginPath(); g.arc(15, 15, 13.5, 0, 7); g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(15, 15, 12, 0, 7); g.fillStyle = color; g.fill(); g.translate(6.6, 6.2); g.scale(0.7, 0.7); g.fillStyle = "#fff"; g.fill(new Path2D(path), "evenodd"); };
    draw("mosque", 30, 30, badge("#1f8a63", "M12 2.5c.3 1.6 1.3 2.6 2.6 3.4C16.4 7 17.5 8.5 17.5 10.5V11h-11v-.5c0-2 1.1-3.5 2.9-4.6 1.3-.8 2.3-1.8 2.6-3.4zM5 12.5h14V21h-4.5v-4a2.5 2.5 0 0 0-5 0v4H5zM2 9.5a1 1 0 0 1 2 0V21H2zm18 0a1 1 0 0 1 2 0V21h-2z"));
    draw("fuel", 30, 30, badge("#d9622b", "M5 3h9a1 1 0 0 1 1 1v8h1.5a2.5 2.5 0 0 1 2.5 2.5V18a1 1 0 0 0 2 0V9.4l-2.7-2.7 1.4-1.4L22.6 9c.3.3.4.6.4 1v8a3 3 0 0 1-6 0v-3.5a.5.5 0 0 0-.5-.5H15v6h1v2H3v-2h1V4a1 1 0 0 1 1-1zm1 2v5h7V5z"));
    draw("star", 30, 30, badge("#c79a3b", "M12 2.8l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L3 9.4l6.2-.9z"));
    draw("dot", 12, 12, (g) => { g.beginPath(); g.arc(6, 6, 5, 0, 7); g.fillStyle = "#fff"; g.fill(); g.beginPath(); g.arc(6, 6, 3.6, 0, 7); g.fillStyle = "#7b8794"; g.fill(); });
    draw("shield", 20, 16, (g) => { g.fillStyle = "#fff"; g.fillRect(1, 0, 18, 16); g.fillRect(0, 1, 20, 14); g.fillStyle = "#2f6db5"; g.fillRect(1.5, 1.5, 17, 13); }, { stretchX: [[8, 32]], stretchY: [[8, 24]], content: [4, 4, 36, 28] });
    draw("pin", 40, 52, (g) => { g.beginPath(); g.arc(20, 19, 16, Math.PI * 0.86, Math.PI * 2.14); g.lineTo(20, 50); g.closePath(); g.fillStyle = "#e53935"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#fff"; g.stroke(); g.beginPath(); g.arc(20, 19, 6, 0, 7); g.fillStyle = "#fff"; g.fill(); });
    draw("car", 64, 64, (g) => { g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fillStyle = "rgba(26,115,232,.22)"; g.fill(); g.beginPath(); g.moveTo(32, 9); g.lineTo(49, 52); g.lineTo(32, 43); g.lineTo(15, 52); g.closePath(); g.fillStyle = "#1A73E8"; g.fill(); g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.stroke(); });
  }

  let protocol = false;
  function setup() {
    if (protocol) return;
    protocol = true;
    maplibregl.workerCount = 2;
    maplibregl.addProtocol("mk", (q, done) => {
      let off = false;
      fetch(HOST + q.url.slice(4), { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error("map " + r.status); return r.arrayBuffer(); }).then((b) => { if (!off) done(null, b, null, null); }, (e) => { if (!off) done(e); });
      return { cancel() { off = true; } };
    });
    // Joins Arabic letters and sets them right to left.
    maplibregl.setRTLTextPlugin(new URL("map/rtl.js", location.href).href, (e) => { if (e) console.log("map: arabic " + e); }, false);
  }

  // o: {el, lang, night, at: {lat, lon}, onReady, onFail(why), onTap({lat, lon, name, kind, held}), onFollow(bool), onMissing()}
  window.MkMap = function (o) {
    setup();
    let night = o.night, follow = true, north = false, nav = false, dead = false, ready = false, touched = 0;
    let shown = { lat: o.at.lat, lon: o.at.lon, dir: 0 }, tween = null, every = 50, zoom = 16, missing = 0, line = [], jams = [], live = false, pins = [], size = "", roadsUrl = "", stamp = 0;
    const map = new maplibregl.Map({ container: o.el, style: style(night, o.lang), center: [o.at.lon, o.at.lat], zoom, minZoom: 3, maxZoom: 19, maxPitch: 60, attributionControl: false, fadeDuration: 0, antialias: false,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5), maxTileCacheSize: 60, refreshExpiredTiles: false, keyboard: false, boxZoom: false, doubleClickZoom: true, trackResize: false, dragRotate: false, pitchWithRotate: false, localIdeographFontFamily: false });
    const set = (id, features) => { const s = map.getSource(id); if (s) s.setData({ type: "FeatureCollection", features }); };
    const pt = (lon, lat, p) => ({ type: "Feature", properties: p || {}, geometry: { type: "Point", coordinates: [lon, lat] } });
    const string = (l, p) => ({ type: "Feature", properties: p || {}, geometry: { type: "LineString", coordinates: l } });
    // The way from point i on (at: where the car is now), and its slow parts over it.
    const way = (i, at) => {
      if (line.length < 2) return [];
      const from = (a) => (at && a <= i ? [at].concat(line.slice(Math.min(i + 1, line.length - 1))) : line.slice(a));
      return [string(from(0))].concat(jams.filter((j) => j[1] > i).map((j) => string(at && j[0] <= i ? [at].concat(line.slice(i + 1, j[1] + 1)) : line.slice(j[0], j[1] + 1), { jam: j[2] })));
    };
    const redraw = () => { set("route", way(-1)); set("pins", pins.map((p) => pt(p.lon, p.lat, { icon: p.icon || "pin", label: p.label || "" }))); set("car", [pt(shown.lon, shown.lat, { dir: shown.dir })]); };
    // Live traffic: see-through pictures over the roads and the route, under the names.
    const trafficUrl = () => [roadsUrl + (stamp ? "&mk=" + stamp : "")];
    const traffic = (fresh) => {
      if (dead || !ready) return;
      const s = map.getSource("traffic"), over = live && line.length ? "route-edge" : "water-name"; // a route with its own colours goes on top
      if (s && map.getLayer("traffic")) map.moveLayer("traffic", over);
      if (!roadsUrl) { if (s) { map.removeLayer("traffic"); map.removeSource("traffic"); } return; }
      if (s) { if (fresh) s.setTiles(trafficUrl()); return; }
      map.addSource("traffic", { type: "raster", tiles: trafficUrl(), tileSize: 512, minzoom: 5, maxzoom: 18 });
      map.addLayer({ id: "traffic", type: "raster", source: "traffic", minzoom: 7, paint: { "raster-opacity": night ? 0.8 : 0.9, "raster-fade-duration": 0 } }, over);
    };
    const fail = (why) => { if (dead) return; api.end(); o.onFail(why); };
    const slow = setTimeout(() => { if (!ready) fail("slow"); }, 30000);
    map.on("styleimagemissing", () => {});
    map.on("style.load", () => { pictures(map); redraw(); if (!ready) { ready = true; clearTimeout(slow); o.onReady && o.onReady(); } traffic(); });
    map.on("error", (e) => { const m = String(e && e.error && e.error.message || e); if (e && e.sourceId === "omt") { if (!missing++) o.onMissing && o.onMissing(); } else if (e && e.sourceId === "traffic") o.onTraffic && o.onTraffic(); else console.log("map: " + m); });
    map.on("sourcedata", (e) => { if (e.sourceId === "omt" && e.tile && e.tile.state === "loaded") missing = 0; });
    let lost = 0;
    map.getCanvas().addEventListener("webglcontextlost", () => { lost = setTimeout(() => fail("lost"), 6000); });
    map.getCanvas().addEventListener("webglcontextrestored", () => { clearTimeout(lost); setTimeout(() => { if (!dead) map.setStyle(style(night, o.lang), { diff: false }); }, 50); });

    const free = (e) => { if (!e || !e.originalEvent) return; touched = Date.now(); if (follow) { follow = false; o.onFollow && o.onFollow(false); } };
    map.on("dragstart", free); map.on("zoomstart", free); map.on("rotatestart", free);
    map.on("click", (e) => {
      if (held) { held = false; return; }
      const b = [[e.point.x - 18, e.point.y - 18], [e.point.x + 18, e.point.y + 18]];
      const f = map.queryRenderedFeatures(b, { layers: ["pins", "poi-main", "poi", "airport"].filter((l) => map.getLayer(l)) })[0];
      if (!f) return o.onTap && o.onTap(null);
      const c = f.geometry.type === "Point" ? f.geometry.coordinates : [e.lngLat.lng, e.lngLat.lat], p = f.properties;
      if (f.layer.id === "pins") { const i = pins.findIndex((q) => Math.abs(q.lat - c[1]) < 1e-3 && Math.abs(q.lon - c[0]) < 1e-3); return o.onTap && o.onTap(i < 0 ? null : Object.assign({ pin: true }, pins[i].place || pins[i])); }
      o.onTap && o.onTap({ lat: c[1], lon: c[0], n: p["name:en"] || p["name:latin"] || p.name || "", ar: p["name:ar"] || (/[\u0600-\u06ff]/.test(p.name || "") ? p.name : ""), k: p.class === "place_of_worship" ? (p.subclass === "muslim" ? "mosque" : "worship") : p.subclass || p.class || "" });
    });
    // Hold a finger on the map: that place.
    let hold = 0, held = false;
    const box = map.getCanvasContainer();
    const drop = () => { clearTimeout(hold); hold = 0; };
    box.addEventListener("pointerdown", (e) => {
      drop(); held = false;
      const x = e.clientX, y = e.clientY;
      hold = setTimeout(() => {
        held = true;
        const r = box.getBoundingClientRect(), k = box.offsetWidth ? r.width / box.offsetWidth : 1, l = map.unproject([(x - r.left) / k, (y - r.top) / k]);
        o.onTap && o.onTap({ lat: l.lat, lon: l.lng, n: "", ar: "", k: "", held: true });
      }, 650);
      box.onpointermove = (m) => { if (Math.hypot(m.clientX - x, m.clientY - y) > 12) drop(); };
    });
    box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop);

    // The car glides from fix to fix; between fixes, standing still, nothing is drawn.
    function camera() {
      const h = map.getContainer().clientHeight, up = !north && (nav || shown.dir !== 0);
      map.jumpTo({ center: [shown.lon, shown.lat], bearing: north ? 0 : shown.dir, zoom, pitch: nav && !north ? 45 : 0, padding: { top: up ? Math.round(h * 0.34) : 0, bottom: 0, left: 0, right: 0 } });
    }
    let cost = 0, frames = 0;
    function glide(to, ms) {
      clearInterval(tween);
      const from = Object.assign({}, shown, { zoom }), t0 = performance.now(), turn = ((to.dir - from.dir) % 360 + 540) % 360 - 180;
      const step = () => {
        const k = ms > 0 ? Math.min(1, (performance.now() - t0) / ms) : 1, a = performance.now();
        shown = { lat: from.lat + (to.lat - from.lat) * k, lon: from.lon + (to.lon - from.lon) * k, dir: (from.dir + turn * Math.min(1, k * 1.6) + 360) % 360 };
        if (follow) zoom = from.zoom + (to.zoom - from.zoom) * k;
        set("car", [pt(shown.lon, shown.lat, { dir: shown.dir })]);
        if (follow) camera();
        if (k >= 1) { clearInterval(tween); tween = null; }
        // A slow screen gets fewer pictures a second instead of a stuck launcher.
        map.once("render", () => { const c = performance.now() - a; cost = frames++ ? cost * 0.9 + c * 0.1 : c; every = Math.max(50, Math.min(400, cost * 2)); });
      };
      if (ms <= 0) return step();
      tween = setInterval(step, every);
      step();
    }

    const api = {
      map,
      move(p, opt) {
        if (dead) return;
        opt = opt || {};
        if (nav !== !!opt.nav) { nav = !!opt.nav; follow = true; o.onFollow && o.onFollow(true); }
        const kmh = (p.speed || 0) * 3.6, moving = kmh > 7, dir = opt.dir != null ? opt.dir : moving && p.bearing >= 0 ? p.bearing : shown.dir;
        const want = nav ? (opt.near < 300 ? 17.3 : kmh > 90 ? 15.4 : 16.4) : kmh < 40 ? 16.3 : kmh < 90 ? 15.5 : 14.6;
        if (!follow && !opt.hold && moving && Date.now() - touched > 20000) { follow = true; o.onFollow && o.onFollow(true); zoom = map.getZoom(); }
        const far = MkNav.dist([shown.lon, shown.lat], [p.lon, p.lat]), still = far < 1.5 && Math.abs(((dir - shown.dir) % 360 + 540) % 360 - 180) < 2 && (!follow || Math.abs(want - zoom) < 0.05);
        if (still && !opt.force) return;
        glide({ lat: p.lat, lon: p.lon, dir, zoom: want }, far > 400 || opt.force || document.hidden ? 0 : 1900);
      },
      follow() { follow = true; touched = 0; o.onFollow && o.onFollow(true); zoom = nav ? 16.4 : 16.3; camera(); },
      get following() { return follow; },
      north(b) { if (b == null) return north; north = b; if (follow) camera(); else map.easeTo({ bearing: north ? 0 : shown.dir, duration: 300 }); return north; },
      zoom(d) { touched = Date.now(); if (follow) { follow = false; o.onFollow && o.onFollow(false); } map.easeTo({ zoom: map.getZoom() + d, duration: 250 }); },
      look(night2, lang) { if (night2 === night && lang === o.lang) return; night = night2; o.lang = lang; map.setStyle(style(night, o.lang), { diff: false }); },
      route(pts, slow, own) { line = pts || []; jams = slow || []; live = !!own; redraw(); traffic(); },
      // Only what's still ahead: from this place, then from point i on.
      ahead(at, i) { if (line.length > 1) set("route", way(i, at)); },
      pins(l) { pins = l || []; redraw(); },
      // Everything in view: a route, or places around the car.
      fit(pts) {
        if (!pts.length) return;
        touched = Date.now(); if (follow) { follow = false; o.onFollow && o.onFollow(false); }
        clearInterval(tween);
        const b = new maplibregl.LngLatBounds(pts[0], pts[0]); pts.forEach((p) => b.extend(p));
        map.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 0 });
        const cam = map.cameraForBounds(b, { padding: o.room ? o.room() : 60, maxZoom: 16 });
        if (cam) map.easeTo({ center: cam.center, zoom: cam.zoom, bearing: 0, pitch: 0, duration: 500 });
      },
      // Behind other apps the browser draws nothing by itself: drawn by hand, so the squares here get loaded.
      unseen(ms) {
        const till = Date.now() + ms, step = () => {
          if (dead || !document.hidden || Date.now() > till) return;
          try { map._render(performance.now()); } catch (e) { return console.log("map: unseen " + e); }
          setTimeout(step, 120);
        };
        step();
      },
      // The road at a point, in the page's language, when its part of the map is loaded.
      road(lon, lat) {
        let best = null;
        try {
          for (const f of map.querySourceFeatures("omt", { sourceLayer: "transportation_name" })) {
            const g = f.geometry, ls = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
            for (const l of ls) for (let i = 1; i < l.length; i++) {
              const kx = 111320 * Math.cos(lat * Math.PI / 180), ax = (l[i - 1][0] - lon) * kx, ay = (l[i - 1][1] - lat) * 110540, dx = (l[i][0] - l[i - 1][0]) * kx, dy = (l[i][1] - l[i - 1][1]) * 110540, n = dx * dx + dy * dy;
              const u = n ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / n)) : 0, d = Math.hypot(ax + u * dx, ay + u * dy);
              if (d < 18 && (!best || d < best.d)) best = { d, p: f.properties };
            }
          }
        } catch (e) {}
        if (!best) return "";
        const p = best.p;
        return (o.lang === "ar" ? p["name:ar"] || p.name : p["name:en"] || p["name:latin"] || p.name) || p.ref || "";
      },
      // The address of the traffic pictures ("" for none); called again, it gets fresh ones.
      traffic(url) { if (url && url === roadsUrl) stamp = Date.now(); roadsUrl = url || ""; traffic(true); },
      // Squares that couldn't be had (no internet) are asked for again.
      // Only those: the rest of the map stays as it is.
      again() {
        if (dead || !ready) return;
        missing = 0;
        const c = map.style && map.style.sourceCaches.omt;
        if (c) for (const id of Object.keys(c._tiles)) if (c._tiles[id].state === "errored") c._reloadTile(id, "reloading");
      },
      get missing() { return missing > 0; },
      size() {
        const e = map.getContainer(), s = e.clientWidth + "x" + e.clientHeight;
        if (dead || s === size || !e.clientWidth) return;
        size = s; map.resize(); if (follow) camera();
      },
      end() { if (dead) return; dead = true; clearInterval(tween); clearTimeout(slow); clearTimeout(lost); try { map.remove(); } catch (e) {} },
    };
    return api;
  };
  window.MkMap.supported = () => { try { const c = document.createElement("canvas"), g = c.getContext("webgl2") || c.getContext("webgl"); if (!g) return false; const x = g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); return typeof Worker !== "undefined"; } catch (e) { return false; } };
})();
