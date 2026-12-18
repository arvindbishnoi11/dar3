package com.bishnoi.dar3;

import android.app.Activity;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import java.io.*;
import java.util.*;

public final class Game extends Activity {
    private WebView view;
    private SQLiteDatabase db;
    private static final String HOME="https://game.invalid/";
    private static final Set<String> keys=new HashSet<>(Arrays.asList("save","best","options"));

    // Only the bundled game can reach the three local save slots.
    public final class Store {
        @JavascriptInterface public synchronized String read(String key) {
            if(!keys.contains(key)) return "";
            try(Cursor c=db.rawQuery("SELECT value FROM slots WHERE name=?", new String[]{key})) {
                return c.moveToFirst()?c.getString(0):"";
            }
        }
        @JavascriptInterface public synchronized void write(String key,String value) {
            if(keys.contains(key) && value!=null && value.length()<16384)
                db.execSQL("INSERT OR REPLACE INTO slots(name,value) VALUES (?,?)",new Object[]{key,value});
        }
    }
    private void immersive(){
        getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(focused) immersive();
    }
    @Override public void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        immersive();
        db=openOrCreateDatabase("progress.db",MODE_PRIVATE,null);
        db.execSQL("CREATE TABLE IF NOT EXISTS slots(name TEXT PRIMARY KEY,value TEXT NOT NULL)");
        view=new WebView(this);
        view.setBackgroundColor(0xff0c0d0e);
        WebSettings s=view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        view.addJavascriptInterface(new Store(),"DarStore");
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                String file=r.getUrl().getPath();
                if(r.getUrl().toString().startsWith(HOME) && file!=null && !file.contains("..") && !file.contains("\\")){
                    String mime=file.endsWith(".html")?"text/html":file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":file.endsWith(".jpg")?"image/jpeg":file.endsWith(".png")?"image/png":file.endsWith(".ogg")?"audio/ogg":"application/octet-stream";
                    try {return new WebResourceResponse(mime,null,getAssets().open("web"+file));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        setContentView(view);
        view.loadUrl(HOME+"index.html");
    }
    @Override public void onBackPressed(){
        view.evaluateJavascript("window.darBack ? window.darBack() : false",result->{
            if(!"true".equals(result)) finish();
        });
    }
    @Override protected void onPause(){
        view.evaluateJavascript("window.darPause && window.darPause()",null);
        view.onPause(); super.onPause();
    }
    @Override protected void onResume(){super.onResume();view.onResume();immersive();}
    @Override protected void onDestroy(){
        view.removeJavascriptInterface("DarStore");view.destroy();db.close();super.onDestroy();
    }
}
