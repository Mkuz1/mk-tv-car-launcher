package com.mk.homedash;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * In the MK Car Helper: the launcher's requests. Press the system split-screen action; close a split
 * left behind when Home was pressed; and Now Playing (what's playing, and its buttons).
 */
public class SplitReceiver extends BroadcastReceiver {

    static final String PACKAGE = "com.mk.splithelper";
    static final String ACTION = "com.mk.splithelper.TOGGLE_SPLIT";
    static final String CHECK = "com.mk.splithelper.CHECK_SPLIT";
    static final String MEDIA = "com.mk.splithelper.MEDIA";
    static final String OBD = "com.mk.splithelper.OBD";

    // Answers to a split-screen request (0: no answer, the helper isn't running).
    static final int DONE = 1, STOPPED = 2, CLOSED_OLD = 3;

    @Override
    public void onReceive(Context context, Intent intent) {
        Crash.install(context);
        String a = intent.getAction();
        if (OverlayCard.ACTION.equals(a)) {
            card(context, intent);
        } else if (OBD.equals(a)) {
            Obd.get(context).command(intent.getStringExtra("cmd"), intent.getStringExtra("arg"), intent.getStringExtra("lang"));
        } else if (CHECK.equals(a)) {
            SplitService.leaveSplit(context);
        } else if (MEDIA.equals(a)) {
            String cmd = intent.getStringExtra("cmd");
            if ("systemshade".equals(cmd)) { SplitService.systemShade(); return; }
            if ("fixes".equals(cmd)) { Fixes.want(context, intent.getBooleanExtra("on", false)); return; }
            MediaListener m = MediaListener.instance;
            if (m == null) { // Android hasn't connected it (after an update): ask for it, and press the media key meanwhile
                if (android.os.Build.VERSION.SDK_INT >= 24) try { android.service.notification.NotificationListenerService.requestRebind(new android.content.ComponentName(context, MediaListener.class)); } catch (Exception ignored) { }
                if (cmd != null) MediaListener.systemKey(context, cmd);
                return;
            }
            if ("notifs".equals(cmd)) m.sendNotifs();
            else if ("nopen".equals(cmd) || "ndismiss".equals(cmd) || "nclear".equals(cmd)) m.notif(cmd, intent.getStringExtra("key"));
            else if (cmd == null || "state".equals(cmd)) m.refresh();
            else m.command(cmd, intent.getLongExtra("value", 0));
        } else {
            int r = SplitService.press(intent.getBooleanExtra("enter", false));
            if (isOrderedBroadcast()) setResultCode(r);
            if (r == DONE && intent.getBooleanExtra("pair", false)) SplitService.checkPair(intent.getBooleanExtra("ar", false));
        }
    }

    /** Draws the card; if this process has only just started, gives Android a moment to connect the service. */
    private void card(final Context context, final Intent intent) {
        if (OverlayCard.way(context) != 0 || !OverlayCard.serviceExpected(context)) {
            int r = OverlayCard.handle(context, intent);
            if (isOrderedBroadcast()) setResultCode(r);
            return;
        }
        final boolean ordered = isOrderedBroadcast();
        final PendingResult late = goAsync();
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        h.postDelayed(new Runnable() {
            private int looks = 0;
            @Override public void run() {
                if (OverlayCard.way(context) == 0 && ++looks < 6) { h.postDelayed(this, 500); return; }
                int r = 0;
                try { r = OverlayCard.handle(context, intent); } catch (Exception ignored) { }
                if (ordered) late.setResultCode(r);
                late.finish();
            }
        }, 500);
    }
}
