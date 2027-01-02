package app.lesandi;

import android.app.Activity;
import android.content.*;
import android.content.pm.ApplicationInfo;
import android.content.res.Configuration;
import android.database.Cursor;
import android.graphics.*;
import android.graphics.drawable.ColorDrawable;
import android.net.Uri;
import android.os.*;
import android.provider.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import org.json.*;

/** The window: one web page over the whole screen, and the few things only Android can do for it. */
public final class Main extends Activity implements Core.Screen {
    static Main now;
    private Page page;
    private FrameLayout root;
    private Cover cover;
    private boolean open, hidden, editing, asked;
    private volatile int top, bottom, side;
    private final List<Runnable> later = new ArrayList<>();

    @Override protected void onCreate(Bundle state) {
        wear(getPreferences(0).getString("theme", "Butter")); super.onCreate(state);
        now = this; Core.screen = this; setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC); swift();
        if (!Core.alive()) Core.start(getApplicationContext());      // it gets ready while the window is built
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        root = new FrameLayout(this); page = new Page(this); root.addView(page, new FrameLayout.LayoutParams(-1, -1)); setContentView(root);
        getWindow().setDecorFitsSystemWindows(false);
        SharedPreferences p = getPreferences(0); String bg = p.getString("bg", "#fdf5dc"); boolean dark = p.getBoolean("dark", false); tint(bg, dark);
        root.setOnApplyWindowInsetsListener((v, i) -> {
            Insets bars = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), keys = i.getInsets(WindowInsets.Type.ime());
            float d = getResources().getDisplayMetrics().density; top = Math.round(bars.top / d); side = Math.round(Math.max(bars.left, bars.right) / d); bottom = keys.bottom > bars.bottom ? 0 : Math.round(bars.bottom / d);
            FrameLayout.LayoutParams l = (FrameLayout.LayoutParams) page.getLayoutParams(); int k = keys.bottom > bars.bottom ? keys.bottom : 0;
            if (l.bottomMargin != k) { l.bottomMargin = k; page.setLayoutParams(l); }
            room(); return WindowInsets.CONSUMED;
        });
        if (Build.VERSION.SDK_INT >= 31) getSplashScreen().setOnExitAnimationListener(v -> v.remove());      // our cover shows the same picture
        cover(); if (state == null) arrived(getIntent());
    }

    /** Many phones draw 60 pictures a second unless an app asks for all that the screen can show. */
    private void swift() {
        Display.Mode now = getDisplay().getMode(), best = now;
        for (Display.Mode m : getDisplay().getSupportedModes()) if (m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight() && m.getRefreshRate() > best.getRefreshRate()) best = m;
        WindowManager.LayoutParams a = getWindow().getAttributes(); a.preferredDisplayModeId = best.getModeId(); getWindow().setAttributes(a);
    }

    /** Android may have ended Python while the app was away, so every return looks. */
    @Override protected void onResume() {
        super.onResume();
        if (!open || !Core.alive()) { open = false; cover(); Core.start(getApplicationContext()); }
        if (asked) { asked = false; js("filesBack()"); }
    }

    /** The size of the text was changed in Android's settings. */
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); room(); }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); arrived(i); }

    @Override protected void onDestroy() {
        if (now == this) { now = null; Core.screen = null; Player.stop(this); }
        root.removeAllViews(); page.destroy(); super.onDestroy();
    }

    @Override public void onBackPressed() {
        if (!open) { moveTaskToBack(true); return; }
        page.evaluateJavascript("goBack()", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    void js(String code) { runOnUiThread(() -> { if (now == this && open) page.evaluateJavascript(code, null); }); }

    private void cover() {
        if (cover != null) return;
        SharedPreferences p = getPreferences(0); int logo = getResources().getIdentifier("talk_" + p.getString("theme", "Butter").toLowerCase(Locale.ROOT), "drawable", getPackageName());
        cover = new Cover(this, Color.parseColor(p.getString("bg", "#fdf5dc")), p.getBoolean("dark", false), logo != 0 ? logo : R.drawable.talk_butter); root.addView(cover, new FrameLayout.LayoutParams(-1, -1));
    }

    private void uncover() {
        View c = cover; if (c == null) return;
        cover = null; c.animate().alpha(0).setDuration(280).withLayer().withEndAction(() -> root.removeView(c));
    }

    /** How much of the page lies under the clock, under the bar for going back and beside the camera, and how large the person likes text. */
    private String sizes() { return "{\"--top\":\"" + top + "px\",\"--bot\":\"" + bottom + "px\",\"--cut\":\"" + side + "px\",\"--type\":" + getResources().getConfiguration().fontScale + "}"; }
    private void room() { js("if(document.documentElement)for(const[k,v]of Object.entries(" + sizes() + "))document.documentElement.style.setProperty(k,v)"); }

    /** The theme gives Android's own parts their color, such as the handles around a chosen word, and the picture that shows while the app opens. */
    private void wear(String theme) {
        int id = getResources().getIdentifier("App" + theme, "style", getPackageName()); if (id == 0) return;
        setTheme(id); if (Build.VERSION.SDK_INT >= 31) getSplashScreen().setSplashScreenTheme(id);
    }

    private void tint(String bg, boolean dark) {
        int c = Color.parseColor(bg); getWindow().setBackgroundDrawable(new ColorDrawable(c)); page.setBackgroundColor(c);
        int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        getWindow().getDecorView().post(() -> { WindowInsetsController w = getWindow().getInsetsController(); if (w != null) w.setSystemBarsAppearance(dark ? 0 : light, light); });
    }

    // ---------- from Python ----------
    @Override public void part(int percent) { runOnUiThread(() -> { if (cover != null) cover.part(percent); }); }
    @Override public void failed(String why) { runOnUiThread(() -> { if (cover != null) cover.say(why); }); }

    @Override public void ready() {
        runOnUiThread(() -> {
            if (open || isDestroyed()) return;
            String url = "http://127.0.0.1:" + Core.port + "/"; CookieManager.getInstance().setCookie(url, "key=" + Core.key + "; HttpOnly; SameSite=Strict", ok -> page.loadUrl(url));
        });
    }

    @Override public void said(JSONObject m) {
        runOnUiThread(() -> {
            if (m.has("tint")) { String bg = m.optString("tint"); boolean dark = m.optBoolean("dark"); tint(bg, dark); getPreferences(0).edit().putString("bg", bg).putBoolean("dark", dark).apply(); }
            else if (m.has("full")) full(!hidden);
            else if (m.has("save")) new Thread(() -> save(new File(m.optString("save")))).start();
            else if (m.has("pick")) pick(m.optString("pick").equals("folder"));
        });
    }

    private void full(boolean on) {
        hidden = on; WindowInsetsController w = getWindow().getInsetsController(); w.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if (on) w.hide(WindowInsets.Type.systemBars()); else w.show(WindowInsets.Type.systemBars());
    }

    private void save(File f) {
        String said = "Downloads/Lesandi/" + f.getName();
        try (InputStream in = new FileInputStream(f)) {
            ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.DISPLAY_NAME, f.getName()); v.put(MediaStore.Downloads.RELATIVE_PATH, "Download/Lesandi");
            try (OutputStream out = getContentResolver().openOutputStream(getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v))) { in.transferTo(out); }
            f.delete();
        } catch (Exception e) { said = String.valueOf(e.getMessage()); }
        String t = said; runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_LONG).show());
    }

    // ---------- books ----------
    private void pick(boolean folder) {
        Intent i = folder ? new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
            : new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                .putExtra(Intent.EXTRA_MIME_TYPES, new String[] {"application/pdf", "application/epub+zip", "text/markdown", "text/plain", "text/html", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/x-fictionbook+xml", "application/x-mobipocket-ebook", "application/octet-stream"});
        try { startActivityForResult(i, folder ? 2 : 1); } catch (ActivityNotFoundException e) { Core.answer(new JSONArray()); }
    }

    @Override protected void onActivityResult(int request, int result, Intent d) {
        List<Uri> u = result == RESULT_OK && d != null ? uris(d) : new ArrayList<>();
        new Thread(() -> {
            JSONArray out = new JSONArray();
            try { if (request == 2 && d != null && d.getData() != null) out.put(tree(d.getData())); else for (Uri x : u) out.put(copy(x, books())); }
            catch (Exception e) { android.util.Log.w("Lesandi", "copy", e); }
            Core.answer(out);
        }).start();
    }

    private static List<Uri> uris(Intent i) {
        List<Uri> u = new ArrayList<>(); ClipData c = i.getClipData();
        if (c != null) for (int k = 0; k < c.getItemCount(); k++) { if (c.getItemAt(k).getUri() != null) u.add(c.getItemAt(k).getUri()); }
        if (u.isEmpty() && i.getData() != null) u.add(i.getData());
        return u;
    }

    private File books() { File f = new File(Core.home(this), "data/books"); f.mkdirs(); return f; }

    /** The app keeps its own copy, so a book still opens after the file it came from is gone. */
    private String copy(Uri u, File into) throws IOException {
        String name = null; long size = -1;
        try (Cursor c = getContentResolver().query(u, new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}, null, null, null)) {
            if (c != null && c.moveToFirst()) { name = c.getString(0); if (!c.isNull(1)) size = c.getLong(1); }
        } catch (RuntimeException e) { android.util.Log.w("Lesandi", "name", e); }
        if (name == null) name = String.valueOf(u.getLastPathSegment());
        name = name.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", " ").trim(); String type = getContentResolver().getType(u);
        if (!name.toLowerCase(Locale.ROOT).matches(".*\\.(pdf|epub|md|txt|docx|fb2|html?|mobi)")) name += "application/pdf".equals(type) ? ".pdf" : "application/epub+zip".equals(type) ? ".epub" : "text/html".equals(type) ? ".html" : type != null && type.endsWith("wordprocessingml.document") ? ".docx" : type != null && type.startsWith("text/") ? ".txt" : "";
        int dot = name.lastIndexOf('.'); String stem = dot > 0 ? name.substring(0, dot) : name, end = dot > 0 ? name.substring(dot) : "";
        if (stem.length() > 110) stem = stem.substring(0, 110);
        File f = new File(into, stem + end);
        for (int n = 2; f.exists() && f.length() != size; n++) f = new File(into, stem + " " + n + end);
        if (!f.exists()) {
            File part = new File(into, UUID.randomUUID() + ".part");
            try (InputStream in = getContentResolver().openInputStream(u); OutputStream out = new FileOutputStream(part)) { in.transferTo(out); }
            part.renameTo(f);
        }
        return f.getPath();
    }

    private String tree(Uri t) throws IOException {
        String id = DocumentsContract.getTreeDocumentId(t), name = id.substring(Math.max(id.lastIndexOf('/'), id.lastIndexOf(':')) + 1);
        File into = new File(books(), name.isEmpty() ? "Notes" : name); walk(t, id, into, 0); return into.getPath();
    }

    private void walk(Uri t, String id, File into, int deep) throws IOException {
        into.mkdirs(); if (deep > 12) return;
        try (Cursor c = getContentResolver().query(DocumentsContract.buildChildDocumentsUriUsingTree(t, id), new String[] {"document_id", "_display_name", "mime_type"}, null, null, null)) {
            while (c != null && c.moveToNext()) {
                String child = c.getString(0), name = c.getString(1);
                if (name == null || name.contains("/") || name.equals("..")) continue;
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(2))) { if (name.equals(".obsidian")) new File(into, name).mkdirs(); else if (!name.startsWith(".")) walk(t, child, new File(into, name), deep + 1); }
                else if (name.toLowerCase(Locale.ROOT).matches(".*\\.(pdf|epub|md|docx|fb2|mobi)")) copy(DocumentsContract.buildDocumentUriUsingTree(t, child), into);
            }
        }
    }

    /** A book or a text from another app: "Open with" or "Share". */
    private void arrived(Intent i) {
        String a = i == null ? null : i.getAction();
        if (a == null || !(a.equals(Intent.ACTION_VIEW) || a.startsWith(Intent.ACTION_SEND)) || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        List<Uri> u = uris(i); String text = i.getStringExtra(Intent.EXTRA_TEXT), title = i.getStringExtra(Intent.EXTRA_SUBJECT);
        if (u.isEmpty()) {
            if (a.equals(Intent.ACTION_SENDTO) || text == null) return;
            String code = "addText(" + JSONObject.quote(title == null ? "" : title) + "," + JSONObject.quote(text) + ")"; if (open) js(code); else later.add(() -> js(code)); return;
        }
        new Thread(() -> {
            JSONArray out = new JSONArray();
            for (Uri x : u) try { out.put(copy(x, books())); } catch (Exception e) { android.util.Log.w("Lesandi", "copy", e); }
            String code = "addFiles(" + out + ")"; runOnUiThread(() -> { if (open) js(code); else later.add(() -> js(code)); });
        }).start();
    }

    // ---------- the page ----------
    private final class Page extends WebView {
        Page(Context c) {
            super(c);
            WebSettings s = getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportZoom(false); s.setGeolocationEnabled(false);
            setVerticalScrollBarEnabled(false); setHorizontalScrollBarEnabled(false); setOverScrollMode(OVER_SCROLL_NEVER);
            addJavascriptInterface(new Bridge(), "Phone");
            setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                    if (ours(r.getUrl())) return false;
                    try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { android.util.Log.w("Lesandi", "link", e); }
                    return true;
                }
                @Override public void onPageStarted(WebView v, String url, Bitmap b) { if (url.startsWith("http")) { open = true; room(); } }
                @Override public void onPageFinished(WebView v, String url) { if (url.startsWith("http")) { room(); v.postDelayed(Main.this::uncover, 4000); List<Runnable> l = new ArrayList<>(later); later.clear(); v.postDelayed(() -> l.forEach(Runnable::run), 700); } }
                @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
            });
        }
        /** While a book is read aloud the page keeps its full speed, also when the screen is off. */
        @Override protected void onWindowVisibilityChanged(int v) { super.onWindowVisibilityChanged(Player.reading ? VISIBLE : v); }
        /** The page has its own menu for selected words. Android's menu stays for text fields, where it offers Paste. */
        @Override public ActionMode startActionMode(ActionMode.Callback c, int type) {
            if (editing || !open) return super.startActionMode(c, type);
            ActionMode.Callback2 two = (ActionMode.Callback2) c;
            return super.startActionMode(new ActionMode.Callback2() {
                @Override public boolean onCreateActionMode(ActionMode m, Menu menu) { boolean r = c.onCreateActionMode(m, menu); menu.clear(); return r; }
                @Override public boolean onPrepareActionMode(ActionMode m, Menu menu) { menu.clear(); return true; }
                @Override public boolean onActionItemClicked(ActionMode m, MenuItem i) { return c.onActionItemClicked(m, i); }
                @Override public void onDestroyActionMode(ActionMode m) { c.onDestroyActionMode(m); }
                @Override public void onGetContentRect(ActionMode m, View v, Rect r) { two.onGetContentRect(m, v, r); }
            }, type);
        }
    }

    private static boolean ours(Uri u) { return "http".equals(u.getScheme()) && "127.0.0.1".equals(u.getHost()) && u.getPort() == Core.port; }

    /** What the page may ask of the phone. Only our own page is ever loaded here. */
    private final class Bridge {
        @JavascriptInterface public void reading(String json) { runOnUiThread(() -> { try { Player.reading(Main.this, new JSONObject(json)); } catch (JSONException e) { android.util.Log.w("Lesandi", "reading", e); } }); }
        @JavascriptInterface public void editing(boolean on) { editing = on; }
        /** The page reads this before it draws, so nothing jumps. */
        @JavascriptInterface public String room() { return sizes(); }
        /** A light tap that the finger feels. Android leaves it out when the person turned it off. */
        @JavascriptInterface public void touch(String how) {
            int kind = how.equals("long") ? HapticFeedbackConstants.LONG_PRESS : how.equals("play") ? HapticFeedbackConstants.CONTEXT_CLICK : HapticFeedbackConstants.CLOCK_TICK;
            runOnUiThread(() -> page.performHapticFeedback(kind));
        }
        /** Whether the app may look for books in the folders of the phone. */
        @JavascriptInterface public boolean files() { return Environment.isExternalStorageManager(); }
        @JavascriptInterface public void askFiles() {
            runOnUiThread(() -> {
                asked = true;
                try { startActivity(new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + getPackageName()))); }
                catch (ActivityNotFoundException e) { startActivity(new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)); }
            });
        }
        @JavascriptInterface public void share(String text) { runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null))); }
        /** The chosen words go to the translate app of this phone, and only when the person asks for it. */
        @JavascriptInterface public void translate(String text) {
            runOnUiThread(() -> {
                Intent own = new Intent(Intent.ACTION_TRANSLATE).putExtra(Intent.EXTRA_TEXT, text), any = new Intent(Intent.ACTION_PROCESS_TEXT).setType("text/plain").putExtra(Intent.EXTRA_PROCESS_TEXT, text).putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true).setPackage("com.google.android.apps.translate");
                try { startActivity(own); } catch (ActivityNotFoundException e) { try { startActivity(any); } catch (ActivityNotFoundException none) { js("noTranslate()"); } }
            });
        }
        /** The library is drawn. */
        @JavascriptInterface public void shown() { runOnUiThread(Main.this::uncover); }
        @JavascriptInterface public void look(String theme) { getPreferences(0).edit().putString("theme", theme).apply(); runOnUiThread(() -> wear(theme)); }
    }
}
