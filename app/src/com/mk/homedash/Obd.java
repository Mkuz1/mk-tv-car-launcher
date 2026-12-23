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
    private final Set<String> supported = new LinkedHashSet<>();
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
            case "scan": queue.offer(new String[]{"scan"}); break;
            case "clear": queue.offer(new String[]{"clear"}); break;
            case "voice": prefs.edit().putBoolean("voice", !"off".equals(arg)).apply(); send(true); break;
            default: break;
        }
    }

    private synchronized void ensureWorker() {
        if (worker != null && worker.isAlive()) return;
        worker = new Thread(new Runnable() { @Override public void run() { loop(); } }, "MK OBD");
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
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
        if (ble != null) ble.close();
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
    private static final String[] FAST = {"0D", "0C", "10", "5E", "04", "11", "0B"};
    private static final String[] SLOW = {"05", "5C", "2F", "0F", "46", "1F", "21", "31", "42", "A6", "0E", "06", "07", "08", "09", "0A", "23", "33", "2E", "51"};

    /* ---------- trip: distance and fuel since the engine started (kept across short drop-outs) ---------- */
    private double tripKm = 0, tripFuel = 0, tripMax = 0, tripSec = 0, tripMoveSec = 0;
    private long tripStart = 0, tripLast = 0, lastTick = 0;
    private String protocol = "";

    /** Litres per hour from the fuel-rate PID, or from air flow (petrol 14.7:1, 745 g/L; diesel 14.5:1, 832 g/L). */
    private Double litresPerHour() {
        Double rate = val("fuelRate");
        if (rate != null) return rate;
        Double maf = val("maf");
        if (maf == null) return null;
        Double ft = val("fuelType");
        boolean diesel = ft != null && (ft == 4 || ft == 5 || ft == 23);
        return diesel ? maf * 3600 / (14.5 * 832) : maf * 3600 / (14.7 * 745);
    }

    private void tripTick() {
        long now = System.currentTimeMillis();
        if (tripLast == 0 || now - tripLast > 10 * 60000) { // a new trip after 10 minutes without the car
            tripKm = 0; tripFuel = 0; tripMax = 0; tripSec = 0; tripMoveSec = 0; tripStart = now; lastTick = 0;
        }
        tripLast = now;
        if (lastTick > 0) {
            double dt = Math.min(5, (now - lastTick) / 1000.0);
            Double sp = val("speed"), rpm = val("rpm");
            double v = sp == null ? 0 : sp;
            tripKm += v * dt / 3600;
            if (v > tripMax) tripMax = v;
            if (rpm != null && rpm > 300) tripSec += dt;
            if (v > 2) tripMoveSec += dt;
            Double lph = litresPerHour();
            if (lph != null && rpm != null && rpm > 300) tripFuel += lph * dt / 3600;
            if (lph != null) {
                put("lph", lph);
                if (v > 5) put("lp100", lph / v * 100); else synchronized (values) { values.remove("lp100"); }
            }
        }
        lastTick = now;
    }

    private void poll() throws IOException, StopException {
        int round = 0;
        long lastCodes = 0;
        while (true) {
            String[] c = queue.poll();
            if (c != null) {
                if ("stop".equals(c[0])) throw new StopException();
                if ("reconnect".equals(c[0])) throw new StopException(); // the loop connects again (new adapter)
                if ("scan".equals(c[0])) lastCodes = 0;
                if ("clear".equals(c[0])) clearCodes();
            }
            for (String pid : FAST) readPid(pid);
            tripTick();
            if (round % 5 == 0) {
                for (String pid : SLOW) readPid(pid);
                String v = cmd("ATRV", 1500).replaceAll("[^0-9.]", "");
                try { if (!v.isEmpty()) put("battery", Double.parseDouble(v)); } catch (NumberFormatException ignored) { }
            }
            long now = System.currentTimeMillis();
            if (now - lastCodes > 30000) { readCodes(); lastCodes = now; }
            checkAlerts();
            send(false);
            round++;
            try { Thread.sleep(300); } catch (InterruptedException ignored) { }
        }
    }

    private void readPid(String pid) throws IOException, StopException {
        if (!supported.isEmpty() && !supported.contains(pid)) return;
        String r = cmd("01" + pid, 2000);
        String p = "41" + pid;
        for (String line : lines(r)) {
            int i = line.indexOf(p);
            if (i < 0) continue;
            String d = line.substring(i + 4);
            int a = byteAt(d, 0), b = byteAt(d, 1);
            if (a < 0) return;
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
            return;
        }
    }

    private void readCodes() throws IOException, StopException {
        String r = cmd("0101", 2000);
        for (String line : lines(r)) {
            int i = line.indexOf("4101");
            if (i >= 0) { int a = byteAt(line.substring(i + 4), 0); if (a >= 0) mil = (a & 0x80) != 0; break; }
        }
        List<String[]> found = new ArrayList<>();
        for (String code : dtcs(cmd("03", 4000), "43")) found.add(new String[]{code, "stored"});
        for (String code : dtcs(cmd("07", 4000), "47")) {
            boolean dup = false;
            for (String[] f : found) if (f[0].equals(code)) dup = true;
            if (!dup) found.add(new String[]{code, "pending"});
        }
        synchronized (codes) { codes.clear(); codes.addAll(found); }
        scannedAt = System.currentTimeMillis();
        send(true);
    }

    private void clearCodes() throws IOException, StopException {
        String r = cmd("04", 5000);
        cleared = r.contains("44") ? "ok" : "failed";
        knownCodes.clear();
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
        if (coolant != null && coolant >= 110) alert("coolant", ar ? "حرارة المحرك مرتفعة: " + Math.round(coolant) + " درجة. توقف في مكان آمن ودع المحرك يبرد."
                : "Engine temperature is high: " + Math.round(coolant) + " degrees. Pull over safely and let the engine cool.");
        if (oil != null && oil >= 130) alert("oil", ar ? "حرارة الزيت مرتفعة: " + Math.round(oil) + " درجة." : "Oil temperature is high: " + Math.round(oil) + " degrees.");
        if (batt != null && running && batt > 5 && batt < 12.8 && System.currentTimeMillis() - connectedAt > 60000)
            alert("charging", ar ? "جهد البطارية منخفض والمحرك يعمل: " + one(batt) + " فولت. قد تكون هناك مشكلة في الشحن."
                    : "Battery is at " + one(batt) + " volts with the engine running. The charging system may have a problem.");
        if (batt != null && !running && batt > 5 && batt < 11.9)
            alert("battery", ar ? "البطارية ضعيفة: " + one(batt) + " فولت." : "The battery is weak: " + one(batt) + " volts.");
        if (fuel != null && fuel > 0 && fuel <= 10) alert("fuel", ar ? "الوقود قارب على النفاد: " + Math.round(fuel) + " بالمئة." : "Fuel is low: " + Math.round(fuel) + " percent.");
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
                    .putExtra("alert", text).putExtra("state", stateJson()));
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

    /** The state for the launcher: always on a change, every round only while it is showing it. */
    private void send(boolean force) {
        long now = System.currentTimeMillis();
        if (!force && (now > watchUntil || now - sentAt < 900)) return;
        sentAt = now;
        try {
            ctx.sendBroadcast(new Intent(STATE).setPackage(MediaListener.LAUNCHER).putExtra("state", stateJson()));
        } catch (Exception ignored) { }
    }

    @SuppressWarnings("MissingPermission")
    private String stateJson() {
        try {
            JSONObject o = new JSONObject();
            JSONArray lg = new JSONArray();
            synchronized (log) { for (String l : log) lg.put(l); }
            o.put("stage", stage).put("elm", elm).put("log", lg).put("protocol", protocol);
            JSONArray sp = new JSONArray();
            for (String p : supported) sp.put(p);
            o.put("pids", sp);
            if (tripStart > 0) o.put("trip", new JSONObject().put("start", tripStart).put("last", tripLast).put("km", tripKm)
                    .put("fuel", tripFuel).put("max", tripMax).put("sec", tripSec).put("moveSec", tripMoveSec));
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
            o.put("ble", le).put("bleScan", bleScan).put("type", prefs.getString("type", "classic"));
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }
}
