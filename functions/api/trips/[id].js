/* Storage for "Trips on my phone" (TripShare.java in the car, site/trips.html on the phone).
   Holds encrypted blocks (a car's trips, and one per month of routes); the key never reaches this server.
   Needs a KV namespace bound to the Pages project as TRIPS (Cloudflare dashboard: mklnchr, Settings, Bindings).
   The first PUT to an address sets its write token (kept as a hash); later PUT and DELETE need the same one. */
const MAX = 4 * 1024 * 1024, KEEP = 400 * 86400; // 4 MB; dropped 13 months after the car last sent
const HEAD = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };
const say = (status, error) => new Response(JSON.stringify(error ? { error } : { ok: true }), { status, headers: { ...HEAD, "Content-Type": "application/json" } });

async function sha(text) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequest({ request, env, params }) {
  if (!env.TRIPS) return say(503, "storage is not set up");
  if (!/^[0-9a-f]{32}$/.test(params.id)) return say(404, "not found");
  const key = "t:" + params.id;

  if (request.method === "GET") {
    const v = await env.TRIPS.get(key, "arrayBuffer");
    return v ? new Response(v, { headers: { ...HEAD, "Content-Type": "application/octet-stream" } }) : say(404, "not found");
  }
  if (request.method !== "PUT" && request.method !== "DELETE") return say(405, "not allowed");

  const token = request.headers.get("X-Write-Token") || "";
  if (!/^[\w-]{43}$/.test(token)) return say(403, "refused");
  const hash = await sha(token), old = await env.TRIPS.getWithMetadata(key, "stream");
  if (old.value) await old.value.cancel();
  if (old.metadata && old.metadata.h !== hash) return say(403, "refused");

  if (request.method === "DELETE") { await env.TRIPS.delete(key); return say(200); }
  if (+(request.headers.get("Content-Length") || 0) > MAX) return say(413, "too large");
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX) return say(413, "too large");
  if (body.byteLength < 30 || new Uint8Array(body)[0] !== 1) return say(400, "not a trips file");
  await env.TRIPS.put(key, body, { metadata: { h: hash }, expirationTtl: KEEP });
  return say(200);
}
