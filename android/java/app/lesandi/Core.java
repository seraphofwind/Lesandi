package app.lesandi;

import android.content.Context;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.*;
import org.json.*;

/** The reader itself: the same Python program as on a computer, with its own folder on the phone. */
final class Core {
    interface Screen { void part(int percent); void ready(); void failed(String why); void said(JSONObject m); }

    static Screen screen;
    static int port;
    static final String key = UUID.randomUUID().toString();
    private static Process process;
    private static boolean starting, mended;

    static boolean alive() { return process != null && process.isAlive() && port > 0; }
    static File home(Context c) { return new File(c.getFilesDir(), "lesandi"); }

    /** Unpacks the app after an update, starts Python and waits until it answers. */
    static synchronized void start(Context c) {
        if (starting) return;
        if (process != null && process.isAlive()) { if (port > 0 && screen != null) screen.ready(); return; }
        starting = true; port = 0;
        new Thread(() -> {
            try { unpack(c); run(c); }
            catch (Exception e) { android.util.Log.e("Lesandi", "start", e); if (screen != null) screen.failed(String.valueOf(e.getMessage())); }
            starting = false;
        }).start();
    }

    private static void unpack(Context c) throws Exception {
        File home = home(c), mark = new File(home, "build.txt"); String build = read(c.getAssets().open("build.txt"));
        if (mark.exists() && read(new FileInputStream(mark)).equals(build)) return;
        for (String old : new String[] {"app", "python", "lib", "models/tiny", "models/tess"}) delete(new File(home, old));
        long total = Long.parseLong(read(c.getAssets().open("size.txt"))), done = 0; int shown = -1; byte[] b = new byte[1 << 17];
        try (ZipInputStream z = new ZipInputStream(new BufferedInputStream(c.getAssets().open("app.zip"), 1 << 17))) {
            for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
                if (e.isDirectory()) continue;
                File f = new File(home, e.getName()); f.getParentFile().mkdirs();
                try (OutputStream o = new FileOutputStream(f)) {
                    for (int n; (n = z.read(b)) > 0; ) {
                        o.write(b, 0, n); done += n; int p = (int) (done * 100 / total);
                        if (p != shown && screen != null) screen.part(shown = p);
                    }
                }
            }
        }
        new ProcessBuilder("sync").start().waitFor();      // a phone that turns off now still has every file
        try (OutputStream o = new FileOutputStream(mark)) { o.write(build.getBytes()); }
    }

    private static void run(Context c) throws Exception {
        File home = home(c); String bin = c.getApplicationInfo().nativeLibraryDir; new File(c.getCacheDir(), "tmp").mkdirs();
        try { android.system.Os.symlink(home + "/lib", c.getFilesDir() + "/lib"); } catch (android.system.ErrnoException there) {}      // where the programs look for their libraries, see build.py
        ProcessBuilder b = new ProcessBuilder(bin + "/libpy.so", "-X", "utf8", "-W", "ignore", home + "/app/phone.py").directory(home);
        Map<String, String> e = b.environment();
        e.put("LD_LIBRARY_PATH", home + "/lib"); e.put("PYTHONHOME", home + "/python"); e.put("PYTHONDONTWRITEBYTECODE", "1"); e.put("PYTHONNOUSERSITE", "1");
        e.put("HOME", home.getPath()); e.put("TMPDIR", c.getCacheDir() + "/tmp"); e.put("SSL_CERT_FILE", home + "/lib/cert.pem"); e.put("LESANDI_KEY", key); e.put("OPENBLAS_NUM_THREADS", "1"); e.put("KMP_AFFINITY", "disabled");      // the scan reader gives up on processors it does not know, unless it is told not to ask
        b.redirectErrorStream(true); process = b.start(); Process mine = process; StringBuilder last = new StringBuilder();
        Thread t = new Thread(() -> {
            try (BufferedReader r = new BufferedReader(new InputStreamReader(mine.getInputStream(), StandardCharsets.UTF_8))) {
                for (String l; (l = r.readLine()) != null; ) {
                    if (!l.startsWith("@{")) { android.util.Log.i("Lesandi", l); if (port == 0) last.append(l).append('\n'); continue; }
                    JSONObject m = new JSONObject(l.substring(1));
                    if (m.has("ready")) { port = m.getInt("ready"); if (screen != null) screen.ready(); }
                    else if (m.has("awake")) Player.busy(c, m.getBoolean("awake"));
                    else if (screen != null) screen.said(m);
                    else if (m.has("pick")) answer(new JSONArray());
                }
            } catch (Exception x) { android.util.Log.w("Lesandi", "reading", x); }
            if (port == 0 && process == mine && !mended) {      // a file may be damaged: unpack everything once more
                mended = true; new File(home, "build.txt").delete(); while (starting) android.os.SystemClock.sleep(50);
                start(c);
            }
            else if (port == 0 && screen != null) screen.failed(last.length() > 600 ? last.substring(last.length() - 600) : last.toString());
        });
        t.start();
    }

    /** The files that were chosen, for the Python side that waits for them. */
    static void answer(JSONArray paths) {
        try { OutputStream o = process.getOutputStream(); o.write((paths + "\n").getBytes(StandardCharsets.UTF_8)); o.flush(); }
        catch (IOException e) { android.util.Log.w("Lesandi", "answer", e); }
    }

    static void stop() { if (process != null) process.destroy(); process = null; port = 0; }

    static String read(InputStream in) throws IOException { try (in) { return new String(in.readAllBytes(), StandardCharsets.UTF_8).trim(); } }

    private static void delete(File f) { File[] in = f.listFiles(); if (in != null) for (File x : in) delete(x); f.delete(); }
}
