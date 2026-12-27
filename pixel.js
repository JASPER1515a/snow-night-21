// Integer raster drawing for the passenger's glove and flying cards.
(() => {
  'use strict';
  function canvas(w,h) {
    const c=document.createElement('canvas');
    c.width=w;c.height=h;c.getContext('2d').imageSmoothingEnabled=false;
    return c;
  }
  function pen(c,x=0,y=0) {
    function dot(col,u,v,w=1,h=1) {
      c.fillStyle=col;c.fillRect(x+u,y+v,w,h);
    }
    function line(col,points,width=1) {
      c.fillStyle=col;
      for(let i=2;i<points.length;i+=2) {
        const l=points[i-2],t=points[i-1],dx=points[i]-l,dy=points[i+1]-t;
        const n=Math.max(1,Math.abs(dx),Math.abs(dy));
        for(let j=0;j<=n;j++)c.fillRect(x+Math.round(l+dx*j/n),y+Math.round(t+dy*j/n),width,width);
      }
    }
    function poly(col,p) {
      let min=Infinity,max=-Infinity;
      for(let i=1;i<p.length;i+=2){min=Math.min(min,p[i]);max=Math.max(max,p[i])}
      c.fillStyle=col;
      for(let row=min;row<max;row++){
        const xs=[];
        for(let i=0;i<p.length;i+=2){
          const next=(i+2)%p.length,u=p[i],v=p[i+1],q=p[next],r=p[next+1];
          if((v<=row&&row<r)||(r<=row&&row<v))xs.push(Math.round(u+(row+.5-v)*(q-u)/(r-v)));
        }
        xs.sort((a,b)=>a-b);
        for(let k=0;k+1<xs.length;k+=2)c.fillRect(x+xs[k],y+row,Math.max(1,xs[k+1]-xs[k]),1);
      }
    }
    return {line,poly,dot};
  }
  globalThis.PX=Object.freeze({canvas,pen});
})();
