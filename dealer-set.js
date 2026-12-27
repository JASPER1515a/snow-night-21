// Translate authorized table views into situations. Character artwork, poses
// and expressions are separate, and no hidden card identities are required.
(()=>{
 'use strict';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const count=v=>v?.bottles?.length??(v?.bottleBy!=null?1:0);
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
   if(cue)cue={used:cue.used,stage:cue.stage,at:cue.at,throws:[]};
   finish()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 motion.addEventListener?.('change',interrupt);
 function start(prev,v,fresh,old,notify,done,speak=()=>{}){
   const now=performance.now(),me=v.players[v.seat];
   const stage=count(v),gift=!fresh&&stage>count(prev);
   const base=now+(gift?stage===2?5223:3788:0);
   const settled=v.phase!=='play'&&(fresh||prev.phase==='play');
   const natural=me.total===21&&me.cards.length===2&&me.swapRound!==v.round;
   const reacting=settled||fresh&&natural;
   const changed=fresh?[]:v.players.flatMap((p,i)=>p.swapRound===v.round&&p.swapRound!==prev.players[i].swapRound?[i]:[]);
   const events=[],sounds=[],messages=[],voices=[];
   const target=i=>i===v.seat?'me':'friendHand';
   let next=base,end=base,drink,reveal;
   if(gift){
     const mine=(v.bottles?.[stage-1]??v.bottleBy)===v.seat;
     messages.push([now,mine?'딜러에게 한 병을 선물했습니다.':'친구가 딜러에게 한 병을 선물했습니다.'],
       [now+1050,'한 번에 쭉…'],[now+2870,stage===2?'두 번째 병까지 비웠습니다.':'딜러의 볼이 발그레해졌습니다.']);
     if(stage===2)messages.push([now+3800,'딜러가 고개를 가누기 힘들어합니다.']);
     sounds.push([now+480,'lift'],[now+1060,'sip'],[now+1440,'sip'],[now+1810,'sip'],[now+2580,'returnGlass']);
     voices.push([now+2670,'bottle'+stage])
   }
   function deal(target,index){
     const duration=target==='me'?500:376;
     events.push({target,index,kind:'deal',start:next,duration});
     sounds.push([next,'toss'],[next+duration-23,'land']);
     end=Math.max(end,next+Math.max(443,duration*(target==='me'?1.42:1)));
     next+=465
   }
   if(fresh){
     messages.push([now,'카드를 섞고 있습니다.'],[now+1868,'카드를 나누고 있습니다.']);
     sounds.push([now+823,'riffle'],[now+1687,'square']);
     voices.push([now,v.round===1?'start':'deal']);
     next+=2093;
     for(let k=0;k<2;k++){
       v.players.forEach((p,i)=>deal(target(i),k));deal('dealer',k)
     }
   }else next+=605;
   if(changed.length){
     drink=base;
     messages.push([base,'딜러가 잔을 들었습니다.'],[base+851,changed.includes(v.seat)?'딜러가 마시는 사이 몰래 한 장 교체…':'친구가 카드를 바꾸고 있습니다.'],[base+1710,'카드 한 장을 바꿨습니다.']);
     sounds.push([base+473,'lift'],[base+945,'sip'],[base+1020,'slide'],[base+1690,'land'],[base+1950,'returnGlass']);
     voices.push([base+1810,'swap']);
     for(const i of changed){
       const a=prev.players[i].cards,b=v.players[i].cards;
       const index=i===v.seat?Math.max(0,a.findIndex((c,j)=>c?.r!==b[j]?.r||c?.s!==b[j]?.s)):0;
       events.push({target:target(i),index,kind:'swap',old:i===v.seat?old[index]:null,start:base+851,duration:860})
     }
     end=base+3325;next=end+605
   }
   // A reconnect may include several draws in a single snapshot.
   v.players.forEach((p,i)=>{
     const from=fresh?2:prev.players[i].cards.length;
     if(from<p.cards.length&&!messages.length)messages.push([now,i===v.seat?'카드를 한 장 더 받습니다.':'친구가 카드를 받습니다.']);
     if(i===v.seat&&!fresh&&!gift&&!changed.length&&p.cards.length===from+1&&!events.length)voices.push([now,'hit']);
     for(let k=from;k<p.cards.length;k++)deal(target(i),k)
   });
   if(settled){
     const at=end+75;
     reveal=at;
     messages.push([at,'딜러의 패를 공개합니다.']);sounds.push([at,'slide']);
     events.push({target:'dealer',index:1,kind:'reveal',start:at,duration:382});
     const friend=v.players[1-v.seat];
     friend?.cards.forEach((c,k)=>events.push({target:'friendHand',index:k,kind:'reveal',start:at+35*k,duration:319}));
     end=at+Math.max(463,320+35*(friend?.cards.length||0));next=end+605;
     for(let k=2;k<v.dealer.length;k++)deal('dealer',k);
   }
   if(!events.length&&!gift)return false;
   const result=reacting?natural?'blackjack':me.result:null;
   const resultAt=reacting?end:undefined;
   const sound=me.delta>0||natural?'win':me.delta<0?'loss':'click';
   if(reacting)sounds.push([end,sound]);
   // A natural may already have been announced while waiting on the other seat.
   if(result&&!(natural&&!fresh&&prev.players[v.seat].total===21))voices.push([end,result]);
   const used=v.players.some(p=>p.swapRound===v.round);
   if(document.hidden||motion.matches){
     cue={used,stage,at:now,throws:[]};
     if(!document.hidden){
       Foley.play(reacting?sound:gift?'lift':changed.length?'slide':'land');
       if(voices.length)speak(voices[voices.length-1][1])
     }
     return false
   }
   cue={stage,voices,at:now,shuffle:fresh?now:undefined,drink,used,bottle:gift?now:undefined,throws:events.filter(e=>e.kind==='deal'),reveal,result,resultAt};
   complete=done;
   Flights.run(events);
   const at=(when,fn)=>{if(when<=now)fn();else timers.push(setTimeout(fn,Math.max(0,when-performance.now())))};
   for(const [t,name] of sounds)at(t,()=>Foley.play(name));
   for(const [t,text] of messages)at(t,()=>notify(text));
   for(const [t,key] of voices)at(t,()=>speak(key));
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

