// Your climb: a plant that grows one step a day, from the grass up into the clouds. Each day is a circle on its stem, full of light when you listened, and milestones are its flowers.
import {A,$,$$,esc,ic,api,dialog} from '/core.js';import {moving} from '/glass.js';import {T} from '/lang.js';import {day,big,tongue,MONTHS} from '/graphs.js';import {oneDay} from '/climb/day.js';
const STEP=76,TILE=STEP*6,AHEAD=17,BEND=5,GATE=150,GAP=27,PAD=10;              // pixels for a day, for one drawn piece, days to come, days from one side to the other, how far the clouds give way, room around a circle, edge of the screen
/* ---------- where everything stands ---------- */
/* The plant as numbers. Each day always gets the same place, so the plant looks the same at every visit. The painter below uses this too, in a thread of its own, so nothing from outside may be used here. n: the number of the day, 1 is the first. y goes up from the ground. */
const shape=c=>{
  const hash=(n,k)=>{let t=Math.imul(n*7919^k*104729,2654435761);t^=t>>>15;t=Math.imul(t,2246822519);t^=t>>>13;return(t>>>0)/4294967296},
    noise=(x,k)=>{const i=Math.floor(x),t=x-i,e=t*t*(3-2*t);return(hash(i,k)*(1-e)+hash(i+1,k)*e)*2-1},near=a=>(a%360+540)%360-180,
    soft=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},far=k=>(k&1?-1:1)*c.W*(c.W<400?.27:.285)*(.93+.12*hash(k,3)),Q=.74,M=Math.asin(Q),end=c.N+c.F+.7;
  const g={hash,noise,soft,end,side:k=>k&1?1:-1,out:n=>-g.side(Math.round(n/c.bend)),over:n=>g.out(n)*(g.x(n+.5)-g.x(n-.4))>12,y:n=>c.base+(n-1)*c.step,n:y=>1+(y-c.base)/c.step,
    x:n=>{const k=Math.floor(n/c.bend),t=n/c.bend-k,e=(1-Math.asin(Q*Math.cos(Math.PI*t))/M)/2,w=far(k)*(1-e)+far(k+1)*e+noise(n*.6,5)*4+noise(n*1.5,6)*1.2;return c.W/2+w*soft(-2.5,1.6,n)},
    /* Half the thickness: strong below, a thread at the tip. */
    w:n=>{const age=Math.max(0,end-n);return Math.min(8.6,1.5+age*.27)+Math.exp(-Math.max(0,n+1)/6)*Math.min(4,.9+c.N*.16)},
    /* How a picture has to be turned, so that it grows from its stalk in one direction. It is mirrored when that needs less turning. */
    turn:(s,dir,size)=>{const a=near(dir-s.a),b=near(dir-180+s.a),flip=Math.abs(b)<Math.abs(a),z=size/Math.max(s.w,s.h);return{r:flip?b:a,flip,w:s.w*z,h:s.h*z}},
    /* Does a picture that grows from x, y lie on one of these boxes? A box: its middle x, y and its size w, h. Its outline is asked in 24 rows (outline.js). */
    on:(s,x,y,t,boxes,pad=3)=>{const R=Math.hypot(t.w,t.h),near=s.o?boxes.filter(b=>Math.abs(b.x-x)<b.w/2+R&&Math.abs(b.y-y)<b.h/2+R):[];if(!near.length)return false;const C=Math.cos(t.r*Math.PI/180),Z=Math.sin(t.r*Math.PI/180),e=pad+Math.max(t.w,t.h)/48;
      for(let j=0;j<24;j++)if(s.o[j*2]!=='.')for(let i=parseInt(s.o[j*2],36);i<=parseInt(s.o[j*2+1],36);i++){const X=((i+.5)/24-s.x)*t.w*(t.flip?-1:1),Y=((j+.5)/24-s.y)*t.h,a=x+X*C-Y*Z,b=y-X*Z-Y*C;if(near.some(q=>Math.abs(a-q.x)<q.w/2+e&&Math.abs(b-q.y)<q.h/2+e))return true}return false},
    /* The branch that fills a bend without a milestone. */
    spray:k=>{const n=k*c.bend,s=g.side(k),h=j=>hash(k,j);if(n-2<.6||n>end-1)return null;const from=n-1.5+(h(11)-.5)*.16,x=g.x(from),y=g.y(from),room=(s<0?x:c.W-x)-30,reach=Math.min(room*.72,205)*(.9+.14*h(12)),young=.66+.34*soft(c.N+c.F,c.N-4,n),big=h(16)<.38&&!c.months.some(m=>Math.abs(m-from)<.7);
      const a={x,y},b={x:x+s*reach*.6,y:y-6+h(14)*18},d=big?{x:x+s*42,y:y+15}:{x:x+s*reach*.84,y:y+92+h(13)*46};return{k,n,s,from,a,b,d,young,dir:Math.atan2(-(d.y-b.y),d.x-b.x)*180/Math.PI,kind:big?'sprays':h(16)<.78?'blossoms':'buds',pick:big?[0,0,.4,.7][Math.floor(h(17)*4)]:h(17),size:(big?190:66)*(.94+h(18)*.16)*young}}};
  /* On a computer the stem goes from one side of the window to the other, and the days stand on it in even steps along the way. k: the number of a bend, 0 is the foot of the stem. */
  if(c.wide){
    const{swing,rise,first,days,start}=c.wide,q=.66,m=Math.asin(q),e=v=>(1-Math.asin(q*Math.cos(Math.PI*v))/m)/2,X=k=>k<1?c.W/2:c.W/2+(k&1?1:-1)*swing*(.96+.07*hash(k,3)),K=k=>k<1?1+k*start:1+start+(k-1)*days,Y=k=>c.base+(k<1?k:1)*first+Math.max(0,k-1)*rise,
      way=(x,y)=>{const T=[0];for(let i=1;i<=240;i++)T.push(T[i-1]+Math.hypot(y/240,x*(e(i/240)-e((i-1)/240))));return T.map(t=>t/T[240])},W0=way(X(1)-X(0),first),W1=way(swing*1.99,rise),
      at=n=>{const k=n<1+start?Math.floor((n-1)/start):1+Math.floor((n-1-start)/days),t=(n-K(k))/(K(k+1)-K(k));if(k<0)return[k,t];const T=k?W1:W0;let a=0,b=240;while(b-a>1){const i=a+b>>1;T[i]<=t?a=i:b=i}return[k,(a+(t-T[a])/(T[b]-T[a]))/240]};
    g.day=K;g.y=n=>{const[k,v]=at(n);return Y(k)+(Y(k+1)-Y(k))*v};g.x=n=>{const[k,v]=at(n);return X(k)+(X(k+1)-X(k))*e(v)+noise(n*.5,5)*7+noise(n*1.4,6)*2};
    g.n=y=>{const k=y<Y(1)?Math.floor((y-c.base)/first):1+Math.floor((y-Y(1))/rise),v=(y-Y(k))/(Y(k+1)-Y(k)),T=k?W1:W0;if(k<0)return K(k)+v*start;const i=Math.min(239,v*240|0);return K(k)+(T[i]+(T[i+1]-T[i])*(v*240-i))*(K(k+1)-K(k))};
    g.w=n=>{const age=Math.max(0,end-n);return Math.min(11,2.4+age*.36)+Math.exp(-Math.max(0,n+1)/6)*Math.min(5,1.2+c.N*.18)}}
  return g};
