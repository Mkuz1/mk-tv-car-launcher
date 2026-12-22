package com.mk.homedash;

import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothProfile;
import android.content.Context;
import android.os.Build;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

/**
 * In MK Car Helper: an ELM327 adapter over Bluetooth Low Energy (the "Bluetooth 4.0 / iPhone"
 * kind), seen as a plain input and output stream so Obd talks to it exactly as over classic
 * Bluetooth. The adapter's answers arrive as notifications on one characteristic and commands go
 * out on another; the well-known pairs (FFE0/FFE1, FFF0/FFF1+FFF2, 18F0/2AF0+2AF1, the Vlink /
 * OBDLink services) are tried first, then any service with a notify and a write characteristic.
 */
@SuppressWarnings({"MissingPermission", "deprecation"})
final class BleLink {

    private static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private static final String[] KNOWN = {"ffe0", "fff0", "18f0", "e7810a71-73ae-499d-8c15-faa9aef0c3f2", "0000ae30"};

    final InputStream in;
    final OutputStream out;
    private BluetoothGatt gatt;
    private volatile boolean closed;
    private BluetoothGattCharacteristic rx, tx;

    // Bytes from the adapter, waiting to be read.
    private final byte[] buf = new byte[8192];
    private int head, size;

    private final CountDownLatch connected = new CountDownLatch(1), discovered = new CountDownLatch(1);
    private final Semaphore op = new Semaphore(0);
    private volatile int opStatus;

    private BleLink() {
        in = new InputStream() {
            @Override public int read() throws IOException {
                synchronized (buf) {
                    while (size == 0) {
                        if (closed) return -1;
                        try { buf.wait(200); } catch (InterruptedException e) { throw new IOException("interrupted"); }
                    }
                    int b = buf[head] & 0xff;
                    head = (head + 1) % buf.length;
                    size--;
                    return b;
                }
            }
            @Override public int available() throws IOException {
                if (closed) throw new IOException("adapter closed");
                synchronized (buf) { return size; }
            }
        };
        out = new OutputStream() {
            @Override public void write(int b) throws IOException { write(new byte[]{(byte) b}, 0, 1); }
            @Override public void write(byte[] b, int off, int len) throws IOException {
                for (int i = 0; i < len; i += 20) send(java.util.Arrays.copyOfRange(b, off + i, off + Math.min(len, i + 20)));
            }
        };
    }

    static BleLink open(Context ctx, BluetoothDevice d) throws IOException {
        BleLink l = new BleLink();
        try {
            l.connect(ctx, d);
            return l;
        } catch (IOException e) {
            l.close();
            throw e;
        }
    }

