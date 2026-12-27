// Recorded Japanese takes, corresponding Korean lines and fallback read times.
// Only the game assets are loaded. No account or live speech service is needed.
(() => {
  'use strict';
  const lines = {
  "start": ["밤기차에 오신 걸 환영해요.", 2160],
  "deal": ["그럼, 카드 나눠 드릴게요.", 1600],
  "hit": ["자, 한 장 더요.", 1520],
  "swap": ["윽, 써요!", 1600],
  "bottle1": ["후우, 몸이 따뜻해져요.", 2400],
  "bottle2": ["어라, 흔들리는 건 저예요?", 3920],
  "win": ["멋져요! 당신이 이겼어요.", 2400],
  "loss": ["후훗, 이번엔 제가 이겼네요.", 2400],
  "push": ["무승부네요.", 1440],
  "blackjack": ["와, 블랙잭이에요!", 2240]
};
  const bubble = document.getElementById('talk');
  const decoded = new Map();
  let context, playing, token=0, hide, enabled=false, duck=()=>{};
  function load(key) {
    if (!decoded.has(key) && context) {
      const ctx=context;
      const pending = fetch('jp-'+key+'.mp3?v=4').then(r=>{
        if(!r.ok)throw Error('Missing voice '+key);
        return r.arrayBuffer();
      }).then(b=>ctx.decodeAudioData(b)).catch(()=>{decoded.delete(key);return null});
      decoded.set(key,pending);
    }
    return decoded.get(key);
  }
  function prime() {
    try {
      if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
      if(context.state==='suspended')context.resume().catch(()=>{});
      for(const key of Object.keys(lines))load(key);
    }catch{}
  }
  function cancelAudio(){
    token++;
    if(playing){
      playing.onended=null;
      try{playing.stop()}catch{}
      playing.disconnect();playing=null;
    }
    duck(false);
  }
  function clear(){
    cancelAudio();
    clearTimeout(hide);bubble.hidden=true;bubble.textContent='';
  }
  function showFor(ms){
    clearTimeout(hide);
    hide=setTimeout(()=>{bubble.hidden=true;bubble.textContent=''},ms);
  }
  function enable(on,onDuck){
    duck=onDuck;
    enabled=on;
    if(!on)cancelAudio();
    else if(!document.hidden)prime();
  }
  async function speak(key){
    if(!lines[key]||document.hidden)return;
    clear();
    const [kr,ms]=lines[key],ticket=token,at=performance.now();
    bubble.textContent=kr;bubble.hidden=false;
    showFor(Math.max(1650,ms+240));
    if(!enabled)return;
    try{
      if(!context||context.state!=='running')prime();
      const buf=await load(key);
      if(!buf||ticket!==token||!enabled||document.hidden||
         context.state!=='running'||performance.now()-at>850)return;
      const source=context.createBufferSource();
      source.buffer=buf;source.connect(context.destination);
      source.onended=()=>{
        source.disconnect();
        if(source===playing){playing=null;duck(false)}
      };
      playing=source;duck(true);
      source.start();
      showFor(Math.max(1650,Math.ceil(buf.duration*1000)+220));
    }catch{if(ticket===token)cancelAudio()}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  window.DealerVoice=Object.freeze({speak,enable,clear});
})();