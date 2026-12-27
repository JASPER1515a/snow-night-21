(()=>{
'use strict';
const $=id=>document.getElementById(id),visible=(id,show)=>$(id).hidden=!show;
const paths={
 home:'M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h-2v6H9v-5H7v5H3V9H1z',
 sound:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1zm9-1h2v6h-2zm2-3h2v2h-2zm2 2h2v8h-2zm-2 8h2v2h-2z',
 muted:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1zm9-1h2v2h-2zm4 0h2v2h-2zm-2 2h2v2h-2zm-2 2h2v2h-2zm4 0h2v2h-2z',
 full:'M1 1h6v2H3v4H1zm8 0h6v6h-2V3H9zM1 9h2v4h4v2H1zm12 0h2v6H9v-2h4z',
 help:'M5 1h6v2H5zM3 3h2v3H3zm8 0h2v4h-2zM9 7h2v2H9zM7 9h2v2H7zm0 4h2v2H7z',
 hit:'M7 2h2v5h5v2H9v5H7V9H2V7h5z',
 stand:'M3 3h10v10H3z',double:'M1 5h2v2H1zm4 0h2v2H5zM3 7h2v2H3zM1 9h2v2H1zm4 0h2v2H5zM9 3h6v6h-4v2h4v2H9V7h4V5H9z',
 glass:'M2 3h12v2H2zm1 2h2v6h6V5h2v7h-2v2H5v-2H3zm2 2h6v3H5z',
 chip:'M5 1h6v2H5zM3 3h2v2H3zM1 5h2v6H1zm2 6h2v2H3zm2 2h6v2H5zm6-2h2v2h-2zm2-6h2v6h-2zm-2-2h2v2h-2zM5 5h6v6H5z',
 solo:'M6 1h4v1h1v5h-1v1H6V7H5V2h1zm-2 9h8v1h2v4H2v-4h2z',
 pair:'M2 3h4v5H2zm8 0h4v5h-4zM1 10h6v4H0v-3h1zm8 0h6v1h1v3H9z',
 copy:'M5 1h10v10h-2V3H5zM1 5h10v10H1zm2 2v6h6V7z'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 16 16"><path fill-rule="evenodd" d="'+paths[k]+'"/></svg>';
document.querySelectorAll('i[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
const pref=(k,d)=>{try{return JSON.parse(localStorage.getItem('sn-'+k))??d}catch{return d}};
function save(k,v){try{localStorage.setItem('sn-'+k,JSON.stringify(v))}catch{}}
let activated=false,volume=pref('music',38),fx=pref('fx',true),voice=pref('voice',true),speaking=false,audio=$('jazz');
$('voice').checked=voice;$('fx').checked=fx;$('music').value=volume;
function duck(on){
 speaking=on;audio.volume=volume/100*(speaking ? .43 : 1)
}
function mix(){
 $('vol').textContent=volume+'%';duck(speaking);
 $('sound').firstElementChild.innerHTML=icon(volume||fx||voice?'sound':'muted');
 if(!activated)return;
 Foley.enable(fx);DealerVoice.enable(voice,duck);
 if(volume&&!document.hidden){if(audio.paused)audio.play().catch(()=>{})}else audio.pause()
}
mix();document.addEventListener('click',()=>{activated=true;mix()},{capture:true,once:true});
document.addEventListener('visibilitychange',mix);
$('music').oninput=e=>{volume=+e.target.value;save('music',volume);mix()};
$('voice').onchange=e=>{voice=e.target.checked;save('voice',voice);mix()};
$('fx').onchange=e=>{fx=e.target.checked;save('fx',fx);mix();Foley.play('click')};
function modal(which){['helpPanel','exitPanel','audioPanel','giftPanel'].forEach(id=>visible(id,id===which));$('dialog').showModal();Foley.play('click')}
$('sound').onclick=()=>modal('audioPanel');$('rules').onclick=$('how').onclick=()=>modal('helpPanel');
$('dialog').onclick=e=>{if(e.target===$('dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('이 브라우저에서는 전체 화면을 지원하지 않습니다.')}};
let noteTimer;function note(s){clearTimeout(noteTimer);$('note').textContent=s;visible('note',true);noteTimer=setTimeout(()=>visible('note',false),2450)}
let pending=null;
function dismiss(){pending=null;DealerSet.reset();DealerVoice.clear();window.dispatchEvent(new Event('tablechange'));if(!$('giftPanel').hidden&&$('dialog').open)$('dialog').close()}
let game=null,room=null,view=null,role='',key='',busy=false,status='',swapping=false,startedAt=0,slowTimer,moveAt=0;
const linkFor=code=>location.href.split('#')[0]+'#join='+code;
const show=(screen)=>{
 $('app').dataset.screen=screen;visible('start',screen==='home');visible('home',screen==='game');visible('lobby',screen==='lobby');visible('table',screen==='game')
};
function route(hash=''){
 try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
}
function reset(){
 dismiss();
 clearTimeout(slowTimer);const previous=room;room=null;previous?.leave();
 game=view=null;role=key=status='';busy=swapping=false;visible('note',false);
 try{sessionStorage.removeItem('snow-active')}catch{}
 route();show('home')
}
$('back').onclick=reset;
$('home').onclick=()=>{$('exitText').textContent=room?'나가면 두 사람의 게임이 모두 끝납니다.':'진행 중인 판의 칩과 기록이 초기화됩니다.';modal('exitPanel')};
$('stay').onclick=()=>$('dialog').close();$('quit').onclick=()=>{$('dialog').close();reset()};
$('solo').onclick=()=>{game=BJ.start(1);render(BJ.view(game,0))};
$('invite').onclick=()=>connect('host',RailRoom.secret());
$('copy').onclick=async()=>{let done=false;try{await navigator.clipboard.writeText($('link').value);done=true}catch{}
 if(!done){$('link').select();try{done=document.execCommand('copy')}catch{}}
 note(done?'초대 링크를 복사했습니다.':'선택된 링크를 길게 눌러 복사하세요.');Foley.play('click')};
$('link').onclick=()=>$('link').select();
function lobby(s){
 dismiss();
 show('lobby');let host=role==='host',long=Date.now()-startedAt>18000;
 const ended=s==='closed'||s==='full',initial=s==='join';
 visible('linkRow',host&&!ended);visible('join',initial);
 $('link').value=host?linkFor(key):'';
 $('back').textContent=ended||initial?'첫 화면으로':'나가기';
 $('roomTitle').textContent=({join:'초대장이 도착했습니다',connecting:'서버에 연결 중',waiting:host?'친구를 기다리는 중':'방장을 기다리는 중',closed:'테이블이 닫혔습니다',full:'이미 두 명이 앉아 있습니다',offline:'다시 연결하는 중'})[s]||'게임 준비 중';
 $('roomText').textContent=initial?'같은 딜러를 상대로 친구와 5라운드를 겨뤄 보세요.':ended?'다시 함께하려면 새 초대 링크가 필요합니다.':long&&s==='connecting'?'연결이 지연되고 있습니다. 네트워크를 확인해 주세요.':host?'친구 한 명에게 아래 링크를 보내고 이 창을 열어 두세요.':long?'방장이 이 방을 열어 두었는지 확인해 주세요.':'방장과 연결되면 바로 카드가 배분됩니다.'
}
function connect(r,k){
 role=r;key=k;startedAt=Date.now();status='connecting';busy=false;swapping=false;
 try{sessionStorage.setItem('snow-active',JSON.stringify([r,k]))}catch{}
 route('#join='+k);lobby(status);
 const instance=new RailRoom({role,secret:key,onError:note,onChange:x=>{
   if(room!==instance)return;
   status=x.status;busy=x.busy;
   if(!x.view){lobby(status);if(['closed','full'].includes(status)){try{sessionStorage.removeItem('snow-active')}catch{};route()}return}
   if(!view)Foley.play('join');
   render(x.view)
 }});room=instance;
 slowTimer=setTimeout(()=>{if(room===instance&&!view)lobby(status)},18500);
}
$('join').onclick=()=>connect('guest',key);
function move(action,index){
 if(!view||busy||DealerSet.playing||(room&&status!=='playing')||performance.now()-moveAt<190)return;
 moveAt=performance.now();swapping=false;
 if(action==='stand')Foley.play('stand');
 if(room){room.act(action,index);return}
 try{BJ.act(game,0,action,index);render(BJ.view(game,0))}catch(e){note(e.message)}
}
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>move(b.dataset.move));
const bottleCount=v=>v?.bottles?.length??(v?.bottleBy==null?0:1);
let giftStage=0;
$('bottle').onclick=()=>{
 const me=view?.players[view.seat];
 if(DealerSet.playing||!me?.canBuyBottle)return;
 giftStage=bottleCount(view);
 $('giftTitle').textContent=giftStage?'두 번째 병을 선물할까요?':'딜러에게 한 병 선물';
 $('giftEffect').textContent=giftStage?'한 병을 더 비우면 취기가 올라, 딜러가 잠깐 휘청이며 균형을 잡습니다.':'딜러가 한 병을 단숨에 비웁니다. 볼이 발그레해지고 몸짓이 한결 느긋해집니다.';
 $('balance').textContent=fmt(me.chips)+' → '+fmt(me.chips-500);
 modal('giftPanel')
};
$('keep').onclick=()=>$('dialog').close();
$('buy').onclick=()=>{
 if(DealerSet.playing||busy||!view?.players[view.seat].canBuyBottle)return;
 $('dialog').close();
 if(giftStage!==bottleCount(view))return;
 move('bottle',giftStage)
};
$('drink').onclick=()=>{if(DealerSet.playing)return;swapping=true;Foley.play('click');render(view)};
$('cancel').onclick=()=>{swapping=false;render(view)};
const fmt=n=>n.toLocaleString('ko-KR');
const signed=n=>(n>0?'+':'')+fmt(n);
const word={win:'승리',push:'무승부',loss:'패배',blackjack:'블랙잭'};
function render(v){
 if(DealerSet.playing){pending=v;return}
 const old=[...$('me').children];
 const prev=view;view=v;show('game');
 const isNew=!prev||v.round!==prev.round||(prev.phase==='final'&&v.phase!=='final');
 const p=v.players[v.seat],other=v.players[1-v.seat],done=v.phase!=='play',final=v.phase==='final',lost=room&&status!=='playing';
 if(isNew||p.done||!p.canSwap)swapping=false;
 const stage=bottleCount(v);
 if((stage!==giftStage||done||!p.canBuyBottle)&&$('dialog').open&&!$('giftPanel').hidden)$('dialog').close();
 $('giftLabel').innerHTML=['한 병 선물<small>500칩</small>','살짝 취함<small>한 병 더 · 500칩</small>','취기 가득<small>2병 완료</small>'][stage];
 $('bottle').classList.toggle('given',stage===2);
 $('bottle').classList.toggle('warm',stage===1);
 $('bottle').disabled=busy||!!lost||swapping||!p.canBuyBottle;
 $('bottle').title=stage===2?'두 병을 모두 선물했습니다. 이번 판이 끝날 때까지 취기가 유지됩니다.':p.chips<500?'한 병에 500칩이 필요합니다.':stage?'두 번째 병 선물하기':'딜러에게 한 병 선물하기';
 $('round').textContent='ROUND '+v.round+' / 5';
 $('steps').innerHTML='<em class="lit"></em>'.repeat(v.round)+'<em></em>'.repeat(5-v.round);
 $('chips').textContent=fmt(p.chips);$('bet').textContent=done?'이번 판 '+signed(p.chips-1000):(p.bet?'베팅 '+fmt(p.bet):'베팅 없이 참여');
 $('dealerScore').textContent=v.dealerTotal;$('myScore').textContent=p.total;
 paintCards($('dealer'),v.dealer,null,isNew);paintCards($('me'),p.cards,swapping&&!busy&&!lost?i=>move('swap',i):null,isNew);
 visible('opponent',!!other);
 if(other){
  $('friendChips').textContent=fmt(other.chips)+'칩';
  paintCards($('friendHand'),other.cards,null,isNew);
  $('friendState').textContent=done?(other.ready?'준비 완료':other.total+'점 · '+word[other.result]):(other.done?'선택 완료':'고르는 중')+(other.swapRound?' · 술 사용':'')
 }
 const signal=text=>{$('words').className='';$('words').textContent=text};
 signal('잠시만 기다려 주세요.');
 const moving=DealerSet.start(prev,v,isNew,old,signal,()=>{
   const latest=pending||view;pending=null;
   if(latest)render(latest)
 },DealerVoice.speak);
 window.dispatchEvent(new Event('tablechange'));
 if(moving){
   const before=isNew?null:prev.players[v.seat];
   $('chips').textContent=fmt(done?p.chips-p.bet-p.delta:p.chips);
   $('bet').textContent=(p.bet?'베팅 '+fmt(p.bet):'베팅 없이 참여');
   $('dealerScore').textContent=isNew?'–':prev.dealerTotal;
   $('myScore').textContent=before?.total??'–';
   if(other){
     $('friendChips').textContent=fmt(done?other.chips-other.bet-other.delta:other.chips)+'칩';
     $('friendState').textContent='진행 중'
   }
   for(const id of ['play','cancel','next','wait'])visible(id,false);
   for(const id of ['hit','stand','double','next','drink','bottle','buy'])$(id).disabled=true;
   return
 }
 $('buy').disabled=$('bottle').disabled;
 let words=swapping?'바꿀 카드를 한 장 고르세요.':p.done?(p.total>21?'버스트':p.total===21?'21점':'스탠드'):'카드를 더 받으시겠어요?';
 if(done)words=(p.total>21?'버스트':v.dealerTotal>21&&p.result==='win'?'딜러 버스트':word[p.result])+'  ·  '+signed(p.delta)+'칩';
 if(final)words=(other?(p.chips>other.chips?'최종 승리':p.chips===other.chips?'최종 무승부':'최종 패배'):'5라운드 종료')+'  ·  '+(other?fmt(p.chips)+' 대 '+fmt(other.chips):'누적 '+signed(p.chips-1000)+'칩');
 if(lost)words='연결 복구 중입니다. 이 창을 열어 두세요.';
 $('words').textContent=words;$('words').className=done||swapping?(done&&(final?other?p.chips<other.chips:p.chips<1000:p.delta<0)?'loss':'bright'):'';
 visible('play',!p.done&&!swapping);visible('cancel',swapping);
 visible('next',done&&!p.ready);$('next').textContent=final?(other?'재대결 신청':'한 판 더'):'다음 라운드';
 visible('wait',p.done&&(!done||p.ready));$('wait').textContent=lost?'친구 재접속 대기 중':p.ready?'친구가 준비하면 시작합니다.':'친구의 선택을 기다리는 중';
 for(const id of ['hit','stand','next','cancel'])$(id).disabled=busy||!!lost;
 $('double').disabled=busy||!!lost||!p.canDouble;$('drink').disabled=busy||!!lost||!p.canSwap;
 $('drinkName').textContent=p.swapRound?'사용 완료':'술 한 잔';
}
function boot(){
 const match=location.hash.match(/^#join=([0-9a-f]{64})$/);
 if(!match){show('home');if(location.hash)note('초대 링크를 다시 확인해 주세요.');return}
 key=match[1];let last;try{last=JSON.parse(sessionStorage.getItem('snow-active'))}catch{}
 if(last?.[1]===key&&['host','guest'].includes(last[0])){connect(last[0],key);return}
 role='guest';lobby('join')
}
addEventListener('pagehide',()=>room?.close());
addEventListener('pageshow',e=>{if(e.persisted&&room){dismiss();room=view=null;boot()}});
addEventListener('hashchange',()=>{dismiss();if(room)room.leave();room=game=view=null;boot()});
boot();
})();
