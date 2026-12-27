package com.mk.homedash;

import android.accessibilityservice.AccessibilityService;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * In the MK Car Helper: the launcher's prayer alerts, travel dua and car-paper reminders as a card
 * at the top of the screen over Maps or any other app, in the launcher's own look, with an X to
 * close it. Drawn by the accessibility service (its overlay needs no extra permission); when Android
 * has stopped that service, as a window of the helper's own, if "Display over other apps" is allowed.
 * Only the launcher's own requests are shown; if neither can draw, the launcher posts a notification.
 */
final class OverlayCard {

    static final String ACTION = "com.mk.splithelper.CARD";

    private static View shown;
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static Runnable hideLater;

    private OverlayCard() { }

    // Answers to the launcher: how the card is drawn, or 0 if it can't be.
    static final int BY_SERVICE = 1, BY_OVERLAY = 2;

    /** Which way the card can be drawn now (0: none). */
    static int way(Context ctx) {
        if (SplitService.instance != null) return BY_SERVICE;
        return android.os.Build.VERSION.SDK_INT >= 23 && android.provider.Settings.canDrawOverlays(ctx) ? BY_OVERLAY : 0;
    }

    /** The service is switched on in Accessibility settings, so Android may be about to connect it. */
    static boolean serviceExpected(Context ctx) {
        String on = android.provider.Settings.Secure.getString(ctx.getContentResolver(), "enabled_accessibility_services");
        return on != null && on.contains(ctx.getPackageName() + "/");
    }

    /** From SplitReceiver, on the main thread: BY_SERVICE or BY_OVERLAY if the card is on screen, else 0. */
    static int handle(Context ctx, Intent in) {
        // Only the launcher may ask: its token is a PendingIntent, whose creator Android vouches for.
        PendingIntent from = in.getParcelableExtra("from");
        if (from == null || !MediaListener.LAUNCHER.equals(from.getCreatorPackage())) return 0;
        if (in.getBooleanExtra("check", false)) return way(ctx);
        final String title = in.getStringExtra("title"), text = in.getStringExtra("text");
        final boolean prayer = "prayer".equals(in.getStringExtra("kind"));
        final int seconds = Math.max(20, Math.min(600, in.getIntExtra("seconds", 120)));
        if (TextUtils.isEmpty(title) && TextUtils.isEmpty(text)) return 0;
        AccessibilityService s = SplitService.instance;
        if (s != null) {
            try { show(s, WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, title, text, prayer, seconds); return BY_SERVICE; }
            catch (Exception e) { android.util.Log.w("HomeDash", "card: " + e); }
        }
        if (android.os.Build.VERSION.SDK_INT >= 23 && android.provider.Settings.canDrawOverlays(ctx)) {
            try {
                show(ctx.getApplicationContext(), android.os.Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                        : WindowManager.LayoutParams.TYPE_PHONE, title, text, prayer, seconds);
                return BY_OVERLAY;
            } catch (Exception e) { android.util.Log.w("HomeDash", "card: " + e); }
        }
        return 0;
    }

