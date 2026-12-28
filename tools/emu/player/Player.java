package com.mk.testplayer;

import android.app.*;
import android.content.*;
import android.media.MediaMetadata;
import android.media.session.*;
import android.os.*;
import android.view.KeyEvent;

/** A player for the emulator check only. Its "mode" says which way of skipping it answers: skip, slow, own, notif, key or none. */
public class Player extends Activity {
    static MediaSession session;
    static String mode = "skip";
    static int n = 5;
    final Handler h = new Handler();

    void show() {
        session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, "Song " + n).putString(MediaMetadata.METADATA_KEY_ARTIST, mode).putLong(MediaMetadata.METADATA_KEY_DURATION, 240000).build());
        PlaybackState.Builder b = new PlaybackState.Builder().setState(PlaybackState.STATE_PLAYING, 60000, 1f);
        long a = PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE;
        if (mode.equals("skip") || mode.equals("slow")) a |= PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS;
        if (mode.equals("own")) {
            b.addCustomAction("app.PREV_TRACK", "Previous track", android.R.drawable.ic_media_previous);
            b.addCustomAction("app.FWD", "Forward 10 seconds", android.R.drawable.ic_media_ff);
            b.addCustomAction("app.NEXT_TRACK", "Next track", android.R.drawable.ic_media_next);
        }
        session.setPlaybackState(b.setActions(a).build());
        Notification.Builder nb = new Notification.Builder(this, "p").setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("Song " + n)
                .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()));
        if (mode.equals("notif")) for (String s : new String[] { "Previous", "Next" })
            nb.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_next, s, PendingIntent.getBroadcast(this, s.length(), new Intent("test." + s).setPackage(getPackageName()), 0)).build());
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(1, nb.build());
    }

    void step(final int d) {
        h.postDelayed(new Runnable() { @Override public void run() { n += d; show(); } }, mode.equals("slow") ? 1900 : 60);
    }

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(new NotificationChannel("p", "Player", NotificationManager.IMPORTANCE_LOW));
        IntentFilter f = new IntentFilter("test.Next"); f.addAction("test.Previous");
        getApplicationContext().registerReceiver(new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { step(i.getAction().endsWith("Next") ? 1 : -1); } }, f);
        session = new MediaSession(this, "test");
        session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        session.setCallback(new MediaSession.Callback() {
            boolean skips() { return mode.equals("skip") || mode.equals("slow"); }
            @Override public void onSkipToNext() { if (skips()) step(1); }
            @Override public void onSkipToPrevious() { if (skips()) step(-1); }
            @Override public void onCustomAction(String a, Bundle b) { if (mode.equals("own")) step(a.equals("app.NEXT_TRACK") ? 1 : a.equals("app.PREV_TRACK") ? -1 : 100); }
            @Override public boolean onMediaButtonEvent(Intent i) {
                KeyEvent e = i.getParcelableExtra(Intent.EXTRA_KEY_EVENT);
                if (mode.equals("key") && e != null && e.getAction() == KeyEvent.ACTION_DOWN) step(e.getKeyCode() == KeyEvent.KEYCODE_MEDIA_NEXT ? 1 : e.getKeyCode() == KeyEvent.KEYCODE_MEDIA_PREVIOUS ? -1 : 0);
                return true;
            }
        });
        session.setActive(true);
        onNewIntent(getIntent());
    }

    @Override protected void onNewIntent(Intent i) { if (i.getStringExtra("mode") != null) mode = i.getStringExtra("mode"); n = 5; show(); }
}
