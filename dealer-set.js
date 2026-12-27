// Translate authorized table views into situations. Character artwork, poses
// and expressions are separate, and no hidden card identities are required.
(()=>{
 'use strict';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let cue=null,complete=null,timers=[];
 function reset(){
   timers.forEach(clearTimeout);timers=[];Flights.cancel();complete=null;cue=null
 }
 function finish(){
   const next=complete;
   timers.forEach(clearTimeout);timers=[];Flights.cancel();complete=null;
   next?.()
 }
 function interrupt(){
   if(cue)cue={used:cue.used,tipsy:cue.tipsy};
   finish()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 motion.addEventListener?.('change',interrupt);
 function start(prev,v,fresh,old,notify,done){
   const now=performance.now(),me=v.players[v.seat];
   const tipsy=v.bottleBy!=null;
   const gift=tipsy&&!fresh&&prev.bottleBy==null;
   const base=gift?now+3310:now;
   const settled=v.phase!=='play'&&(fresh||prev.phase==='play');
   const natural=me.total===21&&me.cards.length===2&&me.swapRound!==v.round;
   const reacting=settled||fresh&&natural;
   const changed=fresh?[]:v.players.flatMap((p,i)=>p.swapRound===v.round&&p.swapRound!==prev.players[i].swapRound?[i]:[]);
   const events=[],sounds=[],messages=[];
   const target=i=>i===v.seat?'me':'friendHand';
   let next=base,end=base,drink=null;
   if(gift){
     messages.push([now,v.bottleBy===v.seat?'딜러에게 한 병을 선물했습니다.':'친구가 딜러에게 한 병을 선물했습니다.'],
       [now+925,'한 번에 쭉…'],[now+2530,'딜러의 볼이 발그레해졌습니다.']);
     sounds.push([now+382,'lift'],[now+873,'sip'],[now+1302,'sip'],[now+1700,'sip'],[now+2460,'returnGlass'])
   }
   function deal(target,index){
     const duration=target==='me'?410:311;
     events.push({target,index,kind:'deal',start:next,duration});
     sounds.push([next,'toss'],[next+duration-23,'land']);
     end=Math.max(end,next+duration*(target==='me'?1.42:1));
     next+=390
   }
   if(fresh){
     messages.push([now,'카드를 섞고 있습니다.'],[now+1140,'카드를 나누고 있습니다.']);
     sounds.push([now+340,'riffle'],[now+943,'square']);
     next+=1468;
     for(let k=0;k<2;k++){
       v.players.forEach((p,i)=>deal(target(i),k));deal('dealer',k)
     }
   }else next+=358;
   if(changed.length){
     drink=base;
     messages.push([base,'딜러가 잔을 들었습니다.'],[base+822,changed.includes(v.seat)?'딜러가 마시는 사이 몰래 한 장 교체…':'친구가 카드를 바꾸고 있습니다.'],[base+1580,'카드 한 장을 바꿨습니다.']);
     sounds.push([base+338,'lift'],[base+834,'sip'],[base+916,'slide'],[base+1540,'land'],[base+1990,'returnGlass']);
     for(const i of changed){
       const a=prev.players[i].cards,b=v.players[i].cards;
       const index=i===v.seat?Math.max(0,a.findIndex((c,j)=>c?.r!==b[j]?.r||c?.s!==b[j]?.s)):0;
       events.push({target:target(i),index,kind:'swap',old:i===v.seat?old[index]:null,start:base+804,duration:747})
     }
     end=base+(settled?3260:2780);next=end+358
   }
   // A reconnect may include several draws in a single snapshot.
   v.players.forEach((p,i)=>{
     const from=fresh?2:prev.players[i].cards.length;
     if(from<p.cards.length&&!messages.length)messages.push([now,i===v.seat?'카드를 한 장 더 받습니다.':'친구가 카드를 받습니다.']);
     for(let k=from;k<p.cards.length;k++){deal(target(i),k);next=Math.max(next,end+100)}
   });
   if(settled){
     const at=end+75;
     messages.push([at,'딜러의 패를 공개합니다.']);sounds.push([at,'slide']);
     events.push({target:'dealer',index:1,kind:'reveal',start:at,duration:382});
     const friend=v.players[1-v.seat];
     friend?.cards.forEach((c,k)=>events.push({target:'friendHand',index:k,kind:'reveal',start:at+35*k,duration:319}));
     end=at+Math.max(386,320+35*(friend?.cards.length||0));next=end+300;
     for(let k=2;k<v.dealer.length;k++)deal('dealer',k);
   }
   if(!events.length&&!gift)return false;
   const result=reacting?natural?'blackjack':me.result:null;
   const resultAt=reacting?end:undefined;
   const sound=me.delta>0||natural?'win':me.delta<0?'loss':'click';
   if(reacting)sounds.push([end,sound]);
   const used=v.players.some(p=>p.swapRound===v.round);
   if(document.hidden||motion.matches){
     cue={used,tipsy};if(!document.hidden)Foley.play(reacting?sound:gift?'lift':changed.length?'slide':'land');
     return false
   }
   cue={shuffle:fresh?now:undefined,drink:drink??undefined,used,tipsy,bottle:gift?now:undefined,throws:events.filter(e=>e.kind==='deal'),result,resultAt};
   complete=done;
   Flights.run(events);
   const at=(when,fn)=>{if(when<=now)fn();else timers.push(setTimeout(fn,Math.max(0,when-performance.now())))};
   for(const [t,name] of sounds)at(t,()=>Foley.play(name));
   for(const [t,text] of messages)at(t,()=>notify(text));
   // Publish scores only after the visible face has actually landed.
   const arrivals=new Map();
   for(const e of events){
     if(e.target==='friendHand')continue;
     const key=e.target+e.index;
     arrivals.set(key,e.start+e.duration);
     at(e.start+e.duration,()=>{
       const cards=e.target==='me'?me.cards:v.dealer;
       const shown=cards.filter((_,i)=>(arrivals.get(e.target+i)??0)<=e.start+e.duration);
       document.getElementById(e.target==='me'?'myScore':'dealerScore').textContent=BJ.total(shown)||'–'
     })
   }
   at(end+28,finish);
   return true
 }
 window.DealerSet=Object.freeze({start,reset,get playing(){return !!complete},get cue(){return cue}});
})();