    private static int dp(Context c, float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.getResources().getDisplayMetrics()));
    }

    static void hide() {
        if (hideLater != null) main.removeCallbacks(hideLater);
        hideLater = null;
        final View v = shown;
        shown = null;
        if (v == null) return;
        v.animate().alpha(0f).translationY(-dp(v.getContext(), 16)).setDuration(220).withEndAction(new Runnable() {
            @Override public void run() {
                try { ((WindowManager) v.getContext().getSystemService(Context.WINDOW_SERVICE)).removeView(v); } catch (Exception ignored) { }
            }
        }).start();
    }

    private static void show(Context s, int type, String title, String text, boolean prayer, int seconds) {
        hide();
        WindowManager wm = (WindowManager) s.getSystemService(Context.WINDOW_SERVICE);
        View card = build(s, title, text, prayer);
        int sw = s.getResources().getDisplayMetrics().widthPixels;
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                Math.min(sw - dp(s, 40), dp(s, 720)), WindowManager.LayoutParams.WRAP_CONTENT, type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.y = dp(s, 18);
        card.setAlpha(0f);
        card.setTranslationY(-dp(s, 16));
        wm.addView(card, lp);
        card.animate().alpha(1f).translationY(0).setDuration(260).start();
        shown = card;
        hideLater = new Runnable() { @Override public void run() { hide(); } };
        main.postDelayed(hideLater, seconds * 1000L);
    }

    /** The card itself. */
    static View build(Context s, String title, String text, boolean prayer) {
        int gold = Color.rgb(244, 213, 151), ink = Color.WHITE, ink2 = Color.argb(200, 255, 255, 255);

        LinearLayout card = new LinearLayout(s);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setPadding(dp(s, 14), dp(s, 12), dp(s, 12), dp(s, 12));
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TL_BR, prayer
                ? new int[] { Color.argb(245, 92, 70, 34), Color.argb(245, 38, 30, 16) }
                : new int[] { Color.argb(245, 44, 52, 64), Color.argb(245, 22, 26, 33) });
        bg.setCornerRadius(dp(s, 28));
        bg.setStroke(dp(s, 1), prayer ? Color.argb(110, 244, 213, 151) : Color.argb(60, 255, 255, 255));
        card.setBackground(bg);
        card.setElevation(dp(s, 10));
        card.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);

        card.addView(new Icon(s, prayer, gold), new LinearLayout.LayoutParams(dp(s, 48), dp(s, 48)));

        LinearLayout texts = new LinearLayout(s);
        texts.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        tl.leftMargin = dp(s, 16);
        tl.rightMargin = dp(s, 12);
        TextView t1 = new TextView(s);
        t1.setText(title == null ? "" : title);
        t1.setTextColor(prayer ? gold : ink);
        t1.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        t1.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD));
        t1.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG);
        t1.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        t1.setMaxLines(2);
        t1.setEllipsize(TextUtils.TruncateAt.END);
        texts.addView(t1);
        if (!TextUtils.isEmpty(text)) {
            TextView t2 = new TextView(s);
            t2.setText(text);
            t2.setTextColor(ink2);
            t2.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
            t2.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG);
            t2.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
            t2.setMaxLines(8); // the whole travel dua
            t2.setEllipsize(TextUtils.TruncateAt.END);
            t2.setPadding(0, dp(s, 2), 0, 0);
            texts.addView(t2);
        }
        card.addView(texts, tl);

        Close x = new Close(s);
        x.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { hide(); }
        });
        card.addView(x, new LinearLayout.LayoutParams(dp(s, 44), dp(s, 44)));

        return card;
    }

    /** A round icon: a crescent for prayer times, a car for the rest. */
    private static final class Icon extends View {
        private final boolean prayer;
        private final int gold;
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

        Icon(Context c, boolean prayer, int gold) { super(c); this.prayer = prayer; this.gold = gold; }

        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), r = w / 2f;
            p.setStyle(Paint.Style.FILL);
            p.setColor(prayer ? gold : Color.argb(50, 255, 255, 255));
            c.drawCircle(r, r, r, p);
            int fg = prayer ? Color.rgb(58, 40, 8) : Color.WHITE;
            if (prayer) {
                // Crescent and star.
                p.setColor(fg);
                c.drawCircle(r * 0.92f, r, r * 0.5f, p);
                p.setColor(gold);
                c.drawCircle(r * 1.12f, r * 0.9f, r * 0.42f, p);
                p.setColor(fg);
                c.drawCircle(r * 1.38f, r * 0.82f, r * 0.09f, p);
            } else {
                p.setColor(fg);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(w * 0.07f);
                p.setStrokeCap(Paint.Cap.ROUND);
                p.setStrokeJoin(Paint.Join.ROUND);
                android.graphics.Path b = new android.graphics.Path();
                b.moveTo(w * 0.24f, w * 0.62f);
                b.lineTo(w * 0.30f, w * 0.42f);
                b.lineTo(w * 0.70f, w * 0.42f);
                b.lineTo(w * 0.76f, w * 0.62f);
                b.close();
                c.drawPath(b, p);
                c.drawLine(w * 0.32f, w * 0.68f, w * 0.32f, w * 0.72f, p);
                c.drawLine(w * 0.68f, w * 0.68f, w * 0.68f, w * 0.72f, p);
            }
        }
    }

    /** The X. */
    private static final class Close extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

        Close(Context c) { super(c); setClickable(true); setContentDescription("Close"); }

        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), r = w / 2f;
            p.setStyle(Paint.Style.FILL);
            p.setColor(isPressed() ? Color.argb(90, 255, 255, 255) : Color.argb(45, 255, 255, 255));
            c.drawCircle(r, r, r, p);
            p.setStyle(Paint.Style.STROKE);
            p.setColor(Color.WHITE);
            p.setStrokeWidth(w * 0.07f);
            p.setStrokeCap(Paint.Cap.ROUND);
            float a = w * 0.36f, b = w * 0.64f;
            c.drawLine(a, a, b, b, p);
            c.drawLine(b, a, a, b, p);
        }

        @Override protected void drawableStateChanged() { super.drawableStateChanged(); invalidate(); }
    }
}