/* ---------- the painter ---------- */
/* Draws one piece of the plant: the stem, the branches with their leaves, tendrils and insects. */
const painter=shape=>{
  let c,g,S,F,K,k0,X;const css=(a,o)=>`rgba(${a},${o})`,rad=Math.PI/180;
  const at=(p,o)=>[p.x+p.u*p.w*o,p.y+p.v*p.w*o];
  function sides(P){const n=P.length;for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],l=Math.hypot(b.x-a.x,b.y-a.y)||1;P[i].u=-(b.y-a.y)/l;P[i].v=(b.x-a.x)/l}}
  const sheet=(w,h)=>{const o=new OffscreenCanvas(Math.ceil(w),Math.ceil(h)),x=o.getContext('2d');x.imageSmoothingQuality='high';return[o,x]},thin={};
  function strips(x,s,w,y0,y1,k){const B=S[s.f],h=s.h/k,W=w*.84/s.s;x.save();x.scale(-1,1);x.translate((W-w)/2,0);for(let b=Math.floor(y0/h);b*h<y1;b++)x.drawImage(B,-W,y1-(b+1)*h,W,h);x.restore()}      // straight strips from an old plate, one above the other. k: strip pixels for one pixel. Mirrored, so the light comes from the left as on the flowers.
  /* Bark below, green above, and the youngest part at the tip. They are put together as a straight strip, and then each pixel of the stem looks up its color there, so the edge stays clean in every bend. */
  function trunk(k){
    const z=c.dpr,H=c.tile,a0=k*H-24,a1=a0+H+48,far=c.wide?y=>g.n(y)*c.gap:y=>y,y0=far(a0),y1=far(a1),wide=c.wide?140:60,rows=Math.ceil((y1-y0)*z),[o,x]=sheet(wide,rows),part=(f,to,n0,n1)=>{to.save();to.scale(1,z);strips(to,f,wide,y0,y1,c.wide?f.w/25:4.2);if(n1){to.globalCompositeOperation='destination-in';const G=to.createLinearGradient(0,y1-y0,0,0);for(let i=0;i<=8;i++)G.addColorStop(i/8,`rgba(0,0,0,${g.soft(n0,n1,c.wide?(y0+(y1-y0)*i/8)/c.gap:g.n(y0+(y1-y0)*i/8))})`);to.fillStyle=G;to.fillRect(0,0,wide,y1-y0)}to.restore()};
    part(c.N>12?K.old:K.green,x);for(const[f,a,b]of[...c.N>12?[[K.green,2.5,10]]:[],[K.young,g.end-17,g.end-5]])if(g.n(a1)>a){const[q,y]=sheet(wide,rows);part(f,y,a,b);x.drawImage(q,0,0)}
    const D=x.getImageData(0,0,wide,rows).data,N=(a1-a0)*2+1,A=new Float32Array(N),M=new Float32Array(N),R=new Float32Array(N),Z=new Float32Array(N);for(let i=0;i<N;i++){const n=g.n(a0+i/2);A[i]=g.x(n);M[i]=(g.x(g.n(a0+i/2+.5))-g.x(g.n(a0+i/2-.5)));R[i]=g.w(n);Z[i]=far(a0+i/2)}
    const[O,t]=sheet(X.canvas.width,X.canvas.height),I=t.createImageData(O.width,O.height),B=I.data,see=(T,y)=>{const i=Math.min(N-2,Math.max(0,(y-a0)*2)),j=i|0;return T[j]+(T[j+1]-T[j])*(i-j)};
    for(let r=0;r<O.height;r++){
      const y=k0-(r+.5)/z;if(y<c.foot||g.n(y)>g.end)continue;const x0=see(A,y),m0=see(M,y),span=(see(R,y)*1.25+1)*Math.sqrt(1+m0*m0),q1=Math.min(O.width-1,Math.ceil((x0+span+c.over)*z));
      for(let q=Math.max(0,Math.floor((x0-span+c.over)*z));q<=q1;q++){
        const p=(q+.5)/z-c.over;let f=y+(p-x0)*m0/(1+m0*m0),m=see(M,f);f+=((p-see(A,f))*m+y-f)/(1+m*m);m=see(M,f);const e=((p-see(A,f))-(y-f)*m)/Math.sqrt(1+m*m),w=see(R,f)*2/.84,u=(.5+e/w)*wide-.5,v=Math.min(rows-2,Math.max(0,(y1-(c.wide?see(Z,f):f))*z-.5)),j=v|0,b=v-j,taps=Math.max(1,Math.round(wide/w/z));let cr=0,cg=0,cb=0,ca=0;
        for(let h=0;h<taps;h++){const U=u+((h+.5)/taps-.5)*wide/w/z,i=Math.floor(U),a=U-i;for(let d=0;d<4;d++){const X=i+(d&1);if(X<0||X>=wide)continue;const s=((j+(d>>1))*wide+X)*4,l=(d&1?a:1-a)*(d>>1?b:1-b)*D[s+3];cr+=D[s]*l;cg+=D[s+1]*l;cb+=D[s+2]*l;ca+=l}}
        if(ca<1)continue;const s=(r*O.width+q)*4;B[s]=cr/ca*.86;B[s+1]=cg/ca*.96;B[s+2]=cb/ca+4;B[s+3]=ca/taps}}
    t.putImageData(I,0,0);X.save();X.setTransform(1,0,0,1,0,0);X.drawImage(O,0,0);X.restore()}
  /* A thin branch: slices of the green strip, cut out along a clean edge. */
  function branch(P,seed){
    sides(P);const z=c.dpr,t=thin.o||=(()=>{const k=K.green.w/16,[o,x]=sheet(16*z,K.green.h/k*z);x.scale(z,z);strips(x,K.green,16,0,K.green.h/k,k);return o})(),xs=P.map(p=>p.x),ys=P.map(p=>p.y),ax=Math.min(...xs)-6,ay=Math.min(...ys)-6,[o,x]=sheet((Math.max(...xs)+6-ax)*z,(Math.max(...ys)+6-ay)*z);x.scale(z,z);x.translate(-ax,-ay);const v=t.height*(.96-g.hash(seed,77)*.3);
    for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],d=Math.hypot(b.x-a.x,b.y-a.y),w=(a.w+b.w)/.74;x.save();x.translate(a.x,a.y);x.rotate(Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2);x.drawImage(t,0,(v-(i+1)*3*z+t.height*9)%(t.height-3*z),t.width,3*z,-w/2,-d-.5,w,d+1);x.restore()}
    const L=new Path2D();P.forEach((p,i)=>L[i?'lineTo':'moveTo'](...at(p,1)));[...P].reverse().forEach(p=>L.lineTo(...at(p,-1)));L.closePath();x.globalCompositeOperation='destination-in';x.fill(L);x.globalCompositeOperation='source-over';x.strokeStyle=css(c.ink,.62);x.lineWidth=.6;x.lineJoin='round';x.stroke(L);X.drawImage(o,ax,ay,o.width/z,o.height/z)}
  const curve=(a,b,d,w0,w1)=>{const L=[],m=Math.max(8,Math.round(Math.hypot(d.x-a.x,d.y-a.y)/2));for(let i=0;i<=m;i++){const t=i/m,s=1-t;L.push({x:s*s*a.x+2*s*t*b.x+t*t*d.x,y:s*s*a.y+2*s*t*b.y+t*t*d.y,w:w0+(w1-w0)*t})}return L};
  const put=(s,x,y,dir,size)=>{const B=S[s.f];if(!B)return;const t=g.turn(s,dir,size);X.save();X.translate(x,y);X.rotate(t.r*rad);if(t.flip)X.scale(-1,1);X.imageSmoothingQuality='high';X.drawImage(B,-s.x*t.w,-s.y*t.h,t.w,t.h);X.restore()};
  const fit=(s,x,y,dir,size)=>[1,.8,.62].find(q=>!g.on(s,x,k0-y,g.turn(s,dir,size*q),c.names))||0;                // no leaf lies on the name of a month: it becomes smaller, or stays away
  const pick=(L,h)=>L[Math.floor(h*L.length)%L.length],deg=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)/rad,stem=n=>({x:g.x(n),y:k0-g.y(n)}),down=p=>({x:p.x,y:k0-p.y});
  const some=(s,x,y,dir,size)=>{const q=fit(s,x,y,dir,size);if(q)put(s,x,y,dir,size*q)};
  function leaf(p,dir,size,seed){                                                // a leaf on a short stalk
    const s=pick(F.leaves,g.hash(seed,81));size*=fit(s,p.x+Math.cos(dir*rad)*size*.13,p.y+Math.sin(dir*rad)*size*.13+size*.013,dir,size);if(!size)return;const l=size*.13,t={x:p.x+Math.cos(dir*rad)*l,y:p.y+Math.sin(dir*rad)*l+l*.1};branch(curve(p,{x:(p.x+t.x)/2,y:(p.y+t.y)/2+2},t,1.7,1.2),seed);put(s,t.x,t.y,dir,size)}
  function bloom(p,dir,size,seed){                                               // a small blossom on its stalk
    const s=pick(F.blossoms,g.hash(seed,82));size*=fit(s,p.x+Math.cos(dir*rad)*size*.75,p.y+Math.sin(dir*rad)*size*.75,dir,size);if(!size)return;const l=size*.75,t={x:p.x+Math.cos(dir*rad)*l,y:p.y+Math.sin(dir*rad)*l};branch(curve(p,{x:(p.x+t.x)/2,y:(p.y+t.y)/2+7},{x:t.x+Math.cos(dir*rad)*size*.2,y:t.y+Math.sin(dir*rad)*size*.2},1.6,1.2),seed);put(s,t.x,t.y,dir,size)}
  /* A branch with leaves. What opens at its end stands on the page itself, because it moves in the wind. */
  function spray(k){
    const s=g.spray(k);if(!s)return;if(s.kind==='sprays')return branch(curve(down(s.a),{x:s.a.x+s.s*22,y:k0-s.a.y+2},{x:s.d.x+s.s*8,y:k0-s.d.y-3},2.8,2.1),k+500);const h=j=>g.hash(k,j),P=curve(down(s.a),down(s.b),down(s.d),2.9,1.3),m=4,on=t=>P[Math.round(t*(P.length-1))],tan=t=>deg(on(Math.max(0,t-.06)),on(Math.min(1,t+.06)));
    for(let i=0;i<m;i++){const t=.3+.52*i/(m-1),z=(i+k)&1?1:-1;leaf(on(t),tan(t)+z*(48+h(20+i)*20),(98-i*10+h(30+i)*16)*s.young,k*50+i)}branch(P,k+500);
    if(s.n<c.N&&h(41)<.3){const walks=h(41)<.14,i=pick(F.insects.filter(i=>walks===/3|4/.test(i.f)),h(42)),t=.24;if(walks)some(i,on(t).x,on(t).y-2,i.a===-90?tan(t)+s.s*-90:tan(t),30);else some(i,s.s<0?c.W*(.1+h(43)*.08):c.W*(.9-h(43)*.08),k0-g.y(s.n-2.4),-90+(h(44)-.5)*50,38)}}
  /* On a computer wide.js has planned everything that grows on the stem. */
  const line=()=>{X.strokeStyle=css(c.line,.9);X.lineWidth=1.1;for(const[x1,y1,x2,y2]of c.leads){X.beginPath();X.moveTo(x1,k0-y1);X.lineTo(x2,k0-y2);X.stroke()}};
  const bow=p=>{const[a,b,e,d]=[p.a,p.b,p.e,p.d].map(down),l=Math.hypot(b.x-a.x,b.y-a.y)+Math.hypot(e.x-b.x,e.y-b.y)+Math.hypot(d.x-e.x,d.y-e.y),m=Math.max(8,Math.round(l/2.4)),L=[];for(let i=0;i<=m;i++){const t=i/m,s=1-t,A=s*s*s,B=3*s*s*t,C=3*s*t*t,D=t*t*t;L.push({x:A*a.x+B*b.x+C*e.x+D*d.x,y:A*a.y+B*b.y+C*e.y+D*d.y,w:p.w0+(p.w1-p.w0)*t})}return L};
  function meadow(k,L,o){
    const draw=p=>{const q=p.x!==undefined&&{x:p.x,y:k0-p.y};if(p.k==='branch')branch(bow(p),p.seed);else if(p.k==='leaf')leaf(q,p.dir,p.z,p.seed);else if(p.k==='tendril')some(pick(K.tendrils,g.hash(p.seed,92)),q.x,q.y,p.dir,p.z);else if(p.k==='bloom')bloom(q,p.dir,p.z,p.seed);else{const s=pick(F.insects,g.hash(p.seed,42));some({...s,x:.5,y:.5},q.x,q.y,p.dir,p.z)}};
    for(const p of L)if(!p.front&&p.k!=='branch')draw(p);for(const p of L)if(p.k==='branch')draw(p);trunk(k);for(const p of L)if(p.front)draw(p);line();return o.transferToImageBitmap()}
  function tile(k,L){
    const H=c.tile,o=new OffscreenCanvas(Math.round((c.W+2*c.over)*c.dpr),Math.round(H*c.dpr));X=o.getContext('2d');X.scale(c.dpr,c.dpr);X.translate(c.over,0);k0=(k+1)*H;if(c.wide)return meadow(k,L,o);const lo=g.n(k*H),hi=g.n(k0);
    for(let i=Math.floor((lo-4)/c.bend);i<=Math.ceil((hi+4)/c.bend);i++)if(!c.full.includes(i))spray(i);
    for(const f of c.stalks)if(f.n>lo-5&&f.n<hi+5){                              // the stalk of a flower, with two leaves of its own
      const a=stem(f.n),d=down(f),P=curve(a,{x:a.x+(d.x-a.x)*.62,y:a.y+(d.y<a.y?6:26)},d,3.1,2.1);
      for(const[t,z]of[[.42,1],[.68,-1]]){const i=Math.round(t*(P.length-1));leaf(P[i],deg(P[i-3],P[i])+z*(58+g.hash(f.k,z+50)*14),62+g.hash(f.k,z+52)*16,f.k*7+z+900)}branch(P,f.k+700)}
    /* Between two days, on the outer side: a leaf, a small blossom or a tendril. It points away from the way of the stem, so no day is hidden. */
    const nodes=[];for(let i=Math.max(0,Math.floor(lo)-2);i<=Math.min(Math.ceil(hi)+2,g.end-1);i++)nodes.push(i);
    const one=(i,front)=>{
      const h=j=>g.hash(i,j),kind=h(102);if((h(101)<.5)!==front||kind<.14||c.free.includes(i))return;const n=i+.5+(h(103)-.5)*.16,s=g.out(n),p=stem(n),off=Math.abs(n/c.bend-Math.round(n/c.bend))*c.bend,A=g.over(n)?10-h(104)*26:-26-h(104)*32,dir=s>0?A:180-A,age=.55+.45*g.soft(0,12,g.end-n);
      if(kind<.3&&i>1&&off>.9)some(pick(K.tendrils,h(92)),p.x,p.y,dir,(84+h(105)*26)*age);else if(kind<.5&&off>.6)bloom(p,dir,(36+h(105)*12)*age,i);else leaf({x:p.x+s*g.w(n)*.5,y:p.y},dir,Math.min(46+off*13+h(105)*14,84)*age,i+3000)};
    for(const i of nodes)one(i,false);
    trunk(k);for(const i of nodes)one(i,true);
    /* A fine line from a day to its label. */
    X.strokeStyle=css(c.line,.8);X.lineWidth=.9;for(const[x1,y1,x2,y2]of c.leads)if(y1>k*H-80&&y1<k0+80){X.beginPath();X.moveTo(x1,k0-y1);X.bezierCurveTo((x1+x2)/2,k0-y1,(x1+x2)/2,k0-y2,x2,k0-y2);X.stroke()}
    /* The days to come are paler. */
    const t0=g.y(c.N+.4),t1=g.y(g.end);if(k0>t0){X.globalCompositeOperation='destination-out';const G=X.createLinearGradient(0,k0-t0,0,k0-t1);G.addColorStop(0,'rgba(0,0,0,0)');G.addColorStop(.1,'rgba(0,0,0,.34)');G.addColorStop(1,'rgba(0,0,0,.6)');X.fillStyle=G;X.fillRect(-c.over,0,c.W+2*c.over,Math.min(H,k0-t0))}
    return o.transferToImageBitmap()}
  self.onmessage=e=>{const d=e.data;if(d.c){c=d.c;g=shape(c);if(d.S){S=d.S;F=d.F;K=d.K}}else{const b=tile(d.k,d.L);self.postMessage({k:d.k,v:d.v,b},[b])}}};
