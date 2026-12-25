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
        closeRun++; // a pair is being opened: stop closing the one before
        closing = false;
        boolean old = enter && s != null && s.splitShown();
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
                if (s == null || s.splitShown() || !s.appFillsScreen()) return;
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

    // Closing a split for Home. Only this closes it (the system action is a toggle, so a second press
    // would open the split again). The number changes when a new pair is opened, which ends an older run.
    private static boolean closing = false;
    private static int closeRun = 0;
    private static final Handler HANDLER = new Handler(Looper.getMainLooper());

    /**
     * Home was pressed while two apps were side by side: Android keeps the first app docked as a
     * strip beside Home. Presses the system action only while the split is on screen, waits for it to
     * go, brings the car home screen back in front, then looks once more. second: the pair's second
     * app, for firmwares that can't leave a split while Home is beside it.
     */
    static void leaveSplit(Context context, String second) {
        SplitService s = instance;
        if (s == null || closing || !s.splitShown()) return;
        closing = true;
        close(context.getApplicationContext(), second, 0, ++closeRun);
    }

    private static void close(final Context context, final String second, final int n, final int run) {
        if (run != closeRun) return;
        SplitService s = instance;
        if (s == null) { closing = false; return; }
        if (!s.splitShown()) { closed(context, second, n, run); return; }
        if (n >= 4) {
            closing = false;
            Crash.note(context, "Home: the split screen didn't close after " + n + " tries (divider " + s.dividerShown() + ")", null);
            return;
        }
        Intent b = n % 2 == 0 || second == null ? null : context.getPackageManager().getLaunchIntentForPackage(second);
        if (b == null) {
            toggleSplit();
            awaitClosed(context, second, n, run, 9);
            return;
        }
        try { context.startActivity(b.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_LAUNCH_ADJACENT)); } catch (Exception ignored) { }
        HANDLER.postDelayed(new Runnable() {
            @Override public void run() {
                SplitService t = instance;
                if (run != closeRun) return;
                if (t != null && t.splitShown()) toggleSplit();
                awaitClosed(context, second, n, run, 9);
            }
        }, 1500);
    }

    private static void awaitClosed(final Context context, final String second, final int n, final int run, final int looks) {
        HANDLER.postDelayed(new Runnable() {
            @Override public void run() {
                if (run != closeRun) return;
                SplitService s = instance;
                if (s != null && s.splitShown() && looks > 1) awaitClosed(context, second, n, run, looks - 1);
                else close(context, second, n + 1, run);
            }
        }, 300);
    }

    private static void closed(final Context context, final String second, final int n, final int run) {
        HANDLER.postDelayed(new Runnable() {
            @Override public void run() {
                if (run != closeRun) return;
                home(context);
                HANDLER.postDelayed(new Runnable() {
                    @Override public void run() {
                        if (run != closeRun) return;
                        SplitService s = instance;
                        if (s != null && s.splitShown()) close(context, second, n, run);
                        else closing = false;
                    }
                }, 1500);
            }
        }, 300);
    }

    private static void home(Context context) {
        try {
            context.startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                    .setPackage(MediaListener.LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignored) { }
    }

    /** Two apps are side by side: the divider is there, or (firmwares that hide it) two tall windows and none filling the screen. */
    boolean splitShown() {
        if (dividerShown()) return true;
        try {
            android.graphics.Point size = new android.graphics.Point();
            ((android.view.WindowManager) getSystemService(WINDOW_SERVICE)).getDefaultDisplay().getRealSize(size);
            android.graphics.Rect r = new android.graphics.Rect();
            int halves = 0;
            for (AccessibilityWindowInfo w : getWindows()) {
                if (w.getType() != AccessibilityWindowInfo.TYPE_APPLICATION) continue;
                w.getBoundsInScreen(r);
                if (r.height() < size.y * 0.75) continue;
                if (r.width() > size.x * 0.9) return false;
                halves++;
            }
            return halves >= 2;
        } catch (Exception ignored) { }
        return false;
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
