package com.mk.homedash;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

/**
 * In MK Car Helper: ends split screen without the accessibility service. It can't be split
 * (resizeableActivity=false in the manifest), so Android closes the split to show it; it shows
 * nothing and goes straight to the car home screen. Opening it with no split on screen just goes Home.
 */
public class Unsplit extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override public void run() {
                try {
                    startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                            .setPackage(MediaListener.LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (Exception ignored) { }
                finish();
            }
        }, 350);
    }

    static Intent intent() {
        return new Intent().setClassName(SplitReceiver.PACKAGE, Unsplit.class.getName())
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION);
    }
}