/* ---------- the pictures ---------- */
let kit=null;
/* Pictures and painter are made once and stay for the next visit. */
const load=()=>kit??=(async()=>{
  const S={},snap=async p=>{                                                         // where its own stalk ends: the painted point nearest to the given one
    const b=S[p.f]||await createImageBitmap(await(await fetch('/climb/'+p.f)).blob()),w=64,h=Math.round(w*p.h/p.w),x=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0,w,h);const D=x.getImageData(0,0,w,h).data;let best=1e9,X=p.x,Y=p.y;
    for(let i=0;i<w*h;i++)if(D[i*4+3]>150){const u=(i%w+.5)/w,v=(Math.floor(i/w)+.5)/h,q=((u-p.x)*p.w)**2+((v-p.y)*p.h)**2;if(q<best){best=q;X=u;Y=v}}p.x=X;p.y=Y};
  const[{FLORA:F},{SKY:sky},{STEM:t},{OUTLINE}]=await Promise.all([...['flora','sky','stem'].map(f=>import(`/climb/${A.phone?'':'wide/'}${f}.js`)),import('/climb/outline.js'),new Promise(r=>{const l=document.createElement('link');l.rel='stylesheet';l.href='/climb.css';l.onload=l.onerror=r;document.head.append(l)}),document.fonts.load('italic 600 17px "Source Serif"').catch(()=>{})]);
  if(!A.phone)for(const p of[...Object.values(F).flat(),...sky.clouds,sky.ground,sky.ground.back,t.old,t.green,t.young,...t.tendrils])p.f='wide/'+p.f;                 // its own, larger pictures
  for(const p of[...Object.values(F).flat(),...t.tendrils])p.o=OUTLINE[p.f];
  const all=[...F.leaves,...F.blossoms,...F.insects,t.old,t.green,t.young,...t.tendrils];await Promise.all(all.map(async p=>{try{S[p.f]=await createImageBitmap(await(await fetch('/climb/'+p.f)).blob())}catch{}}));
  for(const p of t.tendrils)p.a=Math.atan2((.5-p.y)*p.h,(.5-p.x)*p.w)*180/Math.PI;                 // a tendril as a whole goes away from the stem
  await Promise.all([...F.leaves,...F.buds].map(snap)).catch(()=>{});const w=new Worker(URL.createObjectURL(new Blob([`(${painter})(${shape})`],{type:'text/javascript'})));return{F,S,K:t,w,sky}})();
