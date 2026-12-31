package com.lingua.app;
import android.content.ContentValues; import android.os.Build; import android.provider.MediaStore;
import com.getcapacitor.*; import com.getcapacitor.annotation.CapacitorPlugin; import java.io.*;
@CapacitorPlugin(name="Saver")
public class SaverPlugin extends Plugin {
  @PluginMethod public void save(PluginCall c){
    try{
      String n=c.getString("name").replaceAll("[\\\\/:*?\"<>|]","_"); OutputStream o;
      if(Build.VERSION.SDK_INT>=29){ ContentValues v=new ContentValues(); v.put("_display_name",n); v.put("mime_type","application/octet-stream");
        o=getContext().getContentResolver().openOutputStream(getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,v));
      } else o=new FileOutputStream(new File(getContext().getExternalFilesDir(null),n));
      o.write(android.util.Base64.decode(c.getString("data"),0)); o.close();
      JSObject r=new JSObject(); r.put("name",n); c.resolve(r);
    }catch(Exception e){ c.reject(e.getMessage()); }
  }
}
