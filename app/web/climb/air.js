// The air around the plant on the PC: petals that come out of the clouds and sink slowly over the whole window, and at night stars that twinkle. climb.js gives two elements that fill the window, one behind the plant and one in front of it. With petals:false only the stars, for the phone: one picture, and eight times a second a few of them change their light. No frames run, so it costs next to nothing.
const PETALS=[[640,0,128,201,1],[0,0,197,202,1],[199,0,148,201,4],[770,0,123,202,4],[105,409,92,202,5],[501,0,137,202,0],[912,409,57,202,1],[0,205,117,202,3],[776,409,72,117,2],[699,205,107,202,0],[701,409,73,201,5],[199,409,91,201,5],[588,205,109,171,0],[914,205,103,202,6],[546,409,75,201,6],[385,409,79,201,6],[292,409,91,146,2],[349,0,150,203,2],[357,205,115,202,0],[895,0,119,202,0],[623,409,76,88,2],[0,409,103,158,3],[119,205,120,142,0],[474,205,112,140,5],[241,205,114,201,0],[466,409,78,111,1],[850,409,60,92,2],[808,205,104,108,2]];   // the petals in petals.webp, made by cut.py: x, y, width, height, colour
const ROOM=208,CELL=54,EDGE=70,FRONT=.13;                                     // pixels from petal to petal and from star to star, how far outside the window a petal turns round, the part of the petals in front of the plant
const PLAIN='.cl-month,.cl-me span,.cl-from,.cl-more,.cl-top h2,.cl-top p',SLIP='.cl-label.on,.cl-note';   // text without paper under it, and with
const far=(a,b,size)=>{const d=(a-b)%size;return d>size/2?d-size:d<-size/2?d+size:d},soft=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},chance=s=>()=>(s=s*16807%2147483647)/2147483647;
const sheet=(w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h;return[o,o.getContext('2d')]};
/* Two drawings for the stars, at z pixels for one: a soft point, and a star with four long points. */
function sparks(tint,z){
  const[a,x]=sheet(8*z,8*z),[b,y]=sheet(48*z,64*z),ball=(c,X,Y,r,list)=>{const g=c.createRadialGradient(X,Y,0,X,Y,r);for(const[t,o]of list)g.addColorStop(t,`rgba(${tint},${o})`);c.fillStyle=g;c.fillRect(X-r,Y-r,2*r,2*r)};
  x.scale(z,z);ball(x,4,4,4,[[0,1],[.28,1],[.44,.24],[1,0]]);y.scale(z,z);ball(y,24,32,15,[[0,.34],[.3,.1],[1,0]]);ball(y,24,32,3.6,[[0,1],[.4,1],[.62,.4],[1,0]]);
  for(const[X,Y]of[[0,30],[0,-30],[19,0],[-19,0]]){const g=y.createLinearGradient(24,32,24+X,32+Y),q=Y?1.05:0,p=X?1.05:0;g.addColorStop(0,`rgba(${tint},1)`);g.addColorStop(.35,`rgba(${tint},.6)`);g.addColorStop(1,`rgba(${tint},0)`);y.fillStyle=g;y.beginPath();y.moveTo(24-q,32-p);y.lineTo(24+X,32+Y);y.lineTo(24+q,32+p);y.fill()}
  return[a,b]}
