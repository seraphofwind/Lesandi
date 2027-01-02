package app.lesandi;

import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.AnimatedVectorDrawable;
import android.view.Gravity;
import android.widget.*;

/** Lies over the page until the library is drawn: the logo, in the place where Android's own opening picture had it, now moving. */
final class Cover extends FrameLayout {
    private final Paint pen = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final TextView words;
    private final float dp;
    private int part = -1;

    Cover(Context c, int page, boolean dark, int logo) {
        super(c); dp = getResources().getDisplayMetrics().density; pen.setColor(dark ? 0xffeeeeee : 0xff1e2547); setBackgroundColor(page); setWillNotDraw(false); setClickable(true);
        ImageView bars = new ImageView(c); AnimatedVectorDrawable a = (AnimatedVectorDrawable) c.getDrawable(logo); bars.setImageDrawable(a); bars.setContentDescription("Lesandi"); bars.postDelayed(a::start, 300);
        int size = Math.round(288 * dp), edge = Math.round(28 * dp); addView(bars, new LayoutParams(size, size, Gravity.CENTER));
        words = new TextView(c); words.setTextColor(pen.getColor()); words.setTextSize(15); words.setGravity(Gravity.CENTER); words.setPadding(edge, edge, edge, 2 * edge); addView(words, new LayoutParams(-1, -2, Gravity.BOTTOM));
    }

    /** How far the unpacking is, after the app was installed or updated. */
    void part(int percent) { part = percent; invalidate(); }
    void say(String why) { words.setText(why); }

    @Override protected void onDraw(Canvas c) {
        if (part < 0) return;
        float w = 150 * dp, h = 5 * dp, x = (getWidth() - w) / 2, y = getHeight() / 2f + 118 * dp;
        pen.setAlpha(36); c.drawRoundRect(x, y, x + w, y + h, h, h, pen); pen.setAlpha(255); c.drawRoundRect(x, y, x + Math.max(h, w * part / 100), y + h, h, h, pen);
    }
}
