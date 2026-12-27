// Player's right hand. Palm and fingertips are beneath the moving card;
// a separate thumb can press the face without obscuring the printed rank.
(()=>{
 const {pen,canvas,pulse,mix,ease}=PX;
 const back=canvas(100,230),front=canvas(100,230);
 const shadow='#462334',rose='#b96253',skin='#f5b283',lit='#ffdbac';
 for(const [z,layer] of [[19,back],[21,front]]){
   layer.style.cssText='position:fixed;left:0;top:0;z-index:'+z+';image-rendering:pixelated;pointer-events:none;transform-origin:0 0';
   layer.setAttribute('aria-hidden','true')
 }
 function drawGrip(grip){
   let c=back.getContext('2d');c.clearRect(0,0,100,230);
   let {poly,line}=pen(c,14,27);
   // Fingers curl around the far edge, from index to little finger.
   for(let i=3;i>=0;i--){
     let x=9+i*4,y=1+i*4-Math.round(grip*4),w=i===3?4:5;
     let f=pen(c,x+14,y+27,-.35+.27*grip+.06*i);
     f.poly(shadow,[-w,-3,-1,-6,2,-5,4,-1,5,14,1,19,-3,16]);
     f.poly(rose,[-w+1,-3,0,-5,2,-3,3,0,4,13,-2,15]);
     f.poly(skin,[-w+1,-3,0,-5,2,-3,2,4,0,8,-2,6]);
     f.line(lit,[-2,-3,0,-4,1,-4]);f.line(rose,[-2,3,1,2])
   }
   poly(shadow,[0,15,4,7,15,6,23,10,28,15,31,23,31,30,44,43,22,57,12,40,1,31,-2,24]);
   poly(rose,[1,16,6,9,15,7,23,12,28,19,29,29,41,45,24,52,13,39,2,30,0,25]);
   poly(skin,[3,15,15,8,22,11,27,18,27,27,23,34,33,45,23,48,12,36,4,29,1,24]);
   line('#cf7e62',[8,26,11,21,18,18,25,19]);line('#ffcd97',[14,9,21,12,24,15],2);
   // Buttoned red coat, linen cuff and a narrow embroidered gold stripe.
   poly(shadow,[10,43,31,30,38,34,47,48,25,66,10,47]);
   poly('#bf9289',[12,44,32,32,37,36,43,47,24,59]);
   poly('#ffebc4',[13,44,31,33,33,36,19,49]);
   poly(shadow,[11,51,37,35,43,36,92,91,95,222,57,222,39,113,20,68,13,61]);
   poly('#511f36',[13,52,39,37,42,38,83,92,92,221,59,221,41,111,20,65]);
   poly('#852d44',[13,52,32,40,40,40,34,48,53,78,29,71]);
   poly('#ad4b4b',[16,53,37,39,39,41,18,56]);
   line('#e89e54',[16,56,39,41],2);line('#ffe492',[17,56,37,43]);
   poly('#c88438',[29,56,32,52,36,53,36,57,32,59]);line('#ffdc84',[31,55,33,53,35,54],2);
   c=front.getContext('2d');c.clearRect(0,0,100,230);
   // Thumb bends at two joints as the pad closes over the lower corner.
   const t=pen(c,14+18,27+23,.85*grip-.55);
   t.poly(shadow,[-4,5,-9,3,-12,-2,-16,-8,-15,-12,-11,-14,-7,-12,-3,-7,1,-5,4,2,4,5]);
   t.poly(rose,[-4,5,-9,2,-13,-5,-15,-9,-14,-12,-11,-13,-8,-11,-4,-6,0,-4,3,0,3,5]);
   t.poly(skin,[-5,5,-7,2,-12,-5,-14,-10,-13,-12,-10,-12,-6,-9,-4,-6,0,-4,2,3,2,6]);
   t.poly('#ffe0be',[-13,-10,-12,-12,-10,-12,-7,-9,-10,-6,-12,-7]);
   t.line('#e28f71',[-10,-5,-6,-8]);t.line(lit,[-6,-8,-4,-5,0,-3])
 }
 function hide(){back.remove();front.remove()}
 function frame(e,p,box){
   if(p>=1.449){hide();return}
   const sw=e.kind==='swap',catching=p<.66&&!sw;
   let w=catching?document.querySelector('#me .card')?.getBoundingClientRect().width:box.w;
   w=w||box.w;
   const zoom=w/34;
   let hold=sw?pulse(p,-.24,.015,.96,1.27):pulse(p,.46,.7,.94,1.26);
   let reach=sw?pulse(p,-.35,-.02,1,1.44):pulse(p,-.07,.58,1,1.45);
   if(!reach){hide();return}
   const x=catching?box.catchX:box.cx,y=catching?box.catchY:box.cy;
   const shift=1-reach;const left=x-14*zoom+shift*w*.82,top=y-27*zoom+shift*(innerHeight-y+1.35*w);
   const angle=catching?0:box.angle;
   drawGrip(Math.round(hold*8)/8);
   for(let layer of [back,front]){
     if(!layer.isConnected)document.body.appendChild(layer);
     layer.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0) scale('+zoom+') translate(14px,27px) rotate('+angle+'rad) translate(-14px,-27px)'
   }
 }
 window.PlayerHand=Object.freeze({frame,hide})
})();
