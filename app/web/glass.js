// Liquid glass: bends what lies behind a surface near its edges, like a real lens. Also the soft motion between screens.
import {A,$,$$} from '/core.js';
export const moving=()=>A.S.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- the lens ---------- */
/* Two pictures per size. The first says where each point looks: red is sideways, green is up and down, grey is straight through. The second is the rim, where the view stays sharp. */
function map(w,h,r,edge){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),I=x.createImageData(w,h),D=I.data,J=x.createImageData(w,h),cx=w/2,cy=h/2;
  for(let j=0,o=0;j<h;j++)for(let i=0;i<w;i++,o+=4){
    const px=i+.5-cx,py=j+.5-cy,qx=Math.abs(px)-cx+r,qy=Math.abs(py)-cy+r,ax=Math.max(qx,0),ay=Math.max(qy,0),l=Math.hypot(ax,ay),deep=r-l-Math.min(Math.max(qx,qy),0);
    let nx=0,ny=0;if(l>0){nx=ax/l;ny=ay/l}else if(qx>qy)nx=1;else ny=1;
    const t=Math.min(1,Math.max(0,1-deep/edge)),k=t*t*(.35+.65*t)*127;                 // bends gently at first, most at the very rim
    D[o]=128-Math.sign(px)*nx*k;D[o+1]=128-Math.sign(py)*ny*k;D[o+2]=128;D[o+3]=255;J.data[o+3]=215*t*(2-t)}
  const url=i=>(x.putImageData(i,0,0),c.toDataURL());return[url(I),url(J)]}
const made=new Map();
function shape(el){
  if(!el.isConnected)return sizes.unobserve(el);const w=el.offsetWidth,h=el.offsetHeight;if(w<20||h<20)return;
  const r=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,w/2,h/2),id=`lens-${w}-${h}-${Math.round(r)}`;
  if(!made.has(id)){
    if(made.size>40){const[k,f]=made.entries().next().value;f.remove();made.delete(k)}
    const edge=Math.min(24,h*.42),t=document.createElement('template'),[bend,rim]=map(w,h,r,edge),pic=(u,n)=>`<feImage href="${u}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="${n}"/>`;
    t.innerHTML=`<svg><filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${pic(bend,'m')}${pic(rim,'r')}<feGaussianBlur in="SourceGraphic" stdDeviation="7" edgeMode="duplicate" result="soft"/><feGaussianBlur in="SourceGraphic" stdDeviation=".5" result="near"/><feDisplacementMap in="near" in2="m" scale="${Math.round(edge*1.7)}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".8" edgeMode="duplicate"/><feComposite in2="r" operator="in" result="bent"/><feMerge><feMergeNode in="soft"/><feMergeNode in="bent"/></feMerge></filter></svg>`;
    const f=t.content.firstChild.firstChild;$('#defs').append(f);made.set(id,f)}
  el.style.setProperty('--lens',`url(#${id})`)}
/* While a surface changes size it is plain glass. The lens comes back when it rests. */
const sizes=new ResizeObserver(L=>{for(const{target:el}of L){clearTimeout(el.lt);if(!el.style.getPropertyValue('--lens'))shape(el);else{el.style.removeProperty('--lens');el.lt=setTimeout(shape,140,el)}}});
export const lens=(root=document)=>$$('.lens',root).forEach(e=>sizes.observe(e));
/* ---------- motion ---------- */
/* One screen melts into the next. With a name, two things are the same thing and grow into each other. */
export function melt(change,kind=''){
  if(!moving()||!document.startViewTransition||document.hidden)return change();
  const d=document.documentElement;d.dataset.melt=kind;const t=document.startViewTransition(change),end=()=>{if(d.dataset.melt===kind)delete d.dataset.melt};t.ready.catch(()=>{});t.finished.then(end,end);return t.updateCallbackDone}
