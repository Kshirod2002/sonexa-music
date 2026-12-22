
package in.sonexa.music;

import android.content.ComponentName;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;

import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.Player;import androidx.media3.session.MediaController;
import androidx.media3.session.SessionToken;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;

import com.google.common.util.concurrent.ListenableFuture;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "SonexaPlayer")
public class SonexaPlayerPlugin extends Plugin {

    private ListenableFuture<MediaController> controllerFuture;
    private MediaController controller;

    private boolean trackEndedNotified = false;

    private final Handler mainHandler =
            new Handler(Looper.getMainLooper());

    private final Player.Listener playerListener =
        new Player.Listener() {

        @Override
        public void onMediaItemTransition(
                MediaItem mediaItem,
                int reason
        ) {
            if (mediaItem == null) return;

            JSObject result = new JSObject();
            result.put("mediaId", mediaItem.mediaId);
            result.put("reason", reason);

            notifyListeners("trackChanged", result);
        }
    @Override
    public void onPlaybackStateChanged(int playbackState) {
        if (playbackState == androidx.media3.common.Player.STATE_ENDED
            && !trackEndedNotified) {

          trackEndedNotified = true;

          android.util.Log.d(
                "SonexaPlayer",
                "Native playback completed"
          );

        notifyListeners("trackEnded", new JSObject());

    } else if (
            playbackState != androidx.media3.common.Player.STATE_ENDED
    ) {
        trackEndedNotified = false;
    }
}
};
    @Override
    public void load() {
        super.load();

        SessionToken sessionToken = new SessionToken(
                getContext(),
                new ComponentName(
                        getContext(),
                        SonexaPlaybackService.class
                )
        );

        controllerFuture = new MediaController.Builder(
                getContext(),
                sessionToken
        ).buildAsync();

        controllerFuture.addListener(() -> {
            try {
                controller = controllerFuture.get();
                controller.addListener(playerListener);

                android.util.Log.d(
                        "SonexaPlayer",
                        "MediaController connected"
                );

            } catch (Exception e) {
                android.util.Log.e(
                        "SonexaPlayer",
                        "MediaController connection failed",
                        e
                );
            }
        }, command -> mainHandler.post(command));
    }

    private void withController(
            PluginCall call,
            ControllerAction action
    ) {
        if (controllerFuture == null) {
            call.reject("Native player is not initialized");
            return;
        }

        controllerFuture.addListener(() -> {
            try {
                MediaController mediaController =
                        controllerFuture.get();

                action.run(mediaController);

            } catch (Exception e) {
                call.reject(
                        "Native player error: " + e.getMessage(),
                        e
                );
            }
        }, command -> mainHandler.post(command));
    }

    private interface ControllerAction {
        void run(MediaController controller) throws Exception;
    }

    private MediaItem createMediaItem(JSONObject track)
            throws Exception {

        String id = track.optString("id", "");
        String url = track.optString("url", "");

        if (id.isEmpty() || url.isEmpty()) {
            throw new IllegalArgumentException(
                    "Every queue track needs an id and URL"
            );
        }

        String title = track.optString(
                "title",
                "Unknown Track"
        );

        String artist = track.optString(
                "artist",
                "Unknown Artist"
        );

        String artwork = track.optString("artwork", "");

        MediaMetadata.Builder metadataBuilder =
                new MediaMetadata.Builder()
                        .setTitle(title)
                        .setArtist(artist);

        if (!artwork.isEmpty()) {
            metadataBuilder.setArtworkUri(Uri.parse(artwork));
        }

        return new MediaItem.Builder()
                .setMediaId(id)
                .setUri(Uri.parse(url))
                .setMediaMetadata(metadataBuilder.build())
                .build();
    }

