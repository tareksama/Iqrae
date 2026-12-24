package com.iqrae.app;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.graphics.Color;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;

/** Hosts the offline app and gives it sound, recording and saved progress. */
public class MainActivity extends Activity {
    private final Handler ui = new Handler(Looper.getMainLooper());
    private WebView web;
    private MediaPlayer player;
    private MediaRecorder recorder;
    private File recording;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.rgb(11, 110, 95));
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(230, 238, 236));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setTextZoom(100); // large system fonts must not break the lesson layout
        web.setWebViewClient(new WebViewClient() {
            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return true; // the app never leaves its own page
            }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.onBack?onBack():false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) finish();
            }
        });
    }

    @Override
    protected void onPause() {
        stopPlayer();
        endRecording();
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        ui.removeCallbacksAndMessages(null);
        web.destroy();
        super.onDestroy();
    }

    private void ended(int token) {
        web.evaluateJavascript("clipEnd(" + token + ")", null);
    }

    private void stopPlayer() {
        if (player != null) {
            player.release();
            player = null;
        }
    }

    private void start(String id, final int token) {
        stopPlayer();
        if (recorder != null) {
            ended(token);
            return;
        }
        final MediaPlayer p = new MediaPlayer();
        player = p;
        try {
            File own = recFile(id);
            if (own.exists()) {
                p.setDataSource(own.getPath());
            } else {
                AssetFileDescriptor a = getAssets().openFd("audio/" + id + ".m4a");
                p.setDataSource(a.getFileDescriptor(), a.getStartOffset(), a.getLength());
                a.close();
            }
            p.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                @Override
                public void onCompletion(MediaPlayer m) {
                    ended(token);
                }
            });
            p.setOnErrorListener(new MediaPlayer.OnErrorListener() {
                @Override
                public boolean onError(MediaPlayer m, int what, int extra) {
                    ended(token);
                    return true;
                }
            });
            p.prepare();
            p.start();
        } catch (Exception e) {
            stopPlayer();
            ended(token);
        }
    }

    private File recFile(String id) {
        File dir = new File(getFilesDir(), "rec");
        dir.mkdirs();
        return new File(dir, id.replaceAll("[^a-z0-9_]", "") + ".m4a");
    }

    /** Finishes a recording; one that is too short to hold sound is thrown away. */
    private synchronized void endRecording() {
        if (recorder == null) return;
        File temp = new File(recording.getPath() + ".tmp");
        try {
            recorder.stop();
            recording.delete();
            temp.renameTo(recording);
        } catch (RuntimeException e) {
            temp.delete();
        }
        recorder.release();
        recorder = null;
    }

    private synchronized boolean beginRecording(String id) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, 1);
            return false; // the helper taps the microphone again after allowing it
        }
        endRecording();
        recording = recFile(id);
        MediaRecorder r = new MediaRecorder();
        try {
            r.setAudioSource(MediaRecorder.AudioSource.MIC);
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            r.setAudioSamplingRate(44100);
            r.setAudioEncodingBitRate(96000);
            r.setOutputFile(recording.getPath() + ".tmp");
            r.prepare();
            r.start();
            recorder = r;
            return true;
        } catch (Exception e) {
            r.release();
            return false;
        }
    }

    private SharedPreferences prefs() {
        return getSharedPreferences("iqrae", Context.MODE_PRIVATE);
    }

    /** Called from the page, on a background thread. */
    public class Bridge {
        @JavascriptInterface
        public void play(final String id, final int token) {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    start(id, token);
                }
            });
        }

        @JavascriptInterface
        public void stop() {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    stopPlayer();
                }
            });
        }

        @JavascriptInterface
        public boolean startRec(String id) {
            return beginRecording(id);
        }

        @JavascriptInterface
        public void stopRec() {
            endRecording();
        }

        @JavascriptInterface
        public boolean hasRec(String id) {
            return recFile(id).exists();
        }

        @JavascriptInterface
        public void delRec(String id) {
            recFile(id).delete();
        }

        @JavascriptInterface
        public void exit() {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    finishAndRemoveTask();
                }
            });
        }

        @JavascriptInterface
        public void save(String json) {
            prefs().edit().putString("state", json).apply();
        }

        @JavascriptInterface
        public String load() {
            return prefs().getString("state", "");
        }
    }
}
