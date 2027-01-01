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
