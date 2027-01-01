package app.lesandi;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.graphics.*;
import android.graphics.drawable.Icon;
import android.media.*;
import android.media.session.*;
import android.os.*;
import java.io.File;
import org.json.JSONObject;

/** Keeps the reading alive when the screen is off, with buttons on the lock screen, in the notifications and on headphones. */
public final class Player extends Service {
    static boolean reading;                       // the voice is speaking now
    private static boolean busy, running;         // busy: a book is being prepared or voices are downloaded
    private static JSONObject book;
    private static Player self;
    private MediaSession session;
    private PowerManager.WakeLock awake;
    private final Handler clock = new Handler(Looper.getMainLooper());
    private String shown = "";
    private Bitmap cover;
    private final BroadcastReceiver unplugged = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { press("pause"); } };

    /** The page says which book is open and whether it is being read. */
    static void reading(Context c, JSONObject b) {
        boolean on = b.optBoolean("on"); reading = on;
        if (b.has("book")) { if (on || book != null) book = b; } else book = null;
        show(c);
    }

    static void busy(Context c, boolean on) { new Handler(Looper.getMainLooper()).post(() -> { busy = on; show(c); }); }

    private static void show(Context c) {
        if (self != null) self.update();
        else if ((reading || busy) && !running) {
            try { running = true; c.startForegroundService(new Intent(c, Player.class)); }
            catch (RuntimeException e) { running = false; android.util.Log.w("Lesandi", "player", e); }      // Android refuses while the app is not on the screen
        }
    }

    static void stop(Context c) { reading = false; book = null; c.stopService(new Intent(c, Player.class)); }
    private static void press(String what) { Main m = Main.now; if (m != null) m.js("press('" + what + "')"); }

    @Override public void onCreate() {
        super.onCreate(); self = this;
        getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("reading", "Lesandi", NotificationManager.IMPORTANCE_LOW));
        awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "lesandi:reading"); awake.setReferenceCounted(false);
        session = new MediaSession(this, "Lesandi");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { press("play"); }
            @Override public void onPause() { press("pause"); }
            @Override public void onStop() { press("pause"); }
            @Override public void onSkipToNext() { press("next"); }
            @Override public void onSkipToPrevious() { press("prev"); }
        });
        IntentFilter f = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(unplugged, f, RECEIVER_NOT_EXPORTED); else registerReceiver(unplugged, f);
        update();
    }

    @Override public int onStartCommand(Intent i, int flags, int id) { if (i != null && i.getAction() != null) press(i.getAction()); return START_NOT_STICKY; }

    private PendingIntent ask(String what) { return PendingIntent.getService(this, what.hashCode(), new Intent(this, Player.class).setAction(what), PendingIntent.FLAG_IMMUTABLE); }
    private Notification.Action action(int icon, String name, String what) { return new Notification.Action.Builder(Icon.createWithResource(this, icon), name, ask(what)).build(); }

    private void update() {
        clock.removeCallbacksAndMessages(null);
        if (!reading && !busy) { if (book == null) { leave(); return; } clock.postDelayed(this::leave, 30 * 60_000); }      // a pause may last half an hour
        if (reading || busy) awake.acquire(6 * 3600_000L); else awake.release();
        Notification.Builder n = new Notification.Builder(this, "reading").setSmallIcon(R.drawable.small).setOngoing(reading || busy).setVisibility(Notification.VISIBILITY_PUBLIC).setShowWhen(false).setColor(0xFF4547D6)
            .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, Main.class), PendingIntent.FLAG_IMMUTABLE));
        int type = ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC;
        if (book != null) {
            type = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK; String title = book.optString("book"), part = book.optString("part"), id = book.optString("id").replaceAll("\\W", "");
            if (!shown.equals(id)) { shown = id; cover = id.isEmpty() ? null : BitmapFactory.decodeFile(new File(Core.home(this), "data/covers/" + id).getPath()); }
            MediaMetadata.Builder m = new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, part.isEmpty() ? title : part).putString(MediaMetadata.METADATA_KEY_ARTIST, title).putString(MediaMetadata.METADATA_KEY_ALBUM, book.optString("author"));
            if (cover != null) m.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, cover);
            session.setMetadata(m.build());
            session.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS)
                .setState(reading ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1).build());
            session.setActive(true);
            n.setContentTitle(part.isEmpty() ? title : part).setContentText(title).setLargeIcon(cover).setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2))
                .addAction(action(R.drawable.prev, "Back", "prev")).addAction(reading ? action(R.drawable.pause, "Pause", "pause") : action(R.drawable.play, "Play", "play")).addAction(action(R.drawable.next, "Next", "next"));
        } else { session.setActive(false); n.setContentTitle("Lesandi").setProgress(0, 0, true); }
        try { startForeground(1, n.build(), type); } catch (RuntimeException e) { android.util.Log.w("Lesandi", "player", e); getSystemService(NotificationManager.class).notify(1, n.build()); }
    }

    private void leave() { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); }
    @Override public void onTaskRemoved(Intent i) { busy = false; Core.stop(); leave(); }
    @Override public void onDestroy() { self = null; running = false; clock.removeCallbacksAndMessages(null); unregisterReceiver(unplugged); session.release(); awake.release(); super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
