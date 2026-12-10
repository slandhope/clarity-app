import { useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { WebView } from 'react-native-webview'

const HTML = `
<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
  *{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
  :root{--bg:#0a0a0c;--bg3:#1e1e24;--border:rgba(255,255,255,.08);--text:#f5f5f7;--text2:#a0a0a8;--text3:#6a6a72;--accent:#0a84ff;--pink:#5e9eff;--gold:#ffd60a;}
  html,body{height:100%;font-family:-apple-system,system-ui,sans-serif;background:linear-gradient(160deg,#141417,#0a0a0c);color:var(--text);overflow:hidden;}
  #stage{position:absolute;inset:0;}
  #progress{position:absolute;top:0;left:0;height:3px;width:0;background:var(--accent);transition:width .35s;z-index:5;}
  #board{position:absolute;top:5%;left:4%;right:4%;height:60%;background:#14342b;border:8px solid #6b4b2f;border-radius:8px;box-shadow:inset 0 0 40px rgba(0,0,0,.5);padding:18px 22px;overflow-y:auto;}
  #board-title{color:#9fe;font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.7;margin-bottom:10px;font-family:'Courier New',monospace;}
  #board-content{color:#eafff5;font-size:17px;line-height:1.7;font-family:'Courier New',monospace;white-space:pre-wrap;}
  #dialogue{position:absolute;left:0;right:0;bottom:0;min-height:26%;background:rgba(10,13,20,.94);border-top:1px solid var(--border);padding:16px 20px;}
  #speaker{display:inline-block;background:var(--accent);color:#001;font-weight:700;font-size:12px;padding:3px 14px;border-radius:12px;margin-bottom:8px;}
  #line{font-size:16px;line-height:1.5;color:var(--text);min-height:40px;}
  #row{display:flex;gap:8px;margin-top:12px;align-items:center;}
  #ask{flex:1;background:var(--bg3);border:1px solid var(--border);border-radius:12px;padding:11px 14px;color:var(--text);font-size:14px;outline:none;}
  .btn{padding:11px 16px;border:none;border-radius:12px;font-weight:700;font-size:13px;cursor:pointer;}
  #send{background:var(--pink);color:#001;}
  #next{background:var(--accent);color:#001;display:none;}
  #spin{position:absolute;top:8px;right:12px;width:16px;height:16px;border:2px solid var(--border);border-top-color:var(--accent);border-radius:50%;animation:sp 1s linear infinite;display:none;z-index:6;}
  @keyframes sp{to{transform:rotate(360deg);}}
</style></head>
<body>
<div id="stage">
  <div id="progress"></div><div id="spin"></div>
  <div id="board"><div id="board-title">STUDY</div><div id="board-content">Type a topic below and I'll teach it on the board, step by step. You can also: tutor mode on  ·  grade this: …  ·  give me 5 practice questions on …</div></div>
  <div id="dialogue">
    <div id="speaker">Clarity</div>
    <div id="line">Ready when you are~ what are we learning today?</div>
    <div id="row">
      <input id="ask" placeholder="teach me…  /  grade this:  /  give me N practice questions on…">
      <button class="btn" id="send">Teach me</button>
      <button class="btn" id="next">Next &#9654;</button>
    </div>
  </div>
</div>
<script>
  var RN=function(o){try{window.ReactNativeWebView.postMessage(JSON.stringify(o));}catch(e){}};
  var $=function(id){return document.getElementById(id);};
  window.__board=function(t,c){$('board-title').textContent=t||'NOTES';$('board-content').textContent=c||'';$('board').scrollTop=0;};
  window.__line=function(t){$('line').textContent=t||'';};
  window.__progress=function(p){$('progress').style.width=Math.max(0,Math.min(100,p))+'%';};
  window.__busy=function(b){$('spin').style.display=b?'block':'none';$('send').disabled=!!b;};
  window.__showNext=function(b){$('next').style.display=b?'block':'none';};
  function ask(){var v=$('ask').value.trim();if(!v)return;$('ask').value='';RN({type:'ask',text:v});}
  $('send').onclick=ask;
  $('ask').addEventListener('keydown',function(e){if(e.key==='Enter')ask();});
  $('next').onclick=function(){RN({type:'next'});};
</script>
</body></html>
`

export default function StudyScreen() {
  const web = useRef(null)
  const inject = (js) => web.current?.injectJavaScript(js + '; true;')

  function onMessage(event) {
    let data
    try { data = JSON.parse(event.nativeEvent.data) } catch { return }
    if (data.type !== 'ask' || !data.text) return
    const topic = data.text
    inject('window.__line(' + JSON.stringify("Okay~ let's take " + topic + " one step at a time.") + ')')
    inject('window.__board(' + JSON.stringify('LESSON') + ',' + JSON.stringify(topic) + ')')
  }

  return (
    <View style={styles.fill}>
      <WebView
        ref={web}
        originWhitelist={['*']}
        source={{ html: HTML }}
        style={styles.fill}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        onMessage={onMessage}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0a0a0c' },
})
