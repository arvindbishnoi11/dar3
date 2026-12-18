package com.bishnoi.dar3;

import android.app.Activity;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;

public final class Game extends Activity {
    private WebView view;
    private static final String HOME="https://game.invalid/";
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
        view=new WebView(this);
        view.setBackgroundColor(0xff0c0d0e);
        WebSettings s=view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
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
        view.destroy();super.onDestroy();
    }
}