    private final BluetoothGattCallback cb = new BluetoothGattCallback() {
        @Override public void onConnectionStateChange(BluetoothGatt g, int status, int state) {
            if (state == BluetoothProfile.STATE_CONNECTED && status == BluetoothGatt.GATT_SUCCESS) connected.countDown();
            else if (state == BluetoothProfile.STATE_DISCONNECTED) {
                closed = true;
                connected.countDown(); discovered.countDown(); op.release();
                synchronized (buf) { buf.notifyAll(); }
            }
        }
        @Override public void onServicesDiscovered(BluetoothGatt g, int status) { discovered.countDown(); }
        @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor dsc, int status) { opStatus = status; op.release(); }
        @Override public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int status) { opStatus = status; op.release(); }
        @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
            if (rx == null || !c.getUuid().equals(rx.getUuid())) return;
            byte[] v = c.getValue();
            if (v == null) return;
            synchronized (buf) {
                for (byte b : v) {
                    if (size == buf.length) { head = (head + 1) % buf.length; size--; } // drop the oldest
                    buf[(head + size) % buf.length] = b;
                    size++;
                }
                buf.notifyAll();
            }
        }
    };

    private void connect(Context ctx, BluetoothDevice d) throws IOException {
        gatt = Build.VERSION.SDK_INT >= 23 ? d.connectGatt(ctx, false, cb, BluetoothDevice.TRANSPORT_LE) : d.connectGatt(ctx, false, cb);
        if (gatt == null) throw new IOException("BLE not available");
        await(connected, 12000, "BLE connect timed out");
        if (closed) throw new IOException("BLE connect failed");
        try { Thread.sleep(300); } catch (InterruptedException ignored) { }
        if (!gatt.discoverServices()) throw new IOException("BLE discovery failed");
        await(discovered, 10000, "BLE discovery timed out");
        if (closed) throw new IOException("BLE disconnected");
        pick(gatt.getServices());
        if (rx == null || tx == null) throw new IOException("Not an OBD adapter (no BLE serial service)");
        gatt.setCharacteristicNotification(rx, true);
        BluetoothGattDescriptor dsc = rx.getDescriptor(CCCD);
        if (dsc != null) {
            boolean notify = (rx.getProperties() & BluetoothGattCharacteristic.PROPERTY_NOTIFY) != 0;
            dsc.setValue(notify ? BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE : BluetoothGattDescriptor.ENABLE_INDICATION_VALUE);
            op.drainPermits();
            if (gatt.writeDescriptor(dsc)) awaitOp(3000);
        }
    }

    /** The serial pair: a known service first, otherwise the first service that has both. */
    private void pick(List<BluetoothGattService> services) {
        for (int pass = 0; pass < 2 && (rx == null || tx == null); pass++) {
            for (BluetoothGattService s : services) {
                String id = s.getUuid().toString().toLowerCase(Locale.ROOT);
                boolean known = false;
                for (String k : KNOWN) if (id.startsWith("0000" + k) || id.startsWith(k)) known = true;
                if (pass == 0 && !known) continue;
                if (id.startsWith("00001800") || id.startsWith("00001801") || id.startsWith("0000180a")) continue; // generic services
                BluetoothGattCharacteristic r = null, t = null;
                for (BluetoothGattCharacteristic c : s.getCharacteristics()) {
                    int p = c.getProperties();
                    if (r == null && (p & (BluetoothGattCharacteristic.PROPERTY_NOTIFY | BluetoothGattCharacteristic.PROPERTY_INDICATE)) != 0) r = c;
                    if (t == null && (p & (BluetoothGattCharacteristic.PROPERTY_WRITE | BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE)) != 0) t = c;
                }
                if (r != null && t != null) { rx = r; tx = t; return; }
            }
        }
    }

    private void send(byte[] chunk) throws IOException {
        if (closed || gatt == null || tx == null) throw new IOException("adapter closed");
        boolean withResponse = (tx.getProperties() & BluetoothGattCharacteristic.PROPERTY_WRITE) != 0;
        tx.setWriteType(withResponse ? BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT : BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE);
        tx.setValue(chunk);
        op.drainPermits();
        boolean ok = false;
        for (int i = 0; i < 5 && !(ok = gatt.writeCharacteristic(tx)); i++) {
            try { Thread.sleep(30); } catch (InterruptedException ignored) { }
        }
        if (!ok) throw new IOException("BLE write failed");
        awaitOp(withResponse ? 2000 : 300);
    }

    private void await(CountDownLatch l, long ms, String what) throws IOException {
        try { if (!l.await(ms, TimeUnit.MILLISECONDS)) throw new IOException(what); }
        catch (InterruptedException e) { throw new IOException("interrupted"); }
    }

    private void awaitOp(long ms) {
        try { op.tryAcquire(ms, TimeUnit.MILLISECONDS); } catch (InterruptedException ignored) { }
    }

    void close() {
        closed = true;
        synchronized (buf) { buf.notifyAll(); }
        try { if (gatt != null) { gatt.disconnect(); gatt.close(); } } catch (Exception ignored) { }
        gatt = null;
    }
}
