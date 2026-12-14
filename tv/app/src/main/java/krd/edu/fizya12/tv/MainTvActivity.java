package krd.edu.fizya12.tv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainTvActivity extends Activity {

    private static final String VIRTUAL_HOST = "appassets.local";
    private static final String VIRTUAL_ORIGIN = "https://" + VIRTUAL_HOST;
    private static final String START_URL = VIRTUAL_ORIGIN + "/index.html?tv=1";

    private WebView webView;
    private FrameLayout rootLayout;
    private long lastBackPressMs = 0L;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#080c17"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#080c17"));
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(100);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new TvBridge(), "fizyaTV");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new OfflineTvWebViewClient(getAssets()));

        rootLayout.addView(
                webView,
                new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT
                )
        );
        setContentView(rootLayout);
        enterImmersiveFullscreen();

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
        webView.requestFocus();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterImmersiveFullscreen();
        }
    }

    @SuppressWarnings("deprecation")
    private void enterImmersiveFullscreen() {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } else {
            View decor = window.getDecorView();
            decor.setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            );
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("fizyaTV");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (webView == null) {
            return super.dispatchKeyEvent(event);
        }

        int code = event.getKeyCode();
        int action = event.getAction();

        if (code == KeyEvent.KEYCODE_BACK) {
            if (action == KeyEvent.ACTION_UP) {
                handleTvBack();
            }
            return true;
        }

        String mapped = mapRemoteKey(code);
        if (mapped != null) {
            if (action == KeyEvent.ACTION_DOWN) {
                dispatchJsKey(mapped);
            }
            return true;
        }

        return super.dispatchKeyEvent(event);
    }

    private String mapRemoteKey(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_DPAD_UP:
                return "ArrowUp";
            case KeyEvent.KEYCODE_DPAD_DOWN:
                return "ArrowDown";
            case KeyEvent.KEYCODE_DPAD_LEFT:
                return "ArrowLeft";
            case KeyEvent.KEYCODE_DPAD_RIGHT:
                return "ArrowRight";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
                return "Enter";
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_INFO:
                return "Menu";
            case KeyEvent.KEYCODE_0:
            case KeyEvent.KEYCODE_NUMPAD_0:
                return "0";
            case KeyEvent.KEYCODE_1:
            case KeyEvent.KEYCODE_NUMPAD_1:
                return "1";
            case KeyEvent.KEYCODE_2:
            case KeyEvent.KEYCODE_NUMPAD_2:
                return "2";
            case KeyEvent.KEYCODE_3:
            case KeyEvent.KEYCODE_NUMPAD_3:
                return "3";
            case KeyEvent.KEYCODE_4:
            case KeyEvent.KEYCODE_NUMPAD_4:
                return "4";
            default:
                return null;
        }
    }

    private void dispatchJsKey(final String keyName) {
        if (webView == null) return;
        String js = "window.__fizyaTvKey ? window.__fizyaTvKey('" + keyName + "') : false;";
        webView.evaluateJavascript(js, null);
    }

    private void handleTvBack() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){ return window.__fizyaHandleBack ? Boolean(window.__fizyaHandleBack()) : false; })()",
                value -> {
                    if ("true".equals(value)) {
                        return;
                    }
                    long now = SystemClock.elapsedRealtime();
                    if (now - lastBackPressMs < 2200L) {
                        finish();
                    } else {
                        lastBackPressMs = now;
                        Toast.makeText(
                                MainTvActivity.this,
                                "بۆ دەرچوون جارێکی تر دوگمەی گەڕانەوە دابگرە",
                                Toast.LENGTH_SHORT
                        ).show();
                    }
                }
        );
    }

    private final class TvBridge {
        @JavascriptInterface
        public boolean isTV() {
            return true;
        }

        @JavascriptInterface
        public void setTheme(final String themeId) {
            runOnUiThread(() -> {
                int bg = Color.parseColor("#080c17");
                if ("academic-paper".equals(themeId) || "light".equals(themeId)) {
                    bg = Color.parseColor("#f7f6f2");
                } else if ("blueprint-chalk".equals(themeId)) {
                    bg = Color.parseColor("#051629");
                } else if ("gamified-vivid".equals(themeId)) {
                    bg = Color.parseColor("#10122b");
                }
                if (rootLayout != null) rootLayout.setBackgroundColor(bg);
                if (webView != null) webView.setBackgroundColor(bg);
            });
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(MainTvActivity.this::finish);
        }
    }

    private static final class OfflineTvWebViewClient extends WebViewClient {
        private final AssetManager assets;

        OfflineTvWebViewClient(AssetManager assets) {
            this.assets = assets;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri != null && VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return false;
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null || !VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return blockedResponse();
            }

            String path = uri.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) {
                path = "index.html";
            } else if (path.startsWith("/")) {
                path = path.substring(1);
            }

            if (path.contains("..")) {
                return blockedResponse();
            }

            try {
                InputStream stream = assets.open("www/" + path);
                String mime = guessMime(path);
                String encoding = isTextMime(mime) ? "UTF-8" : null;
                Map<String, String> headers = new HashMap<>();
                headers.put("Access-Control-Allow-Origin", VIRTUAL_ORIGIN);
                headers.put("Cache-Control", "no-cache");
                return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
            } catch (IOException e) {
                return new WebResourceResponse(
                        "text/plain",
                        "UTF-8",
                        404,
                        "Not Found",
                        null,
                        new ByteArrayInputStream("Not Found".getBytes(StandardCharsets.UTF_8))
                );
            }
        }

        private WebResourceResponse blockedResponse() {
            return new WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    403,
                    "Forbidden",
                    null,
                    new ByteArrayInputStream("Offline Only".getBytes(StandardCharsets.UTF_8))
            );
        }

        private static String guessMime(String path) {
            String lower = path.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
            if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".woff2")) return "font/woff2";
            if (lower.endsWith(".woff")) return "font/woff";
            if (lower.endsWith(".ttf")) return "font/ttf";
            if (lower.endsWith(".ico")) return "image/x-icon";
            return "application/octet-stream";
        }

        private static boolean isTextMime(String mime) {
            return mime.startsWith("text/")
                    || mime.equals("application/javascript")
                    || mime.equals("application/json")
                    || mime.equals("image/svg+xml");
        }
    }
}