/* The clouds by night. */
const dusk=K=>K.dusk??=Promise.all(K.sky.clouds.map(async p=>{const b=await createImageBitmap(await(await fetch('/climb/'+p.f)).blob()),o=new OffscreenCanvas(p.w,p.h),x=o.getContext('2d');x.drawImage(b,0,0,p.w,p.h);x.globalCompositeOperation='multiply';x.drawImage(b,0,0,p.w,p.h);x.fillStyle=A.phone?'#8e97c8':p.f.endsWith('cloud2.webp')?'#6870a4':'#7d87bf';x.fillRect(0,0,p.w,p.h);x.globalCompositeOperation='destination-in';x.drawImage(b,0,0,p.w,p.h);p.night=URL.createObjectURL(await o.convertToBlob({type:'image/webp',quality:.9}))})).catch(()=>{});
/* A drawn picture as a short address. */
const link=o=>new Promise(r=>o.toBlob(b=>r(`url(${URL.createObjectURL(b)})`)));
/* A circle of light, drawn once for all days. */
function light(kind,dark){
  const o=document.createElement('canvas'),x=o.getContext('2d'),z=3,R=12;o.width=o.height=132*z;x.scale(z,z);x.translate(66,66);const ball=(r,L,a=0,b=0)=>{const G=x.createRadialGradient(a,b,0,0,0,r);for(const[t,k]of L)G.addColorStop(t,k);x.fillStyle=G;x.beginPath();x.arc(0,0,r,0,7);x.fill()},ring=(r,w,k)=>{x.strokeStyle=k;x.lineWidth=w;x.beginPath();x.arc(0,0,r,0,7);x.stroke()};
  if(kind==='halo')ball(64,dark?[[0,'rgba(255,214,110,.95)'],[.2,'rgba(255,200,84,.62)'],[.36,'rgba(255,182,56,.28)'],[.62,'rgba(255,170,44,.09)'],[1,'rgba(255,170,44,0)']]:[[0,'rgba(255,194,44,1)'],[.2,'rgba(255,192,44,.74)'],[.34,'rgba(255,188,48,.36)'],[.6,'rgba(252,178,48,.12)'],[1,'rgba(250,172,44,0)']]);
  if(kind==='lit'){ball(R,[[0,'#fffef6'],[.24,'#fff6cd'],[.55,'#ffd95e'],[.84,'#f2a81f'],[1,'#d2810c']],-1.5,-2);ring(R+.3,1.3,dark?'#ffe7a0':'#80500f');ring(R+3.4,.7,dark?'rgba(255,226,150,.6)':'rgba(140,86,16,.5)')}
  if(kind==='off'){ball(R,dark?[[0,'rgba(22,28,58,.9)'],[1,'rgba(38,46,84,.9)']]:[[0,'rgba(255,251,238,.94)'],[.7,'rgba(250,240,216,.94)'],[1,'rgba(232,214,176,.94)']]);ring(R,1.1,dark?'rgba(226,208,160,.85)':'rgba(94,68,32,.8)');ring(R-2.6,.5,dark?'rgba(226,208,160,.4)':'rgba(94,68,32,.35)')}
  if(kind==='rays')for(let i=0;i<48;i++){const a=i/48*6.2832,l=i%4?i%2?4:6:11;x.strokeStyle=dark?`rgba(255,226,150,${i%4?.5:.8})`:`rgba(164,98,10,${i%4?.5:.8})`;x.lineWidth=i%4?.6:1;x.beginPath();x.moveTo(Math.cos(a)*19,Math.sin(a)*19);x.lineTo(Math.cos(a)*(19+l),Math.sin(a)*(19+l));x.stroke()}
  return link(o)}
/* Old paper: fibres and small stains. */
function paper(){
  const n=256,o=document.createElement('canvas'),x=o.getContext('2d');o.width=o.height=n;let s=9;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<2600;i++){x.fillStyle=`rgba(${r()>.5?'120,90,40':'255,255,255'},${r()*.07})`;x.fillRect(r()*n,r()*n,1+r()*1.6,1+r()*1.2)}for(let i=0;i<46;i++){x.strokeStyle=`rgba(110,80,36,${.03+r()*.07})`;x.lineWidth=.6;const a=r()*n,b=r()*n,t=r()*6;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+Math.cos(t)*7,b+Math.sin(t)*7,a+Math.cos(t+.7)*13,b+Math.sin(t+.7)*13);x.stroke()}
  return link(o)}