    @PluginMethod
    public void getConnectionStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("connected", controller != null);
        call.resolve(result);
    }

    @PluginMethod
    public void setTrack(PluginCall call) {
        String url = call.getString("url");
        String title = call.getString(
                "title",
                "Unknown Track"
        );
        String artist = call.getString(
                "artist",
                "Unknown Artist"
        );
        String artwork = call.getString("artwork");
        String id = call.getString("id", "sonexa-current");

        if (url == null || url.trim().isEmpty()) {
            call.reject("Track URL is required");
            return;
        }

        withController(call, mediaController -> {

            JSONObject track = new JSONObject();
            track.put("id", id);
            track.put("url", url);
            track.put("title", title);
            track.put("artist", artist);
            track.put("artwork", artwork == null ? "" : artwork);

            MediaItem mediaItem = createMediaItem(track);

            mediaController.setMediaItem(mediaItem);
            mediaController.prepare();

            call.resolve();
        });
    }

    @PluginMethod
    public void setQueue(PluginCall call) {
        JSArray tracks = call.getArray("tracks");
        int startIndex = call.getInt("startIndex", 0);

        if (tracks == null || tracks.length() == 0) {
            call.reject("Playback queue cannot be empty");
            return;
        }

        withController(call, mediaController -> {

            List<MediaItem> mediaItems = new ArrayList<>();

            for (int i = 0; i < tracks.length(); i++) {
                JSONObject track = tracks.getJSONObject(i);
                mediaItems.add(createMediaItem(track));
            }

            int safeIndex = Math.max(
                    0,
                    Math.min(startIndex, mediaItems.size() - 1)
            );

            mediaController.setMediaItems(
                    mediaItems,
                    safeIndex,
                    0
            );

            mediaController.prepare();

            call.resolve();
        });
    }

    @PluginMethod
    public void play(PluginCall call) {
        withController(call, mediaController -> {

            if (mediaController.getPlaybackState()
                == androidx.media3.common.Player.STATE_ENDED) {
              mediaController.seekTo(0);
            }
 
            mediaController.play();
            call.resolve();
        });
    }

    @PluginMethod
    public void pause(PluginCall call) {
        withController(call, mediaController -> {
            mediaController.pause();
            call.resolve();
        });
    }

    @PluginMethod
    public void seek(PluginCall call) {
        int positionMs = call.getInt("positionMs", 0);

        withController(call, mediaController -> {
            mediaController.seekTo(Math.max(0, positionMs));
            call.resolve();
        });
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        double volume = call.getDouble("volume", 1.0);

        withController(call, mediaController -> {
            mediaController.setVolume(
                    (float) Math.max(
                            0.0,
                            Math.min(1.0, volume)
                    )
            );
            call.resolve();
        });
    }

    @PluginMethod
    public void setShuffleMode(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", false);

        withController(call, mediaController -> {
            mediaController.setShuffleModeEnabled(enabled);
            call.resolve();
        });
    }

    @PluginMethod
    public void setRepeatMode(PluginCall call) {
       boolean enabled = call.getBoolean("enabled", false);

       withController(call, mediaController -> {
         mediaController.setRepeatMode(
                enabled
                        ? Player.REPEAT_MODE_ONE
                        : Player.REPEAT_MODE_OFF
        );

        call.resolve();
    });
}


@PluginMethod
public void getPlayerState(PluginCall call) {
    withController(call, mediaController -> {

        JSObject result = new JSObject();

        result.put("isPlaying", mediaController.isPlaying());
        result.put("currentTime", mediaController.getCurrentPosition());
        result.put("duration", mediaController.getDuration());

        result.put(
                "isReady",
                mediaController.getPlaybackState()
                        == Player.STATE_READY
        );

        result.put(
                "currentMediaId",
                mediaController.getCurrentMediaItem() == null
                        ? ""
                        : mediaController.getCurrentMediaItem().mediaId
        );

        // Native queue diagnostics
        result.put("queueSize", mediaController.getMediaItemCount());
        result.put("currentIndex", mediaController.getCurrentMediaItemIndex());

        // Native Next / Previous command availability
        result.put(
                "canGoNext",
                mediaController.isCommandAvailable(
                        Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM
                )
        );

        result.put(
                "canGoPrevious",
                mediaController.isCommandAvailable(
                        Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM
                )
        );

        android.util.Log.d(
                "SonexaPlayer",
                "Queue size: " + mediaController.getMediaItemCount()
                + ", Index: " + mediaController.getCurrentMediaItemIndex()
                + ", CanNext: " + mediaController.isCommandAvailable(
                        Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM
                )
                + ", CanPrevious: " + mediaController.isCommandAvailable(
                        Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM
                )
        );

        call.resolve(result);
    });
}
   
@Override
protected void handleOnDestroy() {

    if (controller != null) {
        controller.removeListener(playerListener);
        controller = null;
    }

    if (controllerFuture != null) {
        MediaController.releaseFuture(controllerFuture);
        controllerFuture = null;
    }

    super.handleOnDestroy();
}
}
