package com.jalsoevent.bookings;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

/** Shows the Jalso Event website as an app, and adds what a plain web view cannot do: pick files, save downloads, open other apps. */
public class MainActivity extends Activity {
    private static final int PICK_FILES = 1, SAVE_FILE = 2;
    private static final Uri START = Uri.parse(BuildConfig.START_URL);
    private static final boolean BUNDLED = "jalso.test".equals(START.getHost());

    // The website offers downloads as blob links, which a web view ignores. This passes them to the app.
    private static final String CATCH_DOWNLOADS = "(function(){if(window.__jalsoApp)return;window.__jalsoApp=true;"
        + "document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[download]');"
        + "if(!a||a.href.indexOf('blob:')!==0)return;e.preventDefault();var name=a.download;"
        + "fetch(a.href).then(function(r){return r.blob()}).then(function(b){var f=new FileReader();"
        + "f.onload=function(){JalsoApp.save(name,b.type,String(f.result).split(',')[1]||'')};f.readAsDataURL(b)})},true)})()";
    // Closes the top window on the page the same way the Escape key does, so unsaved bookings still ask first.
    private static final String CLOSE_TOP = "(function(){var d=[].slice.call(document.querySelectorAll('dialog[open]')).pop();"
        + "if(!d)return false;if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true})()";

    private WebView web;
    private ValueCallback<Uri[]> picker;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web.addJavascriptInterface(new Bridge(), "JalsoApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        if (state == null || web.restoreState(state) == null) web.loadUrl(BuildConfig.START_URL);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript(CLOSE_TOP, closed -> { if (!"true".equals(closed)) moveTaskToBack(true); });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private static boolean isOurs(Uri u) {
        String path = START.getPath() == null ? "/" : START.getPath();
        return "https".equals(u.getScheme()) && START.getHost().equals(u.getHost()) && u.getPath() != null
            && u.getPath().startsWith(path.substring(0, path.lastIndexOf('/') + 1));
    }

    private void openOutside(Uri u) {
        String scheme = u.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme) && !"tel".equals(scheme) && !"mailto".equals(scheme)) return;
        try {
            startActivity(new Intent("tel".equals(scheme) ? Intent.ACTION_DIAL : "mailto".equals(scheme) ? Intent.ACTION_SENDTO : Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            say("No app on this phone can open this.");
        }
    }

    private void say(String text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if ("jalso".equals(u.getScheme())) { v.loadUrl(BuildConfig.START_URL); return true; }
            if (isOurs(u)) return false;
            if (r.isForMainFrame()) openOutside(u);
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!BUNDLED || !START.getHost().equals(r.getUrl().getHost())) return null;
            String path = r.getUrl().getPath();
            try {
                return new WebResourceResponse(type(path), "utf-8", getAssets().open("web" + ("/".equals(path) ? "/index.html" : path)));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public void onPageStarted(WebView v, String url, Bitmap icon) { v.evaluateJavascript(CATCH_DOWNLOADS, null); }

        @Override
        public void onPageFinished(WebView v, String url) { v.evaluateJavascript(CATCH_DOWNLOADS, null); }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            try (InputStream in = getAssets().open("offline.html")) {
                byte[] b = new byte[in.available()];
                int n = in.read(b);
                v.loadDataWithBaseURL(null, new String(b, 0, Math.max(n, 0), "UTF-8"), "text/html", "utf-8", null);
            } catch (IOException x) {
                say("No internet connection.");
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    private static String type(String path) {
        String p = path == null ? "" : path;
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "text/html";
    }

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams p) {
            if (picker != null) picker.onReceiveValue(null);
            picker = callback;
            List<String> types = new ArrayList<>();
            boolean any = false;
            for (String group : p.getAcceptTypes()) {
                for (String raw : group.split(",")) {
                    String t = raw.trim().toLowerCase();
                    if (t.isEmpty()) continue;
                    if (t.contains("json")) any = true; // phones often do not recognise backup files, so show everything
                    else if (t.contains("/")) types.add(t);
                    else {
                        String m = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(t.replace(".", ""));
                        if (m != null && !types.contains(m)) types.add(m);
                    }
                }
            }
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE);
            i.setType(!any && types.size() == 1 ? types.get(0) : "*/*");
            if (!any && types.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try {
                startActivityForResult(i, PICK_FILES);
            } catch (ActivityNotFoundException e) {
                picker = null;
                say("No app on this phone can choose files.");
                return false;
            }
            return true;
        }
    }

    private File waiting() { return new File(getCacheDir(), "download"); }

    private class Bridge {
        /** Called by the page. Keeps the file, then asks where to save it. */
        @JavascriptInterface
        public void save(String name, String type, String base64) {
            try (OutputStream out = new FileOutputStream(waiting())) {
                out.write(Base64.decode(base64, Base64.DEFAULT));
            } catch (IOException | IllegalArgumentException e) {
                runOnUiThread(() -> say("The file could not be saved."));
                return;
            }
            String plain = type == null || type.isEmpty() ? "application/octet-stream" : type.split(";")[0].trim();
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(plain).putExtra(Intent.EXTRA_TITLE, name);
            runOnUiThread(() -> {
                try { startActivityForResult(i, SAVE_FILE); } catch (ActivityNotFoundException e) { say("No app on this phone can save files."); }
            });
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_FILES) {
            if (picker == null) return;
            List<Uri> files = new ArrayList<>();
            if (result == RESULT_OK && data != null) {
                if (data.getClipData() != null) for (int i = 0; i < data.getClipData().getItemCount(); i++) files.add(data.getClipData().getItemAt(i).getUri());
                else if (data.getData() != null) files.add(data.getData());
            }
            picker.onReceiveValue(files.isEmpty() ? null : files.toArray(new Uri[0]));
            picker = null;
        } else if (request == SAVE_FILE) {
            if (result == RESULT_OK && data != null && data.getData() != null) {
                try (InputStream in = new FileInputStream(waiting()); OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    byte[] b = new byte[65536];
                    for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                    say("Saved");
                } catch (IOException | NullPointerException e) {
                    say("The file could not be saved.");
                }
            }
            waiting().delete();
        }
    }
}