/* ---------- the page ---------- */
const date=(s,i=0)=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d+i,12)},count=(a,b)=>Math.round((b-a)/864e5),key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const month=(d,short)=>tongue()==='is'?MONTHS[d.getMonth()].slice(0,short?3:99):d.toLocaleDateString(tongue(),{month:short?'short':'long'}).replace('.',''),roman=n=>[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((t,[v,s])=>{while(n>=v){t+=s;n-=v}return t},'');
const ease=t=>t<.5?4*t*t*t:1-(2-2*t)**3/2,clip=(a,b,x)=>Math.min(b,Math.max(a,x)),own=s=>[...s].reduce((h,x)=>Math.imul(h^x.charCodeAt(0),16777619)>>>0,7);
export async function climb(day0){
  const[K,C,{feat}]=await Promise.all([load(),api('climb'),import('/milestones.js')]);if($('.cl-page'))return;const wide=!A.phone&&await import('/climb/wide.js');const dark='dark'in document.documentElement.dataset,live=moving();if(dark)await dusk(K);const look=await((K.look??={})[dark]??=Promise.all([...['halo','lit','off','rays'].map(k=>light(k,dark)),dark?'none':paper()]));
  const d=dialog(`<div class="cl-paper"></div>${wide||dark?'<div class="cl-air"></div>':''}<div class="cl-scroll" tabindex="-1"><div class="cl-tall"></div></div>${wide?'<div class="cl-air cl-near"></div>':''}${live&&!wide?K.F.petals.slice(0,2).map((f,i)=>`<div class="cl-petal" style="left:${[22,70][i]}%;--d:${[41,59][i]}s;--a:${[0,-33][i]}s"><img alt="" src="/climb/${f.f}"></div>`).join(''):''}<div class="cl-mist"></div><header class="cl-top"><button class="cl-back" data-x aria-label="Close">${ic('back')}</button><div><h2>Your climb</h2><p translate="no"></p></div></header>`,'cl-page'+(wide?' cl-wide':'')+(live?'':' cl-still'));document.activeElement?.blur();
  ['halo','lit','off','rays','grain'].forEach((k,i)=>d.style.setProperty('--'+k,look[i]));
  const view=$('.cl-scroll',d),tall=$('.cl-tall',d),says=$('.cl-top p',d),mist=$('.cl-mist',d),start=date(C.start),N=Math.max(1,count(start,date(C.today))+1),marks=new Map();
  for(const m of C.marks){const n=count(start,date(m.day))+1;if(n<1||n>N)continue;const L=marks.get(n)||[];L.own??=own(m.kind+m.n);L.push(T(feat(m.kind,m.n)));marks.set(n,L)}
  const pen=new OffscreenCanvas(1,1).getContext('2d');let g,c,V,W,H,S=1,bed,labels,flowers,months,tiles=new Map(),ver,ride=0,lamp=Infinity,hold=0,last=0,spot=1;const keep=new Set();
  /* ---------- the plan: where flowers and labels stand ---------- */
  /* The real size of the name of a month, as the page writes it. January has the year below it. */
  const named=(t,year)=>{const z=12.5*parseFloat(getComputedStyle($('.cl-top p',d)).fontSize)/14,was=pen.font,wide=(t,z,e)=>{pen.font=`600 ${z}px "Source Serif"`;return pen.measureText(t).width+[...t].length*z*e};const w=Math.max(wide(t.toUpperCase(),z,.14),year?wide(year,z*.86,.08):0);pen.font=was;return{w,h:year?32:16}};
  const top=()=>view.scrollTop/S,roll=y=>{view.scrollTop=y*S},lines=(n,max,u)=>{const T=marks.get(n).slice(0,3),more=marks.get(n).length-T.length;if(more)T[2]+=` +${more}`;const w=Math.min(max,Math.max(...T.map(t=>fold(t,1e9)[1])))+27;return{n,T,w,h:T.reduce((a,t)=>a+fold(t,w-25)[0],0)*17.5*u+(T.length-1)*8+17}},
    fold=(t,w)=>{let n=1,x=0;for(const p of t.split(' ')){const l=pen.measureText(p+' ').width;if(x&&x+l>w){n++;x=0}x+=l}return[n,x]};
  function plan(){
    if(wide)return full();V=view.clientHeight;W=Math.min(view.clientWidth,view.clientWidth>900?660:560);const E=K.sky.ground,gw=Math.max(W,412)*(view.clientWidth>900?1.3:1.04),gh=gw*E.h/E.w;
    c={W,N,foot:2*Math.round(gh*.2),F:AHEAD,bend:BEND,step:STEP,tile:TILE,base:Math.max(170,gh*.56),gw,gh,over:Math.min(40,(view.clientWidth-W)/2),dpr:Math.min(devicePixelRatio||1,2.25),ink:dark?[16,20,16]:[46,36,20],line:dark?[226,190,104]:[104,78,40],stalks:[],full:[],free:[N-1,N],months:[],leads:[],names:[]};
    for(let n=1;n<=N;n++)if(date(C.start,n-1).getDate()===1)c.free.push(n-1),c.months.push(n-.5);
    g=shape(c);c.room=GATE+V*.3;H=Math.round(g.y(N+AHEAD)+c.room);tall.style.height=H+'px';tall.style.width=W+'px';labels=[];flowers=[];
    const u=clip(.9,1.25,parseFloat(getComputedStyle($('.cl-top p',d)).fontSize)/14),bends=new Map();pen.font=`italic 600 ${14*u}px "Source Serif"`;
    for(const n of[...marks.keys()].sort((a,b)=>a-b)){const k=Math.round(n/BEND);bends.set(k,[...bends.get(k)||[],n])}
    for(const[k,L]of bends){
      c.full.push(k);const s=g.side(k),row=L.map(n=>{
        const x=g.x(n),l=lines(n,Math.min((s<0?x:W-x)-GAP-PAD,186)-26,u);return{...l,y:g.y(n),x:s<0?x-GAP-l.w:x+GAP}});
      for(let r=0;r<14;r++)for(let i=1;i<row.length;i++){const a=row[i-1],b=row[i],gap=(a.h+b.h)/2+7-(b.y-a.y);if(gap>0){a.y-=gap/2;b.y+=gap/2}}
      labels.push(...row);for(const l of row)c.leads.push([g.x(l.n)+s*15,g.y(l.n),s<0?l.x+l.w:l.x,l.y]);
      /* The two flowers from Merian's hibiscus plate come first, and then again at every second bend. The flower takes the free part of the bend, as large as it can be without hiding a day or a label. */
      const A=K.F.flowers,m=L[0],j=flowers.length,rest=A.slice(2).filter(f=>f!==flowers.at(-2)?.f&&!(dark&&f.f==='flower4.webp')),f=j===0||j%4===3?A[0]:j%4===1?A[1]:rest[marks.get(m).own%rest.length],hit=(x,y,r,X,Y,w,h)=>Math.max(0,Math.min(x+r,X+w)-Math.max(x-r,X))*Math.max(0,Math.min(y+r,Y+h)-Math.max(y-r,Y)),
        at=({x,y,z})=>{const from=Math.max(.5,Math.round(g.n(y)-2)+.5),t=g.turn(f,Math.atan2(g.y(from)-y,x-g.x(from))*180/Math.PI,z),r=clip(-58,58,t.r),R=r*Math.PI/180,vx=(f.x-.5)*t.w*(t.flip?-1:1),vy=(f.y-.5)*t.h,p={x:x+vx*Math.cos(R)-vy*Math.sin(R),y:y-vx*Math.sin(R)-vy*Math.cos(R)};return{n:m,to:L.at(-1),f,...p,...t,r,stalk:{k,n:from,x:p.x+(x-p.x)*.5,y:p.y+(y-p.y)*.5}}},
        seat=names=>{let best=null;for(const z of names?[196,180,164,146,128,112,96]:[196,180,164,146,128])for(let t=-2;t<=2.6;t+=.3)for(const e of[.47,.54,.62]){
        const r=z*.44,x=s<0?r*e*2:W-r*e*2,y=g.y(k*BEND+t);let bad=0;if(y<c.base)continue;for(const l of row)bad+=hit(x,y,r,l.x,l.y-l.h/2,l.w,l.h)*1.5;for(let n=k*BEND-4;n<=k*BEND+4;n++)bad+=hit(x,y,r,g.x(n)-15,g.y(n)-15,30,30)*2.4;
        const cost=bad/(r*r)*420-z*1.1+Math.abs(t-(m-k*BEND)-.9)*9+(e<.5?10:0);if(best&&cost>=best.cost)continue;const o={cost,x,y,z};if(names){const f=at(o);if(g.on(f.f,f.x,f.y,f,names,5)||stalk(f.stalk).some(p=>names.some(b=>Math.abs(p.x-b.x)<b.w/2+6&&Math.abs(p.y-b.y)<b.h/2+6)))continue}best=o}return best&&at(best)},o=seat();
      o.seat=seat;flowers.push(o);c.stalks.push(o.stalk)}
    /* Bends without a milestone: a painted spray, or what opens at the end of their branch. */
    for(let k=1;k<=(N+AHEAD)/BEND;k++){const s=!c.full.includes(k)&&g.spray(k),L=s&&K.F[s.kind];if(!L?.length)continue;const f=L[Math.floor(s.pick*L.length)],big=s.kind==='sprays';const t=g.turn(f,big?s.s<0?-155:-25:s.dir,s.size);if(big)t.r=clip(-34,34,t.r);flowers.push({n:Math.ceil(s.from),to:0,f,...s.d,...t,far:s.n>N})}
    nameMonths()}
  /* The way of a branch and of the stalk of a flower, as the painter draws them. */
  const bow=(a,b,e)=>[...Array(13)].map((_,i)=>{const t=i/12,s=1-t;return{x:s*s*a.x+2*s*t*b.x+t*t*e.x,y:s*s*a.y+2*s*t*b.y+t*t*e.y}}),stalk=f=>{const a={x:g.x(f.n),y:g.y(f.n)};return bow(a,{x:a.x+(f.x-a.x)*.62,y:a.y-(f.y>a.y?6:26)},f)};
  /* The name of a month stands beside the stem, on the outer side of the bend. Where a flower, a label, a branch or a day is in the way, the nearest free place is taken: a little higher or lower, further out, or on the other side. */
  function nameMonths(){
    months=[];
    const lines=c.stalks.map(stalk);
    for(let k=1;k<=(N+AHEAD)/BEND;k++){const s=!c.full.includes(k)&&g.spray(k);if(s)lines.push(s.kind==='sprays'?bow(s.a,{x:s.a.x+s.s*22,y:s.a.y-2},{x:s.d.x+s.s*8,y:s.d.y+3}):bow(s.a,s.b,s.d))}
    const u=parseFloat(getComputedStyle($('.cl-top p',d)).fontSize)/14,side=-g.side(Math.round(N/BEND)),here=pen.measureText(T('Today')).width*17/14/clip(.9,1.25,u)*u,boxes=[...labels.map(l=>({x:l.x+l.w/2,y:l.y,w:l.w+4,h:l.h+6})),{x:g.x(N)+side*(24+here/2),y:g.y(N),w:here+16,h:24*u},{x:g.x(N),y:g.y(N)+34,w:56,h:64}];
    for(const m of c.months){
      const n=m+.5,D=date(C.start,n-1),year=D.getMonth()?'':roman(D.getFullYear()),s0=g.out(m),e0=g.x(m),long=month(D),brief=month(D,1),size={[brief]:named(brief,year),[long]:named(long,year)},free=s0<0?e0:W-e0,drop=g.over(m)?D.getMonth()?16:32:8,old=pen.measureText(long.toUpperCase()).width*.95+long.length*1.8>free-24;let best=null;
      const ask=(name,s,dn,dy,gap,extra)=>{
        const e=g.x(m+dn),z=size[name],b={x:e+s*(gap+z.w/2),y:g.y(m+dn)-drop+dy+z.h/2,w:z.w,h:z.h-4};if(b.x-b.w/2<(extra?6:2)||b.x+b.w/2>W-(extra?6:2))return;let cost=extra+Math.abs(dn)*STEP*.6+Math.abs(dy)+Math.abs(gap-18)*.8;if(best&&cost>=best.cost)return;
        const over=(x,y,r)=>Math.hypot(Math.max(Math.abs(x-b.x)-b.w/2,0),Math.max(Math.abs(y-b.y)-b.h/2,0))<r;
        for(let i=m-3;i<=m+3;i+=.125)if(over(g.x(i),g.y(i),Math.abs(i%1)<.01?i===N?32:18:g.w(i)+2))cost+=1000;for(const q of boxes)if(Math.abs(q.x-b.x)<(q.w+b.w)/2&&Math.abs(q.y-b.y)<(q.h+b.h)/2)cost+=1000;
        for(const L of lines)if(Math.abs(L[0].y-b.y)<260&&L.some(p=>over(p.x,p.y,6)))cost+=500;for(const f of flowers)if(Math.abs(f.y-b.y)<340&&g.on(f.f,f.x,f.y,f,[b]))cost+=300;if(!best||cost<best.cost)best={cost,b,name,low:g.y(m+dn)-drop+dy,css:s<0?`right:${(W-e+gap).toFixed(0)}px`:`left:${(e+gap).toFixed(0)}px`}};
      ask(old?brief:long,s0,0,0,18,0);if(!best||best.cost)for(const s of[s0,-s0])for(const gap of[18,24,32,44,60,80])for(const dy of[0,8,-8,16,-16,26,-26,38,-38,52,-52,68,-68])for(const dn of[0,.25,-.25])for(const name of[long,brief])ask(name,s,dn,dy,gap,(s===s0?0:22)+(name===long?0:14)+.01);
      if(!best)continue;c.names.push({...best.b,w:best.b.w+6,h:best.b.h+6});
      /* Where no place is free, the flower moves, or a bud becomes smaller. */
      for(const[i,f]of flowers.entries())if(g.on(f.f,f.x,f.y,f,[best.b],5)){const o=f.seat?.(c.names);if(o){o.seat=f.seat;flowers[i]=o;c.stalks[c.stalks.indexOf(f.stalk)]=o.stalk}else for(let i=0;i<20&&g.on(f.f,f.x,f.y,f,[best.b],5);i++)f.w*=.92,f.h*=.92}boxes.push({...best.b,w:best.b.w+6,h:best.b.h+6});months.push({...best,year,y:best.b.y})}}
  /* On a computer everything is measured in units of the plant, and the window shows them S times as large. */
  function full(){
    const z=wide.size(view.clientWidth,view.clientHeight,N),E=K.sky.ground,gw=E.w/2,gh=E.h/2;({S,W,V}=z);tall.style.zoom=S;d.style.setProperty('--s',S);
    c={W,N,F:z.F,wide:z.wide,gap:z.gap,foot:gh*(1-E.y)-30,bend:z.wide.days,tile:TILE,base:gh*.5,turf:gh*.6,gw,gh,over:0,dpr:Math.min((devicePixelRatio||1)*S,3),ink:dark?[16,20,16]:[46,36,20],line:dark?[226,190,104]:[104,78,40],full:[],free:[],leads:[],labels:[]};
    g=shape(c);c.room=GATE+300;H=Math.round(g.y(N+z.F)+c.room);tall.style.height=H+'px';tall.style.width=W+'px';const u=clip(.9,1.25,parseFloat(getComputedStyle($('.cl-top p',d)).fontSize)/14),signs=[];
    pen.font=`italic 600 ${17*u}px "Source Serif"`;const fly={x:g.x(N),y:g.y(N)+36,w:62,h:62};signs.push(wide.place(g,c,N,pen.measureText(T('Today')).width+4,21*u,[fly],30),fly);pen.font=`italic 600 ${14*u}px "Source Serif"`;
    for(const n of[...marks.keys()].sort((a,b)=>a-b)){const l=lines(n,186,u),p=wide.place(g,c,n,l.w,l.h,[...c.labels,...signs]);c.labels.push({...l,x:p.x,y:p.y});const x=g.x(n),y=g.y(n),X=clip(p.x-l.w/2,p.x+l.w/2,x),Y=clip(p.y-l.h/2,p.y+l.h/2,y),r=16/Math.hypot(X-x,Y-y);c.leads.push([x+(X-x)*r,y+(Y-y)*r,X,Y])}
    for(let n=2;n<=N;n++){const D=date(C.start,n-1);if(D.getDate()!==1)continue;const name=month(D),year=D.getMonth()?'':roman(D.getFullYear()),z=named(name,year),b=wide.place(g,c,n-.5,z.w+6,z.h,[...c.labels,...signs],22);signs.push({...b,name,year,low:b.y-z.h/2,css:`left:${(b.x-z.w/2).toFixed(1)}px;width:${z.w.toFixed(1)}px;text-align:center`})}
    bed=wide.garden({g,c,F:K.F,signs,sharp:S*(devicePixelRatio||1),top:H-GATE-330});bed.signs=signs;months=signs.filter(s=>s.name);c.names=[...c.labels,...signs];labels=c.labels.map(l=>({...l,x:l.x-l.w/2}))}
  /* ---------- pieces, made when they come near ---------- */
  const todo=[];let busy=0;
  const send=()=>{while(busy<2&&todo.length){const k=todo.shift();if(!tiles.has(k))continue;busy++;K.w.postMessage(wide?{k,v:ver,L:bed.art(k*TILE,(k+1)*TILE)}:{k,v:ver})}};
  K.w.onmessage=e=>{const{k,v,b}=e.data,t=tiles.get(k);if(v!==ver)return b.close();busy--;if(t){const x=$('canvas',t);x.width=b.width;x.height=b.height;x.getContext('bitmaprenderer').transferFromImageBitmap(b);x.classList.add('on')}else b.close();send()};
  const picture=(f,a='')=>`<span class="cl-sway${f.far?' far':''}" style="${a};--r:${f.r.toFixed(1)}deg;--m:${f.flip?-1:1};--d:${(7+g.hash(f.n,61)*5).toFixed(1)}s;--a:${(-g.hash(f.n,62)*9).toFixed(1)}s"><img class="cl-bloom" data-n="${f.n}" alt="" decoding="async" src="/climb/${f.f.f}" style="left:${(-f.f.x*f.w).toFixed(1)}px;top:${(-f.f.y*f.h).toFixed(1)}px;width:${f.w.toFixed(1)}px;height:${f.h.toFixed(1)}px;transform-origin:${f.f.x*100}% ${f.f.y*100}%"></span>`;
  function make(k){
    const lo=k*TILE,t=document.createElement('div'),up=y=>`bottom:${(y-lo).toFixed(1)}px`,inside=y=>y>=lo&&y<lo+TILE;t.className='cl-tile';t.style.cssText=`bottom:${lo}px;height:${TILE}px`;let h=`<canvas style="left:${-c.over}px;width:${W+2*c.over}px"></canvas>`;
    for(const f of wide?bed.flowers(lo,lo+TILE):flowers)if(inside(f.y))h+=picture(f,`left:${f.x.toFixed(1)}px;${up(f.y)}`);
    for(let n=Math.max(1,Math.ceil(g.n(lo)));n<=N+AHEAD&&g.y(n)<lo+TILE;n++){
      const D=date(C.start,n-1),s=C.days[key(D)],x=g.x(n);h+=`<button class="cl-day${s?' lit':''}${n>N?' far':''}${n===N?' now':''}" data-n="${n}" translate="no" style="left:${x.toFixed(1)}px;${up(g.y(n))};--z:${(s?.94+.24*Math.min(1,Math.sqrt(s[0]/5400)):.9).toFixed(3)}" aria-label="${esc(day(D))}">${s?'<u></u>':''}<i></i>${s?'<b></b>':''}</button>`}
    for(const m of months)if(inside(m.y))h+=`<p class="cl-month" translate="no" style="${up(m.low)};${m.css}">${esc(m.name)}${m.year?`<br><small>${m.year}</small>`:''}</p>`;
    for(const l of labels)if(inside(l.y))h+=`<button class="cl-label" data-n="${l.n}" translate="no" style="left:${l.x.toFixed(1)}px;${up(l.y-l.h/2)};width:${l.w.toFixed(1)}px;min-height:${l.h.toFixed(0)}px;--t:${((g.hash(l.n,9)-.5)*2.6).toFixed(2)}deg">${l.T.map(t=>`<span>${esc(t)}</span>`).join('')}</button>`;
    t.innerHTML=h;tall.append(t);tiles.set(k,t);if(!ride)t.offsetHeight;shine(t);todo.push(k);send()}
  const shine=t=>{for(const e of $$('[data-n]:not(.on)',t)){const n=+e.dataset.n;if((n<=lamp||lamp===Infinity)&&n!==hold)e.classList.add('on')}};
  const low=()=>H-top()-V,need=(a,b)=>{for(let k=Math.max(0,Math.floor(a/TILE));k<=b/TILE&&k*TILE<H;k++)if(!tiles.has(k))make(k)};
  const tell=n=>{if(n===last)return;last=n;says.textContent=`${T('Day '+big(n))}  ·  ${day(date(C.start,n-1))}`};
  function fresh(){
    const a=low();spot=g.n(a+V*.5);need(a-(ride?0:V*.6),a+V*(ride?1.4:1.6));for(const[k,t]of tiles)if(!keep.has(k)&&((k+1)*TILE<a-V*1.2||k*TILE>a+V*2.2)){t.remove();tiles.delete(k)}
    wind?.scroll(view.scrollTop);if(!ride)tell(clip(1,N,Math.round(g.n(a+V*.5))));push()}
  /* ---------- the clouds ---------- */
  let sky,text,layers=[],back=0,touch=false;
  function heaven(){
    sky=document.createElement('div');sky.className='cl-sky';sky.style.height=(wide?GATE+K.sky.bankH/2+20:GATE+V*.62)+'px';const L=K.sky.clouds,h=j=>g.hash(j,201),
      Z=clip(.9,1.5,view.clientWidth/412),mid=view.clientWidth/2,at=wide?[]:[['cloud3',10,-190,500,.3],['cloud7',-60,40,540,.4],['cloud5',-70,-60,520,.5],['cloud4',-34,26,520,.65],['cloud2',-110,62,480,.85],['cloud1',-16,146,470,1]];
    /* A wide window gets more of them on both sides. */
    if(!wide)for(let k=1;(k-.5)*430*Z<mid;k++)for(const s of[-1,1])at.unshift(['cloud3',60+s*k*430,-60,500,.35],['cloud5',-60+s*k*430,70,560,.6],[s>0?'cloud2':'cloud4',-70+s*k*430,90+k*16,500,.8]);
    const one=(f,p,x,left,top,w,i,turn)=>{const s=L.find(s=>s.f.endsWith(f+'.webp'));return`<div class="cl-cloud" data-p="${p}" data-x="${x}" style="left:${left.toFixed(0)}px;top:${top.toFixed(0)}px;width:${w}px"><img alt="" src="${dark&&s.night||'/climb/'+s.f}" style="--d:${(34+h(i+20)*30).toFixed(0)}s;--a:${(-h(i+40)*40).toFixed(0)}s${turn?';scale:-1 1':''}"></div>`};
    /* On a computer: one closed bank, painted twice as large as a unit of the plant, its middle on the middle of the window. */
    const more=wide&&W>1440?K.sky.bank.flatMap(([f,x,...o])=>[[f,x-2880,...o],[f,x+2880,...o]]).filter(([,x,,w])=>Math.abs(x+w/2-1440)<W+w/2):[];
    const bank=wide&&[...K.sky.bank,...more].map(([f,x,y,w,turn,p],i)=>one(f,p,(x+w/2-1440)/1000,W/2+(x-1440)/2,GATE-8+y/2,w/2,i,turn));
    sky.innerHTML='<div class="cl-veil"></div>'+(bank||at.map(([f,x,y,w,p],i)=>one(f,p,(x+w/2-206)/412,mid+(x-206)*Z,GATE+y*Z,w*Z,i))).join('')+`<div class="cl-more" style="top:${(GATE+(wide?K.sky.text.y/2-34:124*Z)).toFixed(0)}px">${C.next?`<b translate="no">${esc(T(feat(C.next.kind,C.next.n)))}</b>`:''}<span>The rest is still growing</span></div>`;
    tall.append(sky);layers=$$('.cl-cloud',sky).map(e=>({e,p:+e.dataset.p,x:+e.dataset.x}));text=$('.cl-more',sky)}
  /* They move a little slower than the page, and a push into them parts them softly. */
  function push(){
    const s=top(),near=s<V*1.5+GATE;if(sky.hidden===near)sky.hidden=!near;if(!near)return;const into=Math.max(0,GATE-s),slow=(s-GATE)*.1;
    for(const l of layers)l.e.style.transform=`translate3d(${(l.x*into*.5).toFixed(1)}px,${(slow*l.p-into*.5).toFixed(1)}px,0)`;text.style.transform=`translate3d(0,${(-into*.6).toFixed(1)}px,0)`;
    if(into>.5&&!ride&&!touch){clearTimeout(back);back=setTimeout(home,70)}}
  function home(){const a=top();if(touch||ride||a>=GATE-.5)return;glide(520,t=>roll(a+(GATE-a)*(1-(1-t)**3)))}
  /* Moves for a time, unless a touch stops it. */
  let rides=0;function glide(ms,f,done){const me=ride=++rides,t0=performance.now(),go=t=>{if(ride!==me||!d.isConnected)return;const u=clip(0,1,(t-t0)/ms);f(u);if(u<1)requestAnimationFrame(go);else{ride=0;done?.();fresh()}};requestAnimationFrame(go)}
  /* ---------- the one who climbs ---------- */
  const me=document.createElement('div'),stand=n=>{me.style.transform=`translate3d(${g.x(n).toFixed(2)}px,${(-g.y(n)).toFixed(2)}px,0)`},seat=n=>clip(GATE,H-V,H-g.y(n)-V*.54);
  /* From the ground up to a day. A long way is shortened in the middle, behind a mist, so that it never takes longer. */
  function rise(n){
    const from=H-V,to=seat(n),all=from-to,way=Math.min(all,Math.max(V*4.6,3600)),y0=g.y(.1),y1=g.y(n)-(H-to-V);
    glide(clip(1200,2900,900+way*.52),u=>{
      const e=ease(u),pos=e<.5||way===all?from-e*way:to+(1-e)*way,a=H-pos-V,at=u===1?n:clip(.1,n,g.n(a+y0+(y1-y0)*e));roll(pos);stand(at);lamp=at+.2;
      if(way<all)mist.style.opacity=clip(0,1,1.6-Math.abs(e-.5)/.12).toFixed(3);tell(Math.round(clip(1,n,way<all?1+(n-1)*e:at)));fresh();for(const t of tiles.values())shine(t)},()=>land(n))}
  function land(n){d.classList.remove('cl-up');lamp=Infinity;keep.clear();mist.style.opacity=0;last=0;hold=0;setTimeout(()=>{for(const t of tiles.values())shine(t)},120);if(n===N)return rest();let t0=0;const on=t=>{if(!d.isConnected)return;t0||=t;const u=Math.min(1,Math.max(0,t-t0-500)/1500);stand(n+Math.min(N-n,12)*u*u);if(u<1)requestAnimationFrame(on);else rest()};requestAnimationFrame(on)}
  const rest=()=>{me.classList.remove('fly');stand(N)},halt=()=>{if(!ride)return;const up=me.classList.contains('fly');ride=0;if(up){land(N)}fresh()};
  /* ---------- one day, looked at ---------- */
  function show(n,b){const D=date(C.start,n-1),k=key(D);oneDay(b,{n,D,key:k,s:C.days[k],won:marks.get(n)||[],ahead:n>N,page:C.perPage},()=>d.close())}
  tall.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(b)show(+b.dataset.n,b)});
  if(wide){view.focus({preventScroll:true});view.addEventListener('keydown',halt)}
  /* Petals and stars. A phone has the stars only, and its two loose petals. */
  let wind=null;if(wide||dark){const{air}=await import('/climb/air.js'),[back,front]=$$('.cl-air',d);wind=air({back,front,dark,still:!live,petals:!!wide,clouds:()=>sky&&!sky.hidden?Math.max(0,(GATE+350-top())*S):0})}
  /* ---------- begin ---------- */
  function build(){
    ver=K.ver=(K.ver||0)+1;todo.length=busy=0;tiles=new Map();tall.replaceChildren();plan();K.w.postMessage(K.sent?{c}:{c,S:K.S,F:{leaves:K.F.leaves,blossoms:K.F.blossoms,insects:wide?K.F.insects.filter((f,i)=>i!==1):K.F.insects.slice(2)},K:K.K},K.sent?[]:Object.values(K.S));K.sent=true;const E=K.sky.ground,I=K.F.insects[1],t=g.turn(I,-90,52);
    const turf=(f,k)=>(wide&&W>c.gw?[-1,0,1]:[0]).map(i=>`<img class="cl-ground${k}" alt="" src="/climb/${f}" style="width:${c.gw}px;height:${c.gh}px;left:${(W/2-E.x*c.gw+i*c.gw).toFixed(1)}px">`).join('');
    tall.innerHTML=`${wide?turf(E.back.f,' cl-back2'):''}${turf(E.f,'')}<p class="cl-from" translate="no">${esc(day(start))} ${roman(start.getFullYear())}</p>`;
    me.className='cl-me'+(ride?' fly':'');const s=-g.side(Math.round(N/BEND));me.innerHTML=`<s></s><i><img alt="" src="/climb/${I.f}" style="transform:rotate(${t.r}deg) scaleX(${t.flip?-1:1})"></i><span style="${wide?`left:${(bed.signs[0].x-bed.signs[0].w/2-g.x(N)).toFixed(1)}px;top:${(g.y(N)-bed.signs[0].y-bed.signs[0].h/2).toFixed(1)}px`:`${s<0?'right':'left'}:${clip(18,30,(s<0?g.x(N):W-g.x(N))-pen.measureText(T('Today')).width*17/14-6).toFixed(0)}px`}">Today</span>`;tall.append(me);stand(N);heaven()}
  build();let frame=0;view.addEventListener('scroll',()=>{if(!frame&&!ride)frame=requestAnimationFrame(()=>{frame=0;if(d.isConnected&&!ride)fresh()});else if(ride)push()},{passive:true});
  view.addEventListener('pointerdown',halt,{passive:true});view.addEventListener('wheel',halt,{passive:true});view.addEventListener('touchstart',()=>{touch=true},{passive:true});for(const t of['touchend','touchcancel'])view.addEventListener(t,e=>{if(!e.touches.length){touch=false;push()}},{passive:true});
  const size=new ResizeObserver(()=>{if(view.clientWidth===W0&&view.clientHeight===V0)return;const n=wide?spot:g.n(low()+V*.5);W0=view.clientWidth;V0=view.clientHeight;halt();build();wind?.size();roll(H-g.y(n)-V*.5);fresh()});let W0=view.clientWidth,V0=view.clientHeight;size.observe(view);
  d.addEventListener('close',()=>{size.disconnect();wind?.stop();ride=0;ver=-1;clearTimeout(back)});
  const aim=day0?clip(1,N,count(start,date(day0))+1):N;if(!live){roll(seat(aim));return fresh()}
  /* All pieces on the way are made first, one in each frame, so nothing has to be built while it moves. */
  d.classList.add('cl-up');hold=marks.has(aim)?(wide?bed.flowers(g.y(aim)-V*2,g.y(aim)+V*2):flowers).find(f=>f.n<=aim&&f.to>=aim)?.n||0:0;lamp=0;ride=-1;me.classList.add('fly');roll(H-V);stand(.1);tell(1);push();
  const a=g.y(aim),far=H-V-seat(aim),way=Math.min(far,Math.max(V*4.6,3600)),all=new Set();for(const[x,y]of[[0,V],[0,way<far?way/2+V:a+V*.6],[Math.max(0,a-way/2-V*.6),a+V*.6]])for(let k=Math.floor(x/TILE);k<=y/TILE&&k*TILE<H;k++)all.add(k);
  const t0=performance.now(),L=[...all],go=()=>{if(!d.isConnected||ride!==-1)return;const k=L.shift();if(k!==undefined){keep.add(k);make(k)}else if($$('canvas.on',tall).length>=Math.min(3,tiles.size)||performance.now()-t0>1200)return rise(aim);requestAnimationFrame(go)};requestAnimationFrame(go)}
