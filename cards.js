(()=>{
const ranks={
 A:'01110 10001 10001 11111 10001 10001 10001',2:'01110 10001 00001 00110 01000 10000 11111',
 3:'11110 00001 00001 01110 00001 00001 11110',4:'00010 00110 01010 10010 11111 00010 00010',
 5:'11111 10000 10000 11110 00001 10001 01110',6:'01110 10000 10000 11110 10001 10001 01110',
 7:'11111 00001 00010 00010 00100 00100 00100',8:'01110 10001 10001 01110 10001 10001 01110',
 9:'01110 10001 10001 01111 00001 00001 01110',10:'0100110 1101001 0101001 0101001 0101001 0101001 1110110',
 J:'00111 00010 00010 00010 00010 10010 01100',Q:'01110 10001 10001 10001 10101 10010 01101',K:'10001 10010 10100 11000 10100 10010 10001'};
const suits={H:'0110110 1111111 1111111 0111110 0011100 0001000',D:'0001000 0011100 0111110 1111111 0111110 0011100 0001000',S:'0001000 0011100 0111110 1111111 1111111 0101010 0011100',C:'0011100 0011100 0001000 1111111 1111111 0101010 0011100'};
const mini={H:'01010 11111 11111 01110 00100',D:'00100 01110 11111 01110 00100',C:'00100 01110 10101 11111 00100',S:'00100 01110 11111 11111 00100'};
const paper='#fff1d2',black='#242036',ruby='#b72d40',gold='#e7a74c';
function paint(el,card){
 const c=el.getContext('2d'),fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const draw=(arr,x,y,col,n=1)=>arr.split(' ').forEach((row,j)=>[...row].forEach((p,i)=>{if(p==='1')fill(x+i*n,y+j*n,n,n,col)}));
 function rect(x,y,w,h,k){fill(x+1,y,w-2,h,k);fill(x,y+1,w,h-2,k)}
 rect(0,0,32,44,black);rect(1,1,30,42,'#debd92');rect(1,1,30,40,paper);
 if(!card){
 rect(2,2,28,39,'#6e2437');rect(3,3,26,37,'#e4aa65');rect(4,4,24,35,'#742038');
 for(let j=5;j<39;j++)for(let i=5;i<27;i++)if((i+j)%5===0||(i-j)%5===0)fill(i,j,1,1,'#973347');
 for(let i=0;i<11;i++){let h=10-Math.abs(i-5)*2;fill(11+i,21-h,1,1+2*h,gold);if(h>2)fill(11+i,23-h,1,h*2-3,'#62182e')}
 draw(mini.D,14,19,paper);return;
 }
 const {r,s}=card,col='DH'.includes(s)?ruby:black;
 for(let j=0;j<2;j++){
 draw(ranks[r],3,3,col);draw(mini[s],3,11,col);
 c.translate(32,43);c.scale(-1,-1)}
 if(!Number(r)&&r!=='A'){
 rect(9,10,14,24,col);rect(10,11,12,22,'#d5ae79');
 const crown=r==='J'?'0000000 1100001 1111111 1111111':'1001001 1111111 1111111 0111110';
 draw(crown,12,12,black);draw(crown,12,11,gold);
 fill(12,16,8,8,black);fill(14,16,6,6,'#ffe3aa');fill(18,17,1,2,black);fill(18,20,2,1,ruby);
 if(r==='K')fill(15,21,5,3,black);if(r==='Q')fill(11,16,2,9,'#8d4531');
 fill(11,24,10,8,col);draw(mini[s],14,25,paper);return;
 }
 if(r==='A')draw(suits[s],9,15,col,2);
 else{
 let count=Number(r);let rows=count>=8?4:count>=6?3:2;
 if(count<=3){draw(suits[s],12,6,col);draw(suits[s],12,30,col);if(count===3)draw(suits[s],12,18,col)}
 else{
 for(let j=0;j<rows;j++)for(let x of [10,17])draw(mini[s],x,6+Math.round(26*j/(rows-1)),col);
 if([5,9].includes(count))draw(mini[s],14,19,col);
 if([7,10].includes(count))draw(mini[s],14,count===7?12:10,col);
 if(count===10)draw(mini[s],14,28,col)
 }
 }
}
const symbol={S:'스페이드',C:'클로버',D:'다이아몬드',H:'하트'};
window.paintCards=function(target,cards,pick,newRound){
 const count=cards.length;
 target.style.setProperty('--offset',target.id==='friendHand'?Math.min(-.2,2.2/(count-1)-1):Math.min(.09,2.58/(count-1)-1));
 if(newRound)target.replaceChildren();
 cards.forEach((card,i)=>{
  const label=card?symbol[card.s]+' '+card.r:'비공개 카드';
  const key=label+(pick?'pick':'');
  let old=target.children[i];if(old?.dataset.key===key)return;
  const a=document.createElement(pick?'button':'div');a.dataset.key=key;a.className='card';
  if(pick)a.onclick=()=>pick(i);else a.setAttribute('role','img');
  a.setAttribute('aria-label',label+(pick?' 교체':''));
  const cv=document.createElement('canvas');cv.width=32;cv.height=44;paint(cv,card);a.append(cv);
  if(newRound)a.style.animationDelay=i*65+'ms';
  if(old){if(old.dataset.key.replace('pick','')===label)a.style.animation='none';old.replaceWith(a)}else target.append(a)
 });
 while(target.children.length>count)target.lastElementChild.remove();
}
})();
