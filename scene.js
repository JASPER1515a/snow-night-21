// The carriage is drawn on an integer pixel grid. The sky moves behind
// the train's windows, while the counter stays fixed in the foreground.
(()=>{
 const cvs=document.querySelector('#coach'), c=cvs.getContext('2d',{alpha:false});
 const dealer=new Image;dealer.src='dealer.png';
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 let W,H=148,M,seed,flakes=[],back=document.createElement('canvas'),g;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const box=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const line=(x,y,X,Y,k,size=1)=>{let n=Math.max(Math.abs(x-X),Math.abs(y-Y),1);for(let i=0;i<=n;i++)box(x+(X-x)*i/n,y+(Y-y)*i/n,size,size,k)};
 const disk=(x,y,r,k)=>{for(let j=-r;j<=r;j++){let d=Math.floor(Math.sqrt(r*r-j*j));box(x-d,y+j,d*2+1,1,k)}};
 const outline='#190f20';
 function forest(x,y,h,col,snow){
   box(x,y-h,1,h,col);
   for(let j=1;j<=4;j++){
     let t=y-h+Math.floor((j-1)*h*.17);
     for(let k=0;k<h*.3;k++){let a=Math.floor(k*(.26+j*.085));box(x-a,t+k,a*2+1,1,col);if(k>2&&rnd()<.5)box(x-a,t+k,1+Math.floor(a/2),1,snow)}
   }
 }
 function landscape(){
   seed=388;g=back.getContext('2d');g.imageSmoothingEnabled=false;
   for(let [y,k] of [[0,'#101830'],[17,'#172447'],[31,'#1b3056'],[44,'#223c62'],[57,'#305075'],[71,'#486888'],[83,'#7692a5']])box(0,y,W,H-y,k);
   for(let i=0;i<W/3;i++)box(rnd()*W,rnd()*81,1,1,rnd()<.5?'#546894':'#8a9bbc');
   let moonX=M-Math.min(99,Math.floor(W*.335));
   for(let [r,k] of [[21,'#647cac25'],[15,'#a5bce02a'],[11,'#b1d2ed51'],[9,'#ffeed2']])disk(moonX,34,r,k);
   for(let i=0;i<9;i++)box(moonX-5+rnd()*9,28+rnd()*12,2,1,'#f2d9bf');
   for(let i=0;i<W/11;i++){let x=rnd()*W,y=rnd()*46+20;box(x,y,rnd()*29,1,'#849ec43b');box(x+3,y-1,12,1,'#8fa6da21')}
   for(let j=0;j<2;j++)for(let x=0;x<W;x++){
    let h=61+17*j+10*Math.sin(x*.039+j*2)+4*Math.sin(x*.102)+3*Math.cos(x*.16)+rnd()*1.5;
    box(x,h,1,68,j?'#182c4a':'#2d4669');if(!j)box(x,h,1,Math.max(1,3+3*Math.sin(x*.24)+rnd()*3),'#758cab');
   }
   for(let i=0;i<W/4;i++)forest(rnd()*W,101+rnd()*6,14+rnd()*36,'#122443','#314d71');
   for(let i=0;i<W/9;i++)forest(rnd()*W,109,15+rnd()*29,'#0c1c34','#243c5c');
   for(let i=0;i<4;i++){let x=rnd()*W;for(let j=0;j<6;j++)box(x+rnd()*15,86+rnd()*4,1,1,'#e8b97b')}
   flakes=Array.from({length:Math.ceil(W*.72)},()=>[rnd()*W,rnd()*108,rnd()*1.8+.5,rnd()]);
 }
 function lamp(x,y){
   for(let [r,k] of [[35,'#ff944418'],[27,'#ff98221d'],[20,'#ffb44819'],[14,'#ffbc5344']])disk(x,y,r,k);
   box(x-3,y,7,34,outline);box(x-2,y,5,33,'#895039');box(x-1,y,2,32,'#ffcd7a');
   for(let [j,w] of [[24,4],[27,5],[29,8],[32,10]]){
      box(x-w,y+j,w*2+1,4,outline);box(x-w+1,y+j,w*2-1,2,'#b66a39');box(x-w+2,y+j,Math.ceil(w*1.2),1,'#ffc66c')
   }
   disk(x,y-12,3,outline);disk(x,y-12,2,'#db8949');box(x-1,y-13,1,1,'#ffe369');
   for(let i=-10;i<10;i++){
     let w=9+Math.floor((i+10)/3);box(x-w,y+i,w*2+1,1,outline);
     box(x-w+2,y+i,w*2-3,1,i<-8||i>6?'#d58644':'#ffba56');
     if(i>-8&&i<7){box(x-w+4,y+i,w*2-8,1,'#ffdc85');box(x-w+7,y+i,w*2-14,1,'#fff3bc')}
   }
   box(x-15,y+8,31,1,'#673437');box(x-13,y+7,27,1,'#ffd773');
   for(let i of [-1,1])line(x+i*6,y-9,x+i*10,y+6,'#de884a');
 }
 function beam(x){
   box(x-9,0,19,110,outline);box(x-7,0,15,110,'#492237');box(x-4,0,9,110,'#6e3440');
   for(let i of [-1,1]){box(x+i*7,0,1,100,'#d59857');box(x+i*5,0,1,100,'#9a5146');line(x+i*5,14,x,28,'#e1a550');line(x+i*11,6,x+i*20,0,'#db9c58',2)}
   box(x,9,1,73,'#e6a451');box(x-2,27,5,2,'#f2c16c');box(x-2,81,5,2,'#edba6c');
 }
 function chips(x,y,n,k,l){for(let j=0;j<n;j++){
   let b=y-j*4;box(x-1,b-1,18,6,outline);box(x,b,16,4,k);box(x,b,16,1,l);for(let i=1;i<16;i+=6)box(x+i,b,2,3,'#ffe0a1');
   if(j===n-1){box(x+1,b-2,14,2,l);box(x+4,b-2,8,2,k)}
 }}
 function bar(x,y){
   box(x+5,y-12,9,14,'#29182a');box(x+6,y-12,7,13,'#bb7a52');box(x+4,y-15,11,6,outline);box(x+5,y-14,9,4,'#de8b48');box(x+5,y-13,7,1,'#ffdb93');
   box(x+3,y-4,13,7,'#f7ca9c');box(x,y,19,23,outline);box(x+1,y+1,17,21,'#ffd3a0');box(x+2,y+2,15,18,'#714034');box(x+2,y+6,15,14,'#c5662f');box(x+2,y+6,15,1,'#ffcc6d');box(x+4,y+2,1,17,'#fff6ce');box(x+14,y+7,1,12,'#ef9d49');
   box(x-14,y+9,14,14,outline);box(x-13,y+10,12,12,'#ffd4a4');box(x-12,y+11,10,9,'#864c40');box(x-12,y+14,10,5,'#dd7736');box(x-12,y+14,10,1,'#ffbd5f');box(x-11,y+11,1,7,'#ffe8cf')
 }
 let toast=-10000;
 window.addEventListener('pour',()=>{toast=performance.now()});
 function drinkEffect(t){
   if(still.matches||t>1850)return;
   const progress=Math.min(1,t/420,(1850-t)/360);
   const x=M+Math.round(68-58*progress),y=Math.round(122-58*progress);
   box(x-1,y-1,16,16,outline);box(x,y,14,14,'#ffdfae');box(x+1,y+1,12,11,'#85433a');
   box(x+1,y+5,12,7,'#cf6732');box(x+1,y+5,12,1,'#ffc24e');box(x+2,y+1,2,10,'#fff4ca');
   if(t<380||t>1600)return;
   for(let i=0;i<4;i++){
    let a=t/260+i*Math.PI/2,bx=M+Math.round(44*Math.cos(a)),by=24+Math.round(11*Math.sin(a));
    box(bx-2,by,5,1,'#ffd372');box(bx,by-2,1,5,'#ffda8e');box(bx,by,1,1,'#ffffe1')
   }
 }
 function draw(t){
   g=c;c.drawImage(back,0,0);
   for(let [a,b,v,l] of flakes){
     let x=(a+t*v*1.22)%W,y=(b+t*v*.72)%108,k=l>.84?'#faf0de':l>.45?'#c8def4':'#7699cd';
     box(x,y,1,1,k);if(l>.78)box(x-1,y-1,1,1,'#adcae5');if(l>.95)box(x-2,y-1,1,1,k);
   }
   let w=Math.min(145,Math.round(W*.39));
   for(let a of [-1,1]){beam(M+a*w);if(W>575)beam(M+a*(w+151))}
   box(0,0,W,4,'#2d1425');box(0,4,W,1,'#b87943');box(0,5,W,2,'#4c2b2a');
   box(0,96,W,52,outline);box(0,97,W,2,'#c68654');box(0,99,W,3,'#7d4541');box(0,104,W,36,'#451e34');box(0,105,W,2,'#9b4350');
   for(let x=M-20*Math.ceil(W/40);x<W;x+=20){box(x+1,108,18,29,'#6b283b');box(x+2,108,15,3,'#863345');box(x+2,111,2,26,'#813047');box(x+17,111,2,26,'#541f34')}
   if(W>208){lamp(M-w,90);lamp(M+w,90)}
   box(0,127,W,21,outline);box(0,128,W,8,'#733536');box(0,128,W,1,'#d0834d');box(0,134,W,1,'#96533d');
   if(dealer.naturalWidth){
     let y=still.matches?0:Math.round(Math.sin(t*.064)*.72);
     c.save();c.beginPath();c.rect(0,0,W,136);c.clip();
     c.drawImage(dealer,M-56,0+y,112,168);c.restore();
   }
   box(0,136,W,12,outline);box(0,137,W,2,'#a35836');box(0,139,W,1,'#f4be67');box(0,140,W,3,'#57282e');box(0,143,W,5,'#0b383b');box(0,146,W,1,'#997341');
   let dx=Math.min(182,Math.floor(W*.407));
   if(W>166){chips(M-dx-10,132,4,'#922735','#e2564b');chips(M-dx+8,132,2,'#b57332','#ffd16b');bar(M+dx-6,113)}
   drinkEffect(performance.now()-toast);
 }
 function size(){
   W=Math.max(148,Math.round(cvs.clientWidth/cvs.clientHeight*H));M=Math.floor(W/2);back.width=cvs.width=W;back.height=cvs.height=H;c.imageSmoothingEnabled=false;landscape();draw(0)
 }
 new ResizeObserver(size).observe(cvs);dealer.onload=size;size();
 let n=0;function frame(t){if(!document.hidden&&!still.matches&&t-n>=50){draw(t/54);n=t}requestAnimationFrame(frame)}requestAnimationFrame(frame)
})();

