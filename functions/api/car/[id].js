/* Mailbox for "Control from my phone" (Remote.java in the car, site/carlink.js on the phone).
   The car leaves its state (encrypted) and takes the phone's commands (encrypted with keys from the same password);
   this server can read neither. It checks two proofs, kept here as hashes: X-Write-Token is the car's own,
   X-Control comes from that password. Needs the D1 database bound as CAR in wrangler.toml.
     GET                      the car's state, for the phone
     POST ?car                the car: a new state (or no body), X-Done: commands dealt with → the commands waiting
     POST ?n=<16 hex>         the phone: one command          POST ?check   is the control password right?
     DELETE ?n=<16 hex>       the phone: take a command back  DELETE        the car: remove everything */
const STATE = 256 * 1024, CMD = 8 * 1024, WAITING = 20, KEEP = 7 * 86400000, GONE = 400 * 86400000, TRIES = 10, LOCK = 15 * 60000;
const HEAD = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer", "Content-Type": "application/json" };
const say = (status, o) => new Response(JSON.stringify(o || { ok: true }), { status, headers: HEAD });
const no = (status, error) => say(status, { error });
const HEX = /^[0-9a-f]{16}$/, TOKEN = /^[\w-]{43}$/;

async function sha(text) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function b64(b) { let s = ""; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); }
async function read(request, max) {
  if (+(request.headers.get("Content-Length") || 0) > max) return null;
  const b = await request.arrayBuffer();
  return b.byteLength > max ? null : b;
}

export async function onRequest({ request, env, params }) {
  const db = env.CAR, id = params.id, q = new URL(request.url).searchParams, now = Date.now(), m = request.method;
  if (!db) return no(503, "storage is not set up");
  if (!/^[0-9a-f]{32}$/.test(id)) return no(404, "not found");
  const box = await db.prepare(m === "GET" ? "SELECT state, at, seen FROM box WHERE id = ?" : "SELECT car, ctl, fails, lock, seen FROM box WHERE id = ?").bind(id).first();

  if (m === "GET") {
    if (!box || !box.state) return no(404, "not found");
    const w = await db.prepare("SELECT n FROM cmd WHERE box = ? ORDER BY at").bind(id).all();
    return say(200, { now, at: box.at, seen: box.seen, state: b64(box.state), waiting: w.results.map((x) => x.n) });
  }

  // The car.
  if ((m === "POST" && q.has("car")) || (m === "DELETE" && !q.has("n"))) {
    const token = request.headers.get("X-Write-Token") || "", ctl = request.headers.get("X-Control-Hash") || "";
    if (!TOKEN.test(token)) return no(403, "refused");
    const mine = await sha(token);
    if (box && box.car !== mine) return no(403, "refused");
    if (m === "DELETE") {
      if (box) await db.batch([db.prepare("DELETE FROM cmd WHERE box = ?").bind(id), db.prepare("DELETE FROM box WHERE id = ?").bind(id)]);
      return say(200);
    }
    if (!/^[0-9a-f]{64}$/.test(ctl)) return no(400, "no control hash");
    const body = await read(request, STATE);
    if (!body) return no(413, "too large");
    if (body.byteLength && (body.byteLength < 30 || new Uint8Array(body)[0] !== 1)) return no(400, "not a state");
    if (!box && !body.byteLength) return no(409, "send the state first");
    const todo = [];
    if (body.byteLength) {
      todo.push(db.prepare("INSERT INTO box (id, car, ctl, state, at, seen) VALUES (?1, ?2, ?3, ?4, ?5, ?5) ON CONFLICT (id) DO UPDATE SET ctl = ?3, state = ?4, at = ?5, seen = ?5 WHERE car = ?2").bind(id, mine, ctl, body, now));
      todo.push(db.prepare("DELETE FROM cmd WHERE box = ? AND at < ?").bind(id, now - KEEP));
      if (Math.random() < 0.002) todo.push(db.prepare("DELETE FROM cmd WHERE box IN (SELECT id FROM box WHERE at < ?)").bind(now - GONE), db.prepare("DELETE FROM box WHERE at < ?").bind(now - GONE));
    } else if (now - box.seen > 45000) todo.push(db.prepare("UPDATE box SET seen = ? WHERE id = ?").bind(now, id));
    if (box && box.ctl !== ctl) todo.push(db.prepare("UPDATE box SET ctl = ?, fails = 0, lock = 0 WHERE id = ?").bind(ctl, id));
    if (box && box.ctl !== ctl) todo.push(db.prepare("DELETE FROM cmd WHERE box = ?").bind(id)); // another control password: what waited was locked with the old one
    for (const n of (request.headers.get("X-Done") || "").split(",").slice(0, WAITING * 2)) if (HEX.test(n)) todo.push(db.prepare("DELETE FROM cmd WHERE box = ? AND n = ?").bind(id, n));
    if (todo.length) await db.batch(todo);
    const l = await db.prepare("SELECT n, body FROM cmd WHERE box = ? ORDER BY at LIMIT ?").bind(id, WAITING).all();
    return say(200, { now, cmds: l.results.map((x) => ({ n: x.n, b: b64(x.body) })) });
  }

  // The phone, with the control password's proof.
  if (m !== "POST" && m !== "DELETE") return no(405, "not allowed");
  if (!box) return no(404, "not found");
  if (box.lock > now) return no(429, "too many wrong tries");
  const c = request.headers.get("X-Control") || "";
  if (!TOKEN.test(c) || (await sha(c)) !== box.ctl) {
    await db.prepare("UPDATE box SET lock = CASE WHEN fails + 1 >= ?2 THEN ?3 ELSE 0 END, fails = CASE WHEN fails + 1 >= ?2 THEN 0 ELSE fails + 1 END WHERE id = ?1").bind(id, TRIES, now + LOCK).run();
    return no(403, "refused");
  }
  if (box.fails) await db.prepare("UPDATE box SET fails = 0 WHERE id = ?").bind(id).run();
  if (q.has("check")) return say(200);
  const n = q.get("n") || "";
  if (!HEX.test(n)) return no(400, "no number");
  if (m === "DELETE") { const r = await db.prepare("DELETE FROM cmd WHERE box = ? AND n = ?").bind(id, n).run(); return say(200, { ok: true, gone: !!(r.meta && r.meta.changes) }); }
  const body = await read(request, CMD);
  if (!body) return no(413, "too large");
  if (body.byteLength < 30 || new Uint8Array(body)[0] !== 1) return no(400, "not a command");
  const r = await db.prepare("INSERT INTO cmd (box, n, at, body) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM cmd WHERE box = ?1) < ?5 ON CONFLICT DO NOTHING").bind(id, n, now, body, WAITING).run();
  return r.meta && r.meta.changes ? say(200) : no(409, "too many waiting");
}
