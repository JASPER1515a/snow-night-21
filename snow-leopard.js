// Performance for this dealer only. The table supplies events in its own clock.
(()=>{
 'use strict';
 const {mix,pulse,ramp,ease,keys,pen}=PX,{sin,cos,round}=Math;
 const ink='#221926',low='#392e41',glove='#523f53',silk='#f6ded3',shade='#b799aa',gold='#eda854';
 // Upper arms sit behind the counter. Rotate each cuff with its forearm.
 function sleeve(c,x,y,elbowX,elbowY){
   const d=Math.hypot(elbowX-x,elbowY-y);
   const {poly,line,dot}=pen(c,x,y,Math.atan2(elbowY-y,elbowX-x));
   poly(ink,[0,-6,10,-8,d-5,-10,d+4,-9,d+10,0,d+7,8,d-3,11,16,9,7,7,0,6]);
   poly(shade,[2,-5,12,-7,d-4,-8,d+4,-7,d+8,1,d+5,7,d-5,9,6,6]);
   poly(silk,[2,-4,12,-6,d-6,-7,d+4,-5,d+4,3,d-5,2,d-12,6,12,4]);
   poly('#dfc5c7',[12,-4,19,1,25,-4,21,3,11,5]);
   line('#fff3e6',[13,-5,d-4,-6]);
   poly(ink,[-1,-6,8,-8,11,-5,11,7,1,8,-1,6]);
   poly('#d6b6bf',[1,-5,8,-6,10,-4,10,6,1,6]);
   poly(silk,[1,-5,7,-6,9,-4,9,2,2,5]);
   dot('#9c5c49',5,2,3,3);dot(gold,5,2,3,2);dot('#ffe4a1',5,2)
 }
 function mitt(c,x,y,a,grip=0,mirror=false){
   c.save();c.translate(round(x),round(y));if(mirror)c.scale(-1,1);
   const {poly,line}=pen(c,0,0,a);
   poly(ink,[2,5,-6,6,-12,4,-15,0,-13,-6,-10,-8,-5,-8,2,-6,4,-2]);
   poly(glove,[1,4,-6,5,-12,3,-13,-1,-12,-5,-9,-7,-5,-7,1,-5,3,-2]);
   for(let i=3;i>=0;i--){
     const u=-17+(i===3?4:i===2?2:0)+grip*3,v=i*3-6;
     line(ink,[-9,v,u,v+1,u-1,v+2+grip],4);
     line(i<2?'#695367':glove,[-9,v+1,u,v+2,u-1,v+2+grip],2)
   }
   line(ink,[-3,-5,-9,-9,-14,-8],4);line('#6e576a',[-4,-5,-9,-8,-13,-7],2);
   line(low,[-1,4,-5,4,-8,3]);line('#897084',[-8,-7,-12,-6]);c.restore()
 }
 // Foreshortened red and gold card backs, with a separate edge on each layer.
 function packet(c,x,y,a,w,h,thick){
   const {poly,line}=pen(c,x,y,a),l=-w/2,r=w/2,u=-h/2,v=h/2;
   poly(ink,[l-1,u-1,r+1,u-1,r+1,v+thick+1,l-1,v+thick+1]);
   for(let n=0;n<thick;n++)line(n%2?'#bb8276':'#ffddba',[l,v+n,r,v+n]);
   poly('#fff0d5',[l,u,r,u,r,v,l,v]);
   poly('#852d33',[l+1,u+1,r-1,u+1,r-1,v-1,l+1,v-1]);
   line('#d98c4e',[l+2,u+2,r-2,u+2,r-2,v-2,l+2,v-2,l+2,u+2]);
   poly('#ffbe63',[-3,0,0,-3,3,0,0,3]);line('#fff0c8',[-1,0,1,0])
 }
 function shuffle(c,t){
   const [cx,y,spread,bend]=keys(t,[[0,26,86,0,-.52],[165,54,104,2,0],[330,55,100,14,.34],
    [425,55,100,12,.29],[690,55,104,8,.045],[760,55,106,1,0],[865,56,100,10,-.08],[946,55,105,0,0],[1110,23,85,0,-.42]]);
   let l=cx-spread,r=cx+spread;
   let cut=pulse(t,760,852,870,944);
   const lx=l-18,rx=r+18,ry=y-11*cut;
   sleeve(c,lx,y+3,18,135);sleeve(c,rx,ry+3,97,134);
   const cascading=t>332&&t<714;
   if(cascading){
     const q=ramp(t,332,714);
     // The corners spring down one after the other and interleave.
     for(let i=0;i<14;i++){
       const side=i%2?1:-1,u=ease(q*17-i,0,3);
       const b=-side*bend*(1-u);
       const sy=105-i*.48-6*(1-u);
       if(i===13||i===12||u>0)packet(c,cx+side*(spread-u*2),sy,b,23,10,1)
     }
   }else{
     packet(c,l,y+3,bend,23,12,4);packet(c,r,ry-1,t<165||t>945?bend:-bend,23,12,4)
   }
   mitt(c,lx,y+3,.1+bend*.65,1,true);mitt(c,rx,ry+3,.1+bend*.65,1)
 }
 function deal(c,t,early){
   // Join consecutive throws at a common follow-through position.
   const [x,y,a]=keys(t,[[early?-358:-325,early?79:71,early?158:117,early?-.4:-.43],
    [-183,44,88,.26],[-125,46,88,.18],[-65,54,97,-.1],[0,68,110,-.41],
    [65,71,117,-.43],[298,80,158,-.62]]);
   const fold=pulse(t,-302,-188,-111,28);
   sleeve(c,x,y,95-15*fold,134-15*fold);
   if(t>=-159&&t<0)packet(c,x-14,y+2,mix(-.21,.31,ease(t,-150,0)),15,20,0);
   mitt(c,x,y,a,pulse(t,-232,-170,-48,20))
 }
 function glass(c,x,y,a,full){
   const {poly,line}=pen(c,x,y,a);
   poly(ink,[-1,-1,15,-1,14,16,1,16]);poly('#fdd7bc',[0,0,14,0,13,15,2,15]);
   poly('#794750',[1,1,13,1,12,13,3,13]);
   const level=12-6*full;
   const slosh=Math.min(5*full,-a*4);
   if(full>.04){
     poly('#c36230',[2,level-slosh,12,Math.min(12,level+slosh),12,12,3,12]);
     line('#ffb949',[2,level-slosh,12,Math.min(12,level+slosh)]);
     poly('#f9973c',[4,level+2,9,level,11,11,6,12])
   }
   line('#fff6dc',[0,0,13,0]);line('#ffe7ca',[2,2,3,9]);line('#edac7c',[4,13,11,13])
 }
 function toast(c,t){
   const [x,y,a]=keys(t,[[0,109,120,0],[338,109,120,0],[555,92,89,-.18],[808,60,66,-.44],
      [1080,60,65,-.92],[1320,60,65,-1.13],[1490,63,67,-.56],[1740,91,94,-.17],[1990,109,120,0]]);
   const grip=pulse(t,0,335,2010,2290);
   const hx=mix(85,x+17*cos(a)-13*sin(a),grip),hy=mix(159,y+17*sin(a)+13*cos(a),grip);
   if(grip)sleeve(c,hx,hy,96+grip*6,Math.min(132,hy+46));
   glass(c,x,y,a,1-ease(t,970,1410));
   if(grip)mitt(c,hx+4,hy+2,a-.07,grip)
 }
 // Burgundy gift bottle. The neck is the pivot, so the rim never slides
 // off the lips as the forearm rises. Each swallow lowers the fill.
 function chug(c,t){
   const [x,y,a]=keys(t,[[0,111,149,0],[285,110,94,.06],[383,110,94,.06],
    [612,86,69,-.63],[832,60,65,-1.39],[1080,60,64,-1.73],[1290,60,64,-1.92],
    [1430,60,64,-1.84],[1660,60,64,-2.15],[1820,60,64,-2.03],[1990,60,64,-2.28],
    [2145,61,66,-1.3],[2450,110,94,0],[2740,110,94,0],[3050,110,148,0]]);
   const grip=pulse(t,120,366,2490,2795);
   const hx=mix(83,x+9*cos(a)-29*sin(a),grip),hy=mix(162,y+9*sin(a)+29*cos(a)+17*ease(-a,.2,1.4),grip);
   if(grip)sleeve(c,hx,hy,99+grip*4,Math.min(131,hy+46));
   const {poly,line,dot}=pen(c,x,y,a);
   poly(ink,[-5,-1,5,-1,5,4,4,5,4,11,10,15,10,39,8,41,-8,41,-10,39,-10,15,-4,11,-4,5,-5,4]);
   poly('#ecbf88',[-4,0,4,0,3,11,9,16,9,38,7,40,-7,40,-9,38,-9,16,-3,11]);
   poly('#6c3545',[-2,2,2,2,2,12,8,16,8,38,-8,38,-8,16,-2,12]);
   let full=1-.33*ease(t,865,1130)-.32*ease(t,1279,1540)-.35*ease(t,1680,1970);
   if(full>.02){
     const h=21*full,u=16+(21-h)*(1-ease(-a,.85,1.49));
     poly('#b9493b',[-7,u,7,u,7,u+h,-7,u+h]);
     line('#fd9350',[-6,u+1,5,u+1]);
     if(a<-1.1)poly('#db7243',[-1,0,1,0,1,13,6,17,-5,17,-1,12])
   }
   line('#f3b557',[-3,6,3,6],2);line('#fcf0c8',[-4,1,3,1]);line('#ffe6bc',[-6,16,-4,14]);
   poly('#efbb67',[-8,20,8,20,8,33,-8,33]);poly('#6e2139',[-8,21,8,21,8,32,-8,32]);
   poly('#ffda89',[0,22,4,26,0,31,-4,26]);dot('#ffe1b4',-6,34,2,2);
   if(grip)mitt(c,hx+4,hy,-a*.56+.08,grip);
   if(t>325&&t<688){
     let u=ramp(t,325,688);
     const cork=pen(c,110-18*u,92-24*Math.sin(u*Math.PI)+30*u,u*5);
     cork.poly(ink,[-4,-4,4,-4,4,4,-4,4]);cork.poly(gold,[-3,-3,3,-3,3,3,-3,3])
   }
 }
 function mellow(p,t,action,result,out){
   const sway=sin(t/666),lag=sin((t-344)/666);
   p.blush=Math.max(.81+.09*sin(t/840),p.blush);
   p.tilt+=.078*sway;p.x+=2*sway;p.y+=1.35*lag;
   p.ear-=.127+.057*cos(t/492);
   if(action){
     p.shut=Math.max(.27,p.shut);p.fan-=.06*lag;p.tilt+=.039;return
   }
   if(result){
     const u=pulse(out,70,360,1300,2410);
     if(result==='win'){p.y+=2.3*u*cos(out/155);p.wink=pulse(out,1190,1300,1560,1670)}
     if(result==='loss'){p.fan-=.21*u;p.tilt-=.18*u;p.shut=.26*u}
     if(result==='blackjack'){p.tip=Math.max(p.tip,pulse(out,1110,1400,1500,1790)*.72);p.ear+=.22*u*sin(out/68)}
     if(result==='push')p.shut=pulse(out,590,860,1155,1440);
     return
   }
   const u=t%12250,doze=pulse(u,3500,4270,5080,5790),giggle=pulse(u,7035,7450,8780,9320);
   const hiccup=pulse(u,10440,10533,10580,10950);
   p.shut=Math.max(.34+.095*sway,doze,giggle,hiccup,pulse(u%3100,260,464,605,852));
   p.mood=giggle>.4?'happy':hiccup>.5?'wonder':'smile';
   p.tilt+=.081*doze-.067*giggle;p.y+=3*doze-3*hiccup;
   p.ear+=.22*hiccup;p.mouth=.58+.22*sway+.12*giggle;p.fan=.17*lag+.23*giggle;
   p.fx=1.5*lag+3*giggle;p.fy=2*sway-4*giggle+3*doze;
   p.look=0
 }
 function glint(c,x,y,size){
   const {line,dot}=pen(c,x,y);
   line('#ffb23e',[-size,0,size,0]);line('#ffdd81',[0,-size-1,0,size+1]);
   dot('#fffce1',-1,-1,3,3)
 }
 function stars(c,t,dizzy){
   for(let i=0;i<(dizzy?4:8);i++){
     if(dizzy){
       const a=i*Math.PI/2+t/273;glint(c,57+46*cos(a),17+11*sin(a),2+round(sin(a)))
     }else{
       const age=(t+i*227)%820,u=age/820;
       if(u<.06||u>.94)continue;
       const dir=i%2?1:-1;
       glint(c,58+dir*(38+i*2+u*6),93-i*8-u*44,round(sin(u*Math.PI)*4))
     }
   }
 }
 function idle(p,t){
   // Interleaved clocks keep breathing, blinks and gestures out of phase.
   const b=t%3751;
   p.shut=Math.max(pulse(b,114,180,219,305),pulse(t%9733,6100,6170,6210,6260));
   p.y=Math.sin(t/925)*.88;p.tilt=Math.sin(t/1423)*.017;
   const i=Math.floor(t/4580),s=t%4580;
   const v=pulse(s,400,945,2150,2810);
   switch([1,4,0,3,2,4,3,0,2,1,3][i%11]){
     case 0:p.ear=Math.sin(s/57)*.17*pulse(s,441,623,1040,1298);p.x=v;break;
     case 1:p.look=round((i%2?2:-2)*v);p.tilt+=v*(i%2?.072:-.072);p.mouth=1-v;break;
     case 2:p.fan=-.14*v+.058*sin(s/89)*v;p.fy=-4*v;p.fx=v;p.tilt+=.05*v;break;
     case 3:p.y+=2*v;p.tilt-=.092*v;p.ear=-.095*v;p.mouth=1-v;break;
     case 4:p.shut=Math.max(p.shut,pulse(s,720,920,1220,1470));p.mood=v>.45?'happy':'smile';p.blush=.4*v;p.y+=1.5*v;p.fy=-2*v
   }
 }
 function paint(c,img,now,cue,still=false){
   const p={mood:'smile',shut:0,wink:0,look:0,mouth:1,blush:0,tilt:0,x:0,y:0,ear:0,tip:0,fan:0,fx:0,fy:0};
   const opening=now-(cue?.shuffle??-Infinity),drink=now-(cue?.drink??-Infinity);
   const b=now-(cue?.bottle??-Infinity),draining=b>=0&&b<3050;
   const out=now-(cue?.resultAt??-Infinity),result=cue?.result;
   const tosses=cue?.throws||[],idx=tosses.findIndex((e,i)=>now<e.start+(tosses[i+1]?.start-e.start<=390?65:298));
   const first=idx<1||tosses[idx].start-tosses[idx-1].start>390;
   const d=now-(tosses[idx]?.start??-Infinity);
   const active=d>=(first?-358:-325)&&d<298;
   const mixing=opening>=0&&opening<1110;
   let sparkle=false,dizzy=false;
   if(still){if(cue?.tipsy){p.blush=.9;p.shut=.3;p.tilt=.06}}
   else if(draining){
     const sip=pulse(b,727,905,1990,2160),exhale=pulse(b,2000,2200,2440,2770);
     const gulp=pulse(b,884,951,1045,1148)+pulse(b,1297,1379,1453,1568)+pulse(b,1660,1780,1850,1970);
     p.mood=b<568?'wonder':b<2090?'sip':'happy';
     p.look=b<500?2:0;p.tilt=-.161*sip+.1*exhale-.066*gulp;
     p.y=-1.2*sip-.8*gulp+3*exhale;p.ear=.134*gulp-.183*exhale;
     p.shut=Math.max(sip,pulse(b,2110,2260,2790,3120));
     p.blush=ease(b,1000,2210);p.mouth=1-.67*gulp;p.fan=-.18*sip;
   }else if(mixing){
     p.busyHands=true;p.y=2;p.tilt=-.065*sin(opening/224);p.look=round(1.55*sin(opening/144));
     p.mouth=0;p.shut=pulse(opening,650,715,754,865)
   }else if(active){
     p.tilt=-.052*pulse(d,-290,-168,-15,200);p.y=2*pulse(d,-132,-20,74,229);
     p.fan=.075*pulse(d,-264,-175,-96,37);p.ear=.042*sin(d/54)
   }else if(out>=0&&out<2720&&result){
     const u=pulse(out,0,212,1980,2720),nod=pulse(out,465,780,950,1320);
     if(result==='win'){
       p.mood=out<555?'wonder':u>.14?'happy':'smile';p.shut=nod;
       p.y=-2*u+6*nod;p.ear=.16*u-.22*nod;p.tilt=-.072*u;p.blush=.52*u;p.fy=-5*u+4*nod
     }else if(result==='loss'){
       p.mood=u>.25?'wink':'smile';p.tilt=.113*u;p.wink=pulse(out,258,363,1090,1320);
       p.x=3*u;p.fan=.34*u;p.fy=-6*u;p.fx=4*u;p.mouth=1-.56*u;p.ear=.1*u*sin(out/163)
     }else if(result==='blackjack'){
       sparkle=u>.26;p.mood=sparkle?'star':'smile';p.tip=pulse(out,82,406,870,1340);
       p.ear=.145*u;p.tilt=.077*sin(out/227)*u;p.y=-3*u+3*nod;p.fy=-7*u;p.blush=.86*u;p.fan=-.1*u
     }else{
       p.mood=u>.26?'push':'smile';p.tilt=-.11*u;p.mouth=1-u;p.look=round(2*u);p.ear=-.14*u;p.shut=pulse(out,812,886,949,1064)
     }
   }else if(drink>=0&&drink<5200){
     const t=drink,gulp=pulse(t,670,980,1370,1580),bitter=pulse(t,1430,1590,1995,2290);
     const tipsy=pulse(t,2050,2440,4300,5200);
     p.mouth=1-pulse(t,55,325,4800,5190);p.look=round(2*pulse(t,10,306,455,660));
     p.shut=Math.max(gulp,pulse(t,2020,2140,2260,2430),pulse(t,4650,4790,4870,5030));
     if(t>622&&t<1475)p.mood='sip';
     if(t>=1475&&t<2120)p.mood='sour';
     if(t>=2280&&t<4770){p.mood='woozy';dizzy=true}
     p.tilt=-.098*gulp+.075*bitter*sin(t/40)+tipsy*.16*sin((t-2000)/308);
     p.x=bitter*2*sin(t/28)+tipsy*4*sin(t/322);
     p.y=-gulp*1.5-2*bitter+tipsy*(2+1.5*cos(t/179));
     p.blush=pulse(t,975,1560,4550,5130);p.ear=-.31*bitter-.16*tipsy;
     p.fy=5*tipsy;p.fan=-.14*tipsy
   }else if(!cue?.tipsy)idle(p,now);
   if(!still&&cue?.tipsy&&!draining&&!(drink>=0&&drink<5200)){
     mellow(p,now,mixing||active,out>=0&&out<2720&&result,out)
   }
   if(cue?.tipsy&&!draining)p.blush=Math.max(p.blush,.74);
   SnowPortrait.draw(c,img,p,now);
   if(!still&&drink>=0&&drink<2290)toast(c,drink);
   else glass(c,109,120,0,cue?.used?0:1);
   if(!still&&draining)chug(c,b);
   else if(!still&&mixing)shuffle(c,opening);
   else if(!still&&active)deal(c,d,first);
   if(dizzy||sparkle)stars(c,dizzy?drink:out,dizzy)
 }
 window.SnowLeopard=Object.freeze({paint,release:[54,112]});
})();

