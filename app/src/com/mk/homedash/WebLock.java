package com.mk.homedash;

import android.content.Context;
import android.os.Build;
import android.webkit.WebView;

import java.io.File;
import java.io.RandomAccessFile;
import java.nio.channels.FileLock;

/**
 * Android 9+ lets one process at a time use an app's web data. When something closes the launcher and
 * Android opens it again at once, the old process can still hold that data for a few seconds, and
 * opening a page then ends the app ("Using WebView from more than one process at once"). So the page
 * waits until the data is free; if that takes too long it uses a spare folder. Nothing is lost by
 * that: the launcher keeps its settings elsewhere.
 */
final class WebLock {

    private static boolean ready = false;

    private WebLock() { }

    /** True when a page can be opened now. last: don't wait any longer. Main thread only. */
    static boolean ready(Context c, boolean last) {
        if (ready || Build.VERSION.SDK_INT < 28) return true;
        if (free(new File(c.getDataDir(), "app_webview"))) return ready = true;
        if (!last) return false;
        for (int i = 1; i <= 4; i++) {
            if (!free(new File(c.getDataDir(), "app_webview_spare" + i))) continue;
            try { WebView.setDataDirectorySuffix("spare" + i); } catch (IllegalStateException e) { break; } // already in use here
            Crash.note(c, "the web data was still in use by the copy closed before: opened with a spare folder", null);
            break;
        }
        return ready = true;
    }

    /** Whether no other process holds this folder's lock (the same file and kind of lock WebView uses). */
    static boolean free(File dir) {
        File f = new File(dir, "webview_data.lock");
        if (!f.exists()) return true;
        try (RandomAccessFile r = new RandomAccessFile(f, "rw")) {
            FileLock l = r.getChannel().tryLock();
            if (l == null) return false;
            l.release();
            return true;
        } catch (java.nio.channels.OverlappingFileLockException e) {
            return true; // this process has it
        } catch (Exception e) {
            return true; // can't tell: go on as before
        }
    }
}
