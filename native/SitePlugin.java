package com.lingua.app;
import android.os.*; import android.view.ViewGroup; import android.webkit.*;
import com.getcapacitor.*; import com.getcapacitor.annotation.CapacitorPlugin; import org.json.JSONObject;
@CapacitorPlugin(name="Site")
public class SitePlugin extends Plugin {
  private WebView w; private PluginCall job; private boolean claimed;
  private final Handler h=new Handler(Looper.getMainLooper());
  private final Runnable timeout=()->finish(null,"The website took too long. Try again.");

  @PluginMethod public void start(PluginCall c){ h.post(()->{
    finish(null,"Cancelled"); job=c; claimed=false;
    String script=c.getString("script");
    w=new WebView(getContext());
    WebSettings s=w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true);
    s.setUserAgentString("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36");
    w.addJavascriptInterface(this,"Lingua");
    w.setWebViewClient(new WebViewClient(){
      @Override public void onPageFinished(WebView v,String url){ v.evaluateJavascript(script,null); }
      @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
        if(r.isForMainFrame()) finish(null,"Cannot reach translatesubtitles.co"); }
    });
    w.setDownloadListener((url,ua,cd,mime,len)->{ if(w!=null) w.evaluateJavascript("window.__grab&&__grab("+JSONObject.quote(url)+")",null); });
    // Full size but underneath the app, so the page renders without being seen
    ((ViewGroup)getActivity().findViewById(android.R.id.content)).addView(w,0,new ViewGroup.LayoutParams(-1,-1));
    w.loadUrl("https://translatesubtitles.co/");
    h.postDelayed(timeout,240000);
  }); }
  @PluginMethod public void cancel(PluginCall c){ h.post(()->finish(null,"Cancelled")); c.resolve(); }

  @JavascriptInterface public synchronized boolean claim(){ if(claimed)return false; claimed=true; return true; }
  @JavascriptInterface public void stage(int n){ JSObject o=new JSObject(); o.put("n",n); notifyListeners("stage",o); }
  @JavascriptInterface public void done(String data){ h.post(()->finish(data,null)); }
  @JavascriptInterface public void fail(String m){ h.post(()->finish(null,m)); }

  private void finish(String data,String error){
    h.removeCallbacks(timeout);
    if(w!=null){ ((ViewGroup)w.getParent()).removeView(w); w.destroy(); w=null; }
    if(job==null)return;
    if(data!=null&&data.length()>0){ JSObject o=new JSObject(); o.put("data",data); job.resolve(o); }
    else job.reject(error!=null?error:"The website returned an empty file");
    job=null;
  }
}