export function air({back,front,dark,still,clouds,petals=true}){
  const r=chance(77),between=(a,b)=>a+(b-a)*r(),FULL='position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;',boxes=(petals?[back,front]:[]).map(e=>{const d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText=FULL+'overflow:hidden;contain:strict';e.append(d);return d});   // for the petals
  let W=0,H=0,z=1,frame=0,beat=0,last=0,time=0,Y=null,seen=0,gone=false,ready=false,bag=[],all=[],texts=[],looked=-1;
  /* ---------- petals ---------- */
  const pic=new Image();
  /* The next picture: all of them come once before one comes again, and the same colour is never close by. */
  const next=p=>{if(bag.length<9)bag.push(...PETALS.map((q,i)=>[r(),i]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]));let at=0,best=-1;for(let i=0;i<8;i++){let m=1e9;for(const o of all)if(o!==p&&PETALS[o.k][4]===PETALS[bag[i]][4])m=Math.min(m,far(o.x,p.x,W+2*EDGE)**2+far(o.y,p.y,H+2*EDGE)**2);if(m>best+4e3){best=m;at=i}}return bag.splice(at,1)[0]};
  /* One petal gets a picture, painted once at its own size, so it stays sharp and costs nothing later. Far ones are a little soft. */
  const paint=p=>{const[X,Yy,w,h]=PETALS[p.k],s=p.l/h,q=Math.min(z*1.15,1/s),c=p.e,x=p.c,b=Math.max(0,.34-p.z)*2,W0=w*s+6,H0=h*s+6;c.width=Math.round(W0*q);c.height=Math.round(H0*q);c.style.width=(p.w=W0)+'px';c.style.height=(p.h=H0)+'px';x.imageSmoothingQuality='high';if(b)x.filter=`blur(${(b*q).toFixed(2)}px)`;x.drawImage(pic,X,Yy,w,h,3*q,3*q,w*s*q,h*s*q)};
  const shape=p=>{p.k=next(p);p.l=(p.f?between(52,70):21+40*p.z**1.15)*between(.92,1.08);p.l=Math.min(p.l,PETALS[p.k][3]*.6);p.v=(p.f?between(38,48):15+27*p.z)*between(.88,1.12);p.a=r()*6.283;p.s=between(.5,.95)*(1.15-p.z*.35);p.b=between(9,24)*(.5+p.z*.7);p.r=r()*6.283;p.d=between(.05,.2)*(r()<.5?-1:1);p.t=r()*6.283;p.u=between(.28,.75)*(r()<.5?-1:1);p.q=between(-.5,.5)+(r()<.3?1.57:0);if(ready)paint(p)};
  /* A petal that comes back at the other end gets a new shape and the emptiest of eight places. */
  const again=p=>{let best=-1,at=p.x;for(let i=0;i<8;i++){const x=between(-EDGE*.4,W+EDGE*.4);let m=1e9;for(const o of all)if(o!==p)m=Math.min(m,far(o.x,x,W+2*EDGE)**2+far(o.y,p.y,H+2*EDGE)**2);if(m>best){best=m;at=x}}p.x=at;shape(p)};
  const many=()=>Math.min(120,Math.max(10,Math.round(W*H/ROOM**2)));
  const fill=()=>{
    const n=many(),f=Math.round(n*FRONT);while(all.length>n)all.pop().e.remove();
    for(let i=all.length;i<n;i++){const[e,c]=sheet(1,1),p={e,c,f:0,o:-1,g:0,z:(i*.618034+.31)%1,x:((i*.7548777+.5)%1)*(W+EDGE)-EDGE/2+between(-20,20),y:((i*.5698403+.5)%1)*(H+2*EDGE)-EDGE+between(-20,20)};e.style.cssText='position:absolute;left:0;top:0;will-change:transform;opacity:0';shape(p);all.push(p)}
    const order=[...all].sort((a,b)=>b.z-a.z);order.forEach((p,i)=>{const was=p.f;p.f=i<f?1:0;if(was!==p.f)shape(p)});for(const p of order.reverse())boxes[p.f].append(p.e)};
  /* Where text stands now. All petals drift around it, petals behind only around text without a slip. One in front that comes too close all the same grows faint. */
  const look=()=>{texts=[];for(const[q,slip]of[[PLAIN,0],[SLIP,1]])for(const e of(back.closest('dialog')||document).querySelectorAll(q)){const b=e.getBoundingClientRect();if(b.width&&b.bottom>-300&&b.top<H+300)texts.push({x:b.left,y:b.top,r:b.right,b:b.bottom,slip,on:e.closest('.cl-scroll')?Y||0:null})}};
  const clear=(p,x,y,dt)=>{let o=1,g=0;const R=p.l*.55;for(const t of texts){if(t.slip&&!p.f)continue;const Yy=y+(t.on===null?0:(Y||0)-t.on),d=Math.hypot(x-Math.min(t.r,Math.max(t.x,x)),Yy-Math.min(t.b,Math.max(t.y,Yy)))-R;if(d>190)continue;if(p.f)o=Math.min(o,soft(2,40,d));if(Yy<t.b+R)g+=80*Math.min(1,1-d/190)*(x<(t.x+t.r)/2?-1:1)}p.g+=(g-p.g)*Math.min(1,dt*2.5);p.x+=p.g*dt;return o};
  const place=(p,under,dt)=>{
    const x=p.x+Math.sin(p.a)*p.b,o=clear(p,x,p.y,dt)*(under>0?soft(under-34,under+56,p.y):1),t=p.r+.45*Math.sin(p.a+.7),c=Math.cos(p.t-.3*Math.sin(2*p.t)),k=(c<0?-1:1)*Math.sqrt(c*c*.955+.045),A=Math.cos(t),B=Math.sin(t),C=Math.cos(p.q),S=Math.sin(p.q);
    const a=C*C*k+S*S,b=C*S*(k-1),d=S*S*k+C*C;                                 // thinner along its own axis q, then turned by t
    if(Math.abs(o-p.o)>.004||(o===0||o===1)&&o!==p.o)p.e.style.opacity=(p.o=o).toFixed(3);
    if(o||p.o)p.e.style.transform=`matrix(${(A*a-B*b).toFixed(4)},${(B*a+A*b).toFixed(4)},${(A*b-B*d).toFixed(4)},${(B*b+A*d).toFixed(4)},${(x-p.w/2).toFixed(2)},${(p.y-p.h/2).toFixed(2)})`};
  const fall=(dt,move)=>{
    const n=all.length,wind=5*Math.sin(time*.11)+4*Math.sin(time*.047+1),w=W+2*EDGE,h=H+2*EDGE,R=ROOM*1.5;
    for(let i=0;i<n;i++){const p=all[i];for(let j=i+1;j<n;j++){const o=all[j],dy=far(p.y,o.y,h);if(dy>R||dy<-R)continue;const dx=far(p.x,o.x,w),d=Math.hypot(dx,dy);if(d<R&&d){const g=dt*(PETALS[p.k][4]===PETALS[o.k][4]?130:65)*(1-d/R)**2/d;p.x+=dx*g;o.x-=dx*g;p.y+=dy*g*.5;o.y-=dy*g*.5}}}
    for(const p of all){
      p.a+=p.s*dt;p.t+=p.u*dt*(1+.5*Math.sin(p.a*.7));p.r+=p.d*dt;p.y+=p.v*dt*(1+.34*Math.cos(2*p.a))-move*(p.f?1.1:.1+.34*p.z);p.x+=wind*dt*(.4+p.z*.6);
      if(p.x<-EDGE)p.x+=w;else if(p.x>W+EDGE)p.x-=w;if(p.y>H+EDGE){p.y-=h;again(p)}else if(p.y<-EDGE){p.y+=h;again(p)}}};
  /* ---------- stars ---------- */
  let sky,ink,stars=[],kinds,tall=0,turn=0,shown=0;
  const seed=()=>{
    if(!sky){[sky,ink]=sheet(1,1);sky.setAttribute('aria-hidden','true');sky.style.cssText=FULL;back.prepend(sky)}
    sky.width=Math.round(W*z);sky.height=Math.round(H*z);kinds=['255,250,238','255,240,206','255,226,160'].map(t=>sparks(t,z));tall=Math.ceil(H/CELL+1)*CELL;const q=chance(9);stars=[];
    for(let y=0;y<tall;y+=CELL)for(let x=0;x<W;x+=CELL){const big=q()<(petals?.06:.042),on=q()<.84,s={big,x:x+6+q()*(CELL-12),y:y+6+q()*(CELL-12),k:kinds[q()<.45?0:q()<.6?1:2][big?1:0],m:big?(petals?.85:.4)+q()*(petals?.65:.24):(petals?.44:.32)+q()**2*(petals?.56:.38),o:big?.72+q()*.28:(petals?.5:.3)+q()*(petals?.5:.6),lo:big?.16+q()*.24:.12+q()*.5,w:6.283/(2+q()*5),a:q()*6.283,v:6.283/(3.1+q()*6),c:q()*6.283};if(on||big)stars.push(s)}
    const B=stars.filter(s=>s.big);stars=stars.filter(s=>s.big?!B.some(b=>b!==s&&b.x>s.x-1&&Math.hypot(b.x-s.x,b.y-s.y)<CELL*1.6):!B.some(b=>Math.abs(b.x-s.x)<26&&Math.abs(b.y-s.y)<34));sky.seen=NaN};
  /* On the PC a third of the small stars is painted again each time: their light changes so slowly that nobody can see it. On the phone the same quarter moves, and the others stand still. */
  const shine=()=>{
    const off=petals?(Y||0)*.045:0,every=Math.abs(off-sky.seen)<.02;if(!every){ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,sky.width,sky.height);sky.seen=off}ink.setTransform(z,0,0,z,0,0);turn=(turn+1)%3;
    stars.forEach((s,i)=>{const calm=still||!petals&&!s.big&&i%4;if(every&&(calm||petals&&!s.big&&i%3!==turn))return;const g=calm?.6:(.5+.5*Math.sin(time*s.w+s.a))*(.78+.22*Math.sin(time*s.v+s.c)),y=((s.y-sky.seen*(s.big?1.5:1))%tall+tall)%tall,w=s.big?24*s.m:4*s.m*1.6,h=s.big?32*s.m:w;
      for(const Yy of y>tall-32?[y,y-tall]:[y]){if(Yy>H+32)continue;if(every)ink.clearRect(s.x-w-1,Yy-h-1,2*w+2,2*h+2);const e=s.big?.74+.26*g:1;ink.globalAlpha=s.o*(s.lo+(1-s.lo)*g);ink.drawImage(s.k,s.x-w*e,Yy-h*e,2*w*e,2*h*e)}})};
  /* ---------- time ---------- */
  const step=dt=>{
    time+=dt;const y=Y??0,cap=3000*dt||1,move=cap*Math.tanh((y-seen)/cap);seen=y;if(ready){if(time-looked>.25||looked<0){looked=time;look()}const under=clouds?.()||0;if(dt)fall(dt,move);for(const p of all)place(p,under,dt)}
    if(dark&&(move||time-shown>.05||!dt)){shown=time;shine()}};
  const run=now=>{frame=requestAnimationFrame(run);const dt=(now-last)/1000;if(dt<.0105&&Y===seen)return;last=now;step(Math.min(.05,Math.max(.001,dt)))};   // a fast screen does not need more than about 80 pictures a second
  const rest=()=>{cancelAnimationFrame(frame);clearInterval(beat)};
  const start=()=>{rest();if(gone||document.hidden)return;if(!petals){if(dark&&W){sky.seen=NaN;shine();if(!still)beat=setInterval(()=>{time+=.125;shine()},125)}return}if(still)return look(),step(0);last=performance.now();frame=requestAnimationFrame(run)};
  const size=()=>{
    const w=back.clientWidth,h=back.clientHeight,d=Math.min(2,Math.max(1,devicePixelRatio||1));if(!w||!h||w===W&&h===H&&d===z)return;const sharp=d!==z;if(W)for(const p of all){p.x*=w/W;p.y*=h/H}W=w;H=h;z=d;looked=-1;
    if(petals){fill();if(sharp&&ready)all.forEach(paint)}if(dark){seed();shine()}if(still)start()};
  const hide=()=>document.hidden?rest():start();
  size();start();document.addEventListener('visibilitychange',hide);
  if(petals){pic.src='/climb/petals.webp';pic.decode().then(()=>{if(gone)return;ready=true;all.forEach(paint);if(still)return start();look();for(const b of boxes)b.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'})},()=>{})}
  return{scroll(y){if(Y===null)seen=y;Y=y;if(still&&petals)looked=-1,step(0)},size,stop(){gone=true;rest();document.removeEventListener('visibilitychange',hide);for(const e of[...boxes,sky])e?.remove();all=[];stars=[]}}}
