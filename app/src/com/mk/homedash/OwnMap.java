package com.mk.homedash;

import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.util.Log;
import android.webkit.WebResourceResponse;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.zip.GZIPInputStream;

/**
 * Car: the launcher's own map (car/assets/map). Gives the page its map data, from the downloaded area
 * when there is one, else from OpenFreeMap (kept for 30 days, so roads driven before also show without
 * internet); finds places; works out routes; and downloads areas (maps.yml builds them).
 */
final class OwnMap {

    static final String HOST = "mkmap.invalid"; // never leaves the device: Web answers it from here
    static String packs = "https://github.com/Mkuz1/mk-tv-car-launcher/releases/download/maps-1/"; // these are changed by tests only
    static String tiles = "https://tiles.openfreemap.org/planet";
    static String photon = "https://photon.komoot.io/";
    private static final long CACHE_AGE = 30L * 86400000, CACHE_MAX = 150L << 20;

    private OwnMap() { }

    /* ---------------- what the page asks for ---------------- */

    /** https://mkmap.invalid/t/z/x/y (map data) and /f/Regular/0-255.pbf (letters); null for anything else. Any thread. */
    static WebResourceResponse serve(final Context c, Uri u) {
        if (u == null || !HOST.equals(u.getHost())) return null;
        final List<String> p = u.getPathSegments();
        InputStream in = new ByteArrayInputStream(new byte[0]);
        try {
            if (p.size() == 4 && p.get(0).equals("t")) {
                final int z = Integer.parseInt(p.get(1)), x = Integer.parseInt(p.get(2)), y = Integer.parseInt(p.get(3));
                in = new Later() { @Override byte[] get() throws IOException { return tile(c, z, x, y); } };
            } else if (p.size() == 3 && p.get(0).equals("f") && p.get(1).matches("Regular|Bold") && p.get(2).matches("\\d+-\\d+\\.pbf")) {
                try { in = c.getAssets().open("map/font/" + p.get(1) + "/" + p.get(2)); } catch (IOException missing) { /* letters we don't carry: left out */ }
            }
        } catch (NumberFormatException ignored) { }
        Map<String, String> h = new HashMap<>();
        h.put("Access-Control-Allow-Origin", "*");
        h.put("Cache-Control", "no-store");
        return new WebResourceResponse("application/x-protobuf", null, 200, "OK", h, in);
    }

    /** Fetched on the first read, so that the thread asking isn't held up. */
    private abstract static class Later extends InputStream {
        private InputStream in;
        abstract byte[] get() throws IOException;
        private InputStream in() throws IOException { if (in == null) in = new ByteArrayInputStream(get()); return in; }
        @Override public int read() throws IOException { return in().read(); }
        @Override public int read(byte[] b, int off, int n) throws IOException { return in().read(b, off, n); }
    }

