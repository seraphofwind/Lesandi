// Your climb on a computer: the plant uses the whole window. climb.js asks here how large everything is, and what grows in each bend.
const ORDER=[1,9,11,14,2,10,6,7,15,17,3,13,5,8,18,19,4,16,12].map(i=>`flower${i}.webp`);                // neighbours get different colors
const clip=(a,b,x)=>Math.min(b,Math.max(a,x)),far=(b,x,y)=>Math.hypot(Math.max(Math.abs(x-b.x)-b.w/2,0),Math.max(Math.abs(y-b.y)-b.h/2,0)),rad=Math.PI/180;      // far: from a point to a box. All heights go up from the ground
/* The window in units of the plant: 1280 units are its width, so a large window gets a large plant. */
export function size(w,h,N){
  const S=clip(.92,4.2,Math.min(w/1280,h/600)),W=w/S,V=h/S,swing=W*.385,rise=Math.min(680,W*.455),first=W*.25,gap=88,way=(x,y)=>Math.round(Math.hypot(x,y)*1.045/gap);
  return{S,W,V,gap,F:Math.min(way(swing*2,rise)+10,12+N),wide:{swing,rise,first,days:way(swing*2,rise),start:way(swing*.97,first)}}}
/* What grows where. In each bend the largest free place is looked for, and a flower, a spray or a branch with buds goes there, then the next one, until the bend is full. No day and no label is covered. Every bend is planned when it comes near, and always in the same way. */
export function garden({g,c,F,signs,sharp,top}){
  const m=clip(.7,1,c.W/1280),m0=m,beds=new Map(),all=ORDER.map(n=>F.flowers.find(f=>f.f.endsWith(n))).filter(Boolean),L=c.labels,most=f=>Math.max(f.w,f.h)/sharp/2,      // most: no picture is drawn larger than it is
    
    boxes=[...L,...signs],stem=(a,b,d)=>{const o=[];for(let n=a;n<=b;n+=d)o.push({x:g.x(n),y:g.y(n),w:g.w(n)});return o},
    lean=n=>{const a=g.y(n+.2)-g.y(n-.2),b=g.x(n+.2)-g.x(n-.2),l=Math.hypot(a,b);return{x:b/l,y:a/l}};
  /* A label, a month and "Today" stand beside their day, on the free side of the stem. */
  function bed(k){
    const s=k&1?-1:1,h=(i,j=0)=>g.hash(k*37+i,300+j),n0=Math.max(.2,g.day(k-1)),n1=Math.min(g.end-.6,g.day(k+1)),lo=k<2?c.turf:g.y(n0),hi=Math.min(g.y(n1)-10,top),art=[],flowers=[],solid=[],
      line=stem(n0-(k<2?2:3),n1+3,.25),mine=boxes.filter(b=>b.y>lo-120&&b.y<hi+120),inside=(x,y)=>(x-g.x(g.n(y)))*s>0;
    const grass=x=>k<2?c.gh*(.52+.24*Math.abs(2*x/c.W-1)**1.4):lo;
    const P=[];for(let y=lo+20,j=0;y<hi;y+=27,j++)for(let x=20;x<c.W-10;x+=27){const X=x+(h(j*61+x,1)-.5)*16,Y=y+(h(j*61+x,2)-.5)*16;if(inside(X,Y)){let d=Math.min(X-6,c.W-X-6,Y-grass(X)+45,hi-Y+50);for(const q of line)d=Math.min(d,Math.hypot(X-q.x,Y-q.y)-q.w-26*m);for(const b of mine)d=Math.min(d,far(b,X,Y)-9);P.push({x:X,y:Y,d})}}
    const block=(x,y,r)=>{solid.push({x,y,r});for(const p of P)p.d=Math.min(p.d,Math.hypot(p.x-x,p.y-y)-r)},
      free=(x,y,r,skip)=>x>r*.8&&x<c.W-r*.8&&mine.every(b=>far(b,x,y)>r*1.45)&&solid.every(q=>q===skip||Math.hypot(q.x-x,q.y-y)>r+q.r*.86);
    /* A leaf from p on. It becomes smaller, or stays away, where there is no room. */
    const leaf=(p,dir,z,seed,skip,front)=>{for(const f of[1,.8,.62]){const e=z*f,x=p.x+Math.cos(dir*rad)*e*.56,y=p.y-Math.sin(dir*rad)*e*.56;if(!free(x,y,e*.37,skip))continue;block(x,y,e*.4);art.push({k:'leaf',x:p.x,y:p.y,dir,z:e,seed,front});return 1}};
    /* One thing at p, with its own branch from the stem. */
    const grow=(p,r,kind,f,day)=>{r=Math.min(r,most(f)*(kind==='buds'||kind==='blossoms'?1.3:1));
      const wanted=kind==='flowers'?50:kind==='sprays'?42:78,z=r*2*({buds:.95,blossoms:.8}[kind]||1);let best=null;
      for(let n=k<2&&!day&&kind!=='blossoms'?-2.5:Math.ceil(n0-.5)+.5;n<n1-.3;n++){const own=n<0;if(!own&&n<1.4)continue;const a=own?{x:p.x+(n+1.5)*70*(p.x<c.W/2?-1:1),y:c.foot+30}:{x:g.x(n),y:g.y(n)},dx=p.x-a.x,dy=p.y-a.y,l=Math.hypot(dx,dy),t=own?{x:0,y:1}:lean(n);if(l<r*.95||l>r+360)continue;
        const ux=dx/l,uy=dy/l+(dy>0?.9:.35),w=g.turn(f,Math.atan2(-uy,ux)/rad,z),R=clip(-wanted,wanted,w.r),q=R*rad,vx=(f.x-.5)*w.w*(w.flip?-1:1),vy=(f.y-.5)*w.h,o={x:p.x+vx*Math.cos(q)-vy*Math.sin(q),y:p.y-vx*Math.sin(q)-vy*Math.cos(q)},d={x:o.x+(p.x-o.x)*.3,y:o.y+(p.y-o.y)*.3},
          fx=p.x-o.x,fy=p.y-o.y,fl=Math.hypot(fx,fy)||1,m=Math.hypot(d.x-a.x,d.y-a.y)*.42,b={x:a.x+t.x*m,y:a.y+t.y*m},e={x:o.x-fx/fl*m*.8,y:o.y-fy/fl*m*.8},at=u=>{const v=1-u,A=v*v*v,B=3*v*v*u,C=3*v*u*u,D=u*u*u;return{x:A*a.x+B*b.x+C*e.x+D*d.x,y:A*a.y+B*b.y+C*e.y+D*d.y}};
        let cost=(own?170:l)+Math.max(0,-dy)*1.1+(1-(t.x*dx+t.y*dy)/l)*60+(day?Math.abs(n-day)*9:0),was=a,long=0;
        for(let i=1;i<=16;i++){const q=at(i/16);long+=Math.hypot(q.x-was.x,q.y-was.y);was=q;if(i>14)continue;for(const o of solid)if(Math.hypot(o.x-q.x,o.y-q.y)<o.r*.85)cost+=26;for(const b of mine)if(far(b,q.x,q.y)<9)cost+=300;if(q.x<6||q.x>c.W-6)cost+=40;if(!own&&i>2&&(q.x-g.x(g.n(q.y)))*s<8)cost+=40}
        cost+=long-l;if(!best||cost<best.cost)best={cost,n,a,b,e,d,o,w,R,at,long}}
      if(!best||[...Array(20)].some((_,i)=>{const q=best.at(i/20);return mine.some(b=>far(b,q.x,q.y)<5)})){for(const q of P)if(Math.hypot(q.x-p.x,q.y-p.y)<70)q.d=0;return}
      const{n,a,b,e,d,o,w,R,at,long}=best;for(let i=0;i<12&&g.on(f,o.x,o.y,{...w,r:R},mine);i++)w.w*=.92,w.h*=.92;const AIR=kind==='flowers'?64:34;flowers.push({n:day||Math.max(1,Math.ceil(n)),to:day||0,f,...o,...w,r:R});block(p.x,p.y,r);for(const q of P)q.d=Math.min(q.d,Math.hypot(q.x-p.x,q.y-p.y)-r-AIR*m0);const own=solid.at(-1),thick=clip(2.6,4.6,long/60+r/70);art.push({k:'branch',a,b,e,d,w0:thick,w1:thick*.62,seed:k*100+flowers.length});
      const M=Math.max(2,Math.round(long/74)),first=clip(.14,.5,26/long);
      for(let i=0;i<M;i++){const u=first+(.9-first)*i/Math.max(1,M-1),q=at(u),e1=at(Math.min(1,u+.05)),e0=at(u-.05),T=Math.atan2(-(e1.y-e0.y),e1.x-e0.x)/rad,z=(i+flowers.length)&1?1:-1,v=h(flowers.length*9+i,7);leaf(q,T+z*(46+v*26),(74+v*40)*m,k*1000+flowers.length*20+i,own)}
      for(let i=1;i<8;i++){const e=at(i/8);for(const p of P)p.d=Math.min(p.d,Math.hypot(p.x-e.x,p.y-e.y)-18)}
      return 1};
    let j=0;const next=r=>{for(let i=0;i<9;i++){const f=all[(k*6+j++)%all.length];if(most(f)>r*.85)return f}return all[0]},find=(want,score=()=>0)=>{let b=null,v=-1e9;for(const p of P){const q=Math.min(p.d,want)+score(p);if(p.d>26&&q>v){v=q;b=p}}return b};
    /* Milestones first. Their flower stands near their label. */
    for(const l of L.filter(l=>l.y>=lo&&l.y<hi&&inside(l.x,l.y))){if(j>1)break;const want=(j<1?146:112)*m,p=find(want,p=>-.3*Math.hypot(p.x-l.x,p.y-l.y));if(p&&p.d>46*m){const r=Math.min(want,p.d);grow(p,r,'flowers',next(r),l.n)}}
    const some=(L,i)=>L[Math.floor(h(i,9)*L.length)%L.length],wish=(k<2?'f122 b56 f100 o50 f84 o44':'f146 b58 f112 o52').split(' ').slice(Math.min(j,2)).map(w=>[{f:'flowers',s:'sprays',b:'buds',o:'blossoms'}[w[0]],+w.slice(1)]);
    wish.forEach(([kind,want],i)=>{const w=want*m,p=find(w,p=>(h(Math.round(p.x+p.y),5)-.5)*18-(k<2?(p.y-lo)*.16:0));if(!p||p.d<w*.6)return;grow(p,Math.min(w,p.d),kind,kind==='flowers'?next(Math.min(w,p.d)):some(F[kind],i))});
    /* Along the stem: leaves, and here and there a small blossom or a tendril. */
    for(let i=Math.ceil(n0);i+.5<n1;i++)for(const q of[.3,.7]){if(i<1&&q<.5)continue;const n=i+q,v=j=>g.hash(i*2+(q>.5?1:0),j+(k&1)*9),t=lean(n),T=Math.atan2(-t.y,t.x)/rad,turn=s*(44+v(401)*34),dir=T+turn,p={x:g.x(n),y:g.y(n)},kind=v(402),out={x:p.x+s*t.y*g.w(n)*.5,y:p.y-s*t.x*g.w(n)*.5};
      if(kind<.07){const z=(92+v(403)*40)*m,x=p.x+Math.cos(dir*rad)*z*.55,y=p.y-Math.sin(dir*rad)*z*.55;if(free(x,y,z*.4)){block(x,y,z*.42);art.push({k:'tendril',...p,dir,z,seed:i*2+k})}}
      else if(kind<.15){const z=(44+v(403)*18)*m,x=p.x+Math.cos(dir*rad)*z*1.1,y=p.y-Math.sin(dir*rad)*z*1.1;if(free(x,y,z*.5)){block(x,y,z*.5);art.push({k:'bloom',...p,dir,z,seed:i*5+k})}}
      else if(kind<.56)leaf(out,dir,(72+v(403)*38)*m,i*7+k*3+(q>.5?50000:60000),null,v(404)<.5)}
    /* Now and then a small guest in the free air. */
    if(h(1,11)<.4){const p=find(30,p=>-Math.abs(p.d-34)*.5+h(Math.round(p.x*3+p.y),12)*30);if(p)art.push({k:'guest',x:p.x,y:p.y,dir:-90+(h(2,11)-.5)*60,z:(46+h(3,11)*14)*m,seed:k})}
    for(const a of art)a.y0=Math.min(a.y,a.a?.y??1e9,a.b?.y??1e9,a.d?.y??1e9)-150,a.y1=Math.max(a.y??-1e9,a.a?.y??-1e9,a.b?.y??-1e9,a.d?.y??-1e9)+150;for(const a of art)if(a.k==='branch')a.y0=Math.min(a.a.y,a.b.y,a.e.y,a.d.y)-10,a.y1=Math.max(a.a.y,a.b.y,a.e.y,a.d.y)+10;
    return{flowers,art}}
  const get=k=>beds.get(k)||beds.set(k,bed(k)).get(k),near=(a,b)=>{const o=[];for(let k=0;k===0||g.day(k-1)<g.end-1;k++)if((k<2?-1e9:g.y(g.day(k-1))-60)<b&&g.y(g.day(k+1))+60>a)o.push(get(k));return o};
  return{flowers:(a,b)=>near(a,b).flatMap(b=>b.flowers).filter(f=>f.y>=a&&f.y<b),art:(a,b)=>near(a-150,b+150).flatMap(b=>b.art).filter(p=>p.y1>a&&p.y0<b)}}
