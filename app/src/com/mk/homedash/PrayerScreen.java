package com.mk.homedash;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * TV: "It's time for Asr" over the whole screen at prayer time (optional, off by default),
 * with a soft two-note chime unless the tone is switched off. Any button closes it; it closes
 * by itself after three minutes.
 */
public class PrayerScreen extends Activity {

    private static final long SHOW_MS = 3 * 60 * 1000;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private AudioTrack track;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        String ar = getIntent().getStringExtra("ar"), en = getIntent().getStringExtra("en"), sub = getIntent().getStringExtra("sub");

        FrameLayout root = new FrameLayout(this);
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[] {0xFF0C2A26, 0xFF0E1622, 0xFF1A1410});
        root.setBackground(bg);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER);
        Typeface amiri = font("fonts/Amiri-Bold.ttf"), inter = font("fonts/Inter.ttf");

        col.addView(text("حان الآن وقت", 44, 0xFFE2BC74, amiri));
        col.addView(text(ar == null ? "" : ar, 150, Color.WHITE, amiri));
        col.addView(text(en == null ? "" : en, 40, 0xE6FFFFFF, inter));
        if (sub != null && sub.length() > 0) col.addView(text(sub, 28, 0x99FFFFFF, inter));
        TextView hint = text("Press any button to close  ·  اضغط أي زر للإغلاق", 22, 0x66FFFFFF, inter);
        hint.setPadding(0, 60, 0, 0);
        col.addView(hint);
        root.addView(col, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);

        col.setAlpha(0f);
        col.setScaleX(0.96f);
        col.setScaleY(0.96f);
        col.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(900).start();

        if (getIntent().getBooleanExtra("tone", true)) chime();
        handler.postDelayed(new Runnable() { @Override public void run() { finish(); } }, SHOW_MS);
    }

    private Typeface font(String path) {
        try { return Typeface.createFromAsset(getAssets(), path); } catch (Exception e) { return Typeface.DEFAULT_BOLD; }
    }

    private TextView text(String s, int sp, int color, Typeface tf) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setTypeface(tf);
        t.setGravity(Gravity.CENTER);
        t.setIncludeFontPadding(true);
        return t;
    }

    /** A soft bell: two notes (E5 then C5), each a sine with a quiet overtone, fading out. */
    private void chime() {
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    int rate = 44100;
                    double[][] notes = {{659.25, 0.0}, {523.25, 0.9}};
                    int len = (int) (rate * 3.4);
                    short[] pcm = new short[len];
                    for (double[] n : notes) {
                        int start = (int) (n[1] * rate);
                        for (int i = start; i < len; i++) {
                            double t = (i - start) / (double) rate;
                            double env = Math.exp(-t * 1.6) * Math.min(1, t * 60);
                            double v = Math.sin(2 * Math.PI * n[0] * t) + 0.28 * Math.sin(2 * Math.PI * n[0] * 2.01 * t)
                                    + 0.12 * Math.sin(2 * Math.PI * n[0] * 3.0 * t);
                            int s = pcm[i] + (int) (v * env * 0.22 * 32767 / 1.4);
                            pcm[i] = (short) Math.max(-32767, Math.min(32767, s));
                        }
                    }
                    track = new AudioTrack.Builder()
                            .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT)
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                            .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                                    .setSampleRate(rate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                            .setBufferSizeInBytes(pcm.length * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
                    track.write(pcm, 0, pcm.length);
                    track.play();
                } catch (Exception e) {
                    android.util.Log.w("HomeDash", "chime failed: " + e);
                }
            }
        }).start();
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || keyCode == KeyEvent.KEYCODE_VOLUME_MUTE) {
            return super.onKeyDown(keyCode, event);
        }
        finish();
        return true;
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        if (e.getAction() == MotionEvent.ACTION_UP) finish();
        return true;
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (track != null) { try { track.release(); } catch (Exception ignored) { } }
        super.onDestroy();
    }
}
