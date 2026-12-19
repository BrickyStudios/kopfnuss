package io.github.brickystudios.kopfnuss;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Hülle: zeigt die Web-App aus den Assets. Fragt beim Start GitHub nach einer neuen Version, lädt sie
 * und spielt sie ein, sobald die App im Hintergrund ist. Android nimmt nur Updates mit demselben Schlüssel an.
 */
public class MainActivity extends Activity {
    private static final String NEUESTE = "https://api.github.com/repos/BrickyStudios/kopfnuss/releases/latest";
    private static final String DOWNLOADS = "https://github.com/BrickyStudios/kopfnuss/releases/download/";
    private WebView web;
    private volatile File bereit; // geladene neue Version, noch nicht eingespielt
    private volatile String bereitName;
    private boolean wartetAufErlaubnis;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.grund));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // Verlauf liegt im localStorage
        web.getSettings().setTextZoom(100); // Gitter sind auf feste Schriftgrößen gerechnet
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl("file:///android_asset/index.html");
        new Thread(this::pruefe).start();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override protected void onResume() {
        super.onResume();
        if (wartetAufErlaubnis && getPackageManager().canRequestPackageInstalls()) { wartetAufErlaubnis = false; installiere(false); }
    }

    // Ab Android 12 leise einspielen, wenn gerade niemand spielt. Beim nächsten Öffnen läuft die neue Version.
    @Override protected void onStop() {
        super.onStop();
        if (bereit != null && Build.VERSION.SDK_INT >= 31 && getPackageManager().canRequestPackageInstalls() && !fragen(this)) installiere(true);
    }

    private void pruefe() {
        try {
            String installiert = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            JSONObject neueste = new JSONObject(new String(lies(NEUESTE), "UTF-8"));
            String name = neueste.getString("tag_name").replaceFirst("^v", "");
            File ordner = new File(getCacheDir(), "update");
            if (!neuer(name, installiert)) { // aktuell: Reste vom letzten Update weg
                File[] alt = ordner.listFiles();
                if (alt != null) for (File f : alt) f.delete();
                getSharedPreferences("update", 0).edit().clear().apply();
                return;
            }
            String url = null;
            JSONArray dateien = neueste.getJSONArray("assets");
            for (int i = 0; i < dateien.length(); i++)
                if ("Kopfnuss.apk".equals(dateien.getJSONObject(i).getString("name"))) url = dateien.getJSONObject(i).getString("browser_download_url");
            if (url == null || !url.startsWith(DOWNLOADS)) return;
            File apk = new File(ordner, name + ".apk");
            if (!apk.exists()) {
                ordner.mkdirs();
                File halb = new File(ordner, "laden.tmp");
                try (OutputStream aus = new FileOutputStream(halb)) { aus.write(lies(url)); }
                if (!halb.renameTo(apk)) return;
            }
            bereitName = name;
            bereit = apk;
            runOnUiThread(this::anbieten);
        } catch (Exception e) {
            // offline oder GitHub nicht erreichbar: beim nächsten Start wieder
        }
    }

    // Fragt nur, wenn das leise Einspielen nicht geht: vor Android 12, ohne Erlaubnis oder wenn der Installer eine Bestätigung will
    private void anbieten() {
        if (isFinishing() || bereit == null) return;
        boolean darf = getPackageManager().canRequestPackageInstalls();
        if (darf && Build.VERSION.SDK_INT >= 31 && !fragen(this)) return;
        new AlertDialog.Builder(this)
            .setTitle("Kopfnuss " + bereitName + " ist da")
            .setMessage(darf ? "Jetzt installieren? Deine Ergebnisse bleiben erhalten."
                : "Damit Kopfnuss sich selbst aktualisieren kann, erlaube einmal „Apps aus dieser Quelle installieren“. Deine Ergebnisse bleiben erhalten.")
            .setPositiveButton(darf ? "Installieren" : "Erlauben", (d, w) -> installiere(false))
            .setNegativeButton("Später", null)
            .show();
    }

    private void installiere(boolean leise) {
        File apk = bereit;
        if (apk == null) return;
        if (!getPackageManager().canRequestPackageInstalls()) {
            wartetAufErlaubnis = true;
            startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            return;
        }
        bereit = null;
        Context app = getApplicationContext();
        new Thread(() -> einspielen(app, apk, leise)).start();
    }

    private static void einspielen(Context c, File apk, boolean leise) {
        try {
            PackageInstaller pi = c.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
            int id = pi.createSession(p);
            try (PackageInstaller.Session s = pi.openSession(id)) {
                try (InputStream ein = new FileInputStream(apk); OutputStream aus = s.openWrite("kopfnuss.apk", 0, apk.length())) {
                    kopiere(ein, aus);
                    s.fsync(aus);
                }
                Intent meldung = new Intent(c, Empfaenger.class).putExtra("leise", leise);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                s.commit(PendingIntent.getBroadcast(c, id, meldung, flags).getIntentSender());
            }
        } catch (Exception e) {
            // Datei bleibt liegen, der nächste Start versucht es wieder
        }
    }

    /** Meldung des Installers. Will er eine Bestätigung, kommt sie im Vordergrund gleich, aus dem Hintergrund beim nächsten Start. */
    public static class Empfaenger extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            if (i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE) != PackageInstaller.STATUS_PENDING_USER_ACTION) return;
            Intent bestaetigen = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (i.getBooleanExtra("leise", false) || bestaetigen == null) c.getSharedPreferences("update", 0).edit().putBoolean("fragen", true).apply();
            else c.startActivity(bestaetigen.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
    }

    private static boolean fragen(Context c) { return c.getSharedPreferences("update", 0).getBoolean("fragen", false); }

    private static byte[] lies(String url) throws Exception {
        HttpURLConnection v = (HttpURLConnection) new URL(url).openConnection();
        v.setConnectTimeout(10000);
        v.setReadTimeout(30000);
        v.setRequestProperty("User-Agent", "Kopfnuss");
        if (v.getResponseCode() != 200) throw new Exception("HTTP " + v.getResponseCode());
        try (InputStream ein = v.getInputStream()) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            kopiere(ein, b);
            return b.toByteArray();
        }
    }

    // InputStream.transferTo gibt es auf Android erst ab API 33
    private static void kopiere(InputStream ein, OutputStream aus) throws java.io.IOException {
        byte[] puffer = new byte[65536];
        for (int n; (n = ein.read(puffer)) > 0; ) aus.write(puffer, 0, n);
    }

    // "0.10.0" ist neuer als "0.9.2"; Anhänge wie "-rc1" zählen nicht
    static boolean neuer(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? teil(x[i]) : 0, q = i < y.length ? teil(y[i]) : 0;
            if (p != q) return p > q;
        }
        return false;
    }

    private static int teil(String s) {
        try { return Integer.parseInt(s.replaceAll("\\D.*", "")); } catch (NumberFormatException e) { return 0; }
    }
}
