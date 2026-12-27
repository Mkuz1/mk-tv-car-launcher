package com.mk.homedash;

import android.content.Context;
import android.util.Log;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TreeSet;

/**
 * The way each trip took, from the GPS fixes the trip computer already uses. Kept in the app's own
 * storage: the trip in progress point by point (the screen loses power with the car), finished ones by
 * month as {trip start: encoded polyline}, thinned to about 8 metres. The car and the phone page draw them.
 */
final class Routes {

    private static final int KEEP_MONTHS = 13;
    private static final double STEP_M = 25, THIN_M = 8;

    private static double lastLat = 1000, lastLon;
    private static long lastStart = 0;

    private Routes() { }

    private static File dir(Context c) { File d = new File(c.getFilesDir(), "routes"); d.mkdirs(); return d; }
    private static File now(Context c) { return new File(dir(c), "now.txt"); }
    private static File month(Context c, String m) { return new File(dir(c), m + ".json"); }
    static String key(long t) { return new SimpleDateFormat("yyyy-MM", Locale.US).format(new Date(t)); }

    static double metres(double la1, double lo1, double la2, double lo2) {
        double x = Math.toRadians(lo2 - lo1) * Math.cos(Math.toRadians((la1 + la2) / 2)), y = Math.toRadians(la2 - la1);
        return Math.sqrt(x * x + y * y) * 6371000;
    }

    /** A fix during the trip that began at start. */
    static synchronized void add(Context c, long start, double lat, double lon) {
        boolean fresh = start != lastStart;
        if (!fresh && metres(lastLat, lastLon, lat, lon) < STEP_M) return;
        try {
            File f = now(c);
            // After a restart the same trip goes on; anything else in the file belongs to an older trip.
            boolean same = !fresh || (f.exists() && read(f).startsWith(start + "\n"));
            try (FileOutputStream o = new FileOutputStream(f, same)) {
                o.write(((same ? "" : start + "\n") + String.format(Locale.US, "%.5f,%.5f\n", lat, lon)).getBytes("UTF-8"));
            }
            lastStart = start; lastLat = lat; lastLon = lon;
        } catch (Exception e) { Log.w("HomeDash", "route: " + e); }
    }

    /** The trip ended: thin its points and put them with the month's others (keep false: too short to count). */
    static synchronized void finish(Context c, long start, boolean keep) {
        try {
            String line = keep ? current(c, start) : "";
            if (!line.isEmpty()) {
                File f = month(c, key(start));
                JSONObject o = load(f).put(String.valueOf(start), line);
                write(f, o.toString());
                List<String> m = months(c);
                for (int i = 0; i < m.size() - KEEP_MONTHS; i++) month(c, m.get(i)).delete();
            }
            now(c).delete();
            lastStart = 0;
        } catch (Exception e) { Log.w("HomeDash", "route: " + e); }
    }

    /** The way so far of the trip in progress, thinned and encoded ("" if there is none). */
    static synchronized String current(Context c, long start) {
        try {
            File f = now(c);
            if (!f.exists()) return "";
            String[] l = read(f).split("\n");
            if (!l[0].equals(String.valueOf(start))) return "";
            List<double[]> p = new ArrayList<>();
            for (int i = 1; i < l.length; i++) {
                String[] x = l[i].split(",");
                try { if (x.length == 2) p.add(new double[] { Double.parseDouble(x[0]), Double.parseDouble(x[1]) }); }
                catch (NumberFormatException ignored) { } // power went while it was being written
            }
            return p.size() < 2 ? "" : encode(thin(p));
        } catch (Exception e) { return ""; }
    }

    /** Months with routes, oldest first. */
    static synchronized List<String> months(Context c) {
        TreeSet<String> s = new TreeSet<>();
        String[] n = dir(c).list();
        if (n != null) for (String x : n) if (x.matches("\\d{4}-\\d{2}\\.json")) s.add(x.substring(0, 7));
        return new ArrayList<>(s);
    }

    /** {trip start: encoded way} of one month. */
    static synchronized String json(Context c, String m) {
        return m.matches("\\d{4}-\\d{2}") ? load(month(c, m)).toString() : "{}";
    }

    /** start: one trip, or "all". */
    static synchronized void delete(Context c, String start) {
        try {
            if ("all".equals(start)) { for (String m : months(c)) month(c, m).delete(); return; }
            File f = month(c, key(Long.parseLong(start)));
            JSONObject o = load(f);
            if (o.remove(start) == null) return;
            if (o.length() == 0) f.delete(); else write(f, o.toString());
        } catch (Exception e) { Log.w("HomeDash", "route: " + e); }
    }

    /** Douglas-Peucker, without recursion (a long trip has thousands of points). */
    static List<double[]> thin(List<double[]> p) {
        int n = p.size();
        boolean[] keep = new boolean[n];
        keep[0] = keep[n - 1] = true;
        ArrayList<int[]> todo = new ArrayList<>();
        todo.add(new int[] { 0, n - 1 });
        while (!todo.isEmpty()) {
            int[] s = todo.remove(todo.size() - 1);
            double far = 0; int at = -1;
            for (int i = s[0] + 1; i < s[1]; i++) {
                double d = off(p.get(i), p.get(s[0]), p.get(s[1]));
                if (d > far) { far = d; at = i; }
            }
            if (far > THIN_M) { keep[at] = true; todo.add(new int[] { s[0], at }); todo.add(new int[] { at, s[1] }); }
        }
        List<double[]> out = new ArrayList<>();
        for (int i = 0; i < n; i++) if (keep[i]) out.add(p.get(i));
        return out;
    }

    private static double off(double[] p, double[] a, double[] b) {
        double k = Math.cos(Math.toRadians(a[0])), m = 111195;
        double px = (p[1] - a[1]) * k * m, py = (p[0] - a[0]) * m, bx = (b[1] - a[1]) * k * m, by = (b[0] - a[0]) * m, l = bx * bx + by * by;
        double t = l == 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / l));
        return Math.hypot(px - t * bx, py - t * by);
    }

    /** Google's encoded polyline format, 5 decimals. */
    static String encode(List<double[]> p) {
        StringBuilder s = new StringBuilder();
        long la = 0, lo = 0;
        for (double[] q : p) {
            long a = Math.round(q[0] * 1e5), o = Math.round(q[1] * 1e5);
            put(s, a - la); put(s, o - lo);
            la = a; lo = o;
        }
        return s.toString();
    }

    private static void put(StringBuilder s, long v) {
        v = v < 0 ? ~(v << 1) : v << 1;
        while (v >= 32) { s.append((char) ((32 | (v & 31)) + 63)); v >>= 5; }
        s.append((char) (v + 63));
    }

    private static JSONObject load(File f) {
        try { return f.exists() ? new JSONObject(read(f)) : new JSONObject(); } catch (Exception e) { return new JSONObject(); }
    }

    static String read(File f) throws Exception {
        try (InputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
            return o.toString("UTF-8");
        }
    }

    /** Written beside and then renamed, so losing power can't leave half a month. */
    private static void write(File f, String s) throws Exception {
        File t = new File(f.getPath() + ".new");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(s.getBytes("UTF-8")); o.getFD().sync(); }
        if (!t.renameTo(f)) throw new Exception("rename failed");
    }
}