/* A panel slides away; from that moment it no longer counts as open. */
export const part=el=>{if(!el)return;if(!moving())return el.remove();el.classList.add('gone');setTimeout(()=>el.remove(),300)};
/* The lit choice slides from where it was. */
const was={};
export function slide(key,el){const q=el?.getBoundingClientRect(),p=was[key];was[key]=q;if(q?.width&&p?.width&&moving()&&(p.x!==q.x||p.y!==q.y))el.animate([{transform:`translate(${p.x-q.x}px,${p.y-q.y}px)`},{transform:'none'}],{pseudoElement:'::before',duration:460,easing:getComputedStyle(document.documentElement).getPropertyValue('--spring')})}
/* Covers lean toward the mouse and catch the light. */
addEventListener('pointermove',e=>{const c=e.target.closest?.('.card,.hero')?.querySelector('.cover');if(!c||!moving())return;const q=c.parentNode.getBoundingClientRect(),x=Math.min(1,Math.max(0,(e.clientX-q.left)/q.width)),y=Math.min(1,Math.max(0,(e.clientY-q.top)/q.height));
  c.style.setProperty('--tx',(x-.5).toFixed(3));c.style.setProperty('--ty',(y-.5).toFixed(3))},{passive:true});
/* ---------- the sound bars under the mouse ---------- */
/* A value on a spring that never swings past its goal: response is how many seconds it takes. */
const coil=response=>{const k=(2*Math.PI/response)**2,c=4*Math.PI/response;return{at:0,v:0,to:0,step(dt){this.v+=((this.to-this.at)*k-this.v*c)*dt;this.at+=this.v*dt},still(e){return Math.abs(this.to-this.at)<e&&Math.abs(this.v)<e*20}}};
/* A soft light follows the mouse, and the bars near it take a little of the color and rise by a hair. The row keeps its shape. */
export function swell(w){
  if(w.onpointermove)return;
  const veil=w.previousElementSibling,light=veil.firstChild,x=coil(.18),s=coil(.45),WIDE=21,up=new Set;let raf=0,t=0,W=1,H=1,X=0,Y=0,bars=[];
  const frame=now=>{
    let dt=Math.min(.04,(now-t)/1000);t=now;const soft=moving(),all=[x,s];
    if(soft)for(;dt>0;dt-=.004)all.forEach(c=>c.step(Math.min(dt,.004)));else all.forEach(c=>{c.at=c.to;c.v=0});
    if(bars[0]!==w.firstChild){bars=[...w.children];up.clear()}
    const step=(W+2)/bars.length,near=new Set(up);for(let k=Math.max(0,Math.floor((x.at-WIDE*3)/step));k<bars.length&&k*step<x.at+WIDE*3;k++)near.add(k);
    for(const k of near){
      const d=(k+.5)*step-1-x.at,g=s.at*Math.exp(-d*d/(2*WIDE*WIDE)),b=bars[k].style;
      if(Math.abs(g)<.008){b.transform='';b.removeProperty('--g');up.delete(k);continue}
      up.add(k);b.setProperty('--g',Math.max(0,Math.min(1,g)).toFixed(3));
      if(soft)b.transform=`scaleY(${(1+g*.12).toFixed(3)})`}
    light.style.opacity=Math.max(0,Math.min(1,s.at)).toFixed(3);
    light.style.transform=`translate3d(${(X+x.at).toFixed(1)}px,${(Y+H/2).toFixed(1)}px,0)`;
    raf=0;if(!w.isConnected)return;
    if(x.still(.05)&&s.still(.002)){if(!s.to){for(const k of up){bars[k].style.transform='';bars[k].style.removeProperty('--g')}up.clear();light.style.opacity=0;w.classList.remove('live')}return}
    raf=requestAnimationFrame(frame)},
  run=()=>{if(!raf){t=performance.now();raf=requestAnimationFrame(frame)}},
  follow=e=>{if(e.pointerType==='touch')return;const q=w.getBoundingClientRect();W=q.width;H=q.height;X=w.offsetLeft;Y=w.offsetTop;x.to=e.clientX-q.left;if(!w.classList.contains('live')){w.classList.add('live');x.at=x.to;x.v=0}s.to=1;run()};
  w.onpointerenter=w.onpointermove=follow;w.onpointerleave=()=>{s.to=0;run()}}
