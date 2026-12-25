package com.mk.homedash;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanResult;
import android.location.LocationManager;
import android.os.Handler;
import android.os.Looper;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.speech.tts.TextToSpeech;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/**
 * In MK Car Helper: reads the car through an ELM327 Bluetooth OBD2 adapter: classic Bluetooth,
 * already paired in Android's Bluetooth settings, or Bluetooth LE (found with "Find Bluetooth LE
 * adapter", no pairing; BleLink). Polls speed, RPM, temperatures, battery, fuel
 * and more, checks the fault codes every 30 seconds, and warns out loud (with a notification) when
 * the engine runs hot, the battery or charging is weak, fuel is low or the check engine light comes
 * on. It only reads; the one command it sends to the car is "clear fault codes", when asked.
 * The launcher shows it all (broadcast com.mk.carlauncher.OBD) and sends commands through SplitReceiver.
 */
final class Obd {

    static final String STATE = "com.mk.carlauncher.OBD";
    private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private static final String TAG = "MKObd";
    private static Obd instance;

    static synchronized Obd get(Context c) {
        if (instance == null) instance = new Obd(c.getApplicationContext());
        return instance;
    }

    private final Context ctx;
    private final SharedPreferences prefs;
    private final LinkedBlockingQueue<String[]> queue = new LinkedBlockingQueue<>();
    private Thread worker;

    // State shown in the launcher.
    // Where connecting has got to (link | adapter | car), the adapter's own name (ATZ), and a short log
    // of the last steps, shown on the Adapter tab so a failing connection can be explained.
    private volatile String stage = "", elm = "";
    private final java.util.LinkedList<String> log = new java.util.LinkedList<>();
    private void note(String m) {
        String t = new java.text.SimpleDateFormat("HH:mm:ss", Locale.US).format(new java.util.Date());
        synchronized (log) { log.addLast(t + "  " + m); while (log.size() > 14) log.removeFirst(); }
        Log.i(TAG, m);
        send(true);
    }
    private volatile String status = "off"; // off | nobt | btoff | permission | nodevice | connecting | noecu | connected | error
    private volatile String error = "";
    private final Map<String, Double> values = new HashMap<>();
    private final Set<String> supported = java.util.concurrent.ConcurrentHashMap.newKeySet();
    private volatile String vin = "";
    private volatile boolean mil = false;
    private final List<String[]> codes = new ArrayList<>(); // {code, "stored"|"pending"}
    private volatile long scannedAt = 0, connectedAt = 0, watchUntil = 0;
    private volatile String cleared = "";

    // The adapter.
    private BluetoothSocket socket;
    private BleLink ble;
    private InputStream in;
    private OutputStream out;
    private boolean can = true;

    // Alerts.
    private final Map<String, Long> alertAt = new HashMap<>();
    private final Set<String> knownCodes = new LinkedHashSet<>();
    private TextToSpeech tts;
    private boolean ttsReady;

    private Obd(Context c) {
        ctx = c;
        prefs = c.getSharedPreferences("obd", 0);
        restore();
    }

    /* ---------- from the launcher (SplitReceiver) and the helper's services ---------- */

    /** Start the reading loop if an adapter was chosen before (helper services call this when they start). */
    void autostart() {
        if (prefs.getString("address", null) != null && !prefs.getBoolean("paused", false)) ensureWorker();
    }

    void command(String cmd, String arg, String lang) {
        if (lang != null && !lang.isEmpty()) prefs.edit().putString("lang", lang).apply();
        if (cmd == null) cmd = "state";
        switch (cmd) {
            case "state":
                watchUntil = System.currentTimeMillis() + 12000;
                if ("all".equals(arg)) fullAt = 0; // the page has just opened
                if (worker == null || !worker.isAlive()) { updateIdleStatus(); autostart(); }
                send(true);
                break;
            case "pick": {
                if (arg == null || arg.isEmpty()) return;
                boolean le = arg.startsWith("ble:");
                String addr = le ? arg.substring(4) : arg;
                String name = null;
                for (String[] d : bleFound) if (d[1].equals(addr)) name = d[0];
                prefs.edit().putString("address", addr).putString("type", le ? "ble" : "classic")
                        .putString("name", name).putBoolean("paused", false).apply();
                queue.offer(new String[]{"reconnect"});
                ensureWorker();
                break;
            }
            case "scanBle": scanBle(); break;
            case "connect":
                prefs.edit().putBoolean("paused", false).apply();
                queue.offer(new String[]{"reconnect"});
                ensureWorker();
                break;
            case "disconnect":
                prefs.edit().putBoolean("paused", true).apply();
                queue.offer(new String[]{"stop"});
                break;
            case "forget":
                prefs.edit().remove("address").putBoolean("paused", true).apply();
                queue.offer(new String[]{"stop"});
                break;
            case "set": setting(arg); send(true); break;
            case "race": case "racestop": queue.offer(new String[]{cmd}); break;
            case "newtrip": queue.offer(new String[]{"newtrip"}); break;
            case "deltrip":
                synchronized (store) {
                    JSONArray keep = new JSONArray();
                    for (int i = 0; i < trips.length(); i++) {
                        JSONObject t = trips.optJSONObject(i);
                        if (t != null && !"all".equals(arg) && !String.valueOf(t.optLong("start")).equals(arg)) keep.put(t);
                    }
                    trips = keep; fullAt = 0;
                    prefs.edit().putString("trips", trips.toString()).apply();
                }
                send(true);
                break;
            case "scan": queue.offer(new String[]{"scan"}); break;
            case "clear": queue.offer(new String[]{"clear"}); break;
            case "voice": prefs.edit().putBoolean("voice", !"off".equals(arg)).apply(); send(true); break;
            default: break;
        }
    }

    private synchronized void ensureWorker() {
        if (worker != null && worker.isAlive()) return;
        worker = new Thread(new Runnable() {
            @Override public void run() {
                // An error here must never close the helper: split screen and Now Playing run in it too.
                while (true) {
                    try { loop(); return; } catch (Throwable e) { Crash.note(ctx, "car readings", e); }
                    try { Thread.sleep(5000); } catch (InterruptedException ignored) { }
                }
            }
        }, "MK OBD");
        worker.setDaemon(true);
        worker.start();
    }

    /* ---------- the reading loop ---------- */

    private void loop() {
        long backoff = 3000;
        while (true) {
            if (prefs.getBoolean("paused", false) || prefs.getString("address", null) == null) {
                close();
                updateIdleStatus();
                send(true);
                return;
            }
            if (!ready()) { send(true); if (sleepOrCommand(10000)) continue; else continue; }
            try {
                connect();
                backoff = 3000;
                if (!initAdapter()) {
                    status = "noecu"; note("the car didn't answer (ignition off, or the adapter can't find the car's protocol)");
                    close();
                    sleepOrCommand(10000);
                    continue;
                }
                status = "connected"; error = ""; stage = ""; connectedAt = System.currentTimeMillis();
                note("connected to the car");
                poll();
            } catch (StopException e) {
                close(); // stop: the loop sees "paused"; reconnect: it connects again
            } catch (Exception e) {
                Log.w(TAG, "obd: " + e);
                parked(); // the adapter often loses power with the ignition
                error = String.valueOf(e.getMessage());
                status = "error";
                close();
                note("failed: " + error + "; trying again in " + backoff / 1000 + " s");
                sleepOrCommand(backoff);
                backoff = Math.min(30000, backoff * 2);
            }
        }
    }

