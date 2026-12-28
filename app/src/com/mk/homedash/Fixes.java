package com.mk.homedash;

import android.content.Context;
import android.content.Intent;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Looper;
import android.util.Log;

/**
 * In the MK Car Helper: where the car is, passed to the launcher while other apps are on screen.
 * Android 8+ gives an app that isn't on screen only a few positions an hour; the helper, kept
 * running by Android as a notification listener, gets them all. Uses the Location permission it
 * already has for Bluetooth adapters (Android 11 and older); without it, nothing happens.
 */
final class Fixes implements LocationListener {

    static final String ACTION = "com.mk.carlauncher.FIX";

    private static Fixes on;
    private final Context ctx;

    private Fixes(Context c) { ctx = c; }

    /** From the launcher: on when another app comes in front, off when it's back. Kept, in case Android restarts the helper. */
    static void want(Context c, boolean yes) {
        c.getSharedPreferences("fixes", Context.MODE_PRIVATE).edit().putBoolean("on", yes).apply();
        set(c, yes);
    }

    static void again(Context c) {
        if (c.getSharedPreferences("fixes", Context.MODE_PRIVATE).getBoolean("on", false)) set(c, true);
    }

    @SuppressWarnings("MissingPermission")
    static synchronized void set(Context c, boolean yes) {
        Log.i("HomeDash", "DIAG set " + yes + " on=" + on + " perm=" + c.checkSelfPermission("android.permission.ACCESS_FINE_LOCATION"));
        c = c.getApplicationContext();
        LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        try {
            if (!yes) {
                if (on != null) lm.removeUpdates(on);
                on = null;
            } else if (on == null && c.checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == 0) {
                Fixes f = new Fixes(c);
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 0, f, Looper.getMainLooper());
                on = f;
            }
        } catch (Exception e) {
            Log.w("HomeDash", "fixes: " + e);
        }
    }

    @Override public void onLocationChanged(Location l) {
        Log.i("HomeDash", "DIAG helper fix " + l);
        try { ctx.sendBroadcast(new Intent(ACTION).setPackage(MediaListener.LAUNCHER).putExtra("fix", l)); } catch (Exception ignored) { }
    }
    @Override public void onStatusChanged(String p, int s, Bundle b) { }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { }
}
