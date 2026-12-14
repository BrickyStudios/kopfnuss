package io.github.brickystudios.kopfnuss;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

/** Hülle: zeigt die Web-App aus den Assets. Keine Internet-Berechtigung. */
public class MainActivity extends Activity {
    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.grund));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // Verlauf liegt im localStorage
        web.getSettings().setTextZoom(100); // Gitter sind auf feste Schriftgrößen gerechnet
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