    /** Waits, but wakes up for a command. Returns true when one came. */
    private boolean sleepOrCommand(long ms) {
        try {
            String[] c = queue.poll(ms, TimeUnit.MILLISECONDS);
            if (c != null) { if ("stop".equals(c[0])) { /* loop checks paused */ } return true; }
        } catch (InterruptedException ignored) { }
        return false;
    }

    private boolean ready() {
        BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
        if (bt == null) { status = "nobt"; return false; }
        if (!hasPermission()) { status = "permission"; return false; }
        if (!bt.isEnabled()) { status = "btoff"; return false; }
        return true;
    }

    boolean hasPermission() {
        return Build.VERSION.SDK_INT < 31
                || ctx.checkSelfPermission("android.permission.BLUETOOTH_CONNECT") == PackageManager.PERMISSION_GRANTED;
    }

    private void updateIdleStatus() {
        if (prefs.getString("address", null) == null) {
            status = ready() ? "nodevice" : status;
        } else if (prefs.getBoolean("paused", false)) {
            if (ready()) status = "off";
        } else ready();
    }

    @SuppressWarnings("MissingPermission")
    private void connect() throws IOException {
        status = "connecting"; send(true);
        BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
        try { bt.cancelDiscovery(); } catch (Exception ignored) { }
        BluetoothDevice d = bt.getRemoteDevice(prefs.getString("address", ""));
        int type = BluetoothDevice.DEVICE_TYPE_UNKNOWN;
        try { type = d.getType(); } catch (Exception ignored) { }
        String picked = prefs.getString("type", "");
        if ("ble".equals(picked) || (type == BluetoothDevice.DEVICE_TYPE_LE && !"classic".equals(picked))) { connectBle(d); return; }
        stage = "link";
        int bond = BluetoothDevice.BOND_NONE;
        try { bond = d.getBondState(); } catch (Exception ignored) { }
        note("opening Bluetooth to " + d.getAddress() + (bond == BluetoothDevice.BOND_BONDED ? " (paired)" : " (not paired)"));
        IOException last = null;
        String[] how = {"secure", "insecure", "channel 1", "insecure channel 1", "secure, again"};
        for (int attempt = 0; attempt < how.length; attempt++) {
            if (attempt > 0) { try { Thread.sleep(1200); } catch (InterruptedException ignored) { } } // the stack needs a moment after a failed try
            BluetoothSocket s = null;
            final Thread me = Thread.currentThread();
            try {
                if (attempt == 0 || attempt == 4) s = d.createRfcommSocketToServiceRecord(SPP);
                else if (attempt == 1) s = d.createInsecureRfcommSocketToServiceRecord(SPP);
                else if (attempt == 2) s = (BluetoothSocket) d.getClass().getMethod("createRfcommSocket", int.class).invoke(d, 1);
                else s = (BluetoothSocket) d.getClass().getMethod("createInsecureRfcommSocket", int.class).invoke(d, 1);
                note("try " + (attempt + 1) + " of " + how.length + " (" + how[attempt] + ")");
                // Some head units' Bluetooth never returns from connect(): give each try 15 s.
                final BluetoothSocket fs = s;
                final boolean[] done = {false};
                Thread dog = new Thread(new Runnable() {
                    @Override public void run() {
                        try { Thread.sleep(15000); } catch (InterruptedException e) { return; }
                        synchronized (done) { if (done[0]) return; done[0] = true; }
                        try { fs.close(); } catch (Exception ignored) { }
                    }
                }, "MK OBD timeout");
                dog.setDaemon(true);
                dog.start();
                try { s.connect(); } finally {
                    boolean timedOut;
                    synchronized (done) { timedOut = done[0]; done[0] = true; }
                    dog.interrupt();
                    if (timedOut) throw new IOException("no answer from the adapter in 15 s");
                }
                socket = s; in = s.getInputStream(); out = s.getOutputStream();
                note("Bluetooth link open");
                return;
            } catch (Exception e) {
                last = e instanceof IOException ? (IOException) e : new IOException(e.toString());
                note("try " + (attempt + 1) + " failed: " + last.getMessage());
                if (prefs.getBoolean("paused", false)) break;
                try { if (s != null) s.close(); } catch (IOException ignored) { }
            }
        }
        // A paired adapter that also speaks Bluetooth LE: try that before giving up. Not for a device
        // of unknown type (head units often say that of a classic adapter), and the classic error is
        // the one reported.
        if ((type == BluetoothDevice.DEVICE_TYPE_DUAL || type == BluetoothDevice.DEVICE_TYPE_LE) && Build.VERSION.SDK_INT >= 21) {
            try { connectBle(d); return; } catch (IOException e) { note("Bluetooth LE also failed: " + e.getMessage()); }
        }
        throw new IOException(plain(last != null ? last.getMessage() : "connect failed"));
    }

    /** Android's Bluetooth errors, in words a driver can act on. */
    private static String plain(String m) {
        String l = m == null ? "" : m.toLowerCase(Locale.ROOT);
        if (l.contains("read failed") || l.contains("socket might closed") || l.contains("connection refused") || l.contains("service discovery"))
            return "the adapter refused the connection: is it powered (ignition on) and not connected to another phone or app?";
        if (l.contains("timeout") || l.contains("timed out") || l.contains("no answer")) return "the adapter didn't answer: is it plugged in and the ignition on?";
        if (l.contains("host is down")) return "the adapter is out of reach or switched off";
        return m;
    }

    private void connectBle(BluetoothDevice d) throws IOException {
        if (Build.VERSION.SDK_INT < 21) throw new IOException("Bluetooth LE needs Android 5");
        stage = "link";
        note("opening Bluetooth LE to " + d.getAddress());
        BleLink l = BleLink.open(ctx, d);
        note("Bluetooth LE link open");
        ble = l; in = l.in; out = l.out;
    }

    /* ---------- finding Bluetooth LE adapters (they don't pair in Android's settings) ---------- */

    private final List<String[]> bleFound = new ArrayList<>(); // {name, address, rssi}
    private volatile String bleScan = ""; // "" | scanning | done | permission | location | unsupported
    private ScanCallback scanCb;

    boolean hasScanPermission() {
        if (Build.VERSION.SDK_INT >= 31) return ctx.checkSelfPermission("android.permission.BLUETOOTH_SCAN") == PackageManager.PERMISSION_GRANTED;
        return Build.VERSION.SDK_INT < 23 || ctx.checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == PackageManager.PERMISSION_GRANTED;
    }

    private boolean locationOn() {
        if (Build.VERSION.SDK_INT >= 31 || Build.VERSION.SDK_INT < 23) return true; // 12+: scanning doesn't need Location
        try {
            LocationManager lm = (LocationManager) ctx.getSystemService(Context.LOCATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 28) return lm.isLocationEnabled();
            return lm.isProviderEnabled(LocationManager.GPS_PROVIDER) || lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
        } catch (Exception e) {
            return true;
        }
    }

