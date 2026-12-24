package com.mk.homedash;

import android.content.Context;
import android.content.SharedPreferences;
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
    }

    private static void countStart(Context ctx) {
        try {
            SharedPreferences p = prefs(ctx);
            long now = System.currentTimeMillis();
            StringBuilder keep = new StringBuilder();
            int n = 1;
            for (String s : p.getString("starts", "").split(",")) {
                if (s.isEmpty()) continue;
                long at = Long.parseLong(s);
                if (now - at < 0 || now - at > WINDOW_MS) continue;
                keep.append(s).append(',');
                n++;
            }
            safe = n >= MANY;
            p.edit().putString("starts", keep.toString() + now).commit();
            if (safe && now - p.getLong("at", 0) > WINDOW_MS) note(ctx, "restarted " + n + " times in 3 minutes, no error given", null);
        } catch (Exception e) {
            Log.w("HomeDash", "starts: " + e);
        }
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
            prefs(ctx).edit().putString("last", text).putLong("at", System.currentTimeMillis()).commit();
        } catch (Throwable ignored) { }
    }

    static String last(Context ctx) { return prefs(ctx).getString("last", ""); }

    private static SharedPreferences prefs(Context ctx) { return ctx.getSharedPreferences("crash", 0); }
}
