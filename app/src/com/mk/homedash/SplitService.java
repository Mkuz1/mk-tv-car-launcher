package com.mk.homedash;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityWindowInfo;

/**
 * Lets the car home screen put two apps side by side. Apps can't enter split screen themselves,
 * so when you switch this on (Settings → Accessibility → MK Split Screen) the launcher uses it only
 * to press the system's "split screen" action, and to see whether the split-screen divider is on
 * screen (window types only). On the car home screen it also swaps Android's notification shade for
 * the launcher's Control Center: when the shade is pulled down over the home screen, it closes it and
 * asks the launcher to open its own. It reads nothing on the screen beyond which app is in front.
 */
public class SplitService extends AccessibilityService {

    static volatile SplitService instance;

    @Override
    protected void onServiceConnected() {
        Crash.install(this);
        instance = this;
        Obd.get(this).autostart(); // car health: reconnect to the OBD adapter chosen before
    }

    @Override
    public boolean onUnbind(android.content.Intent intent) {
        instance = null;
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        instance = null;
        super.onDestroy();
    }

    /** enter: a pair is being opened, so a split left from before is closed instead (the launcher then starts over). */
    static int press(boolean enter) {
        SplitService s = instance;
        boolean old = enter && s != null && s.dividerShown();
        if (!toggleSplit()) return SplitReceiver.STOPPED;
        return old ? SplitReceiver.CLOSED_OLD : SplitReceiver.DONE;
    }

    /**
     * Once a pair has had time to open: if an app still fills the screen, Android ignored the request.
     * Android 9 does that, without a word, when the car's own launcher (its recent-apps screen) is disabled.
     */
    static void checkPair(final boolean ar) { checkPair(ar, false); }

    /** Looks twice, so a screen that is only slow isn't reported. */
    private static void checkPair(final boolean ar, final boolean last) {
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override public void run() {
                SplitService s = instance;
                if (s == null || s.dividerShown() || !s.appFillsScreen()) return;
                if (!last) { checkPair(ar, true); return; }
                android.widget.Toast.makeText(s, ar ? "لم يقسم أندرويد الشاشة. تأكد أن لانشر السيارة الأصلي غير معطّل في الإعدادات ثم التطبيقات."
                        : "Android didn't split the screen. Check that the car's original launcher isn't disabled in Settings, Apps.", android.widget.Toast.LENGTH_LONG).show();
            }
        }, 7000);
    }

    private boolean appFillsScreen() {
        try {
            android.graphics.Point size = new android.graphics.Point();
            ((android.view.WindowManager) getSystemService(WINDOW_SERVICE)).getDefaultDisplay().getRealSize(size);
            android.graphics.Rect r = new android.graphics.Rect();
            for (AccessibilityWindowInfo w : getWindows()) {
                if (w.getType() != AccessibilityWindowInfo.TYPE_APPLICATION) continue;
                w.getBoundsInScreen(r);
                if (r.width() > size.x * 0.9 && r.height() > size.y * 0.75) return true;
            }
        } catch (Exception ignored) { }
        return false;
    }

    /** Docks the app in front to one side; the next app opened with LAUNCH_ADJACENT fills the other. */
    static boolean toggleSplit() {
        SplitService s = instance;
        return s != null && s.performGlobalAction(GLOBAL_ACTION_TOGGLE_SPLIT_SCREEN);
    }

    private static long leftAt = 0;

    /**
     * Home was pressed while two apps were side by side: Android keeps the first app docked as a
     * strip beside Home. If the split-screen divider is on screen, close the split and bring the
     * car home screen back in front of the app that leaving split screen makes full screen.
     */
    static void leaveSplit(final Context context) {
        final SplitService s = instance;
        if (s == null || !s.dividerShown()) return;
        long now = System.currentTimeMillis();
        if (now - leftAt < 3000) return;
        leftAt = now;
        s.performGlobalAction(GLOBAL_ACTION_TOGGLE_SPLIT_SCREEN);
        final Handler h = new Handler(Looper.getMainLooper());
        h.postDelayed(new Runnable() {
            @Override public void run() {
                home(context);
                // Some firmwares need a second go.
                h.postDelayed(new Runnable() {
                    @Override public void run() {
                        SplitService t = instance;
                        if (t != null && t.dividerShown()) { t.performGlobalAction(GLOBAL_ACTION_TOGGLE_SPLIT_SCREEN); h.postDelayed(new Runnable() {
                            @Override public void run() { home(context); }
                        }, 700); }
                    }
                }, 1200);
            }
        }, 700);
    }

    private static void home(Context context) {
        try {
            context.startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                    .setPackage(MediaListener.LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignored) { }
    }

    /** Whether the split-screen divider is on screen (it only exists while two apps are docked). */
    boolean dividerShown() {
        try {
            for (AccessibilityWindowInfo w : getWindows()) {
                if (w.getType() == AccessibilityWindowInfo.TYPE_SPLIT_SCREEN_DIVIDER) return true;
            }
        } catch (Exception ignored) { }
        return false;
    }

    /* ---------- the notification shade over the car home screen ---------- */

    private static final String SYSTEMUI = "com.android.systemui";
    private String front = "";          // the app in front (last window change from an app)
    private long swappedAt = 0;
    private static long systemUntil = 0; // "Android panel" from the Control Center: leave the shade alone

    @Override public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null) return;
        CharSequence p = event.getPackageName();
        String pkg = p == null ? "" : p.toString();
        if (event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && !pkg.isEmpty()
                && !SYSTEMUI.equals(pkg) && !pkg.contains("inputmethod") && !pkg.equals(getPackageName())) {
            front = pkg;
        }
        if (SYSTEMUI.equals(pkg) || event.getEventType() == AccessibilityEvent.TYPE_WINDOWS_CHANGED) swapShade();
    }

    private void swapShade() {
        long now = System.currentTimeMillis();
        if (!MediaListener.LAUNCHER.equals(front) || now < systemUntil || now - swappedAt < 1500 || !shadeOpen()) return;
        swappedAt = now;
        performGlobalAction(GLOBAL_ACTION_BACK); // closes the shade
        try { sendBroadcast(new Intent("com.mk.carlauncher.OPEN_CC").setPackage(MediaListener.LAUNCHER)); } catch (Exception ignored) { }
    }

    /** Android's shade is down: a System UI window covering most of the screen (not the lock screen). */
    private boolean shadeOpen() {
        try {
            android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardLocked()) return false;
            int h = getResources().getDisplayMetrics().heightPixels;
            android.graphics.Rect r = new android.graphics.Rect();
            for (AccessibilityWindowInfo w : getWindows()) {
                if (w.getType() != AccessibilityWindowInfo.TYPE_SYSTEM) continue;
                w.getBoundsInScreen(r);
                if (r.height() < h * 0.6) continue;
                android.view.accessibility.AccessibilityNodeInfo root = w.getRoot();
                if (root != null && SYSTEMUI.contentEquals(root.getPackageName() == null ? "" : root.getPackageName())) return true;
            }
        } catch (Exception ignored) { }
        return false;
    }

    /** The launcher's "Android panel" button: the real shade, for a little while. */
    static void systemShade() {
        SplitService s = instance;
        if (s == null) return;
        systemUntil = System.currentTimeMillis() + 15000;
        s.performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS);
    }
    @Override public void onInterrupt() { }
}
