
package in.sonexa.music;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@CapacitorPlugin(name = "SonexaVoice")
public class SonexaVoicePlugin extends Plugin implements RecognitionListener {

    private SpeechRecognizer recognizer;
    private TextToSpeech textToSpeech;

    private volatile boolean listening = false;
    private volatile boolean ttsReady = false;
    private volatile boolean ttsInitializationFailed = false;
    private volatile boolean destroyed = false;
    private boolean recognitionInProgress = false;

    private final Handler handler = new Handler(Looper.getMainLooper());

    // Accessed only on the main thread.
    private final Map<String, PluginCall> speechCalls = new HashMap<>();

    private Intent recognitionIntent;

    private final Runnable restartRunnable = () -> {
        if (listening && recognizer != null && !destroyed) {
            startRecognition();
        }
    };

    @Override
    public void load() {
        super.load();

        handler.post(() -> {
            if (destroyed) return;

            if (SpeechRecognizer.isRecognitionAvailable(getContext())) {
                recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                recognizer.setRecognitionListener(this);

                recognitionIntent = new Intent(
                        RecognizerIntent.ACTION_RECOGNIZE_SPEECH
                );

                recognitionIntent.putExtra(
                        RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                        RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                );

                recognitionIntent.putExtra(
                        RecognizerIntent.EXTRA_LANGUAGE,
                        "en-US"
                );

                recognitionIntent.putExtra(
                        RecognizerIntent.EXTRA_MAX_RESULTS,
                        1
                );

                recognitionIntent.putExtra(
                        RecognizerIntent.EXTRA_PARTIAL_RESULTS,
                        false
                );
            }

            textToSpeech = new TextToSpeech(getContext(), status ->
                    handler.post(() -> {
                        if (destroyed || textToSpeech == null) return;

                        if (status == TextToSpeech.SUCCESS) {
                            int result = textToSpeech.setLanguage(Locale.US);

                            ttsReady =
                                    result != TextToSpeech.LANG_MISSING_DATA
                                    && result != TextToSpeech.LANG_NOT_SUPPORTED;

                            ttsInitializationFailed = !ttsReady;

                            if (ttsReady) {
                                textToSpeech.setSpeechRate(0.9f);
                                textToSpeech.setPitch(1.15f);

                                textToSpeech.setOnUtteranceProgressListener(
                                        new UtteranceProgressListener() {

                                            @Override
                                            public void onStart(String id) {
                                            }

                                            @Override
                                            public void onDone(String id) {
                                                handler.post(() ->
                                                        finishSpeech(id, null)
                                                );
                                            }

                                            @Override
                                            public void onError(String id) {
                                                handler.post(() ->
                                                        finishSpeech(
                                                                id,
                                                                "Text-to-speech failed"
                                                        )
                                                );
                                            }

                                            @Override
                                            public void onStop(
                                                    String id,
                                                    boolean interrupted
                                            ) {
                                                handler.post(() ->
                                                        finishSpeech(id, null)
                                                );
                                            }
                                        }
                                );
                            }
                        } else {
                            ttsReady = false;
                            ttsInitializationFailed = true;
                        }
                    })
            );
        });
    }

    @PluginMethod
    public void isSupported(PluginCall call) {
        JSObject result = new JSObject();

        result.put(
                "recognition",
                SpeechRecognizer.isRecognitionAvailable(getContext())
        );

        result.put("textToSpeech", ttsReady);
        result.put("textToSpeechFailed", ttsInitializationFailed);

        call.resolve(result);
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        handler.post(() -> {
            if (destroyed) {
                call.reject("Sonexa voice plugin is destroyed");
                return;
            }

            if (recognizer == null) {
                call.reject("Android speech recognition is unavailable");
                return;
            }

            if (listening) {
                call.resolve();
                return;
            }
            recognitionInProgress = false;
            listening = true;
            startRecognition();

            call.resolve();
        });
    }

   @PluginMethod
public void stopListening(PluginCall call) {
    handler.post(() -> {
        listening = false;
        recognitionInProgress = false;

        handler.removeCallbacks(restartRunnable);

        Log.d("SonexaVoice", "Recognition stopped");

        if (recognizer != null && !destroyed) {
            try {
                recognizer.cancel();
            } catch (Exception error) {
                Log.e("SonexaVoice", "Error stopping recognition", error);

                notifyListeners(
                        "recognitionError",
                        createError(error.getMessage())
                );
            }
        }

        call.resolve();
    });
}

    @PluginMethod
    public void speak(PluginCall call) {
        String message = call.getString("message");

        if (message == null || message.trim().isEmpty()) {
            call.reject("Speech message is empty");
            return;
        }

        handler.post(() -> {
            if (destroyed) {
                call.reject("Sonexa voice plugin is destroyed");
                return;
            }

            if (!ttsReady || textToSpeech == null) {
                call.reject("Android TextToSpeech is not ready");
                return;
            }

            String utteranceId = "sonexa_" + System.nanoTime();

            call.setKeepAlive(true);
            speechCalls.put(utteranceId, call);

            int result = textToSpeech.speak(
                    message,
                    TextToSpeech.QUEUE_FLUSH,
                    null,
                    utteranceId
            );

            if (result == TextToSpeech.ERROR) {
                finishSpeech(
                        utteranceId,
                        "Could not start TextToSpeech"
                );
            }
        });
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        handler.post(() -> {
            if (textToSpeech != null && !destroyed) {
                textToSpeech.stop();
            }

            for (String id : new ArrayList<>(speechCalls.keySet())) {
                finishSpeech(id, null);
            }

            call.resolve();
        });
    }

