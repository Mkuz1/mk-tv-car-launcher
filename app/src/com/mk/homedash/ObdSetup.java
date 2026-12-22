package com.mk.homedash;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;

import java.util.ArrayList;
import java.util.List;

/**
 * In MK Car Helper: asks Android for the Bluetooth permission car health needs (Android 12 and
 * later; older head units grant it at install) and for notifications (Android 13+), then closes.
 * The launcher opens it from Car status when the helper reports "permission".
 */
public class ObdSetup extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        List<String> ask = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 31 && checkSelfPermission("android.permission.BLUETOOTH_CONNECT") != 0)
            ask.add("android.permission.BLUETOOTH_CONNECT");
        // "Find Bluetooth LE adapter": scanning needs its own permission (Location before Android 12).
        if (getSharedPreferences("obd", 0).getBoolean("wantBle", false)) {
            if (Build.VERSION.SDK_INT >= 31 && checkSelfPermission("android.permission.BLUETOOTH_SCAN") != 0)
                ask.add("android.permission.BLUETOOTH_SCAN");
            else if (Build.VERSION.SDK_INT >= 23 && Build.VERSION.SDK_INT < 31 && checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") != 0)
                ask.add("android.permission.ACCESS_FINE_LOCATION");
        }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0)
            ask.add("android.permission.POST_NOTIFICATIONS");
        if (ask.isEmpty()) { done(); return; }
        requestPermissions(ask.toArray(new String[0]), 1);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        done();
    }

    private void done() {
        if (getSharedPreferences("obd", 0).getBoolean("wantBle", false)) {
            getSharedPreferences("obd", 0).edit().putBoolean("wantBle", false).apply();
            Obd.get(this).command("scanBle", null, null);
            finish();
            return;
        }
        Obd.get(this).command("connect", null, null);
        finish();
    }
}
