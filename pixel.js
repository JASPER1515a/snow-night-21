// Integer raster drawing shared by the two hands and the croupier.
(()=>{
  const round=Math.round, sin=Math.sin, cos=Math.cos;
  const mix=(a,b,u)=>a+(b-a)*u;
  function ramp(t,a=0,b=1){return Math.min(1,Math.max(0,(t-a)/(b-a)))}
  function ease(t,a=0,b=1){const s=ramp(t,a,b);return s*s*(3-2*s)}
  function pulse(t,a,b,c,d){return ease(t,a,b)*(1-ease(t,c,d))}
  function keys(t,pts){
    if(t<=pts[0][0])return pts[0].slice(1);
    for(let j=1;j<pts.length;j++)if(t<=pts[j][0]){
      let a=pts[j-1],b=pts[j],u=ease(t,a[0],b[0]);return a.slice(1).map((v,i)=>mix(v,b[i+1],u))
    }
    return pts.at(-1).slice(1)
  }
  function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').imageSmoothingEnabled=false;return c}
  function pen(c,x=0,y=0,angle=0,scale=1){
    const a=cos(angle)*scale,b=sin(angle)*scale;
    const at=(u,v)=>[round(x+a*u-b*v),round(y+b*u+a*v)];
    function dot(col,u,v,w=1,h=1){let [i,j]=at(u,v);c.fillStyle=col;c.fillRect(i,j,w,h)}
    function line(col,points,width=1){
      c.fillStyle=col;
      let [l,t]=at(points[0],points[1]);
      for(let i=2;i<points.length;i+=2){
        let [r,k]=at(points[i],points[i+1]),n=Math.max(1,Math.abs(r-l),Math.abs(k-t));
        for(let j=0;j<=n;j++)c.fillRect(round(mix(l,r,j/n)),round(mix(t,k,j/n)),width,width);
        l=r;t=k
      }
    }
    function poly(col,p){
      const pts=[];let min=Infinity,max=-Infinity;
      for(let i=0;i<p.length;i+=2){const xy=at(p[i],p[i+1]);pts.push(xy);min=Math.min(min,xy[1]);max=Math.max(max,xy[1])}
      c.fillStyle=col;
      for(let j=min;j<max;j++){
        let xs=[];
        for(let k=0;k<pts.length;k++){let [u,v]=pts[k],[q,r]=pts[(k+1)%pts.length];
          if((v<=j&&j<r)||(r<=j&&j<v))xs.push(round(u+(j+.5-v)*(q-u)/(r-v)))}
        xs.sort((a,b)=>a-b);
        for(let k=0;k+1<xs.length;k+=2)c.fillRect(xs[k],j,Math.max(1,xs[k+1]-xs[k]),1)
      }
    }
    return {line,poly,dot,at}
  }
  globalThis.PX={canvas,pen,mix,ramp,ease,pulse,keys};
})();
