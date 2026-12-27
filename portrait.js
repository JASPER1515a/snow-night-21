// Original snow leopard. Sprite sockets and facial poses live here, never in
// the blackjack engine. All drawings are in the portrait's 112 x 168 grid.
(()=>{
 const {canvas,pen,pulse,ease,mix,keys,ramp}=PX;
 const skin='#fad2c4',ink='#2e1d22',lash='#38212e',warm='#d5958c',lip='#874c50';
 const faceShapes=[
   [[49,53],[46,55],[43,56],[45,57],[46,57],[46,57],[48,56],[49,55]],
   [[69,76],[68,77],[67,78],[67,80],[67,80],[67,78],[68,75],[70,73]]
 ];
 function eye(ctx,side,closure,mood,look,clock){
   const start=side?51:48,center=side?72:52,s=side?1:-1;
   const {dot,line}=pen(ctx);
   const shut=closure>.86,wide=mood==='wonder'||mood==='star';
   const alt=shut||mood==='woozy'||mood==='sour'||wide;
   const cut=Math.round(6*closure);
   if(!alt&&!cut&&!look)return;
   const rows=faceShapes[side];
   rows.forEach(([a,b],i)=>{
     if(alt||i<=cut)dot(i===0?'#f1b3a5':skin,a,start+i,b-a+1);
   });
   // Brow follows the upper lid, eyelids and cheeks move independently.
   let x=center,y=start+4;
   if(mood==='sour'){
     line(lash,[x+s*4,y-3,x-s*2,y,x+s*3,y+2],2);
     line(lash,[x+s*5,y-1,x+s*2,y]);line(warm,[x-s*2,y+3,x+s*1,y+4]);
     if(side)line('#684d47',[69,46,74,43,77,44]);
     return
   }
   if(mood==='woozy'){
     const step=Math.floor(clock/87)%4;
     for(let i=-4;i<=4;i++){
       let dy=Math.round(Math.sqrt(21-i*i));dot(ink,x-dy,y+i,dy*2+1,1);
       if(Math.abs(i)<4)dot('#fff1dc',x-dy+1,y+i,dy*2-1,1)
     }
     for(let i=0;i<90;i++){
      let a=i*.112+step*Math.PI/2,r=i*.039;dot('#542d46',x+Math.cos(a)*r,y+Math.sin(a)*r)
     }
     dot('#fff8dd',x-2,y-3,1,1);line(warm,[x-2,y+5,x+2,y+5]);return
   }
   if(shut){
     let dy=mood==='happy'||mood==='wink'?-2:2;
     line(ink,[x-5,y,x-3,y+dy,x+2,y+dy,x+5,y],2);
     line(ink,[x+s*4,y,x+s*6,y-1]);
     line(lip,[x-3,y+dy+2,x+2,y+dy+2]);
     return
   }
   if(wide){
     line(ink,[x-4,y-2,x-2,y-4,x+2,y-4,x+4,y-2,x+4,y+2,x+2,y+4,x-2,y+4,x-4,y+2,x-4,y-2],2);
     dot('#fcf7ef',x-3,y-2,8,5);dot('#fcf7ef',x-2,y-3,6,7);
     dot('#273141',x-2,y-3,6,7);dot('#3a7d82',x-2,y,6,3);dot('#88c9c2',x-1,y+2,4,2);dot('#1c1921',x,y-2,2,4);dot('#fff',x-1,y-2,2,2);
     if(mood==='star'){
       line('#ffbc4a',[x-3,y,x+3,y],2);line('#ffbc4a',[x,y-3,x,y+3],2);
       dot('#ffef9b',x-1,y-1,4,4);dot('#fff',x,y,2,2)
     }
     return
   }
   if(look){
     for(let j=0;j<6;j++){
       let r=3-(j===5?1:0);
       dot('#f8e5d8',x-4,start+1+j,9);
       dot(j<3?'#314756':j<5?'#3a7d82':'#88c9c2',x-r+look,start+j+1,r*2+1);
     }
     dot('#222136',x-1+look,start+1,3,4);dot('#fffdf4',x+look-2,start+1,2,2);
     dot('#e3fff0',x+look+1,start+5)
   }
   if(cut||look){
     const k=start+Math.max(1,cut);
     if(cut>1&&look)dot(skin,x-4,start+1,9,cut-1);
     line(lash,[x-5,k+1,x-3,k,x+2,k,x+4,k+1],2);line(lash,[x+s*4,k+1,x+s*6,k])
   }
 }
 function expression(ctx,p,now){
   const {line,dot,poly}=pen(ctx);
   let {mood,shut,wink,look,mouth,blush}=p;
   if(blush>.05){
     ctx.save();ctx.globalAlpha=Math.min(.94,blush);
     for(const [x,y] of [[51,58],[71,61]]){
       dot('#f48e87',x-4,y-1,8,2);dot('#ffb5a2',x-3,y+1,6);
       for(let i=-3;i<=3;i+=3)line('#d35967',[x+i,y+1,x+i+1,y-1])
     }
     ctx.restore()
   }
   eye(ctx,0,Math.max(shut,wink),mood,look,now);eye(ctx,1,shut,mood,look,now);
   if(mood==='smile'&&mouth>.86)return;
   dot(skin,56,63,10,7);
   if(mood==='sour'){
     line(ink,[55,66,57,64,59,66,61,64,63,67,65,65],2);
     poly('#d2676a',[58,67,64,67,63,71,61,72,59,71]);dot('#ffada5',60,68,3,2);return
   }
   if(mood==='woozy'){
     line(lip,[56,65,58,67,60,66,62,68,65,66],2);dot('#ef988e',61,69,2);
     return
   }
   if(mood==='sip'||mood==='wonder'){
     const h=mood==='sip'?2:5;
     dot(lip,59,64,4,h);dot(ink,60,64,2,h);dot('#f58e8e',60,64+h-1,2);return
   }
   if(mood==='push'){line(lip,[57,65,63,66]);return}
   if(mouth<.26){
     line(lip,[55,63,57,65,61,66,65,64]);dot(ink,58,65,4);dot('#f1b3a5',59,67,3);return
   }
   const h=Math.round(mouth*5);
   poly('#6a323e',[55,63,60,64,66,64,63,65+h,59,65+h,56,65]);
   line(ink,[55,63,58,64,63,64,66,63]);
   if(h>=2)dot('#fff7e3',57,65,7);
   if(h>=3)dot('#ef8884',59,63+h,4,2)
 }
 // Split accessories at their attachment points. A small amount of hair
 // under the cap, neck and cards is painted once so motion leaves no holes.
 function layers(img){
   const src=canvas(112,168),ctx=src.getContext('2d');ctx.drawImage(img,0,0);
   const data=ctx.getImageData(0,0,112,168);
   const part=()=>ctx.createImageData(112,168);
   const head=part(),body=part(),hat=part(),left=part(),right=part(),fan=part();
   const edges=[[20,25],[15,25],[12,27],[12,30],[12,33],[11,35],[8,36],[7,36],[5,36],[4,35],[4,35],[5,35],[6,34],[6,34],[7,34],[7,34],[7,33],[8,33],[9,32],[9,32],[10,32],[10,31],[12,31],[11,30],[11,28],[11,28],[11,28],[11,26],[10,27],[10,28],[10,29],[10,29],[11,26],[11,26],[12,26],[13,26],[14,24],[14,24],[14,25],[15,26],[16,26],[16,26],[16,26],[15,25],[15,25],[16,25],[16,24],[15,24],[15,24],[15,23],[17,22],[18,21]];
   for(let y=0;y<168;y++)for(let x=0;x<112;x++){
     let i=(112*y+x)*4;if(!data.data[i+3])continue;
     const bounds=edges[y-66],inFan=bounds&&x>=bounds[0]&&x<=bounds[1];
     let layer=body;
     if(inFan)layer=fan;
     else if(y<65||(y<75&&x>=38&&x<80)){
       layer=head;
       if(x>=54&&y<=31&&x>=54+Math.max(0,y-18)*1.2&&x<=(y>21?84-(y-21)*.82:90))layer=hat;
       else if(y<27&&x<54&&y<26-Math.max(0,x-38)*.35)layer=left;
       else if(x>81&&y<44-(103-x)*.75)layer=right
     }
     layer.data.set(data.data.subarray(i,i+4),i)
   }
   const take=bits=>{const layer=canvas(112,168);layer.getContext('2d').putImageData(bits,0,0);return layer};
   let headLayer=take(head),bodyLayer=take(body);
   let b=bodyLayer.getContext('2d');b.globalCompositeOperation='destination-over';
   // Continue the curls behind the raised glove. Extend the side locks and
   // neckline into the joint, so tilting the head cannot expose the window.
   let t=pen(b);
   t.poly('#d5958c',[45,64,66,64,60,79,49,79]);
   t.poly('#51394c',[43,68,48,69,47,76,44,78]);
   t.poly('#51394c',[61,72,71,66,71,75,63,80]);
   b.drawImage(src,39,57,40,13,39,57,40,19);
   b.drawImage(src,19,58,20,7,19,58,20,12);
   b.drawImage(src,78,57,15,8,78,57,15,14);
   b.save();b.translate(111,0);b.scale(-1,1);
   b.drawImage(src,75,66,33,52,75,66,33,52);b.restore();
   t.poly('#8c778a',[18,75,31,56,73,52,86,68,89,93,34,98,19,105,10,90]);
   t.poly('#51394c',[23,70,34,61,79,58,83,75,68,87,21,87]);
   t.poly('#d5958c',[46,62,66,62,59,80,50,82]);
   t.poly('#e1c9ca',[15,102,29,92,32,116,11,123]);
   t.poly('#b395a7',[13,110,28,101,29,117,12,119]);b.globalCompositeOperation='source-over';
   const h=headLayer.getContext('2d');h.globalCompositeOperation='destination-over';
   let q=pen(h);q.poly('#5b4c5e',[33,29,39,21,54,17,64,15,82,24,92,31,86,43,65,49,42,45]);
   q.poly('#cbafb7',[38,25,52,19,63,18,78,25,86,32,77,34,66,31,52,32,39,34]);
   q.poly('#ad92a2',[44,24,56,19,60,19,72,26,61,23,49,25]);h.globalCompositeOperation='source-over';
   return {head:headLayer,body:bodyLayer,hat:take(hat),left:take(left),right:take(right),fan:take(fan)}
 }
 function attach(c,img,x,y,rot=0,dx=0,dy=0){
   c.save();c.translate(x+Math.round(dx),y+Math.round(dy));c.rotate(rot);c.drawImage(img,-x,-y);c.restore()
 }
 const portrait=canvas(112,168),pc=portrait.getContext('2d');
 let parts;
 function draw(c,img,p,now){
   parts??=layers(img);
   pc.clearRect(0,0,112,168);
   attach(pc,parts.left,42,24,p.ear,0,p.ear*8);
   attach(pc,parts.right,85,33,-p.ear*.85,0,p.ear*6);
   pc.drawImage(parts.head,0,0);
   attach(pc,parts.hat,68,27,p.tip*-.26,2*p.tip,-4*p.tip);
   expression(pc,p,now);
   c.drawImage(parts.body,0,0);
   attach(c,portrait,57,71,p.tilt,p.x,p.y);
   if(!p.busyHands){
     const t=pen(c);
     t.poly('#392e41',[15,114,16+p.fx,107+p.fy,24+p.fx,107+p.fy,24,114,21,117,18,117]);
     attach(c,parts.fan,20,111,p.fan,p.fx,p.fy);
   }
 }
 window.SnowPortrait=Object.freeze({draw})
})();
