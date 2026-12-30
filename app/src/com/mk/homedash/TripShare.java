package com.mk.homedash;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Car: "Trips on my phone". Off until the driver turns it on and chooses a password. The trips, their
 * routes (one block a month), fuel log and monthly prices are encrypted here (AES-256-GCM) and only then sent; the website stores what
 * it can't read. The key comes from the password together with a secret that is only in the QR code
 * (after the # of the link, which browsers don't send), so reading the trips takes both. A separate
 * write token, which never leaves the car except to the site, is needed to change or delete them.
 *
 * Prefs ("tripshare", not readable by the page): secret, token, enc, at, sent, gone, and "m.2026-12" = what was last sent of that month's routes.
 */
final class TripShare {

    static String site = "https://mklnchr.pages.dev"; // changed only by tests
    static final int ROUNDS = 310000;
    private static final long EVERY_MS = 10 * 60000, RETRY_MS = 2 * 60000;

    private static final ExecutorService WORK = Executors.newSingleThreadExecutor();
    private static volatile long nextAt = 0;
    private static volatile boolean busy = false;
    private static volatile String error = "";

    private TripShare() { }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("tripshare", Context.MODE_PRIVATE); }

    static String b64(byte[] b) { return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING); }
    private static byte[] un64(String s) { return Base64.decode(s, Base64.URL_SAFE); }

    private static byte[] random(int n) { byte[] b = new byte[n]; new SecureRandom().nextBytes(b); return b; }

    private static byte[] join(String label, byte[] b) throws Exception {
        byte[] l = label.getBytes("UTF-8"), out = new byte[l.length + b.length];
        System.arraycopy(l, 0, out, 0, l.length);
        System.arraycopy(b, 0, out, l.length, b.length);
        return out;
    }

    /** Where the trips (part "") or a month's routes ("2026-12") are kept: worked out from the secret, which it doesn't give away. */
    static String id(byte[] secret, String part) throws Exception {
        byte[] h = MessageDigest.getInstance("SHA-256").digest(join("mk-trips-id" + part, secret));
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < 16; i++) s.append(String.format("%02x", h[i] & 0xff));
        return s.toString();
    }

    /** Arabic digits typed on the screen are the same password as 0-9 typed on the phone. */
    static String plain(String pass) {
        StringBuilder s = new StringBuilder();
        for (char ch : java.text.Normalizer.normalize(pass.trim(), java.text.Normalizer.Form.NFKC).toCharArray())
            s.append(ch >= '\u0660' && ch <= '\u0669' ? (char) ('0' + ch - '\u0660') : ch >= '\u06F0' && ch <= '\u06F9' ? (char) ('0' + ch - '\u06F0') : ch);
        return s.toString();
    }

    static byte[] key(String pass, byte[] secret) throws Exception {
        return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(new PBEKeySpec(plain(pass).toCharArray(), join("mk-trips-key", secret), ROUNDS, 256)).getEncoded();
    }

    /** Version byte, 12-byte nonce, ciphertext and tag. The place it's kept at is bound in. */
    static byte[] seal(byte[] key, String id, byte[] text) throws Exception {
        byte[] iv = random(12);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
        c.updateAAD(id.getBytes("UTF-8"));
        byte[] body = c.doFinal(text), out = new byte[13 + body.length];
        out[0] = 1;
        System.arraycopy(iv, 0, out, 1, 12);
        System.arraycopy(body, 0, out, 13, body.length);
        return out;
    }

    /** {on, url, at (last sent), busy, error: "" | offline | setup | refused | failed, gone: a deletion still to be sent}. */
    static String state(Context ctx) {
        try {
            SharedPreferences p = prefs(ctx);
            boolean on = p.contains("enc");
            return new JSONObject().put("on", on).put("busy", busy).put("error", error).put("at", p.getLong("at", 0)).put("gone", p.contains("gone"))
                    .put("url", on ? site + "/trips#" + p.getString("secret", "") : "").toString();
        } catch (Exception e) { return "{}"; }
    }

    /** Turns it on, or changes the password (the link stays the same; the old password stops working). */
    static void start(final Context c, final String pass, final Runnable done) {
        final Context ctx = c.getApplicationContext();
        busy = true; error = "";
        WORK.execute(new Runnable() {
            @Override public void run() {
                try {
                    SharedPreferences p = prefs(ctx);
                    boolean on = p.contains("enc");
                    byte[] secret = on ? un64(p.getString("secret", "")) : random(16);
                    byte[] enc = key(pass, secret);
                    SharedPreferences.Editor e = p.edit().putString("secret", b64(secret)).putString("enc", b64(enc)).remove("sent");
                    for (String m : sentMonths(p)) e.putString("m." + m, ""); // everything again, with the new password
                    if (!on) e.putString("token", b64(random(32))).putLong("at", 0);
                    e.commit();
                    Remote.changed();
                    send(ctx);
                } catch (Exception e) { error = "failed"; Log.w("HomeDash", "trips online: " + e); }
                busy = false;
                if (done != null) done.run();
            }
        });
    }

    /** Turns it off and deletes what the site has (later, if there's no internet now). */
    static void stop(final Context c, final Runnable done) {
        final Context ctx = c.getApplicationContext();
        busy = true; error = "";
        WORK.execute(new Runnable() {
            @Override public void run() {
                try {
                    SharedPreferences p = prefs(ctx);
                    if (p.contains("enc")) {
                        Remote.off(ctx);
                        byte[] secret = un64(p.getString("secret", ""));
                        String gone = p.getString("gone", ""), token = ":" + p.getString("token", ""), it = id(secret, "") + token;
                        for (String m : sentMonths(p)) it += "," + id(secret, m) + token;
                        p.edit().clear().putString("gone", gone.isEmpty() ? it : gone + "," + it).commit();
                    }
                    forget(ctx);
                } catch (Exception e) { Log.w("HomeDash", "trips online: " + e); }
                busy = false;
                if (done != null) done.run();
            }
        });
    }

    /** Called often (with GPS fixes and from the page); sends when something changed, at most every 10 minutes unless now. */
    static void tick(final Context c, boolean now, final Runnable done) {
        long t = android.os.SystemClock.elapsedRealtime();
        if (busy) { if (now) again = true; return; }
        if (!now && t < nextAt) return;
        nextAt = t + EVERY_MS;
        final Context ctx = c.getApplicationContext();
        final SharedPreferences p = prefs(ctx);
        if (!p.contains("enc") && !p.contains("gone")) return;
        busy = true;
        WORK.execute(new Runnable() {
            @Override public void run() {
                try {
                    if (p.contains("gone")) forget(ctx);
                    if (p.contains("enc")) send(ctx);
                } catch (Exception e) { error = "failed"; Log.w("HomeDash", "trips online: " + e); }
                if (!error.isEmpty()) nextAt = android.os.SystemClock.elapsedRealtime() + RETRY_MS;
                busy = false;
                if (again) { again = false; nextAt = 0; tick(ctx, true, done); }
                if (done != null) done.run();
            }
        });
    }
    private static volatile boolean again = false; // something changed while it was sending

    private static Object pref(SharedPreferences h, String k, Object none) {
        try {
            String v = h.getString(k, null);
            if (v == null || "null".equals(v)) return none;
            return new org.json.JSONTokener(v).nextValue();
        } catch (Exception e) { return none; }
    }

    private static java.util.List<String> sentMonths(SharedPreferences p) {
        java.util.List<String> l = new java.util.ArrayList<>();
        for (String k : p.getAll().keySet()) if (k.startsWith("m.")) l.add(k.substring(2));
        return l;
    }

    /** What the phone page shows, without the routes. */
    static JSONObject collect(Context ctx) throws Exception {
        SharedPreferences h = ctx.getSharedPreferences("home", Context.MODE_PRIVATE);
        return new JSONObject().put("v", 1).put("lang", pref(h, "car.lang", "en")).put("ccy", pref(h, "car.currency", "AED"))
                .put("type", String.valueOf(pref(h, "car.fuelType", "95"))).put("prices", pref(h, "car.fuelPrices", new JSONObject()))
                .put("fuel", pref(h, "car.fuel", new JSONArray())).put("gps", pref(h, "car.trips", new JSONArray()))
                .put("now", pref(h, "car.trip", JSONObject.NULL)).put("car", pref(h, "car.obdTrips", new JSONArray()));
    }

    private static void send(Context ctx) throws Exception {
        SharedPreferences p = prefs(ctx);
        JSONObject d = collect(ctx);
        String hash = b64(MessageDigest.getInstance("SHA-256").digest(d.toString().getBytes("UTF-8")));
        // Nothing new; still once a day, so the site knows the car is in use (it drops trips left for 13 months).
        long now = System.currentTimeMillis();
        if (hash.equals(p.getString("sent", "")) && Math.abs(now - p.getLong("at", 0)) < 24 * 3600000L) { error = ""; return; }
        byte[] secret = un64(p.getString("secret", ""));
        JSONArray list = new JSONArray(Routes.months(ctx));
        String live = key(d);
        if (!live.isEmpty() && !list.toString().contains(live)) list.put(live);
        int code = put(p, secret, "", d.put("at", now).put("routes", list).toString());
        // The routes, a month at a time: only the months that changed.
        for (String m : Routes.months(ctx)) if (code == 200 && !m.equals(live)) code = month(ctx, p, secret, m, null);
        if (code == 200 && !live.isEmpty()) code = month(ctx, p, secret, live, d.optJSONObject("now"));
        for (String m : sentMonths(p)) {
            if (code != 200 || list.toString().contains(m)) continue;
            code = http("DELETE", id(secret, m), p.getString("token", ""), null);
            if (code == 200) p.edit().remove("m." + m).commit();
        }
        error = code == 200 ? "" : code == 0 ? "offline" : code == 503 ? "setup" : code == 403 ? "refused" : "failed";
        if (code == 200) p.edit().putString("sent", hash).putLong("at", now).commit();
    }

    /** The month of the trip in progress ("" when there is none). */
    private static String key(JSONObject d) {
        JSONObject t = d.optJSONObject("now");
        return t == null || t.optLong("start") <= 0 ? "" : Routes.key(t.optLong("start"));
    }

    private static int month(Context ctx, SharedPreferences p, byte[] secret, String m, JSONObject now) throws Exception {
        JSONObject r = new JSONObject(Routes.json(ctx, m));
        if (now != null) {
            String way = Routes.current(ctx, now.optLong("start"));
            if (!way.isEmpty()) r.put(String.valueOf(now.optLong("start")), way);
        }
        String hash = b64(MessageDigest.getInstance("SHA-256").digest(r.toString().getBytes("UTF-8")));
        if (hash.equals(p.getString("m." + m, null))) return 200;
        int code = put(p, secret, m, r.toString());
        if (code == 200) p.edit().putString("m." + m, hash).commit();
        return code;
    }

    private static int put(SharedPreferences p, byte[] secret, String part, String text) throws Exception {
        String id = id(secret, part);
        return http("PUT", id, p.getString("token", ""), seal(un64(p.getString("enc", "")), id, text.getBytes("UTF-8")));
    }

    private static void forget(Context ctx) {
        SharedPreferences p = prefs(ctx);
        StringBuilder left = new StringBuilder();
        for (String s : p.getString("gone", "").split(",")) {
            int i = s.indexOf(':');
            if (i < 0) continue;
            int code = http("DELETE", s.substring(0, i), s.substring(i + 1), null);
            if (code != 200 && code != 403) left.append(left.length() > 0 ? "," : "").append(s);
        }
        if (left.length() == 0) p.edit().remove("gone").commit(); else p.edit().putString("gone", left.toString()).commit();
        error = left.length() == 0 ? "" : "offline";
    }

    /** The answer's status, or 0 without a connection. */
    private static int http(String method, String id, String token, byte[] body) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(site + "/api/trips/" + id).openConnection();
            c.setRequestMethod(method);
            c.setConnectTimeout(12000);
            c.setReadTimeout(20000);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("X-Write-Token", token);
            if (body != null) {
                c.setDoOutput(true);
                c.setFixedLengthStreamingMode(body.length);
                c.setRequestProperty("Content-Type", "application/octet-stream");
                try (OutputStream o = c.getOutputStream()) { o.write(body); }
            }
            return c.getResponseCode();
        } catch (Exception e) {
            Log.w("HomeDash", "trips online: " + e);
            return 0;
        } finally {
            if (c != null) c.disconnect();
        }
    }
}