    /** One square of the map, unpacked. Fails (so that the page asks again later) when it can't be had now. */
    static byte[] tile(Context c, int z, int x, int y) throws IOException {
        if (z < 0 || z > 14 || x < 0 || y < 0 || x >= 1 << z || y >= 1 << z) return new byte[0];
        // Far out, an area's file shows only its own countries: the online map first there.
        if (z >= 7) { byte[] b = packTile(c, z, x, y); if (b != null) return b; }
        File f = new File(new File(c.getCacheDir(), "map"), z + "_" + x + "_" + y);
        boolean have = f.exists();
        if (!have || System.currentTimeMillis() - f.lastModified() > CACHE_AGE) {
            try {
                byte[] b = online(c) ? onlineTile(c, z, x, y) : null;
                if (b != null) {
                    f.getParentFile().mkdirs();
                    File t = File.createTempFile("square", null, f.getParentFile());
                    try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); }
                    t.renameTo(f);
                    trim(f.getParentFile());
                    return b;
                }
            } catch (IOException e) { Log.w("HomeDash", "map: " + e); }
        }
        if (have) try (FileInputStream in = new FileInputStream(f)) { return all(in); }
        byte[] b = packTile(c, z, x, y);
        if (b != null) return b;
        throw new IOException("no map here without internet");
    }

    private static double warmLat, warmLon;
    private static volatile boolean warming;

    /** While other apps are on screen: has the squares around the car ready in the store (every 700 m). */
    static void warm(final Context c, final double lat, final double lon, final Runnable done) {
        if (warming || Math.hypot((lat - warmLat) * 110540, (lon - warmLon) * 111320 * Math.cos(Math.toRadians(lat))) < 700) return;
        if ("\"google\"".equals(c.getSharedPreferences("home", Context.MODE_PRIVATE).getString("car.mapSrc", ""))) return;
        warming = true; warmLat = lat; warmLon = lon;
        done.run(); // the map moves at once; again when the squares are here (slow internet)
        new Thread(new Runnable() { @Override public void run() {
            try {
                int n = 1 << 14, x = (int) Math.floor((lon + 180) / 360 * n);
                double r = Math.toRadians(lat);
                int y = (int) Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n);
                for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) tile(c, 14, x + i, y + j);
            } catch (Exception e) { warmLat = 0; } // no internet: again with the next fix
            finally { warming = false; new android.os.Handler(android.os.Looper.getMainLooper()).post(done); }
        } }).start();
    }

    private static String template; // where today's online map is
    private static long templateAt;

    private static byte[] onlineTile(Context c, int z, int x, int y) throws IOException {
        String t;
        synchronized (OwnMap.class) {
            if (template == null || System.currentTimeMillis() - templateAt > 86400000L) {
                try {
                    template = new JSONObject(new String(fetch(tiles, 8000), "UTF-8")).getJSONArray("tiles").getString(0);
                    templateAt = System.currentTimeMillis();
                } catch (org.json.JSONException e) { throw new IOException(e.toString()); }
            }
            t = template;
        }
        try {
            return fetch(t.replace("{z}", "" + z).replace("{x}", "" + x).replace("{y}", "" + y), 12000);
        } catch (Gone e) {
            synchronized (OwnMap.class) { template = null; } // a new edition replaced it
            throw e;
        }
    }

    private static final class Gone extends IOException { Gone(String s) { super(s); } }

    private static int stored = 0;

    /** Keeps the store of online squares under its limit, oldest out first. */
    private static synchronized void trim(File dir) {
        if (stored++ % 300 != 0) return;
        File[] l = dir.listFiles();
        if (l == null) return;
        long sum = 0;
        for (File f : l) sum += f.length();
        if (sum < CACHE_MAX) return;
        final Map<File, Long> at = new HashMap<>();
        for (File f : l) at.put(f, f.lastModified());
        Arrays.sort(l, new Comparator<File>() { @Override public int compare(File a, File b) { return at.get(a).compareTo(at.get(b)); } });
        for (File f : l) { if (sum < CACHE_MAX * 3 / 4) break; sum -= f.length(); f.delete(); }
    }

    static boolean online(Context c) {
        try {
            NetworkInfo n = ((ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE)).getActiveNetworkInfo();
            return n != null && n.isConnected();
        } catch (Exception e) { return true; }
    }

    private static HttpURLConnection open(String url, int ms) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(Math.min(ms, 8000));
        h.setReadTimeout(ms);
        h.setRequestProperty("User-Agent", "MKCarLauncher/2 (+https://mklnchr.pages.dev)");
        return h;
    }

    static byte[] fetch(String url, int ms) throws IOException {
        HttpURLConnection h = open(url, ms);
        try {
            int s = h.getResponseCode();
            if (s == 204) return new byte[0];
            if (s == 404 || s == 410) throw new Gone(url + ": " + s);
            if (s != 200) throw new IOException(url + ": " + s);
            try (InputStream in = h.getInputStream()) { return unzip(all(in)); }
        } finally { h.disconnect(); }
    }

    private static byte[] all(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
        return o.toByteArray();
    }

    private static byte[] unzip(byte[] b) throws IOException {
        if (b.length < 2 || (b[0] & 255) != 0x1f || (b[1] & 255) != 0x8b) return b;
        try (InputStream in = new GZIPInputStream(new ByteArrayInputStream(b))) { return all(in); }
    }

    /* ---------------- downloaded areas ---------------- */

    /** An area on the device: its map file is open while the launcher runs. */
    private static final class Pack { JSONObject info; SQLiteDatabase db; double[] box; }

    private static List<Pack> loaded;

    static File dir(Context c) { File d = new File(c.getFilesDir(), "map"); d.mkdirs(); return d; }
    private static File roads(Context c) { File d = new File(dir(c), "roads"); d.mkdirs(); return d; }

    private static synchronized List<Pack> packs(Context c) {
        if (loaded != null) return loaded;
        List<Pack> l = new ArrayList<>();
        File[] fs = dir(c).listFiles();
        if (fs != null) for (File f : fs) {
            if (!f.getName().endsWith(".json")) continue;
            try {
                Pack p = new Pack();
                p.info = new JSONObject(read(f));
                p.db = SQLiteDatabase.openDatabase(new File(dir(c), p.info.getString("id") + ".mbtiles").getPath(), null,
                        SQLiteDatabase.OPEN_READONLY | SQLiteDatabase.NO_LOCALIZED_COLLATORS);
                JSONArray b = p.info.getJSONArray("box");
                p.box = new double[] { b.getDouble(0), b.getDouble(1), b.getDouble(2), b.getDouble(3) };
                l.add(p);
            } catch (Exception e) { Log.w("HomeDash", "map area " + f.getName() + ": " + e); }
        }
        // The smaller area first: it's the more detailed answer to "which one is this in".
        Collections.sort(l, new Comparator<Pack>() { @Override public int compare(Pack a, Pack b) {
            return Double.compare((a.box[2] - a.box[0]) * (a.box[3] - a.box[1]), (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]));
        } });
        return loaded = l;
    }

    private static synchronized void unload() {
        if (loaded != null) for (Pack p : loaded) p.db.close();
        loaded = null;
    }

    private static byte[] packTile(Context c, int z, int x, int y) {
        double n = 1 << z, lon = (x + 0.5) / n * 360 - 180, lat = Math.toDegrees(Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / n))));
        for (Pack p : packs(c)) {
            if (z >= 9 && (lon < p.box[0] || lon > p.box[2] || lat < p.box[1] || lat > p.box[3])) continue;
            try (Cursor q = p.db.rawQuery("SELECT tile_data FROM tiles WHERE zoom_level=" + z + " AND tile_column=" + x + " AND tile_row=" + ((1 << z) - 1 - y), null)) {
                if (q.moveToFirst()) return unzip(q.getBlob(0));
            } catch (Exception e) { Log.w("HomeDash", "map area: " + e); }
        }
        return null;
    }

    private static volatile String busy, error = "";
    private static volatile long done, total;
    private static volatile boolean stop;
    private static JSONObject list; // the areas there are, from the release

    /** {busy, done, total, error, cache, packs:[{id, en, ar, size, date, have, newer}]}; asks for the list when it isn't known (then tells the page). */
    static String state(final Context c, final Runnable changed) {
        try {
            final File kept = new File(dir(c), "areas");
            if (list == null && kept.exists()) try { list = new JSONObject(read(kept)); } catch (Exception ignored) { }
            if ((list == null || System.currentTimeMillis() - kept.lastModified() > 86400000L) && System.currentTimeMillis() - askedAt > 60000) {
                askedAt = System.currentTimeMillis();
                new Thread("mk-maps") { @Override public void run() {
                    try { String s = new String(fetch(packs + "maps.json", 15000), "UTF-8"); list = new JSONObject(s); write(kept, s); changed.run(); }
                    catch (Exception e) { Log.w("HomeDash", "map areas: " + e); }
                } }.start();
            }
            JSONObject o = new JSONObject().put("busy", busy == null ? "" : busy).put("done", done).put("total", total).put("error", error);
            JSONArray a = new JSONArray();
            Map<String, JSONObject> mine = new HashMap<>();
            for (Pack p : packs(c)) mine.put(p.info.getString("id"), p.info);
            JSONArray all = list == null ? new JSONArray() : list.getJSONArray("packs");
            Set<String> seen = new HashSet<>();
            for (int i = 0; i < all.length(); i++) {
                JSONObject p = all.getJSONObject(i), m = mine.get(p.getString("id"));
                seen.add(p.getString("id"));
                a.put(new JSONObject().put("id", p.getString("id")).put("en", p.getString("en")).put("ar", p.getString("ar")).put("size", size(p))
                        .put("date", m == null ? list.optString("date") : m.optString("date")).put("have", m != null)
                        .put("newer", m != null && !m.getJSONArray("files").toString().equals(p.getJSONArray("files").toString())));
            }
            for (Map.Entry<String, JSONObject> e : mine.entrySet()) if (!seen.contains(e.getKey()))
                a.put(new JSONObject().put("id", e.getKey()).put("en", e.getValue().getString("en")).put("ar", e.getValue().getString("ar")).put("size", size(e.getValue()))
                        .put("date", e.getValue().optString("date")).put("have", true).put("newer", false));
            return o.put("packs", a).toString();
        } catch (Exception e) { return "{\"packs\":[],\"busy\":\"\",\"error\":\"\"}"; }
    }
    private static volatile long askedAt;

    private static long size(JSONObject p) throws org.json.JSONException {
        long n = 0;
        JSONArray f = p.getJSONArray("files");
        for (int i = 0; i < f.length(); i++) n += f.getJSONObject(i).getLong("size");
        return n;
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ownmap", 0); }

    /** Goes on with a download that the screen or Android cut short. */
    static void resume(Context c, Runnable changed) {
        String id = prefs(c).getString("getting", "");
        if (!id.isEmpty()) get(c, id, changed);
    }

    static void halt(Context c) { stop = true; prefs(c).edit().remove("getting").apply(); }

    /** Downloads (or refreshes) an area. What's already here stays; an unfinished file goes on from where it was. */
    static synchronized void get(final Context c, final String id, final Runnable changed) {
        if (busy != null || !id.matches("[a-z]+")) return;
        busy = id;
        error = "";
        done = total = 0;
        stop = false;
        prefs(c).edit().putString("getting", id).apply();
        new Thread("mk-map-get") { @Override public void run() {
            try {
                String s = new String(fetch(packs + "maps.json", 15000), "UTF-8");
                list = new JSONObject(s);
                write(new File(dir(c), "areas"), s);
                JSONObject p = null;
                JSONArray all = list.getJSONArray("packs");
                for (int i = 0; i < all.length(); i++) if (all.getJSONObject(i).getString("id").equals(id)) p = all.getJSONObject(i);
                if (p == null) throw new IOException("no such area");
                total = size(p);
                JSONArray fs = p.getJSONArray("files");
                long need = 0;
                List<JSONObject> want = new ArrayList<>();
                for (int i = 0; i < fs.length(); i++) {
                    JSONObject f = fs.getJSONObject(i);
                    if (prefs(c).getString("sha." + f.getString("name"), "").equals(f.getString("sha256")) && file(c, f.getString("name")).length() == f.getLong("size")) { done += f.getLong("size"); continue; }
                    want.add(f);
                    need += f.getLong("size") - part(c, f).length();
                }
                if (dir(c).getUsableSpace() < need + (200L << 20)) { error = "space"; throw new IOException("not enough room"); }
                for (JSONObject f : want) download(c, f, changed);
                p.put("date", list.optString("date"));
                write(new File(dir(c), id + ".json"), p.toString());
                unload();
                prefs(c).edit().remove("getting").apply();
            } catch (Exception e) {
                Log.w("HomeDash", "map download: " + e);
                if (error.isEmpty()) error = stop ? "" : "net";
                if (error.equals("space")) prefs(c).edit().remove("getting").apply();
            } finally { busy = null; changed.run(); }
        } }.start();
    }

    private static File file(Context c, String name) { return new File(name.endsWith(".rd5") ? roads(c) : dir(c), name); }
    private static File part(Context c, JSONObject f) throws org.json.JSONException { return new File(dir(c), f.getString("sha256").substring(0, 16) + ".part"); }

    private static void download(Context c, JSONObject f, Runnable changed) throws Exception {
        String name = f.getString("name"), sha = f.getString("sha256");
        if (!name.matches("[A-Za-z0-9_]+\\.(mbtiles|rd5)")) throw new IOException("odd name");
        long size = f.getLong("size"), before = done, told = 0;
        File part = part(c, f);
        for (int tries = 0; part.length() < size; ) {
            if (stop) throw new IOException("stopped");
            long from = part.length();
            HttpURLConnection h = open(packs + name, 20000);
            try {
                h.setRequestProperty("Accept-Encoding", "identity");
                if (from > 0) h.setRequestProperty("Range", "bytes=" + from + "-");
                int s = h.getResponseCode();
                if (s != 200 && s != 206) throw new IOException(name + ": " + s);
                if (s == 200) from = 0;
                try (InputStream in = h.getInputStream(); FileOutputStream o = new FileOutputStream(part, from > 0)) {
                    byte[] b = new byte[65536];
                    for (int n; (n = in.read(b)) > 0; ) {
                        if (stop) throw new IOException("stopped");
                        o.write(b, 0, n);
                        from += n;
                        done = before + from;
                        tries = 0;
                        if (System.currentTimeMillis() - told > 1000) { told = System.currentTimeMillis(); changed.run(); }
                    }
                }
            } catch (IOException e) {
                if (stop || ++tries > 5) throw e;
                Thread.sleep(3000L * tries);
            } finally { h.disconnect(); }
        }
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(part)) {
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) d.update(b, 0, n);
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : d.digest()) hex.append(String.format(Locale.US, "%02x", b));
        if (!hex.toString().equals(sha)) { part.delete(); throw new IOException(name + ": damaged"); }
        synchronized (OwnMap.class) {
            unload(); // the file may be open
            File to = file(c, name);
            if (!part.renameTo(to)) throw new IOException("can't save " + name);
            prefs(c).edit().putString("sha." + name, sha).commit();
        }
        done = before + size;
    }

    static synchronized void drop(Context c, String id) {
        if (!id.matches("[a-z]+") || id.equals(busy)) return;
        unload();
        SharedPreferences.Editor e = prefs(c).edit();
        new File(dir(c), id + ".json").delete();
        new File(dir(c), id + ".mbtiles").delete();
        e.remove("sha." + id + ".mbtiles");
        // Roads another area still needs stay.
        Set<String> keep = new HashSet<>();
        try { for (Pack p : packs(c)) { JSONArray f = p.info.getJSONArray("files"); for (int i = 0; i < f.length(); i++) keep.add(f.getJSONObject(i).getString("name")); } } catch (Exception ignored) { }
        File[] r = roads(c).listFiles(), d = dir(c).listFiles();
        if (r != null) for (File f : r) if (!keep.contains(f.getName())) { f.delete(); e.remove("sha." + f.getName()); }
        if (d != null && busy == null) for (File f : d) if (f.getName().endsWith(".part")) f.delete();
        e.apply();
    }

    private static String read(File f) throws IOException { try (FileInputStream in = new FileInputStream(f)) { return new String(all(in), "UTF-8"); } }

    private static void write(File f, String s) throws IOException {
        File t = File.createTempFile("save", null, f.getParentFile());
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(s.getBytes("UTF-8")); }
        if (!t.renameTo(f)) throw new IOException("can't save " + f.getName());
    }

    /* ---------------- places ---------------- */

    /** A name as it's searched: small letters, one form of alef, ya and ta marbuta, no marks (tools/maps/places.py does the same). */
    static String norm(String s) {
        s = s.toLowerCase(Locale.ROOT).replaceAll("[\u064b-\u065f\u0670\u0640]", "").replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه').replace('ى', 'ي');
        return s.replaceAll("[^\\p{L}\\p{N}_]+", " ").trim();
    }

    private static double km(double lat1, double lon1, double lat2, double lon2) {
        return Math.hypot((lon2 - lon1) * 111.32 * Math.cos(Math.toRadians(lat1)), (lat2 - lat1) * 110.54);
    }

    /** Places whose name has every word of q, best first: [{n, ar, k, lat, lon}]. */
    static JSONArray search(Context c, String q, final double lat, final double lon, String lang) {
        List<Object[]> r = new ArrayList<>();
        String key = norm(q);
        if (key.isEmpty()) return new JSONArray();
        String[] w = key.split(" ");
        StringBuilder sql = new StringBuilder("SELECT name, ar, kind, lat, lon, rank, key FROM mk_places WHERE 1");
        String[] args = new String[w.length];
        for (int i = 0; i < w.length; i++) { sql.append(" AND key LIKE ?"); args[i] = "% " + w[i].replace("_", " ") + "%"; }
        for (Pack p : packs(c)) try (Cursor k = p.db.rawQuery(sql + " LIMIT 5000", args)) {
            while (k.moveToNext()) {
                double d = km(lat, lon, k.getDouble(3), k.getDouble(4));
                double score = k.getInt(5) + Math.log1p(d) * 1.4 + (k.getString(6).startsWith(" " + key) ? 0 : 2.5) + ((k.getString(6) + " ").contains(" " + key + " ") ? 0 : 1);
                add(r, k.getString(0), k.getString(1), k.getString(2), k.getDouble(3), k.getDouble(4), score);
            }
        } catch (Exception e) { Log.w("HomeDash", "search: " + e); }
        sort(r);
        if (r.size() < 8 && online(c)) try {
            online(r, photon + "api/?limit=15&lang=" + (lang.equals("ar") ? "default" : "en") + "&lat=" + lat + "&lon=" + lon + "&q=" + URLEncoder.encode(q, "UTF-8"), lat, lon, 100);
        } catch (Exception e) { Log.w("HomeDash", "search online: " + e); }
        return json(r, 20);
    }

    /** The nearest of a kind ("mosque", "fuel"), nearest first. */
    static JSONArray near(Context c, String kind, double lat, double lon) {
        List<Object[]> r = new ArrayList<>();
        for (double box = 0.08; box < 1.5 && r.size() < 12; box *= 3) {
            r.clear();
            for (Pack p : packs(c)) try (Cursor k = p.db.rawQuery("SELECT name, ar, kind, lat, lon FROM mk_places WHERE kind=? AND lat BETWEEN " + (lat - box) + " AND " + (lat + box)
                    + " AND lon BETWEEN " + (lon - box) + " AND " + (lon + box), new String[] { kind })) {
                while (k.moveToNext()) add(r, k.getString(0), k.getString(1), kind, k.getDouble(3), k.getDouble(4), km(lat, lon, k.getDouble(3), k.getDouble(4)));
            } catch (Exception e) { Log.w("HomeDash", "nearest: " + e); }
        }
        if (r.isEmpty() && online(c)) try {
            online(r, photon + "reverse?limit=20&radius=15&lat=" + lat + "&lon=" + lon + "&osm_tag=amenity:" + (kind.equals("mosque") ? "place_of_worship" : kind), lat, lon, 0);
        } catch (Exception e) { Log.w("HomeDash", "nearest online: " + e); }
        sort(r);
        return json(r, 20);
    }

    private static void online(List<Object[]> r, String url, double lat, double lon, double base) throws Exception {
        JSONArray f = new JSONObject(new String(fetch(url, 8000), "UTF-8")).getJSONArray("features");
        for (int i = 0; i < f.length(); i++) {
            JSONObject p = f.getJSONObject(i).getJSONObject("properties");
            JSONArray at = f.getJSONObject(i).getJSONObject("geometry").getJSONArray("coordinates");
            String k = p.optString("osm_value"), name = p.optString("name", p.optString("street", ""));
            // Photon doesn't say of which religion: the names that do are left out of the mosques.
            if (k.equals("place_of_worship")) {
                boolean other = norm(name).matches(".*(church|cathedral|chapel|temple|mandir|gurdwara|gurudwara|synagogue|parish|كنيسه|معبد|كاتدراييه).*");
                if (other && base == 0) continue;
                k = other ? "worship" : "mosque";
            }
            if (p.optString("osm_key").equals("highway")) k = "road";
            String town = p.optString("district", p.optString("city", ""));
            add(r, name, "", k, at.getDouble(1), at.getDouble(0), base > 0 ? base + i : km(lat, lon, at.getDouble(1), at.getDouble(0)), town);
        }
    }

    private static void add(List<Object[]> r, String n, String ar, String k, double lat, double lon, double score, String... town) {
        if (r.size() < 400) for (Object[] o : r) if (o[2].equals(k) && n != null && n.equals(o[0]) && km(lat, lon, (Double) o[3], (Double) o[4]) < 0.3) return;
        r.add(new Object[] { n == null ? "" : n, ar == null ? "" : ar, k, lat, lon, score, town.length > 0 ? town[0] : "" });
    }

    private static void sort(List<Object[]> r) {
        Collections.sort(r, new Comparator<Object[]>() { @Override public int compare(Object[] a, Object[] b) { return Double.compare((Double) a[5], (Double) b[5]); } });
    }

    private static JSONArray json(List<Object[]> r, int max) {
        JSONArray a = new JSONArray();
        try {
            for (Object[] o : r) { if (a.length() >= max) break; a.put(new JSONObject().put("n", o[0]).put("ar", o[1]).put("k", o[2]).put("lat", o[3]).put("lon", o[4]).put("town", o[6])); }
        } catch (org.json.JSONException ignored) { }
        return a;
    }

    /* ---------------- routes ---------------- */

    /**
     * A car route from the downloaded roads: {off: MkRoute's}, else {error: "net" (no roads here) or "none"}.
     * The online one is asked by the page (car.js): that service needs TLS 1.3, which Android has from 10 on
     * but the WebView has on Android 9 too.
     */
    static String route(Context c, double lat1, double lon1, int bearing, double lat2, double lon2) {
        boolean none = false;
        File[] r = roads(c).listFiles();
        if (r != null && r.length > 0) try {
            File p = new File(dir(c), "route");
            p.mkdirs();
            for (String n : new String[] { "car-vario.brf", "lookups.dat" }) {
                byte[] b;
                try (InputStream in = c.getAssets().open("map/" + n)) { b = all(in); }
                File f = new File(p, n);
                if (f.length() != b.length) try (FileOutputStream o = new FileOutputStream(f)) { o.write(b); }
            }
            synchronized (ROUTE) {
                try { return "{\"off\":" + btools.router.MkRoute.car(roads(c), new File(p, "car-vario.brf"), lon1, lat1, bearing, lon2, lat2, 60000) + "}"; }
                catch (IllegalStateException e) { if (bearing < 0) throw e; } // no way on in this direction: any direction
                return "{\"off\":" + btools.router.MkRoute.car(roads(c), new File(p, "car-vario.brf"), lon1, lat1, -1, lon2, lat2, 60000) + "}";
            }
        } catch (Throwable e) { Log.w("HomeDash", "route: " + e); none = true; } // also "out of memory" on a very long one
        return none ? "{\"error\":\"none\"}" : "{\"error\":\"net\"}";
    }
    private static final Object ROUTE = new Object();
}