/* The place for a label of w by h beside the day n: near it, and clear of the stem, of the days, of the other labels and, if possible, of the grass. */
export function place(g,{W,turf},n,w,h,taken,near=24){
  const x=g.x(n),y=g.y(n),line=[];for(let i=n-6;i<=n+6;i+=.2)line.push({x:g.x(i),y:g.y(i),r:Math.abs(i-Math.round(i))<.09?17:g.w(i)+2});let best=null;
  for(let dy=-h/2-70;dy<=h/2+70;dy+=7)for(let dx=-w/2-60;dx<=w/2+60;dx+=10){const b={x:x+dx,y:y+dy,w,h};if(b.x-w/2<10||b.x+w/2>W-10)continue;const d=far(b,x,y);let cost=Math.abs(d-near)*1.4+(dy>0?4:0)+Math.max(0,turf-b.y+h/2)*.35+Math.abs(dx)*.02;if(d<near-4)continue;for(const q of line){const f=far(b,q.x,q.y)-q.r;if(f<9)cost+=(9-f)*3}for(const t of taken){const gx=Math.abs(b.x-t.x)-(w+t.w)/2,gy=Math.abs(b.y-t.y)-(h+t.h)/2;if(gx<8&&gy<8)cost+=200}if(!best||cost<best.cost)best={cost,...b}}
  return best}
