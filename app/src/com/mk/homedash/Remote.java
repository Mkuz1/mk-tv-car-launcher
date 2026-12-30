package com.mk.homedash;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.os.SystemClock;
import android.util.Base64;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.TimeUnit;

import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Car: "Control from my phone", an extra of "Trips on my phone" (TripShare). Off until the driver turns it
 * on and chooses a second password. While the car is on it leaves its state at the website (where it is,
 * car health, places and settings; locked with the trips password) and takes the phone's commands, which
 * are locked with the control password: only someone who knows it can make one, each works once, and it
 * must be for this car. The website can read neither.
 *
 * Music and volume are done here. The rest waits for the page (window.onRemote, remoteQueue, remoteDone),
 * which asks the driver or waits for the car to stop.
 *
 * Prefs ("remote", not readable by the page): on, cmd (key), ctl (hash of the proof the website checks),
 * queue, log, seen, loc, obd, gone.
 */
final class Remote {

    interface Page { /** Commands are waiting. On the main thread. */ void remoteNews(boolean fresh); void remoteState(); }

    static volatile Page page;
    static final int LOUDEST = 70; // percent: a phone can't turn it up further
    private static final long EVERY_S = 15, SEND_MS = 60000, IDLE_MS = 10 * 60000;

    private static ScheduledExecutorService work;
    private static volatile boolean force = true, busy = false;
    private static volatile String error = "";
    private static long sentAt = 0, stillAt = 0, wokeAt = 0;
    private static String sentSig = "";
    private static double sentLat, sentLon;

