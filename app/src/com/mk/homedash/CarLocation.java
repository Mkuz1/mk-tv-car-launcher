package com.mk.homedash;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.SharedPreferences;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;
import java.util.Locale;

/**
 * The car's position from its GPS, for prayer times that follow the car. Saved as
 * {lat, lon, at, city, country} in the "carLocation" preference, read by the page with
 * TV.carLocation(). The city and country come from the Geocoder when the head unit has one.
 */
final class CarLocation implements LocationListener {

    static final int PERMISSION_REQUEST = 7;
    private static final long MIN_TIME_MS = 2000; // often enough for the Qibla compass while driving
    private static final long SAVE_EVERY_MS = 2 * 60 * 1000;
    private static final float SAVE_DISTANCE_M = 1000;
    private static final float RENAME_DISTANCE_M = 4000; // look the city up again after this far

    private final Activity activity;
    private LocationManager lm;
    private boolean listening;
    private long savedAt;
    private Location saved;

    /** Latest fix, for the direction of travel: {bearing, speed (m/s), at} via TV.carMotion(). */
    static volatile float bearing = -1, speed = 0;
    static volatile long fixAt = 0;
    static volatile double lat = 0, lon = 0; // live, for the Drive map following the car
    /** Kilometres driven, counted from GPS fixes (for "next service" without an OBD adapter); saved as car.gpsKm. */
    static volatile double gpsKm = -1;
    private Location lastFix;
    private double savedKm = 0;

    /* Speed warning: car.speedLimit (km/h, 0 = off) and car.speedVoice in the page's preferences. */
    static volatile boolean reloadLimit = true;
    static volatile boolean overLimit = false;
    private int limit = 0, overFixes = 0;
    private boolean voice = true, arabic = true;
    private long warnedAt = 0;
    private TextToSpeech tts;
    private boolean ttsReady;

    CarLocation(Activity activity) {
        this.activity = activity;
    }