    @SuppressWarnings("MissingPermission")
    private void scanBle() {
        final BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
        if (Build.VERSION.SDK_INT < 21 || bt == null) { bleScan = "unsupported"; send(true); return; }
        if (!hasScanPermission() || !hasPermission()) { bleScan = "permission"; prefs.edit().putBoolean("wantBle", true).apply(); send(true); return; }
        if (!bt.isEnabled()) { status = "btoff"; send(true); return; }
        if (!locationOn()) { bleScan = "location"; send(true); return; }
        final BluetoothLeScanner sc = bt.getBluetoothLeScanner();
        if (sc == null) { bleScan = "unsupported"; send(true); return; }
        if (scanCb != null) return; // already looking
        synchronized (bleFound) { bleFound.clear(); }
        bleScan = "scanning";
        watchUntil = System.currentTimeMillis() + 20000;
        send(true);
        scanCb = new ScanCallback() {
            @Override public void onScanResult(int type, ScanResult r) {
                BluetoothDevice d = r.getDevice();
                String name = r.getScanRecord() != null ? r.getScanRecord().getDeviceName() : null;
                if (name == null) { try { name = d.getName(); } catch (Exception ignored) { } }
                if (name == null || name.trim().isEmpty()) return; // OBD adapters always name themselves
                synchronized (bleFound) {
                    for (String[] f : bleFound) if (f[1].equals(d.getAddress())) { f[2] = String.valueOf(r.getRssi()); return; }
                    bleFound.add(new String[]{name.trim(), d.getAddress(), String.valueOf(r.getRssi())});
                }
                send(true);
            }
            @Override public void onScanFailed(int code) { bleScan = "done"; scanCb = null; send(true); }
        };
        try {
            sc.startScan(scanCb);
        } catch (Exception e) {
            Log.w(TAG, "ble scan: " + e);
            bleScan = "permission"; scanCb = null; send(true);
            return;
        }
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override public void run() {
                try { if (scanCb != null) sc.stopScan(scanCb); } catch (Exception ignored) { }
                scanCb = null;
                bleScan = "done";
                send(true);
            }
        }, 12000);
    }

    /** Names that ELM327 adapters use, listed first. */
    private static boolean obdName(String n) {
        String u = n.toUpperCase(Locale.ROOT);
        return u.contains("OBD") || u.contains("ELM") || u.contains("LINK") || u.contains("VGATE") || u.contains("ICAR") || u.contains("VEEPEAK")
                || u.contains("KONNWEI") || u.contains("CARISTA") || u.contains("SCAN") || u.contains("DIAG") || u.contains("CAR");
    }

    private void close() {
        try { if (socket != null) socket.close(); } catch (Exception ignored) { }
        try { if (ble != null) ble.close(); } catch (Exception ignored) { }
        socket = null; ble = null; in = null; out = null;
        synchronized (values) { values.clear(); }
    }

    /** Resets the ELM327 and checks that the car answers. */
    private boolean initAdapter() throws IOException, StopException {
        stage = "adapter";
        String z = cmd("ATZ", 3000);
        if (z.trim().isEmpty()) z = cmd("ATZ", 3000);
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(ELM\\S*\\s*V?[0-9.]+|[A-Z]{2,}[0-9]{2,}\\S*\\s*V?[0-9.]+)").matcher(z);
        elm = m.find() ? m.group(1).trim() : z.replaceAll("[\\r\\n>]+", " ").trim();
        if (elm.isEmpty()) { note("the adapter didn't answer ATZ"); throw new IOException("the adapter is connected but doesn't answer"); }
        note("adapter answered: " + elm);
        cmd("ATE0", 1500); cmd("ATL0", 1500); cmd("ATS0", 1500); cmd("ATH0", 1500);
        cmd("ATAT1", 1500);
        cmd("ATSP0", 1500);
        stage = "car";
        note("looking for the car (this can take 10 s)");
        String r = cmd("0100", 12000); // the first request searches for the car's protocol
        if (!r.replace(" ", "").contains("4100")) {
            String t = r.replaceAll("[\\r\\n>]+", " ").trim();
            note("car answer: " + (t.isEmpty() ? "nothing" : t));
            return false;
        }
        protocol = cmd("ATDP", 1500).replaceAll("[\\r\\n>]+", " ").replace("AUTO,", "").trim();
        String dp = cmd("ATDPN", 1500).replace("A", "");
        can = dp.length() > 0 && "6789".indexOf(dp.charAt(dp.length() - 1)) >= 0;
        supported.clear();
        readSupported(r, 0x00);
        for (int base = 0x20; base <= 0xA0 && supported.contains(hex2(base)); base += 0x20) {
            readSupported(cmd("01" + hex2(base), 3000), base);
        }
        if (vin.isEmpty()) vin = readVin();
        return true;
    }

    private void readSupported(String r, int base) {
        String p = "41" + hex2(base);
        for (String line : lines(r)) {
            int i = line.indexOf(p);
            if (i < 0 || line.length() < i + 12) continue;
            long bits = Long.parseLong(line.substring(i + 4, i + 12), 16);
            for (int b = 0; b < 32; b++) {
                if ((bits & (1L << (31 - b))) != 0) supported.add(hex2(base + b + 1));
            }
            return;
        }
    }

    private String readVin() {
        try {
            String r = cmd("0902", 4000);
            StringBuilder sb = new StringBuilder();
            for (String line : lines(r)) {
                String h = line.replaceFirst("^[0-9A-F]:", "");
                for (int i = 0; i + 1 < h.length(); i += 2) {
                    int b = Integer.parseInt(h.substring(i, i + 2), 16);
                    char ch = (char) b;
                    // VINs use digits and capital letters except I, O and Q (so the "49" header drops out).
                    if ((ch >= '0' && ch <= '9') || (ch >= 'A' && ch <= 'Z' && ch != 'I' && ch != 'O' && ch != 'Q')) sb.append(ch);
                }
            }
            return sb.length() >= 17 ? sb.substring(sb.length() - 17) : "";
        } catch (Exception e) {
            return "";
        }
    }

    // What to read: every round, and every fifth round.
    // Speed, RPM and what fuel use is worked out from (air flow, fuel rate, load, throttle, manifold
    // pressure) every round; the rest every fifth. Only PIDs the car says it supports are asked.
    // The slow ones are spread out, a few per round, so the speed and RPM dials never freeze.
    private static final String[] FAST = {"0D", "0C", "10", "5E", "04", "11", "0B"};
    private static final String[] SLOW = {"05", "5C", "2F", "0F", "46", "1F", "21", "31", "42", "A6", "0E", "06", "07", "08", "09", "0A", "23", "33", "2E", "51"};
    private static final int SLOW_PER_ROUND = 3;

    private volatile String protocol = "";

    /* ---------- settings from the Setup tab ---------- */

    /** "key=value": coolantMax, fuelMin (percent, 0 = off), engineL (litres), fuelFactor (correction from fill-ups, 1 = none), fuelKind (petrol | diesel | ""), batteryAlert (on | off). */
    private void setting(String arg) {
        int i = arg == null ? -1 : arg.indexOf('=');
        if (i < 0) return;
        String k = arg.substring(0, i), v = arg.substring(i + 1);
        try {
            if ("coolantMax".equals(k)) prefs.edit().putInt(k, clamp(Integer.parseInt(v), 100, 120)).apply();
            else if ("fuelMin".equals(k)) prefs.edit().putInt(k, clamp(Integer.parseInt(v), 0, 30)).apply();
            else if ("engineL".equals(k)) prefs.edit().putFloat(k, Math.max(0f, Math.min(9f, Float.parseFloat(v)))).apply();
            else if ("fuelFactor".equals(k)) prefs.edit().putFloat(k, Math.max(0.6f, Math.min(1.6f, Float.parseFloat(v)))).apply();
            else if ("fuelKind".equals(k)) prefs.edit().putString(k, "diesel".equals(v) || "petrol".equals(v) ? v : "").apply();
            else if ("batteryAlert".equals(k)) prefs.edit().putBoolean(k, !"off".equals(v)).apply();
        } catch (NumberFormatException ignored) { }
    }

    private static int clamp(int v, int lo, int hi) { return Math.max(lo, Math.min(hi, v)); }

    /* ---------- fuel use ---------- */

    private boolean diesel() {
        String k = prefs.getString("fuelKind", "");
        if (!k.isEmpty()) return "diesel".equals(k);
        Double ft = val("fuelType");
        return ft != null && (ft == 4 || ft == 23);
    }

    /**
     * Litres per hour: the car's own fuel rate; else from air flow (petrol 14.7:1, 745 g/L; diesel
     * 14.5:1, 832 g/L); else, on cars without an air flow sensor, air flow worked out from manifold
     * pressure, intake temperature, RPM and the engine size set on the Setup tab. fuelFrom says which.
     */
    private volatile String fuelFrom = "";
    private Double litresPerHour() {
        Double rate = val("fuelRate");
        if (rate != null) { fuelFrom = "car"; return rate; }
        Double maf = val("maf"), rpm = val("rpm"), map = val("map"), iat = val("intake");
        float litres = prefs.getFloat("engineL", 0f);
        if (maf != null) fuelFrom = "maf";
        else if (map != null && rpm != null && litres > 0) {
            maf = map * litres * 0.8 * (rpm / 120) * 28.97 / (8.314 * ((iat == null ? 40 : iat) + 273.15));
            fuelFrom = "map";
        } else { fuelFrom = map != null ? "size" : ""; return null; }
        return diesel() ? maf * 3600 / (14.5 * 832) : maf * 3600 / (14.7 * 745);
    }

    /* ---------- trips: saved as they go (the screen loses power with the car) ---------- */

    private static final long TRIP_GAP = 10 * 60000;
    private static final int MAX_TRIPS = 60, MAX_DAYS = 60;
    private final Object store = new Object();
    private JSONArray trips = new JSONArray();  // finished trips, newest last
    private JSONArray batt = new JSONArray();   // {day, rest, charge}: one entry a day
    private JSONArray seen = new JSONArray();   // fault codes ever seen: {code, first, last}
    private double tripKm, tripFuel, tripMax, tripSec, tripMoveSec, tripIdleSec, tripIdleFuel, tripHighSec, tripHot;
    private int tripAccel, tripBrake;
    private long tripStart = 0, tripLast = 0;
    private long lastTick = 0, savedTrip = 0, clockOffset = 0; // elapsedRealtime, so a clock correction can't split a trip
    private double lastSpeed = -1;
    private long lastSpeedAt = 0, harshAt = 0;

    // Everything burnt and driven so far, before any correction: the launcher notes these at each
    // fill-up and compares them with the litres paid for.
    private double totFuel, totKm;
    // The end of a trip, for the launcher's summary.
    private volatile long parkedAt = 0;
    private long parkedTrip = 0, stoppedSince = 0;
    private double parkedKm = 0, lastV = 0;

    /** The engine is off after a drive of 1 km or more: tells the launcher once. */
    private void parked() {
        if (tripStart == 0 || lastV > 8 || System.currentTimeMillis() - tripLast > 5 * 60000) return; // a dropped link while driving isn't parking
        if (tripKm - (parkedTrip == tripStart ? parkedKm : 0) < 1) return;
        parkedTrip = tripStart; parkedKm = tripKm; parkedAt = System.currentTimeMillis();
        saveTrip();
        send(true);
    }

    private void restore() {
        try {
            JSONObject t = new JSONObject(prefs.getString("totals", "{}"));
            totFuel = t.optDouble("fuel", 0); totKm = t.optDouble("km", 0);
        } catch (Exception ignored) { }
        try { trips = new JSONArray(prefs.getString("trips", "[]")); } catch (Exception ignored) { }
        try { batt = new JSONArray(prefs.getString("batt", "[]")); } catch (Exception ignored) { }
        try { seen = new JSONArray(prefs.getString("seen", "[]")); } catch (Exception ignored) { }
        try {
            JSONObject t = new JSONObject(prefs.getString("trip", "{}"));
            tripStart = t.optLong("start"); tripLast = t.optLong("last");
            tripKm = t.optDouble("km", 0); tripFuel = t.optDouble("fuel", 0); tripMax = t.optDouble("max", 0);
            tripSec = t.optDouble("sec", 0); tripMoveSec = t.optDouble("moveSec", 0); tripIdleSec = t.optDouble("idleSec", 0);
            tripIdleFuel = t.optDouble("idleFuel", 0); tripHighSec = t.optDouble("highSec", 0); tripHot = t.optDouble("hot", 0);
            tripAccel = t.optInt("accel"); tripBrake = t.optInt("brake");
        } catch (Exception ignored) { }
    }

    private JSONObject tripJson() throws org.json.JSONException {
        return new JSONObject().put("start", tripStart).put("last", tripLast).put("km", r2(tripKm)).put("fuel", r3(tripFuel))
                .put("max", Math.round(tripMax)).put("sec", Math.round(tripSec)).put("moveSec", Math.round(tripMoveSec))
                .put("idleSec", Math.round(tripIdleSec)).put("idleFuel", r3(tripIdleFuel)).put("highSec", Math.round(tripHighSec))
                .put("hot", Math.round(tripHot)).put("accel", tripAccel).put("brake", tripBrake);
    }

    private static double r2(double v) { return Math.round(v * 100) / 100.0; }
    private static double r3(double v) { return Math.round(v * 1000) / 1000.0; }

    private void newTrip(long now) {
        synchronized (store) {
            if (tripStart > 0 && tripKm >= 0.3) {
                try {
                    trips.put(tripJson());
                    fullAt = 0;
                    while (trips.length() > MAX_TRIPS) trips.remove(0);
                    prefs.edit().putString("trips", trips.toString()).apply();
                } catch (Exception ignored) { }
            }
            tripKm = tripFuel = tripMax = tripSec = tripMoveSec = tripIdleSec = tripIdleFuel = tripHighSec = tripHot = 0;
            tripAccel = tripBrake = 0;
            tripStart = now; tripLast = now; lastTick = 0;
        }
        saveTrip();
    }

    private void saveTrip() {
        try { synchronized (store) { prefs.edit().putString("trip", tripJson().toString())
                .putString("totals", new JSONObject().put("fuel", r3(totFuel)).put("km", r2(totKm)).toString()).apply(); } } catch (Exception ignored) { }
        savedTrip = android.os.SystemClock.elapsedRealtime();
    }

    private void tripTick() {
        long now = System.currentTimeMillis(), el = android.os.SystemClock.elapsedRealtime();
        Double sp = val("speed"), rpm = val("rpm"), hot = val("coolant");
        // The screen's clock was corrected (many start with a wrong date): move the trip along with it.
        long offset = now - el;
        if (clockOffset != 0 && lastTick > 0 && Math.abs(offset - clockOffset) > 60000) {
            tripStart += offset - clockOffset; tripLast += offset - clockOffset;
        }
        clockOffset = offset;
        boolean engine = rpm != null && rpm > 300;
        boolean running = engine || (sp != null && sp > 2); // hybrids also drive with the engine off
        Double raw = engine ? litresPerHour() : null;
        Double lph = raw == null ? null : (Double) (raw * prefs.getFloat("fuelFactor", 1f));
        if (lph != null) put("lph", lph); else drop("lph");
        if (lph != null && sp != null && sp > 5) put("lp100", lph / sp * 100); else drop("lp100");
        if (!running) {
            lastTick = 0; lastSpeed = -1;
            // Stop-start engines rest at the lights: only 45 seconds counts as parked.
            if (rpm != null && sp != null) { lastV = sp; if (stoppedSince == 0) stoppedSince = el; else if (el - stoppedSince > 45000) parked(); }
            return;
        }
        stoppedSince = 0;
        if (tripStart == 0 || Math.abs(now - tripLast) > TRIP_GAP) newTrip(now);
        double v = sp == null ? 0 : sp;
        if (sp != null) lastV = v;
        if (lastTick > 0) {
            double dt = Math.min(5, (el - lastTick) / 1000.0);
            synchronized (store) {
                tripKm += v * dt / 3600;
                totKm += v * dt / 3600;
                if (raw != null) totFuel += raw * dt / 3600;
                tripSec += dt;
                if (v > tripMax) tripMax = v;
                if (v > 2) tripMoveSec += dt; else { tripIdleSec += dt; if (lph != null) tripIdleFuel += lph * dt / 3600; }
                if (engine && rpm > 4000) tripHighSec += dt;
                if (hot != null && hot > tripHot) tripHot = hot;
                if (lph != null) tripFuel += lph * dt / 3600;
            }
        }
        // Hard acceleration or braking: 11 km/h or more gained, 13 or more lost, per second.
        if (sp != null) {
            if (lastSpeed >= 0 && speedAt > lastSpeedAt) {
                double dt = (speedAt - lastSpeedAt) / 1000.0, a = (v - lastSpeed) / dt;
                if (dt >= 0.3 && dt <= 3 && el - harshAt > 4000) {
                    if (a >= 11) { tripAccel++; harshAt = el; } else if (a <= -13) { tripBrake++; harshAt = el; }
                }
            }
            lastSpeed = v; lastSpeedAt = speedAt;
        }
        tripLast = now;
        lastTick = el;
        if (el - savedTrip > 20000) saveTrip();
    }

    /** The day's battery voltage with the engine off (ignition on), and while charging. */
    private long battSaved = 0, runningSince = 0;
    private double restV = 0, restPrev = 0;
    private void batteryTick(double v) {
        long now = System.currentTimeMillis(), el = android.os.SystemClock.elapsedRealtime();
        Double rpm = val("rpm");
        boolean running = rpm != null && rpm > 400;
        if (!running) runningSince = 0; else if (runningSince == 0) runningSince = el;
        // Resting voltage: the better of two readings in a row with the engine stopped, so the dip while
        // starting doesn't count. Above 13.2 V something is charging it (a hybrid, or a charger).
        boolean still = rpm != null && rpm < 1 && v > 6 && v <= 13.2;
        restV = still && restPrev > 0 ? Math.max(v, restPrev) : 0;
        restPrev = still ? v : 0;
        if (v < 6 || v > 17 || now < 1700000000000L) return; // no reading, or the clock isn't set yet
        if (running ? el - runningSince < 60000 : restV == 0) return; // just started: still recovering
        try {
            String day = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new java.util.Date(now));
            synchronized (store) {
                JSONObject d = batt.length() > 0 ? batt.getJSONObject(batt.length() - 1) : null;
                if (d == null || !day.equals(d.optString("day"))) {
                    d = new JSONObject().put("day", day);
                    batt.put(d);
                    while (batt.length() > MAX_DAYS) batt.remove(0);
                }
                if (running) d.put("charge", d.has("charge") ? r2(d.getDouble("charge") * 0.95 + v * 0.05) : v);
                else d.put("rest", d.has("rest") ? Math.min(d.getDouble("rest"), restV) : restV);
                if (el - battSaved > 30000) { battSaved = el; prefs.edit().putString("batt", batt.toString()).apply(); }
            }
        } catch (Exception ignored) { }
    }

    private void poll() throws IOException, StopException {
        int slow = 0, silent = 0;
        long lastCodes = 0, lastBatt = 0;
        lastTick = 0; lastSpeed = -1; restPrev = restV = 0; misses.clear();
        for (String pid : SLOW) readPid(pid); // everything once, so the screen fills straight away
        while (true) {
            String[] c = queue.poll();
            if (c != null) {
                if ("stop".equals(c[0])) throw new StopException();
                if ("reconnect".equals(c[0])) throw new StopException(); // the loop connects again (new adapter)
                if ("scan".equals(c[0])) { lastCodes = 0; scans = 0; }
                if ("clear".equals(c[0])) clearCodes();
                if ("race".equals(c[0])) { race(); continue; }
                if ("newtrip".equals(c[0])) { newTrip(System.currentTimeMillis()); send(true); }
            }
            boolean answered = false;
            for (String pid : FAST) answered |= readPid(pid);
            tripTick();
            for (int asked = 0, looked = 0; asked < SLOW_PER_ROUND && looked < SLOW.length; looked++) {
                String pid = SLOW[slow++ % SLOW.length];
                if (supported.isEmpty() || supported.contains(pid)) { answered |= readPid(pid); asked++; }
            }
            long now = android.os.SystemClock.elapsedRealtime();
            if (now - lastBatt > 3000 || lastBatt == 0) {
                lastBatt = now;
                String v = cmd("ATRV", 1500).replaceAll("[^0-9.]", "");
                try { if (!v.isEmpty()) { double b = Double.parseDouble(v); put("battery", b); batteryTick(b); } } catch (NumberFormatException ignored) { }
            }
            // The ignition was switched off: the adapter stays on, the car goes quiet. Look for it again.
            silent = answered ? 0 : silent + 1;
            if (silent >= 4) { saveTrip(); parked(); note("the car stopped answering (ignition off?)"); throw new StopException(); }
            if (now - lastCodes > 30000 || lastCodes == 0) { readCodes(); lastCodes = android.os.SystemClock.elapsedRealtime(); }
            checkAlerts();
            send(false);
            try { Thread.sleep(150); } catch (InterruptedException ignored) { }
        }
    }

    /* ---------- the 0-100 timer: only the speed is asked for, as fast as the adapter can ---------- */

    private volatile String race = ""; // "" | stop (stop the car first) | ready | go | done | cancelled
    private volatile long raceAt = 0;  // when it moved off
    private volatile double race60 = 0, race100 = 0; // seconds

    private void race() throws IOException, StopException {
        race = "stop"; race60 = race100 = 0; raceAt = 0;
        send(true);
        long armed = android.os.SystemClock.elapsedRealtime(), prevT = 0;
        double start = 0, prev = -1;
        int fails = 0;
        String end = "cancelled";
        while (true) {
            String[] c = queue.peek();
            if (c != null) { if (c[0].startsWith("race")) queue.poll(); break; } // cancelled, or something else to do
            long a = android.os.SystemClock.elapsedRealtime();
            if (!ask("0D")) { if (++fails >= 8) break; continue; }
            fails = 0;
            long b = android.os.SystemClock.elapsedRealtime(), t = (a + b) / 2;
            speedAt = b;
            Double now = val("speed");
            double v = now == null ? 0 : now;
            tripTick();
            if (start == 0) {
                if (v < 1) { if (!"ready".equals(race)) { race = "ready"; send(true); } }
                else if (prev >= 0 && prev < 1) {
                    start = (prevT + t) / 2.0;
                    raceAt = System.currentTimeMillis() - Math.round(b - start);
                    race = "go"; send(true);
                }
                if (start == 0 && b - armed > 90000) break;
            } else {
                if (v < 1 || t - start > 60000) break;
                if (race60 == 0 && v >= 60) { race60 = cross(60, prev, prevT, v, t, start); send(true); }
                if (v >= 100) { race100 = cross(100, prev, prevT, v, t, start); end = "done"; break; }
            }
            prev = v; prevT = t;
            send(false);
        }
        race = end;
        send(true);
    }

    /** When the speed passed x, between two readings, in seconds from the start. */
    private static double cross(double x, double v0, long t0, double v1, long t1, double start) {
        double t = v1 > v0 && v0 < x ? t0 + (x - v0) / (v1 - v0) * (t1 - t0) : t1;
        return r2((t - start) / 1000);
    }

    // A reading the car stops answering is dropped after three misses, so an old number never stays up.
    private final Map<String, Integer> misses = new HashMap<>();
    private long speedAt = 0;
    private static final Map<String, String> KEYS = new HashMap<>();
    static {
        String[] k = {"0D", "speed", "0C", "rpm", "05", "coolant", "5C", "oil", "2F", "fuel", "04", "load", "0F", "intake", "46", "ambient",
            "11", "throttle", "1F", "runtime", "21", "milDistance", "31", "sinceCleared", "42", "ecuVolt", "10", "maf", "5E", "fuelRate", "0B", "map",
            "0E", "timing", "06", "stft", "07", "ltft", "08", "stft2", "09", "ltft2", "0A", "fuelPressure", "23", "railPressure", "33", "baro",
            "2E", "evap", "51", "fuelType", "A6", "odometer"};
        for (int i = 0; i < k.length; i += 2) KEYS.put(k[i], k[i + 1]);
    }

    /** Asks for one reading. False when the car supports it but didn't answer. */
    private boolean readPid(String pid) throws IOException, StopException {
        if (!supported.isEmpty() && !supported.contains(pid)) return false;
        if (ask(pid)) {
            misses.remove(pid);
            if ("0D".equals(pid)) speedAt = android.os.SystemClock.elapsedRealtime();
            return true;
        }
        int n = misses.containsKey(pid) ? misses.get(pid) + 1 : 1;
        misses.put(pid, n);
        if (n >= 3 && KEYS.containsKey(pid)) drop(KEYS.get(pid));
        return false;
    }

    private void drop(String k) { synchronized (values) { values.remove(k); } }

    private boolean ask(String pid) throws IOException, StopException {
        String r = cmd("01" + pid, 2000);
        String p = "41" + pid;
        for (String line : lines(r)) {
            int i = line.indexOf(p);
            if (i < 0) continue;
            String d = line.substring(i + 4);
            int a = byteAt(d, 0), b = byteAt(d, 1);
            if (a < 0) return false;
            switch (pid) {
                case "0D": put("speed", a); break;
                case "0C": if (b >= 0) put("rpm", (a * 256 + b) / 4.0); break;
                case "05": put("coolant", a - 40); break;
                case "5C": put("oil", a - 40); break;
                case "2F": put("fuel", a * 100 / 255.0); break;
                case "04": put("load", a * 100 / 255.0); break;
                case "0F": put("intake", a - 40); break;
                case "46": put("ambient", a - 40); break;
                case "11": put("throttle", a * 100 / 255.0); break;
                case "1F": if (b >= 0) put("runtime", a * 256 + b); break;
                case "21": if (b >= 0) put("milDistance", a * 256 + b); break;
                case "31": if (b >= 0) put("sinceCleared", a * 256 + b); break;
                case "42": if (b >= 0) put("ecuVolt", (a * 256 + b) / 1000.0); break;
                case "10": if (b >= 0) put("maf", (a * 256 + b) / 100.0); break;
                case "5E": if (b >= 0) put("fuelRate", (a * 256 + b) / 20.0); break;
                case "0B": put("map", a); break;
                case "0E": put("timing", a / 2.0 - 64); break;
                case "06": put("stft", (a - 128) * 100 / 128.0); break;
                case "07": put("ltft", (a - 128) * 100 / 128.0); break;
                case "08": put("stft2", (a - 128) * 100 / 128.0); break;
                case "09": put("ltft2", (a - 128) * 100 / 128.0); break;
                case "0A": put("fuelPressure", a * 3); break;
                case "23": if (b >= 0) put("railPressure", (a * 256 + b) * 10); break;
                case "33": put("baro", a); break;
                case "2E": put("evap", a * 100 / 255.0); break;
                case "51": put("fuelType", a); break;
                case "A6": {
                    int c3 = byteAt(d, 2), c4 = byteAt(d, 3);
                    if (b >= 0 && c4 >= 0) put("odometer", ((long) a << 24 | (long) b << 16 | (long) c3 << 8 | c4) / 10.0);
                    break;
                }
                default: break;
            }
            return true;
        }
        return false;
    }

    private void readCodes() throws IOException, StopException {
        String r = cmd("0101", 2000);
        for (String line : lines(r)) {
            int i = line.indexOf("4101");
            if (i >= 0) {
                String d = line.substring(i + 4);
                int a = byteAt(d, 0);
                if (a >= 0) mil = (a & 0x80) != 0;
                monitors(byteAt(d, 1), byteAt(d, 2), byteAt(d, 3));
                break;
            }
        }
        List<String[]> found = new ArrayList<>();
        for (String code : dtcs(cmd("03", 4000), "43")) found.add(new String[]{code, "stored"});
        for (String code : dtcs(cmd("07", 4000), "47")) {
            boolean dup = false;
            for (String[] f : found) if (f[0].equals(code)) dup = true;
            if (!dup) found.add(new String[]{code, "pending"});
        }
        // Permanent codes (newer cars): only the car itself erases them, once the fault is really gone.
        if (can && scans % 10 == 0) permanent = dtcs(cmd("0A", 3000), "4A");
        for (String code : permanent) {
            boolean dup = false;
            for (String[] f : found) if (f[0].equals(code)) dup = true;
            if (!dup) found.add(new String[]{code, "permanent"});
        }
        boolean stored = false;
        for (String[] f : found) if ("stored".equals(f[1])) stored = true;
        if (!stored) freeze = null; else if (freeze == null && scans % 10 == 0) readFreeze();
        scans++;
        synchronized (codes) { codes.clear(); codes.addAll(found); }
        remember(found);
        scannedAt = System.currentTimeMillis();
        send(true);
    }

    private int scans = 0;
    private List<String> permanent = new ArrayList<>();
    private volatile JSONObject freeze; // what the car was doing when it stored the fault
    private volatile JSONArray monitors = new JSONArray(); // the car's self-checks: {k, done}

    /** The self-checks an emissions inspection looks at (mode 01 PID 01, bytes B to D). */
    private void monitors(int b, int c, int d) {
        if (b < 0 || c < 0 || d < 0) return;
        String[] cont = {"misfire", "fuelsys", "components"};
        String[] spark = {"cat", "heatedcat", "evap", "air2", "gpf", "o2", "o2heater", "egr"};
        String[] dies = {"nmhc", "nox", null, "boost", null, "exhaust", "dpf", "egr"};
        JSONArray out = new JSONArray();
        try {
            for (int i = 0; i < 3; i++) if ((b & 1 << i) != 0) out.put(new JSONObject().put("k", cont[i]).put("done", (b & 16 << i) == 0));
            String[] n = (b & 8) != 0 ? dies : spark;
            for (int i = 0; i < 8; i++) if ((c & 1 << i) != 0 && n[i] != null) out.put(new JSONObject().put("k", n[i]).put("done", (d & 1 << i) == 0));
        } catch (Exception ignored) { }
        monitors = out;
    }

    private void readFreeze() throws IOException, StopException {
        String code = null;
        for (String l : lines(cmd("020200", 3000))) {
            int i = l.indexOf("420200");
            if (i >= 0 && l.length() >= i + 10 && !"0000".equals(l.substring(i + 6, i + 10))) code = decode(l.substring(i + 6, i + 10));
        }
        if (code == null) return;
        try {
            JSONObject f = new JSONObject().put("code", code);
            for (String pid : new String[]{"0D", "0C", "05", "04", "11"}) {
                for (String l : lines(cmd("02" + pid + "00", 2000))) {
                    int i = l.indexOf("42" + pid + "00");
                    if (i < 0) continue;
                    int a = byteAt(l.substring(i + 6), 0), b = byteAt(l.substring(i + 6), 1);
                    if (a < 0) continue;
                    if ("0D".equals(pid)) f.put("speed", a);
                    else if ("0C".equals(pid)) { if (b >= 0) f.put("rpm", (a * 256 + b) / 4); }
                    else if ("05".equals(pid)) f.put("coolant", a - 40);
                    else f.put("04".equals(pid) ? "load" : "throttle", Math.round(a * 100 / 255.0));
                    break;
                }
            }
            freeze = f;
        } catch (org.json.JSONException ignored) { }
    }

    /** Keeps a history of fault codes, so one that comes and goes can still be shown to a mechanic. */
    private void remember(List<String[]> found) {
        if (found.isEmpty()) return;
        long now = System.currentTimeMillis();
        try {
            synchronized (store) {
                boolean changed = false;
                for (String[] f : found) {
                    JSONObject e = null;
                    for (int i = 0; i < seen.length(); i++) if (f[0].equals(seen.getJSONObject(i).optString("code"))) e = seen.getJSONObject(i);
                    if (e == null) { e = new JSONObject().put("code", f[0]).put("first", now).put("last", 0); seen.put(e); }
                    if (Math.abs(now - e.optLong("last")) > 600000) { e.put("last", now); changed = true; }
                }
                while (seen.length() > 40) seen.remove(0);
                if (changed) fullAt = 0;
                if (changed) prefs.edit().putString("seen", seen.toString()).apply();
            }
        } catch (Exception ignored) { }
    }

    private void clearCodes() throws IOException, StopException {
        String r = cmd("04", 5000);
        cleared = r.contains("44") ? "ok" : "failed";
        knownCodes.clear();
        freeze = null; scans = 0;
        readCodes();
        cleared = "";
    }

    /** Fault codes in a mode 03 / 07 answer (CAN: a count byte first; older buses: 3 codes a line). */
    private List<String> dtcs(String r, String head) {
        List<String> out = new ArrayList<>();
        List<String> msgs = new ArrayList<>();
        List<String> ls = lines(r);
        boolean frames = false;
        for (String l : ls) if (l.matches("^[0-9A-F]:.*")) frames = true;
        if (frames) {
            StringBuilder sb = new StringBuilder();
            for (String l : ls) if (l.matches("^[0-9A-F]:.*")) sb.append(l.substring(2));
            msgs.add(sb.toString());
        } else msgs.addAll(ls);
        for (String m : msgs) {
            int i = m.indexOf(head);
            if (i < 0) continue;
            String d = m.substring(i + 2);
            if (can && d.length() >= 2) {
                int n = byteAt(d, 0);
                d = d.substring(2);
                if (n >= 0) d = d.substring(0, Math.min(d.length(), n * 4));
            }
            for (int k = 0; k + 4 <= d.length(); k += 4) {
                String c = d.substring(k, k + 4);
                if ("0000".equals(c)) continue;
                String code = decode(c);
                if (code != null && !out.contains(code)) out.add(code);
            }
        }
        return out;
    }

    private static String decode(String four) {
        try {
            int a = Integer.parseInt(four.substring(0, 2), 16);
            char sys = "PCBU".charAt(a >> 6);
            return sys + Integer.toString((a >> 4) & 3) + Integer.toHexString(a & 0xF).toUpperCase(Locale.ROOT) + four.substring(2).toUpperCase(Locale.ROOT);
        } catch (Exception e) {
            return null;
        }
    }

    /* ---------- talking to the ELM327 ---------- */

    private String cmd(String c, long timeoutMs) throws IOException, StopException {
        if (out == null || in == null) throw new IOException("not connected");
        while (in.available() > 0) in.read(); // anything left over
        out.write((c + "\r").getBytes("US-ASCII"));
        out.flush();
        StringBuilder sb = new StringBuilder();
        long end = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < end) {
            if (in.available() > 0) {
                int b = in.read();
                if (b < 0) throw new IOException("adapter closed");
                if (b == '>') break;
                sb.append((char) b);
            } else {
                try { Thread.sleep(8); } catch (InterruptedException ignored) { }
            }
        }
        String r = sb.toString().toUpperCase(Locale.ROOT);
        if (r.contains("STOPPED")) return "";
        return r;
    }

    /** The answer's lines without spaces, echoes and status words. */
    private static List<String> lines(String r) {
        List<String> out = new ArrayList<>();
        for (String l : r.split("[\r\n]+")) {
            String t = l.replace(" ", "").trim();
            if (t.isEmpty() || t.startsWith("SEARCHING") || t.equals("OK") || t.contains("NODATA")
                    || t.contains("ERROR") || t.contains("UNABLE") || t.equals("?") || t.startsWith("BUSINIT")) continue;
            if (t.matches("^[0-9A-F]{3}$")) continue; // a multi-frame length line
            out.add(t);
        }
        return out;
    }

    private static int byteAt(String hex, int i) {
        if (hex.length() < i * 2 + 2) return -1;
        try { return Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16); } catch (NumberFormatException e) { return -1; }
    }

    private static String hex2(int v) { return String.format(Locale.ROOT, "%02X", v); }

    private void put(String k, double v) { synchronized (values) { values.put(k, v); } }

    private Double val(String k) { synchronized (values) { return values.get(k); } }

    private static final class StopException extends Exception { }

    /* ---------- alerts ---------- */

    private void checkAlerts() {
        boolean ar = !"en".equals(prefs.getString("lang", "ar"));
        Double coolant = val("coolant"), oil = val("oil"), batt = val("battery"), rpm = val("rpm"), fuel = val("fuel");
        boolean running = rpm != null && rpm > 400;
        if (coolant != null && coolant >= prefs.getInt("coolantMax", 110)) alert("coolant", ar ? "حرارة المحرك مرتفعة: " + Math.round(coolant) + " درجة. توقف في مكان آمن ودع المحرك يبرد."
                : "Engine temperature is high: " + Math.round(coolant) + " degrees. Pull over safely and let the engine cool.");
        if (oil != null && oil >= 130) alert("oil", ar ? "حرارة الزيت مرتفعة: " + Math.round(oil) + " درجة." : "Oil temperature is high: " + Math.round(oil) + " degrees.");
        boolean battOn = prefs.getBoolean("batteryAlert", true);
        if (battOn && batt != null && running && batt > 5 && batt < 12.8 && System.currentTimeMillis() - connectedAt > 60000)
            alert("charging", ar ? "جهد البطارية منخفض والمحرك يعمل: " + one(batt) + " فولت. قد تكون هناك مشكلة في الشحن."
                    : "Battery is at " + one(batt) + " volts with the engine running. The charging system may have a problem.");
        if (battOn && restV > 5 && restV < 11.9)
            alert("battery", ar ? "البطارية ضعيفة: " + one(restV) + " فولت." : "The battery is weak: " + one(restV) + " volts.");
        if (fuel != null && fuel > 0 && fuel <= prefs.getInt("fuelMin", 10)) alert("fuel", ar ? "الوقود قارب على النفاد: " + Math.round(fuel) + " بالمئة." : "Fuel is low: " + Math.round(fuel) + " percent.");
        List<String> fresh = new ArrayList<>();
        synchronized (codes) { for (String[] c : codes) if ("stored".equals(c[1]) && knownCodes.add(c[0])) fresh.add(c[0]); }
        if (!fresh.isEmpty() && (mil || scannedAt > 0)) {
            String list = android.text.TextUtils.join(", ", fresh);
            alert("dtc" + list, ar ? "لمبة فحص المحرك: رمز عطل جديد " + list + ". افتح حالة السيارة للتفاصيل."
                    : "Check engine: new fault code " + list + ". Open Car status for details.");
        }
    }

    private static String one(double v) { return String.format(Locale.ROOT, "%.1f", v); }

    /** Says it and shows it, at most once every 10 minutes for the same thing. */
    private void alert(String key, String text) {
        long now = System.currentTimeMillis();
        Long at = alertAt.get(key);
        if (at != null && now - at < 600000) return;
        alertAt.put(key, now);
        notify(key, text);
        if (prefs.getBoolean("voice", true)) speak(text);
        try {
            ctx.sendBroadcast(new Intent(STATE).setPackage(MediaListener.LAUNCHER)
                    .putExtra("alert", text).putExtra("state", stateJson(true)));
        } catch (Exception ignored) { }
    }

    private void speak(final String text) {
        final boolean ar = !"en".equals(prefs.getString("lang", "ar"));
        if (tts == null) {
            tts = new TextToSpeech(ctx, new TextToSpeech.OnInitListener() {
                @Override public void onInit(int s) {
                    ttsReady = s == TextToSpeech.SUCCESS;
                    if (ttsReady) say(text, ar);
                }
            });
            return;
        }
        if (ttsReady) say(text, ar);
    }

    private void say(String text, boolean ar) {
        try {
            Locale l = ar ? new Locale("ar") : Locale.US;
            if (tts.isLanguageAvailable(l) < TextToSpeech.LANG_AVAILABLE) l = Locale.US;
            tts.setLanguage(l);
            tts.speak(text, TextToSpeech.QUEUE_ADD, null, "mk-obd-" + System.currentTimeMillis());
        } catch (Exception ignored) { }
    }

    private void notify(String key, String text) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            boolean ar = !"en".equals(prefs.getString("lang", "ar"));
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel("obd", ar ? "تنبيهات السيارة" : "Car alerts", NotificationManager.IMPORTANCE_HIGH);
                ch.setSound(null, null); // the voice says it
                nm.createNotificationChannel(ch);
                b = new Notification.Builder(ctx, "obd");
            } else {
                b = new Notification.Builder(ctx).setPriority(Notification.PRIORITY_HIGH);
            }
            b.setSmallIcon(android.R.drawable.stat_sys_warning)
                    .setContentTitle(ar ? "حالة السيارة" : "Car status")
                    .setContentText(text)
                    .setStyle(new Notification.BigTextStyle().bigText(text))
                    .setAutoCancel(true);
            Intent open = ctx.getPackageManager().getLaunchIntentForPackage(MediaListener.LAUNCHER);
            if (open != null) {
                open.putExtra("open", "obd");
                b.setContentIntent(android.app.PendingIntent.getActivity(ctx, 7, open,
                        android.app.PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? android.app.PendingIntent.FLAG_IMMUTABLE : 0)));
            }
            nm.notify(key.hashCode(), b.build());
        } catch (Exception e) {
            Log.w(TAG, "notify: " + e);
        }
    }

    /* ---------- to the launcher ---------- */

    private long sentAt = 0;
    private volatile long fullAt = 0; // when the histories last went along; 0: they changed, or were asked for

    /** The state for the launcher: always on a change, every round only while it is showing it. */
    private void send(boolean force) {
        long now = System.currentTimeMillis();
        if (!force && (now > watchUntil || now - sentAt < 900)) return;
        sentAt = now;
        try {
            ctx.sendBroadcast(new Intent(STATE).setPackage(MediaListener.LAUNCHER).putExtra("state", stateJson(force)));
        } catch (Exception ignored) { }
    }

    @SuppressWarnings("MissingPermission")
    private String stateJson(boolean full) {
        long el = android.os.SystemClock.elapsedRealtime();
        // The histories are most of a report's size: at most every 30 s, unless they changed.
        boolean hist = full && (fullAt == 0 || el - fullAt > 30000);
        if (hist) fullAt = el;
        try {
            JSONObject o = new JSONObject();
            JSONArray lg = new JSONArray();
            synchronized (log) { for (String l : log) lg.put(l); }
            o.put("stage", stage).put("elm", elm).put("log", lg).put("protocol", protocol);
            JSONArray sp = new JSONArray();
            for (String p : supported) sp.put(p);
            o.put("pids", sp);
            synchronized (store) {
                if (tripStart > 0) o.put("trip", tripJson());
                // The histories only go along now and then (the page keeps the last ones it got).
                if (hist) o.put("trips", new JSONArray(trips.toString())).put("batt", new JSONArray(batt.toString())).put("seen", new JSONArray(seen.toString()));
            }
            o.put("totals", new JSONObject().put("fuel", r3(totFuel)).put("km", r2(totKm))).put("parkedAt", parkedAt);
            o.put("race", new JSONObject().put("state", race).put("at", raceAt).put("t60", race60).put("t100", race100));
            o.put("monitors", monitors).put("fuelFrom", fuelFrom);
            JSONObject fz = freeze;
            if (fz != null) o.put("freeze", fz);
            o.put("cfg", new JSONObject().put("coolantMax", prefs.getInt("coolantMax", 110)).put("fuelMin", prefs.getInt("fuelMin", 10))
                    .put("engineL", r2(prefs.getFloat("engineL", 0f))).put("fuelKind", prefs.getString("fuelKind", ""))
                    .put("fuelFactor", r3(prefs.getFloat("fuelFactor", 1f)))
                    .put("batteryAlert", prefs.getBoolean("batteryAlert", true)));
            o.put("status", status).put("error", error).put("mil", mil).put("vin", vin)
                    .put("scannedAt", scannedAt).put("cleared", cleared).put("at", System.currentTimeMillis())
                    .put("voice", prefs.getBoolean("voice", true));
            JSONObject v = new JSONObject();
            synchronized (values) { for (Map.Entry<String, Double> e : values.entrySet()) v.put(e.getKey(), e.getValue()); }
            o.put("values", v);
            JSONArray cs = new JSONArray();
            synchronized (codes) { for (String[] c : codes) cs.put(new JSONObject().put("code", c[0]).put("kind", c[1])); }
            o.put("codes", cs);
            String addr = prefs.getString("address", "");
            o.put("address", addr);
            JSONArray devs = new JSONArray();
            BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
            if (bt != null && hasPermission()) {
                try {
                    for (BluetoothDevice d : bt.getBondedDevices()) {
                        String n = d.getName() == null ? d.getAddress() : d.getName();
                        devs.put(new JSONObject().put("name", n).put("address", d.getAddress()));
                        if (d.getAddress().equals(addr)) o.put("device", n);
                    }
                } catch (Exception ignored) { }
            }
            o.put("devices", devs);
            if (addr.length() > 0 && !o.has("device") && prefs.getString("name", null) != null) o.put("device", prefs.getString("name", null));
            JSONArray le = new JSONArray();
            synchronized (bleFound) {
                List<String[]> sorted = new ArrayList<>(bleFound);
                java.util.Collections.sort(sorted, new java.util.Comparator<String[]>() {
                    @Override public int compare(String[] a, String[] b) {
                        boolean oa = obdName(a[0]), ob = obdName(b[0]);
                        if (oa != ob) return oa ? -1 : 1;
                        return Integer.parseInt(b[2]) - Integer.parseInt(a[2]);
                    }
                });
                for (String[] f : sorted) le.put(new JSONObject().put("name", f[0]).put("address", f[1]).put("rssi", Integer.parseInt(f[2])).put("obd", obdName(f[0])));
            }
            o.put("crash", (Crash.last(ctx) + Crash.starts(ctx)).trim());
            o.put("ble", le).put("bleScan", bleScan).put("type", prefs.getString("type", "classic"));
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }
}
