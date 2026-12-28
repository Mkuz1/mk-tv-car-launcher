// Runs the built car APK on an emulator (Android 9, 1920x720) and checks the launcher's own map for real:
// online, then an area downloaded from the release, then with the internet off.
import { execSync } from "child_process"; import fs from "fs";
const sh = (c, o = {}) => { try { return execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26, ...o }).trim(); } catch (e) { return "FAILED " + (e.stderr || e.message).slice(0, 300); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), P = "com.mk.carlauncher";
fs.mkdirSync("shots", { recursive: true });
const shot = (n) => fs.writeFileSync(`shots/${n}.png`, execSync("adb exec-out screencap -p", { maxBuffer: 1 << 26 }));
let ws, id = 0, wait = {}; const logs = []; let bad = 0;
async function connect() {
  for (let i = 0; i < 40; i++) {
    const pid = sh(`adb shell pidof ${P}`);
    if (/^\d+$/.test(pid)) {
      sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${pid}`);
      try {
        const t = (await (await fetch("http://127.0.0.1:9222/json")).json()).find((x) => /car\.html/.test(x.url));
        if (t) { ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d); delete wait[d.id]; } else if (d.method === "Runtime.exceptionThrown") logs.push(JSON.stringify(d.params.exceptionDetails).slice(0, 500)); }; await cmd("Runtime.enable"); return pid; }
      } catch (e) {}
    }
    await sleep(1000);
  }
  throw new Error("no page");
}
const cmd = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); setTimeout(() => r({ result: {} }), 60000); });
const ev = async (x) => { const r = (await cmd("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true })).result; return r.exceptionDetails ? "EX " + JSON.stringify(r.exceptionDetails).slice(0, 400) : r.result && r.result.value; };
const check = (n, ok, x = "") => { if (!ok) bad++; console.log((ok ? "ok    " : "WRONG ") + n, x); };
const ask = (call, name) => ev(`new Promise((r) => { const o = window.${name}; window.${name} = (...a) => { window.${name} = o; r(JSON.stringify(a)); }; setTimeout(() => r("[]"), 50000); ${call}; })`);
const click = (s) => ev(`document.querySelector(${JSON.stringify(s)}).click()`);
const summary = (r) => { try { const q = JSON.parse(r)[1], o = q.osrm ? q.osrm.routes[0] : q.off; return q.error || `${q.osrm ? "online" : "offline"} ${(o.distance || o.dist) / 1000} km ${Math.round((o.duration || o.secs) / 60)} min`; } catch (e) { return r.slice(0, 200); } };

console.log("osrm from here:", sh(`curl -s -m 25 -o /dev/null -w "%{http_code} dns %{time_namelookup} connect %{time_connect} tls %{time_appconnect} total %{time_total} %{ssl_version}" "https://routing.openstreetmap.de/routed-car/route/v1/driving/55.274400,25.197200;55.138600,25.077700?overview=full&geometries=geojson&steps=true"`));
console.log("webview", sh("adb shell dumpsys webviewupdate | grep -i current"));
console.log(sh("adb install -r -g mk-car-launcher.apk"));
// The emulator has an IPv6 address that leads nowhere.
sh("adb root"); await sleep(3000); sh("adb wait-for-device"); console.log("ipv6 off:", sh("adb shell sysctl -w net.ipv6.conf.all.disable_ipv6=1"));
const at = (lat, lon) => sh(`adb emu geo fix ${lon} ${lat}`);
sh("adb shell settings put secure location_providers_allowed +gps"); at(25.1972, 55.2744);
sh(`adb shell am start -n ${P}/com.mk.homedash.MainActivity`);
await connect(); await sleep(4000); shot("0-home");
await ev(`TV.setPref("car.duaAt", String(Date.now())); TV.setPref("car.lang", '"en"')`);
for (let i = 0; i < 4; i++) { at(25.1972 + i * 1e-5, 55.2744); await sleep(700); }
await click('#screenDots [data-s="1"]'); await sleep(15000); shot("1-online");
const st = async () => ev(`JSON.stringify([document.body.className, TV.getPref("car.mapSrc"), document.getElementById("mkNote").hidden, TV.carMotion()])`);
console.log("state", await st());
check("own map is on", /mkmap/.test(await st()));
check("online squares arrived", await ev(`document.getElementById("mkNote").hidden`) === true);
const near = await ask(`TV.places(91, "", "mosque", 25.1972, 55.2744, "en")`, "onPlaces"); check("nearest mosque, online", JSON.parse(near)[1]?.length > 0, near.slice(0, 160));
const find = await ask(`TV.places(92, "Dubai Marina Mall", "", 25.1972, 55.2744, "en")`, "onPlaces"); check("search, online", /Marina/.test(find), find.slice(0, 160));
// Online route by the buttons. The service needs TLS 1.3: WebView 70 or newer.
const wv = +(await ev("navigator.userAgent.match(/Chrome.(\\d+)/)[1]"));
await click('.dv-fav[data-f="mosque"]'); await sleep(6000); await click('[data-mk="pick"][data-i="3"]'); await sleep(1500); await click('[data-mk="go"]'); await sleep(17000); shot("1-route-online");
const r1 = await ev(`[document.body.classList.contains("navigating"), document.getElementById("nvText").textContent, document.getElementById("nvEta").textContent].join(" | ")`);
if (wv < 70) console.log("skipped: route online, WebView", wv, r1); else check("route, online, WebView " + wv, /^true/.test(r1) && !/offline/.test(r1), r1);
await ev(`document.body.classList.contains("navigating") && document.getElementById("nvEnd").click()`); await sleep(1500);
check("ended", !/navigating/.test(await st()), await st());
await ev("TV.mapState()"); await sleep(6000); const s0 = JSON.parse(await ev("TV.mapState()")); check("areas listed", s0.packs.length > 0, JSON.stringify(s0).slice(0, 300));
await ev(`TV.mapGet("uae")`); const t0 = Date.now(); let s;
do { await sleep(4000); s = JSON.parse(await ev("TV.mapState()")); } while (s.busy && Date.now() - t0 < 500000);
check("area downloaded", !!s.packs.find((p) => p.id === "uae" && p.have), `${Math.round((Date.now() - t0) / 1000)} s ${s.error} ${JSON.stringify(s.packs).slice(0, 300)}`);
sh("adb shell svc wifi disable"); sh("adb shell svc data disable"); await sleep(4000);
sh(`adb shell am force-stop ${P}`); sh(`adb shell rm -rf /data/data/${P}/cache/map`); sh("adb root"); await sleep(3000); sh("adb wait-for-device"); sh(`adb shell rm -rf /data/data/${P}/cache/map`);
console.log("internet now:", sh("adb shell ping -c1 -W2 8.8.8.8 | tail -2"));
sh(`adb shell am start -n ${P}/com.mk.homedash.MainActivity`); await connect(); await sleep(5000);
for (let i = 0; i < 4; i++) { at(25.1972 + i * 1e-5, 55.2744); await sleep(700); }
await click('#screenDots [data-s="1"]'); await sleep(12000); shot("2-offline");
check("own map without internet", /mkmap/.test(await st()) && await ev(`document.getElementById("mkNote").hidden`) === true, await st());
const n2 = await ask(`TV.places(94, "", "fuel", 25.1972, 55.2744, "en")`, "onPlaces"); check("nearest petrol, offline", JSON.parse(n2)[1]?.length > 3, n2.slice(0, 200));
let t1 = Date.now(); const f2 = await ask(`TV.places(95, "دبي مول", "", 25.1972, 55.2744, "ar")`, "onPlaces"); check("Arabic search, offline", JSON.parse(f2)[1]?.length > 0, `${Date.now() - t1} ms ${f2.slice(0, 200)}`);
t1 = Date.now(); const r2 = await ask(`TV.route(96, 25.1972, 55.2744, 90, 25.0777, 55.1386)`, "onRoute"); check("route, offline", /"off"/.test(r2), `${Date.now() - t1} ms ${summary(r2)}`);
t1 = Date.now(); const r3 = await ask(`TV.route(97, 25.1972, 55.2744, -1, 24.4539, 54.3773)`, "onRoute"); check("Dubai to Abu Dhabi, offline", /"off"/.test(r3), `${Date.now() - t1} ms ${summary(r3)}`);
// By the buttons: petrol, the first one, Go; then drive a little.
await click('.dv-fav[data-f="fuel"]'); await sleep(4000); shot("3-petrol");
await click('[data-mk="pick"][data-i="4"]'); await sleep(2000); shot("4-place"); await click('[data-mk="go"]'); await sleep(9000); shot("5-route");
check("navigating", /navigating/.test(await st()), await ev(`document.getElementById("nvText").textContent + " | " + document.getElementById("nvDist").textContent + " | " + document.getElementById("nvEta").textContent`));
await click("#nvEnd"); await sleep(2500); shot("5-ended"); check("ended, offline", !/navigating/.test(await st())); await click('#mkNote'); await sleep(1500); shot("6-settings");
console.log(sh(`adb shell dumpsys meminfo ${P} | grep -E "TOTAL|Graphics|Native Heap|Java Heap" | head -6`));
console.log(sh("adb logcat -d -v time | grep -E 'HomeDash' | tail -20"));
console.log("page errors", logs.slice(0, 10));
fs.writeFileSync("shots/logcat.txt", sh("adb logcat -d -v brief | grep -E 'HomeDash|AndroidRuntime|chromium|DEBUG' | tail -400"));
console.log(sh("grep -iE 'AndroidRuntime|own map|map:|FATAL' shots/logcat.txt | tail -25"));
check("no page errors", !logs.length && !/Uncaught/.test(sh("adb logcat -d | grep HomeDash || true")));
console.log(bad ? `${bad} WRONG` : "ALL OK"); process.exit(bad ? 1 : 0);