   private void startRecognition() {
    if (!listening || recognizer == null || destroyed) {
        return;
    }

    if (recognitionInProgress) {
        Log.d("SonexaVoice", "Recognition already running");
        return;
    }

    if (recognitionIntent == null) {
        Log.e("SonexaVoice", "Recognition intent is unavailable");
        return;
    }

    handler.removeCallbacks(restartRunnable);

    try {
        recognitionInProgress = true;

        Log.d("SonexaVoice", "Starting speech recognition");

        recognizer.startListening(recognitionIntent);

    } catch (Exception error) {
        recognitionInProgress = false;

        Log.e("SonexaVoice", "Could not start recognition", error);

        notifyListeners(
                "recognitionError",
                createError(error.getMessage())
        );

        scheduleRestart(1500);
    }
}

    private void scheduleRestart(long delay) {
        handler.removeCallbacks(restartRunnable);

        if (listening && !destroyed) {
            handler.postDelayed(restartRunnable, delay);
        }
    }

    private void finishSpeech(String id, String error) {
        PluginCall call = speechCalls.remove(id);

        if (call == null) return;

        call.setKeepAlive(false);

        if (error == null) {
            call.resolve();
        } else {
            call.reject(error);
        }
    }

    private JSObject createError(String message) {
        JSObject result = new JSObject();
        result.put("message", message == null ? "Unknown error" : message);
        return result;
    }

    // Speech recognition callbacks

    @Override
    public void onReadyForSpeech(Bundle params) {
    }

    @Override
    public void onBeginningOfSpeech() {
    }

    @Override
    public void onRmsChanged(float rmsdB) {
    }

    @Override
    public void onBufferReceived(byte[] buffer) {
    }

    @Override
public void onEndOfSpeech() {
    Log.d("SonexaVoice", "Speech input ended");
}

    @Override
public void onError(int error) {
    recognitionInProgress = false;

    if (destroyed || !listening) {
        return;
    }

    String message = getRecognitionErrorMessage(error);

    Log.w(
            "SonexaVoice",
            "Recognition error: " + error + " - " + message
    );

    JSObject result = new JSObject();
    result.put("code", error);
    result.put("message", message);

    notifyListeners("recognitionError", result);

    if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
        listening = false;
        handler.removeCallbacks(restartRunnable);
        return;
    }

    scheduleRestart(
            error == SpeechRecognizer.ERROR_NO_MATCH
                    || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                    ? 500
                    : 1500
    );
}
   @Override
public void onResults(Bundle results) {
    recognitionInProgress = false;

    if (destroyed || !listening) {
        return;
    }

    ArrayList<String> matches = results.getStringArrayList(
            SpeechRecognizer.RESULTS_RECOGNITION
    );

    if (matches != null && !matches.isEmpty()) {
        String transcript = matches.get(0);

        Log.d("SonexaVoice", "Recognised words: " + transcript);

        JSObject result = new JSObject();
        result.put("transcript", transcript);

        notifyListeners("recognitionResult", result);
    } else {
        Log.d("SonexaVoice", "Recognition returned no transcript");
    }

    scheduleRestart(500);
}

    @Override
    public void onPartialResults(Bundle partialResults) {
    }

    @Override
    public void onEvent(int eventType, Bundle params) {
    }

    private String getRecognitionErrorMessage(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "Audio recording error";

            case SpeechRecognizer.ERROR_CLIENT:
                return "Speech recognition client error";

            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "Microphone permission is missing";

            case SpeechRecognizer.ERROR_NETWORK:
                return "Network error";

            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "Network timeout";

            case SpeechRecognizer.ERROR_NO_MATCH:
                return "No speech match found";

            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "Speech recognizer is busy";

            case SpeechRecognizer.ERROR_SERVER:
                return "Speech recognition server error";

            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "No speech detected";

            default:
                return "Speech recognition error: " + error;
        }
    }

    @Override
    protected void handleOnDestroy() {
        destroyed = true;
        listening = false;

        handler.removeCallbacksAndMessages(null);

        ArrayList<PluginCall> pendingSpeechCalls =
                new ArrayList<>(speechCalls.values());

        speechCalls.clear();

        Runnable cleanup = () -> {
            if (recognizer != null) {
                try {
                    recognizer.cancel();
                    recognizer.destroy();
                } catch (Exception ignored) {
                }

                recognizer = null;
            }

            if (textToSpeech != null) {
                try {
                    textToSpeech.stop();
                    textToSpeech.shutdown();
                } catch (Exception ignored) {
                }

                textToSpeech = null;
            }

            ttsReady = false;
        };

        if (Looper.myLooper() == Looper.getMainLooper()) {
            cleanup.run();
        } else {
            handler.post(cleanup);
        }

        for (PluginCall call : pendingSpeechCalls) {
            call.setKeepAlive(false);
            call.reject("Sonexa voice plugin destroyed");
        }

        super.handleOnDestroy();
    }
}
