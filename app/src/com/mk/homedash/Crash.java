package com.mk.homedash;

import android.app.ActivityManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Remembers the last error that closed the app (or its page, or a worker), on this device only, so
 * it can be read in MK settings, About. Also counts restarts: an app that keeps restarting comes
 * back in safe mode (the car page then leaves out the map and the car readings).
 */
final class Crash {

    private static final int MANY = 3;
    private static final long WINDOW_MS = 3 * 60000;

    private static boolean installed;
    /** True when this start is at least the third within three minutes. */
    static volatile boolean safe = false;

    private Crash() { }

    /** Once per process, before anything else. */
    static synchronized void install(Context c) {
        if (installed) return;
        installed = true;
        final Context ctx = c.getApplicationContext() == null ? c : c.getApplicationContext();
        final Thread.UncaughtExceptionHandler before = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            @Override public void uncaughtException(Thread t, Throwable e) {
                note(ctx, "closed (" + t.getName() + ")", e);
                if (before != null) before.uncaughtException(t, e);
            }
        });
        countStart(ctx);
        watchMain(ctx);
    }

    /**
     * Notes this start and why the one before it ended, as far as an app can tell: the screen or
     * Android itself restarted, the app was updated, it had an error or froze, or Android closed it.
     * Only the last three count towards safe mode.
     */
    private static void countStart(Context ctx) {
        try {
            SharedPreferences p = prefs(ctx);
            long now = System.currentTimeMillis(), up = SystemClock.elapsedRealtime();
            int boot = Settings.Global.getInt(ctx.getContentResolver(), "boot_count", 0);
            long updated = 0;
            try { updated = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).lastUpdateTime; } catch (Exception ignored) { }
            String why;
            if (!p.contains("boot")) why = "first start";
            else if (updated != p.getLong("updated", 0)) why = "updated";
            else if (up < p.getLong("up", 0)) why = "the screen was switched on";
            else if (boot != p.getInt("boot", 0)) why = "ANDROID RESTARTED";
            else if (p.getBoolean("failed", false)) why = "error or freeze (above)";
            else why = "CLOSED BY ANDROID, " + p.getString("state", "?");
            boolean ours = why.startsWith("CLOSED") || why.startsWith("error");

            StringBuilder keep = new StringBuilder();
            int n = 1;
            for (String s : p.getString("starts", "").split(",")) {
                if (s.isEmpty() || !ours) continue;
                long at = Long.parseLong(s);
                if (now - at < 0 || now - at > WINDOW_MS) continue;
                keep.append(s).append(',');
                n++;
            }
            safe = n >= MANY;
            String line = new SimpleDateFormat("dd MMM HH:mm:ss", Locale.US).format(new Date(now)) + "  " + why + "  [on " + up / 60000 + " min, " + memory(ctx) + "]";
            String log = line;
            int lines = 1;
            for (String l : p.getString("log", "").split("\n")) if (!l.isEmpty() && lines++ < 6) log += "\n" + l;
            p.edit().putString("starts", keep.toString() + now).putString("log", log).putLong("up", up).putInt("boot", boot)
                    .putLong("updated", updated).putBoolean("failed", false).putString("state", "just started").commit();
            if (safe && now - p.getLong("at", 0) > WINDOW_MS) note(ctx, "restarted " + n + " times in 3 minutes: " + why, null);
        } catch (Exception e) {
            Log.w("HomeDash", "starts: " + e);
        }
    }

    /** What the app was doing, for the reason above. */
    static void state(Context ctx, String what) {
        try { prefs(ctx).edit().putString("state", what).apply(); } catch (Exception ignored) { }
    }

    /** The last few starts, newest first, each on its own line ("" if none). */
    static String starts(Context ctx) {
        String l = prefs(ctx).getString("log", "");
        return l.isEmpty() ? "" : "\n" + l;
    }

    static String memory(Context ctx) {
        try {
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
            ((ActivityManager) ctx.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(m);
            return "memory " + (m.availMem >> 20) + " of " + (m.totalMem >> 20) + " MB free" + (m.lowMemory ? ", LOW" : "");
        } catch (Exception e) { return "memory ?"; }
    }

    static volatile boolean watch = true; // off in tests

    /** Notes where the app is stuck when its main thread hasn't answered for 10 seconds (Android then closes it without an error). */
    private static void watchMain(final Context ctx) {
        if (!watch) return;
        final Handler main = new Handler(Looper.getMainLooper());
        final long[] answered = {SystemClock.uptimeMillis()};
        final Runnable tick = new Runnable() { @Override public void run() { answered[0] = SystemClock.uptimeMillis(); } };
        Thread t = new Thread("mk-watch") {
            @Override public void run() {
                boolean told = false;
                while (true) {
                    long before = SystemClock.uptimeMillis();
                    main.post(tick);
                    try { Thread.sleep(5000); } catch (InterruptedException e) { return; }
                    long now = SystemClock.uptimeMillis();
                    if (now - before > 9000) { answered[0] = now; continue; } // the whole device was busy or asleep
                    if (now - answered[0] < 10000) { told = false; continue; }
                    main.removeCallbacks(tick);
                    if (told) continue;
                    told = true;
                    Throwable where = new Throwable("main thread stuck");
                    where.setStackTrace(Looper.getMainLooper().getThread().getStackTrace());
                    note(ctx, "froze", where);
                }
            }
        };
        t.setDaemon(true);
        t.setPriority(Thread.MIN_PRIORITY);
        t.start();
    }

    /** Written at once (commit): the process may be about to end. */
    static void note(Context ctx, String what, Throwable e) {
        try {
            StringBuilder sb = new StringBuilder();
            String v = "";
            try { v = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionName; } catch (Exception ignored) { }
            sb.append(new SimpleDateFormat("dd MMM HH:mm:ss", Locale.US).format(new Date())).append("  ").append(v).append("  ").append(what);
            int lines = 0;
            for (Throwable t = e; t != null && lines < 14; t = t.getCause()) {
                sb.append('\n').append(t.toString());
                lines++;
                for (StackTraceElement s : t.getStackTrace()) {
                    if (lines >= 14) break;
                    sb.append("\n  ").append(s.getClassName().replace("com.mk.homedash.", "")).append('.').append(s.getMethodName())
                            .append(':').append(s.getLineNumber());
                    lines++;
                }
            }
            String text = sb.length() > 1500 ? sb.substring(0, 1500) : sb.toString();
            Log.e("HomeDash", text);
            prefs(ctx).edit().putString("last", text).putLong("at", System.currentTimeMillis())
                    .putBoolean("failed", e != null).commit();
        } catch (Throwable ignored) { }
    }

    static String last(Context ctx) { return prefs(ctx).getString("last", ""); }

    private static SharedPreferences prefs(Context ctx) { return ctx.getSharedPreferences("crash", 0); }
}
