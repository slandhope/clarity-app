import { forwardRef, useImperativeHandle, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

const MODEL_URL = "https://cdn.jsdelivr.net/gh/slandhope/asuka-model@main/asuka/huohuo.model3.json";

const live2dHtml = `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>html,body{margin:0;height:100%;background:transparent;overflow:hidden;}#c{width:100%;height:100%;display:block;}</style>
</head><body>
<canvas id="c"></canvas>
<script>
  function load(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=function(){rej(new Error('script failed: '+src));};document.head.appendChild(s);});}
  window.__mouth = 0;
  (async function(){
    try{
      await load("https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js");
      await load("https://cdn.jsdelivr.net/npm/pixi.js@6.5.10/dist/browser/pixi.min.js");
      await load("https://cdn.jsdelivr.net/npm/pixi-live2d-display@0.4.0/dist/cubism4.min.js");
      var app=new PIXI.Application({view:document.getElementById("c"),autoStart:true,resizeTo:window,backgroundAlpha:0,antialias:true});
      var model=await PIXI.live2d.Live2DModel.from(${JSON.stringify(MODEL_URL)});
      app.stage.addChild(model);
      var baseH=model.height;
      var fit=function(){ var s=window.innerHeight/baseH; model.scale.set(s); model.x=(window.innerWidth-model.width)/2; model.y=0; };
      fit(); window.addEventListener("resize",fit);
      PIXI.Ticker.shared.add(function(){ try{ model.internalModel.coreModel.setParameterValueById('ParamMouthOpenY', window.__mouth||0);}catch(e){} }, null, PIXI.UPDATE_PRIORITY.LOW);
    }catch(e){}
  })();
</script></body></html>`;

const AsukaLive2D = forwardRef(function AsukaLive2D({ style }, ref) {
  const webRef = useRef(null);
  useImperativeHandle(ref, () => ({
    speak() {},
  }));
  return (
    <View style={[styles.wrap, style]} pointerEvents="none">
      <WebView
        ref={webRef}
        originWhitelist={["*"]}
        source={{ html: live2dHtml }}
        style={styles.web}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        androidLayerType="hardware"
        backgroundColor="transparent"
      />
    </View>
  );
});

export default AsukaLive2D;

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, backgroundColor: "transparent" },
  web: { flex: 1, backgroundColor: "transparent" },
});
