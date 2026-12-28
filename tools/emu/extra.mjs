// Runs the car app on an emulator with MK Car Helper and a test player (tools/emu/player): the music
// buttons with every kind of player, the full screen map, and what a wrong traffic key does.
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

const P2 = "com.mk.splithelper";
console.log(sh("adb install -r -g mk-car-launcher.apk"), sh("adb install -r -g mk-split-helper.apk"), sh("adb install -r -g player.apk"));
sh("adb root"); await sleep(3000); sh("adb wait-for-device"); sh("adb shell sysctl -w net.ipv6.conf.all.disable_ipv6=1");
sh("adb shell settings put secure location_providers_allowed +gps"); sh("adb emu geo fix 55.2744 25.1972");
console.log("listener", sh(`adb shell cmd notification allow_listener ${P2}/com.mk.homedash.MediaListener`));
const front = () => sh(`adb shell am start -n ${P}/com.mk.homedash.MainActivity`);
const drive = async () => { front(); await sleep(1500); await click('#screenDots [data-s="1"]'); }; // coming back shows the first page
front(); await connect(); await sleep(3000);
await ev(`TV.setPref("car.duaAt", String(Date.now())); TV.setPref("car.lang", '"en"')`);
await click('#screenDots [data-s="1"]'); await sleep(9000);
const title = () => ev(`document.getElementById("mdTitle").textContent`);
console.log("access", await ev("TV.mediaAccess()"), await title());
// How long to look for the change: the last ways are tried after the first ones didn't work.
const T = { skip: 3500, slow: 6000, own: 5000, notif: 6000, key: 6000 };
for (const mode of Object.keys(T)) {
  sh(`adb shell am start -n com.mk.testplayer/.Player --es mode ${mode}`); await sleep(2000); await drive(); await sleep(2000);
  await ev(`TV.mediaCommand("state", 0)`); await sleep(1000); const was = await title(); await click("#mdNext"); await sleep(T[mode]); const a = await title(); await click("#mdPrev"); await sleep(T[mode]); const b = await title();
  await click("#mdPrev"); await sleep(2800); const c = await title(); // the way that worked, now at once
  check(`next and previous, a player with "${mode}"`, was === "Song 5" && a === "Song 6" && b === "Song 5" && c === "Song 4", [was, a, b, c].join(" > "));
}
shot("m-music");
sh("adb shell am start -n com.mk.testplayer/.Player --es mode none"); await sleep(2000); await drive(); await sleep(2000);
await click("#mdNext"); let said = ""; for (let i = 0; i < 24 && !said; i++) { await sleep(500); said = await ev(`(document.body.innerText.match(/.*has no next.*/) || [""])[0]`); }
check("a player with none: said so", /no next/.test(said), said); shot("m-none");
// The map over the whole screen
await click('[data-mk="full"]'); await sleep(4000); shot("m-full");
check("full screen map", await ev(`(() => { const r = document.querySelector("#mkmap canvas").getBoundingClientRect(); return document.body.classList.contains("mapfull") && Math.abs(r.width - innerWidth) < 3 && Math.abs(r.height - innerHeight) < 3; })()`));
sh("adb shell input keyevent 4"); await sleep(1500); check("Back leaves it", !(await ev(`document.body.classList.contains("mapfull")`)));
// The traffic service, with a key that doesn't exist: refused, not "not found"
for (const u of ["https://api.tomtom.com/traffic/map/4/tile/flow/relative/12/2676/1751.png?tileSize=512&key=notakey", "https://api.tomtom.com/maps/orbis/traffic/flow/raster/tile/12/2676/1751?apiVersion=2&style=light&tileSize=512&key=notakey"])
  { const r = await ev(`fetch(${JSON.stringify(u)}).then((r) => r.status + "", (e) => "" + e)`); check("traffic address answers, wrong key refused", r === "403" || r === "401", r); }
await ev(`onTransfer({ what: "trafficKey", key: "notakeynotakeynotakey" })`); await sleep(5000);
check("wrong key said and not kept", /accept/.test(await ev("document.body.innerText")) && !/notakey/.test(String(await ev(`TV.getPref("car.traffic")`)))); shot("m-traffic");
console.log("page errors", logs.slice(0, 10)); check("no page errors", !logs.length);
console.log(sh("adb logcat -d -v brief | grep -E 'AndroidRuntime' | tail -20"));
console.log(bad ? `${bad} WRONG` : "ALL OK"); process.exit(bad ? 1 : 0);