    /** Asks for location (and, on Android 13+, notification) permission once, then starts listening. */
    void start() {
        if (granted()) {
            listen();
            return;
        }
        String[] perms = Build.VERSION.SDK_INT >= 33
                ? new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION, "android.permission.POST_NOTIFICATIONS"}
                : new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION};
        activity.requestPermissions(perms, PERMISSION_REQUEST);
    }

    private boolean granted() {
        return activity.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || activity.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    /** Called from MainActivity.onRequestPermissionsResult. */
    void permissionResult() {
        if (granted()) listen();
    }

    @SuppressWarnings("MissingPermission")
    private void listen() {
        if (listening) return;
        try {
            lm = (LocationManager) activity.getSystemService(Context.LOCATION_SERVICE);
            Location best = null;
            for (String p : new String[] {LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER}) {
                if (!lm.getAllProviders().contains(p)) continue;
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
                if (!LocationManager.PASSIVE_PROVIDER.equals(p) && lm.isProviderEnabled(p)) {
                    lm.requestLocationUpdates(p, MIN_TIME_MS, 0, this);
                }
            }
            lm.requestLocationUpdates(LocationManager.PASSIVE_PROVIDER, MIN_TIME_MS, 0, this);
            listening = true;
            if (best != null) onLocationChanged(best);
        } catch (Exception e) {
            Log.w("HomeDash", "location updates failed: " + e);
        }
    }

    // Other apps on screen: Android holds positions back from this app, the helper passes them on (see Fixes).
    private final android.content.BroadcastReceiver helper = new android.content.BroadcastReceiver() {
        @Override public void onReceive(Context c, android.content.Intent i) {
            try {
                Location l = i.getParcelableExtra("fix");
                Log.i("HomeDash", "DIAG got " + l + " away=" + away + " fixTime=" + fixTime);
                if (away && l != null && l.getTime() > fixTime + 500) onLocationChanged(l);
            } catch (Exception e) { Log.w("HomeDash", "fix: " + e); }
        }
    };
    private boolean away, hears;
    private long fixTime;

    /** Another app came in front of the launcher (true), or it's back (false). */
    @SuppressWarnings("MissingPermission")
    void away(boolean yes) {
        away = yes;
        try {
            if (!hears) {
                android.content.IntentFilter f = new android.content.IntentFilter(Fixes.ACTION);
                if (Build.VERSION.SDK_INT >= 33) activity.registerReceiver(helper, f, 2 /* RECEIVER_EXPORTED */);
                else activity.registerReceiver(helper, f);
                hears = true;
            }
            activity.sendBroadcast(new android.content.Intent(SplitReceiver.MEDIA).setClassName(SplitReceiver.PACKAGE, SplitReceiver.class.getName())
                    .addFlags(android.content.Intent.FLAG_INCLUDE_STOPPED_PACKAGES).putExtra("cmd", "fixes").putExtra("on", yes));
            if (yes || lm == null || !granted()) return;
            Location l = lm.getLastKnownLocation(LocationManager.GPS_PROVIDER); // at once, not with the next fix
            if (l != null && l.getTime() > fixTime + 500 && System.currentTimeMillis() - l.getTime() < 15000) onLocationChanged(l);
        } catch (Exception e) {
            Log.w("HomeDash", "away: " + e);
        }
    }

    void stop() {
        if (hears) try { activity.unregisterReceiver(helper); } catch (Exception ignored) { }
        hears = false;
        if (lm != null && listening) lm.removeUpdates(this);
        listening = false;
        if (tts != null) { try { tts.shutdown(); } catch (Exception ignored) { } tts = null; }
    }

    @Override
    public void onLocationChanged(final Location l) {
        bearing = l.hasBearing() ? l.getBearing() : -1;
        speed = l.hasSpeed() ? l.getSpeed() : 0;
        fixAt = System.currentTimeMillis();
        fixTime = l.getTime();
        lat = l.getLatitude();
        lon = l.getLongitude();
        checkSpeed();
        countKm(l);
        if (!PrayerAlert.homeVisible) OwnMap.warm(activity.getApplicationContext(), lat, lon, new Runnable() { @Override public void run() { // so the map is there on the way back
            if (activity instanceof MainActivity) ((MainActivity) activity).wakeMap();
        } });
        // The position itself is saved (and the city looked up) every 2 minutes or 1 km at most.
        if (saved != null && System.currentTimeMillis() - savedAt < SAVE_EVERY_MS && saved.distanceTo(l) < SAVE_DISTANCE_M) return;
        saved = l;
        savedAt = System.currentTimeMillis();
        final Context ctx = activity.getApplicationContext();
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    JSONObject old = null;
                    String saved = ctx.getSharedPreferences("home", Context.MODE_PRIVATE).getString("carLocation", null);
                    if (saved != null) old = new JSONObject(saved);
                    JSONObject o = new JSONObject().put("lat", l.getLatitude()).put("lon", l.getLongitude())
                            .put("at", System.currentTimeMillis());
                    float[] d = new float[1];
                    boolean near = false;
                    if (old != null) {
                        Location.distanceBetween(old.getDouble("lat"), old.getDouble("lon"), l.getLatitude(), l.getLongitude(), d);
                        near = d[0] < RENAME_DISTANCE_M && old.optString("city").length() > 0;
                    }
                    if (near) {
                        o.put("city", old.optString("city")).put("country", old.optString("country"));
                    } else {
                        name(ctx, l, o, old);
                    }
                    ctx.getSharedPreferences("home", Context.MODE_PRIVATE).edit().putString("carLocation", o.toString()).commit();
                } catch (Exception e) {
                    Log.w("HomeDash", "saving location failed: " + e);
                }
            }
        }).start();
    }

    /** City and country for the place: the Geocoder, else the last known name. */
    private static void name(Context ctx, Location l, JSONObject o, JSONObject old) throws Exception {
        String city = "", country = "";
        if (Geocoder.isPresent()) {
            try {
                List<Address> a = new Geocoder(ctx, Locale.ENGLISH).getFromLocation(l.getLatitude(), l.getLongitude(), 1);
                if (a != null && !a.isEmpty()) {
                    Address ad = a.get(0);
                    city = ad.getLocality() != null ? ad.getLocality()
                            : ad.getSubAdminArea() != null ? ad.getSubAdminArea() : ad.getAdminArea();
                    country = ad.getCountryCode();
                }
            } catch (Exception e) {
                Log.w("HomeDash", "geocoder failed: " + e);
            }
        }
        if ((city == null || city.isEmpty()) && old != null) city = old.optString("city");
        if ((country == null || country.isEmpty()) && old != null) country = old.optString("country");
        o.put("city", city == null ? "" : city).put("country", country == null ? "" : country);
    }

    /** Beeps (and says the speed) when the car is over the limit for two fixes in a row; again every 30 s while it stays over. */
    private void checkSpeed() {
        try {
            if (reloadLimit) {
                reloadLimit = false;
                SharedPreferences p = activity.getSharedPreferences("home", Context.MODE_PRIVATE);
                limit = (int) Math.round(num(p.getString("car.speedLimit", null), 0));
                voice = !"false".equals(p.getString("car.speedVoice", null));
                String lang = p.getString("car.lang", null);
                arabic = lang == null ? Locale.getDefault().getLanguage().equals("ar") : lang.contains("ar");
            }
            int kmh = Math.round(speed * 3.6f);
            boolean over = limit > 0 && kmh >= limit + 3;
            overFixes = over ? overFixes + 1 : 0;
            overLimit = overFixes >= 2;
            if (!overLimit) { if (limit > 0 && kmh < limit - 5) warnedAt = 0; return; }
            long now = System.currentTimeMillis();
            if (now - warnedAt < 30000) return;
            warnedAt = now;
            try {
                final ToneGenerator tg = new ToneGenerator(AudioManager.STREAM_MUSIC, 90);
                tg.startTone(ToneGenerator.TONE_PROP_BEEP2, 600);
                new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(new Runnable() {
                    @Override public void run() { tg.release(); }
                }, 1500);
            } catch (Exception ignored) { }
            if (voice) speak(arabic ? "انتبه، السرعة " + kmh : "Slow down, " + kmh + " kilometres per hour");
        } catch (Exception e) {
            Log.w("HomeDash", "speed warning: " + e);
        }
    }

    // The screen loses power with the car, so the trip is sent soon after it stops: once per stop, at most every 3 minutes.
    private long stopAt = 0, stopSentAt = 0;
    private boolean stopSent = true;

    private boolean stoppedNow(Location l) {
        long t = android.os.SystemClock.elapsedRealtime();
        if (l.hasSpeed() && l.getSpeed() > 1.5f) { stopAt = 0; stopSent = false; return false; }
        if (stopAt == 0) stopAt = t;
        if (stopSent || t - stopAt < 20000 || (stopSentAt > 0 && t - stopSentAt < 180000)) return false;
        stopSent = true; stopSentAt = t;
        return true;
    }

    /** Adds the distance since the last good fix while the car moves (no jumps, no standing-still drift). */
    private void countKm(Location l) {
        try {
            SharedPreferences p = activity.getSharedPreferences("home", Context.MODE_PRIVATE);
            if (gpsKm < 0) { gpsKm = num(p.getString("car.gpsKm", null), 0); savedKm = gpsKm; }
            boolean good = l.hasAccuracy() && l.getAccuracy() <= 30;
            if (!good) return;
            double add = 0;
            long dtMs = 0;
            if (lastFix != null && l.hasSpeed() && l.getSpeed() > 1.5f) {
                float d = lastFix.distanceTo(l);
                long dt = Math.max(1, (l.getTime() - lastFix.getTime()) / 1000);
                if (d < 2000 && d / dt < 70) { add = d / 1000.0; gpsKm += add; dtMs = dt * 1000; }
            }
            lastFix = l;
            trip(p, add, dtMs, l.hasSpeed() ? l.getSpeed() : 0);
            if (cur != null && l.hasSpeed() && l.getSpeed() > 1.5f && !"false".equals(p.getString("car.routes", null)))
                Routes.add(activity, cur.optLong("start"), l.getLatitude(), l.getLongitude());
            TripShare.tick(activity, stoppedNow(l), null); // "Trips on my phone", when it's on
            if (gpsKm - savedKm >= 0.2) {
                savedKm = gpsKm;
                p.edit().putString("car.gpsKm", String.valueOf(Math.round(gpsKm * 100) / 100.0)).apply();
            }
        } catch (Exception e) {
            Log.w("HomeDash", "km count: " + e);
        }
    }

    /*
     * Trip computer: a trip starts when the car moves and ends after it has stood still (or had
     * no GPS, e.g. switched off) for 5 minutes. The trip in progress is car.trip, the last 1,000
     * finished ones car.trips (newest first): {start, end, km, moving (ms), max (km/h)}.
     */
    private static final long TRIP_GAP_MS = 5 * 60 * 1000;
    private JSONObject cur;
    private long tripSavedAt = 0;

    private void trip(SharedPreferences p, double km, long dtMs, float mps) {
        try {
            long now = System.currentTimeMillis();
            if (cur == null) {
                String saved = p.getString("car.trip", null);
                if (saved != null && !"null".equals(saved)) cur = new JSONObject(saved);
            }
            if (cur != null && now - cur.optLong("last", now) > TRIP_GAP_MS) endTrip(p);
            boolean moving = mps > 2f;
            if (cur == null && !moving) return;
            if (cur == null) cur = new JSONObject().put("start", now).put("km", 0).put("moving", 0).put("max", 0).put("last", now);
            if (km > 0) cur.put("km", Math.round((cur.optDouble("km") + km) * 1000) / 1000.0);
            if (moving) {
                cur.put("last", now);
                if (dtMs > 0 && dtMs < 60000) cur.put("moving", cur.optLong("moving") + dtMs);
                cur.put("max", Math.max(cur.optInt("max"), Math.round(mps * 3.6f)));
            }
            if (now - tripSavedAt > 15000) { tripSavedAt = now; p.edit().putString("car.trip", cur.toString()).apply(); }
        } catch (Exception e) {
            Log.w("HomeDash", "trip: " + e);
        }
    }

    private void endTrip(SharedPreferences p) throws Exception {
        JSONObject t = cur;
        cur = null;
        SharedPreferences.Editor ed = p.edit().putString("car.trip", "null");
        boolean counts = t.optDouble("km") >= 0.3;
        Routes.finish(activity, t.optLong("start"), counts);
        if (counts) {
            t.put("end", t.optLong("last"));
            t.remove("last");
            JSONArray old = new JSONArray(p.getString("car.trips", "[]")), list = new JSONArray().put(t);
            for (int i = 0; i < old.length() && list.length() < 1000; i++) list.put(old.get(i));
            ed.putString("car.trips", list.toString());
        }
        ed.apply();
    }

    private static double num(String json, double d) {
        try { return json == null ? d : Double.parseDouble(json.trim()); } catch (Exception e) { return d; }
    }

    private void speak(final String text) {
        if (tts == null) {
            tts = new TextToSpeech(activity.getApplicationContext(), new TextToSpeech.OnInitListener() {
                @Override public void onInit(int s) {
                    ttsReady = s == TextToSpeech.SUCCESS;
                    if (ttsReady) say(text);
                }
            });
            return;
        }
        if (ttsReady) say(text);
    }

    private void say(String text) {
        try {
            Locale l = arabic ? new Locale("ar") : Locale.US;
            if (tts.isLanguageAvailable(l) < TextToSpeech.LANG_AVAILABLE) {
                if (arabic) return; // no Arabic voice: the beep is enough
                l = Locale.US;
            }
            tts.setLanguage(l);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "mk-speed");
        } catch (Exception ignored) { }
    }

    @Override public void onStatusChanged(String provider, int status, Bundle extras) { }
    @Override public void onProviderEnabled(String provider) { }
    @Override public void onProviderDisabled(String provider) { }
}