    private Remote() { }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("remote", Context.MODE_PRIVATE); }
    private static SharedPreferences trips(Context c) { return c.getSharedPreferences("tripshare", Context.MODE_PRIVATE); }
    private static byte[] un64(String s) { return Base64.decode(s, Base64.URL_SAFE); }
    private static byte[] sha(byte[] b) throws Exception { return MessageDigest.getInstance("SHA-256").digest(b); }
    private static byte[] join(String label, byte[] b) throws Exception {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        o.write(label.getBytes("UTF-8"));
        o.write(b);
        return o.toByteArray();
    }
    private static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x & 0xff)); return s.toString(); }

    /** The control password's key; from it come the key for commands and the proof for the website. */
    static byte[] key(String pass, byte[] secret) throws Exception {
        return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(new PBEKeySpec(TripShare.plain(pass).toCharArray(), join("mk-car-key", secret), TripShare.ROUNDS, 256)).getEncoded();
    }
    static byte[] commandKey(byte[] key) throws Exception { return sha(join("mk-car-cmd", key)); }
    static String proof(byte[] key) throws Exception { return TripShare.b64(sha(join("mk-car-auth", key))); }

    /** Is this the control password? The two must differ: the one that shows trips mustn't control the car. */
    static boolean isControl(Context c, String pass, byte[] secret) throws Exception {
        SharedPreferences p = prefs(c);
        return p.getBoolean("on", false) && TripShare.b64(commandKey(key(pass, secret))).equals(p.getString("cmd", ""));
    }

    /** From MainActivity, once the launcher is up; and after turning it on. */
    static synchronized void start(Context c) {
        final Context ctx = c.getApplicationContext();
        if (work == null) {
            if (!prefs(ctx).getBoolean("on", false) && !prefs(ctx).contains("gone")) return;
            work = Executors.newSingleThreadScheduledExecutor(new ThreadFactory() {
                @Override public Thread newThread(Runnable r) { Thread t = new Thread(r, "remote"); t.setDaemon(true); return t; }
            });
            work.scheduleWithFixedDelay(new Runnable() { @Override public void run() { tick(ctx); } }, 5, EVERY_S, TimeUnit.SECONDS);
        }
    }

    private static synchronized void run(Context c, Runnable r) {
        if (work == null) {
            work = Executors.newSingleThreadScheduledExecutor();
            final Context ctx = c.getApplicationContext();
            work.scheduleWithFixedDelay(new Runnable() { @Override public void run() { tick(ctx); } }, 5, EVERY_S, TimeUnit.SECONDS);
        }
        work.execute(r);
    }

    private static void tell() {
        new android.os.Handler(android.os.Looper.getMainLooper()).post(new Runnable() { @Override public void run() { Page p = page; if (p != null) p.remoteState(); } });
    }

    /** {on, can: trips are on, busy, error: "" | same | offline | setup | refused | failed, at: last contact, log}. */
    static String state(Context ctx) {
        try {
            SharedPreferences p = prefs(ctx);
            return new JSONObject().put("on", p.getBoolean("on", false)).put("can", trips(ctx).contains("enc")).put("busy", busy).put("error", error)
                    .put("at", p.getLong("at", 0)).put("log", new JSONArray(p.getString("log", "[]"))).toString();
        } catch (Exception e) { return "{}"; }
    }

    /** Turns it on, or changes the control password. */
    static void on(Context c, final String pass) {
        final Context ctx = c.getApplicationContext();
        busy = true; error = "";
        run(ctx, new Runnable() {
            @Override public void run() {
                try {
                    SharedPreferences t = trips(ctx);
                    if (t.contains("enc")) {
                        byte[] secret = un64(t.getString("secret", ""));
                        if (TripShare.b64(TripShare.key(pass, secret)).equals(t.getString("enc", ""))) error = "same";
                        else {
                            byte[] k = key(pass, secret);
                            prefs(ctx).edit().putBoolean("on", true).putString("cmd", TripShare.b64(commandKey(k))).putString("ctl", hex(sha(proof(k).getBytes("UTF-8")))).remove("queue").commit();
                            force = true;
                            sync(ctx);
                        }
                    }
                } catch (Exception e) { error = "failed"; Log.w("HomeDash", "remote: " + e); }
                busy = false;
                tell();
            }
        });
    }

    /** Turns it off and removes what the website has (later, if there's no internet now). Also when trips are turned off. */
    static void off(Context c) {
        final Context ctx = c.getApplicationContext();
        SharedPreferences p = prefs(ctx), t = trips(ctx);
        if (!p.getBoolean("on", false)) return;
        error = "";
        try {
            String gone = TripShare.id(un64(t.getString("secret", "")), "car") + ":" + t.getString("token", "");
            p.edit().clear().putString("gone", p.contains("gone") ? p.getString("gone", "") + "," + gone : gone).commit();
        } catch (Exception e) { p.edit().clear().commit(); }
        run(ctx, new Runnable() { @Override public void run() { forget(ctx); tell(); } });
    }

    private static void forget(Context ctx) {
        SharedPreferences p = prefs(ctx);
        StringBuilder left = new StringBuilder();
        for (String s : p.getString("gone", "").split(",")) {
            int i = s.indexOf(':');
            if (i < 0) continue;
            int code = http("DELETE", s.substring(0, i), s.substring(i + 1), null, null, null).code;
            if (code != 200 && code != 403) left.append(left.length() > 0 ? "," : "").append(s);
        }
        if (left.length() == 0) p.edit().remove("gone").commit(); else p.edit().putString("gone", left.toString()).commit();
    }

    /** Something changed that the phone should see soon. */
    static void changed() { force = true; }

    private static void tick(Context ctx) {
        try {
            if (prefs(ctx).contains("gone")) forget(ctx);
            if (prefs(ctx).getBoolean("on", false) && trips(ctx).contains("enc")) sync(ctx);
        } catch (Throwable e) { error = "failed"; Log.w("HomeDash", "remote: " + e); }
    }

    /* ---------- What the phone sees ---------- */

    private static Object pref(SharedPreferences h, String k, Object none) {
        try {
            String v = h.getString(k, null);
            return v == null || "null".equals(v) ? none : new org.json.JSONTokener(v).nextValue();
        } catch (Exception e) { return none; }
    }

    private static JSONObject collect(Context ctx) throws Exception {
        SharedPreferences h = ctx.getSharedPreferences("home", Context.MODE_PRIVATE), p = prefs(ctx);
        JSONObject o = new JSONObject().put("v", 1).put("lang", pref(h, "car.lang", "en"));
        // Where it is now, or where it was last: also right after the car is switched on in a garage.
        if (CarLocation.fixAt > 0 && (CarLocation.lat != 0 || CarLocation.lon != 0)) {
            JSONObject l = new JSONObject().put("lat", Math.round(CarLocation.lat * 1e5) / 1e5).put("lon", Math.round(CarLocation.lon * 1e5) / 1e5)
                    .put("at", CarLocation.fixAt).put("kmh", Math.round(CarLocation.speed * 3.6));
            o.put("loc", l);
            p.edit().putString("loc", l.toString()).apply();
        } else if (p.contains("loc")) o.put("loc", new JSONObject(p.getString("loc", "{}")).put("kmh", 0));
        // Car health: the last readings there were, whether the adapter answers now or not.
        JSONObject b = new JSONObject(Bridge.obdState), v = b.optJSONObject("values");
        if (v != null && v.length() > 0) {
            JSONObject keep = new JSONObject();
            for (String k : new String[] {"status", "values", "codes", "mil", "at", "cfg"}) if (b.has(k)) keep.put(k, b.get(k));
            p.edit().putString("obd", keep.toString()).apply();
            o.put("obd", keep);
        } else if (p.contains("obd")) o.put("obd", new JSONObject(p.getString("obd", "{}")).put("status", b.optString("status", "")));
        JSONObject m = new JSONObject(Bridge.mediaState == null || Bridge.mediaState.isEmpty() ? "{}" : Bridge.mediaState);
        if (m.has("pkg")) o.put("media", new JSONObject().put("title", m.optString("title")).put("artist", m.optString("artist")).put("playing", m.optInt("state") == 3));
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        o.put("vol", Math.round(100f * am.getStreamVolume(AudioManager.STREAM_MUSIC) / Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)))).put("volMax", LOUDEST);
        o.put("set", new JSONObject().put("favs", pref(h, "car.favs", new JSONObject())).put("places", pref(h, "car.places", new JSONArray()))
                .put("limit", pref(h, "car.speedLimit", 0)).put("papers", pref(h, "car.papers", new JSONObject())).put("serviceKm", pref(h, "car.serviceKm", 0))
                .put("odo", pref(h, "car.odoBase", JSONObject.NULL)).put("gpsKm", CarLocation.gpsKm).put("ccy", pref(h, "car.currency", "AED"))
                .put("fuelType", String.valueOf(pref(h, "car.fuelType", "95"))).put("prices", pref(h, "car.fuelPrices", new JSONObject())));
        String r = Bridge.report(ctx), last = Crash.last(ctx);
        o.put("report", (last.isEmpty() ? r : last + "\n\n" + r)).put("ver", Updater.installedName(ctx, ctx.getPackageName())).put("helper", Updater.installedName(ctx, SplitReceiver.PACKAGE));
        o.put("log", new JSONArray(p.getString("log", "[]")));
        return o;
    }

    /** What makes a new report worth sending: not the seconds, or a needle that trembles. */
    private static String sig(JSONObject o) throws Exception {
        JSONObject s = new JSONObject(o.toString());
        s.remove("report");
        JSONObject l = s.optJSONObject("loc"), b = s.optJSONObject("obd");
        if (l != null) l.put("lat", Math.round(l.optDouble("lat") * 1e3)).put("lon", Math.round(l.optDouble("lon") * 1e3)).put("kmh", l.optInt("kmh") > 5).remove("at");
        if (b != null) {
            b.remove("at");
            JSONObject v = b.optJSONObject("values");
            if (v != null) b.put("values", Math.round(v.optDouble("fuel", 0)) + "/" + Math.round(v.optDouble("coolant", 0) / 5) + "/" + Math.round(v.optDouble("battery", 0) * 5));
        }
        JSONObject set = s.optJSONObject("set");
        if (set != null) set.remove("gpsKm");
        return s.toString();
    }

    /* ---------- To and from the website ---------- */

    private static void sync(final Context ctx) throws Exception {
        SharedPreferences p = prefs(ctx), t = trips(ctx);
        byte[] secret = un64(t.getString("secret", ""));
        String id = TripShare.id(secret, "car"), token = t.getString("token", "");
        long now = SystemClock.elapsedRealtime();
        // It has just stopped, somewhere new: that's where it's parked, and the next thing may be the key turned off.
        boolean still = CarLocation.speed < 1;
        if (!still) stillAt = 0; else if (stillAt == 0) stillAt = now;
        boolean parked = still && now - stillAt >= 10000 && CarLocation.fixAt > 0 && Math.hypot(CarLocation.lat - sentLat, CarLocation.lon - sentLon) > 0.0002;
        JSONObject o = collect(ctx);
        String s = sig(o);
        boolean f = force, send = f || sentAt == 0 || parked || (now - sentAt >= SEND_MS && !s.equals(sentSig)) || now - sentAt >= IDLE_MS;
        double la = CarLocation.lat, lo = CarLocation.lon;
        byte[] body = send ? TripShare.seal(un64(t.getString("enc", "")), id, o.put("at", System.currentTimeMillis()).toString().getBytes("UTF-8")) : new byte[0];
        force = false;
        String done = p.getString("done", "");
        Answer a = http("POST", id, token, p.getString("ctl", ""), done, body);
        String was = error;
        error = a.code == 200 ? "" : a.code == 0 ? "offline" : a.code == 503 ? "setup" : a.code == 403 ? "refused" : "failed";
        if (a.code != 200) { force = f || send || a.code == 409; if (!error.equals(was)) tell(); return; }
        if (send) { sentAt = now; sentSig = s; sentLat = la; sentLon = lo; }
        p.edit().remove("done").putLong("at", System.currentTimeMillis()).apply();
        if (!error.equals(was)) tell();
        JSONObject r = new JSONObject(a.text);
        JSONArray l = r.optJSONArray("cmds");
        boolean fresh = false;
        for (int i = 0; l != null && i < l.length(); i++) fresh |= take(ctx, id, l.getJSONObject(i), r.optLong("now"));
        if (l != null && l.length() > 0) { force = true; tell(); }
        final boolean news = fresh;
        if (new JSONArray(p.getString("queue", "[]")).length() > 0 && (fresh || now - wokeAt > 60000)) {
            wokeAt = now;
            new android.os.Handler(android.os.Looper.getMainLooper()).post(new Runnable() { @Override public void run() { Page g = page; if (g != null) g.remoteNews(news); } });
        }
        if (l != null && l.length() > 0) work.schedule(new Runnable() { @Override public void run() { tick(ctx); } }, 2, TimeUnit.SECONDS); // the answer to the phone
    }

    /** Opens one command. True when it now waits for the page. */
    private static boolean take(Context ctx, String id, JSONObject x, long now) {
        SharedPreferences p = prefs(ctx);
        String n = x.optString("n");
        if (!n.matches("[0-9a-f]{16}")) return false;
        p.edit().putString("done", p.getString("done", "").isEmpty() ? n : p.getString("done", "") + "," + n).commit();
        String seen = p.getString("seen", "");
        if (seen.contains(n)) return false; // each one works once
        seen = n + " " + seen;
        p.edit().putString("seen", seen.length() > 17 * 600 ? seen.substring(0, 17 * 600) : seen).commit();
        JSONObject c;
        try {
            byte[] b = Base64.decode(x.optString("b"), Base64.DEFAULT);
            Cipher g = Cipher.getInstance("AES/GCM/NoPadding");
            g.init(Cipher.DECRYPT_MODE, new SecretKeySpec(un64(p.getString("cmd", "")), "AES"), new GCMParameterSpec(128, b, 1, 12));
            g.updateAAD((id + ":" + n).getBytes("UTF-8"));
            c = new JSONObject(new String(g.doFinal(b, 13, b.length - 13), "UTF-8"));
        } catch (Exception e) { log(ctx, n, "?", "refused", ""); return false; }
        String k = c.optString("k"), name = "set".equals(k) ? "set." + c.optString("what").replaceAll("[^a-zA-Z]", "") : k;
        if (now > c.optLong("exp")) { log(ctx, n, name, "late", what(c)); return false; }
        try {
            if ("refresh".equals(k)) { force = true; return false; }
            if ("media".equals(k)) {
                String m = c.optString("cmd");
                boolean ok = m.matches("toggle|play|pause|next|previous");
                if (ok) Bridge.media(ctx, m, 0);
                log(ctx, n, k, ok ? "done" : "refused", ok ? (what(c).isEmpty() ? m : what(c)) : "");
                return false;
            }
            if ("volume".equals(k)) {
                AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                int v = Math.max(0, Math.min(LOUDEST, c.optInt("v")));
                am.setStreamVolume(AudioManager.STREAM_MUSIC, (int) (v * am.getStreamMaxVolume(AudioManager.STREAM_MUSIC) / 100f), 0);
                log(ctx, n, k, "done", v + "%");
                return false;
            }
            if (!k.matches("dest|msg|set|update")) { log(ctx, n, "?", "refused", ""); return false; }
            JSONArray q = new JSONArray(p.getString("queue", "[]"));
            p.edit().putString("queue", q.put(c.put("n", n)).toString()).commit();
            log(ctx, n, name, "waiting", what(c));
            return true;
        } catch (Exception e) { log(ctx, n, k, "refused", ""); return false; }
    }

    /** A few words for the list of commands. */
    private static String what(JSONObject c) {
        String s = c.optString("d", c.optString("text", ""));
        return s.length() > 60 ? s.substring(0, 60) : s;
    }

    private static synchronized void log(Context ctx, String n, String k, String st, String d) {
        try {
            SharedPreferences p = prefs(ctx);
            JSONArray l = new JSONArray(p.getString("log", "[]")), out = new JSONArray();
            JSONObject e = null;
            for (int i = 0; i < l.length(); i++) if (n.equals(l.getJSONObject(i).optString("n"))) e = l.getJSONObject(i);
            boolean add = e == null;
            if (add) e = new JSONObject().put("n", n).put("k", k).put("d", d);
            e.put("st", st).put("at", System.currentTimeMillis());
            if (add) out.put(e);
            for (int i = 0; i < l.length() && out.length() < 30; i++) out.put(l.getJSONObject(i));
            p.edit().putString("log", out.toString()).commit();
        } catch (Exception x) { Log.w("HomeDash", "remote log: " + x); }
    }

    /* ---------- The page ---------- */

    static String queue(Context ctx) { return prefs(ctx).getString("queue", "[]"); }

    /** The page dealt with a command: done, no (the driver said no) or refused (it made no sense). */
    static synchronized void done(Context ctx, String n, String st) {
        try {
            SharedPreferences p = prefs(ctx);
            JSONArray q = new JSONArray(p.getString("queue", "[]")), left = new JSONArray();
            for (int i = 0; i < q.length(); i++) if (!n.equals(q.getJSONObject(i).optString("n"))) left.put(q.getJSONObject(i));
            if (left.length() == q.length()) return;
            p.edit().putString("queue", left.toString()).commit();
            log(ctx, n, "", st, "");
            force = true;
        } catch (Exception e) { Log.w("HomeDash", "remote done: " + e); }
    }

    private static final class Answer { int code; String text = ""; }

    private static Answer http(String method, String id, String token, String ctl, String done, byte[] body) {
        Answer a = new Answer();
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(TripShare.site + "/api/car/" + id + ("POST".equals(method) ? "?car=1" : "")).openConnection();
            c.setRequestMethod(method);
            c.setConnectTimeout(10000);
            c.setReadTimeout(15000);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("X-Write-Token", token);
            if (ctl != null) c.setRequestProperty("X-Control-Hash", ctl);
            if (done != null && !done.isEmpty()) c.setRequestProperty("X-Done", done);
            if (body != null) {
                c.setDoOutput(true);
                c.setFixedLengthStreamingMode(body.length);
                c.setRequestProperty("Content-Type", "application/octet-stream");
                try (OutputStream o = c.getOutputStream()) { o.write(body); }
            }
            int code = c.getResponseCode();
            if (code == 200) try (InputStream i = c.getInputStream()) {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] b = new byte[8192];
                for (int n; (n = i.read(b)) > 0 && o.size() < 1 << 20; ) o.write(b, 0, n);
                a.text = o.toString("UTF-8");
            }
            a.code = code;
        } catch (Exception e) {
            Log.w("HomeDash", "remote: " + e);
            a.code = 0;
        } finally {
            if (c != null) c.disconnect();
        }
        return a;
    }
}
