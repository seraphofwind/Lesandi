// The reader on a phone: its bar, its player and the sheet for the text. reader.js does the reading and knows the buttons by their data-a.
import {A,$,esc,ic,face,save} from '/core.js';import {THEMES,FONTS} from '/options.js';import {pic} from '/home.js';
const AA='<b class="aa" aria-hidden="true">A<i>A</i></b>',MORE=pic('<g fill="currentColor" stroke="none"><circle cx="5.500" cy="12" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="18.500" cy="12" r="1.800"/></g>'),
  SEN=(d)=>pic(d>0?'<path d="M6.500 6.300v11.400l8.700-5.700z" fill="currentColor"/><path d="M18 6.500v11"/>':'<path d="M17.500 6.300v11.400L8.800 12z" fill="currentColor"/><path d="M6 6.500v11"/>'),
  PAR=(d)=>pic(d>0?'<path d="M4 7v10l7.300-5zM12.500 7v10l7.300-5z" fill="currentColor"/>':'<path d="M20 7v10l-7.300-5zM11.500 7v10L4.200 12z" fill="currentColor"/>');
const b=(a,l,i,c='ib')=>`<button class="${c}" data-a="${a}" aria-label="${l}">${i}</button>`;
/* Chapters, search and the others can be put back on the bar in the options. */
export const bar=book=>`<header class="rtop">${`<span class="cap">${b('home','Back to library',ic('back'))}</span>`}<div class="t"><b translate="no">${esc(book.title)}</b><span id="sect"></span></div><button class="chip" id="prepchip" data-prep="toggle" hidden></button><span class="cap">${b('contents','Chapters',ic('list'))}${b('bare','Show only the book',ic('eye'))}${b('full','Full screen reading',ic('full'))}${b('search','Search in the book',ic('search'))}${b('marks','Bookmarks and notes',ic('mark'))}${b('look','Text and colors',AA)}${b('more','More',MORE)}</span></header>`;
export const voice=v=>`${face(v)}<span translate="no">${esc(v.name)}</span>`;
export const player=(R,v)=>`<div class="player"><button class="chap" data-a="contents" aria-label="Chapters">${ic('list')}<span translate="no"></span></button><div class="wave" role="slider" aria-label="Place in this chapter" tabindex="-1"></div><div class="times"><span class="past"></span><span class="time"></span></div>
  <div class="move">${b('prevPara','Previous paragraph',PAR(-1))}${b('prev','Previous sentence',SEN(-1))}<button class="play" data-a="play" aria-label="Play or pause">${ic(R.playing?'pause':'play')}</button>${b('next','Next sentence',SEN(1))}${b('nextPara','Next paragraph',PAR(1))}</div>
  <div class="three"><button data-a="voice" aria-label="Choose voice">${voice(v)}</button><button data-a="timer">${ic('moon')}<span>Timer</span></button><button data-a="speed" aria-label="Speed"><b id="spd"></b></button></div><div class="note"></div></div>
  <div class="begin"><button data-a="contents">${ic('list')}<span>Chapters</span></button><button class="main" data-a="listen">${ic('play')}<span>Listen</span></button></div>`;
/* ---------- only what is near ---------- */
/* A chapter has thousands of words. Only the paragraphs near the screen are laid out (phone.css does the rest); the others keep an empty space of about their own height. When that height turns out different above the screen, the page moves along, so the text in view stays where it is. */
let near,box;
const height=e=>Math.round(e.getBoundingClientRect().height*10)/10;
function guess(t){                                                                 // how many letters fit on a line, learned from the paragraphs that are laid out
  const s=getComputedStyle(t),lh=parseFloat(s.lineHeight);let n=0,l=0;for(const p of t.querySelectorAll('p.near')){const k=height(p)/lh;if(k>1.5){n+=+p.style.getPropertyValue('--n');l+=k-.5}}
  const c=l>3?n/l:(t.clientWidth-parseFloat(s.paddingLeft)*2)/parseFloat(s.fontSize)/(.53+(parseFloat(s.letterSpacing)||0)/parseFloat(s.fontSize))-2;t.style.setProperty('--cpl',Math.max(4,c).toFixed(1))}
export function watch(v){
  const t=v.firstElementChild;if(box!==v){near?.disconnect();box=v;t.style.removeProperty('--cpl');
    near=new IntersectionObserver(L=>{
      const top=v.getBoundingClientRect().top,come=[],go=[];for(const{target:p,isIntersecting:on}of L)if(p.isConnected&&on!==p.classList.contains('near'))on?come.push(p):go.push([p,height(p)]);
      if(!come.length&&!go.length)return;const seen=q=>{for(const p of t.querySelectorAll(q))if(p.getBoundingClientRect().bottom>top)return p},eye=seen('p.near')||seen('p');
      const y=eye?.getBoundingClientRect().top;for(const[p,h]of go){p.style.containIntrinsicHeight=h+'px';p.classList.remove('near')}for(const p of come)p.classList.add('near');
      const d=eye?eye.getBoundingClientRect().top-y:0;if(Math.abs(d)>=1)v.scrollTop+=d},{root:v,rootMargin:'150% 0px'})}
  if(!t.style.getPropertyValue('--cpl'))guess(t);
  for(const p of t.querySelectorAll('p[data-p]:not([data-w])')){p.dataset.w='';near.observe(p)}}
/* Before a jump, what will be around the new place is laid out at once. So the place is right at the first try. */
export function around(p){
  const t=box?.firstElementChild;if(!t?.contains(p))return;const s=getComputedStyle(t),lh=parseFloat(s.lineHeight),c=parseFloat(t.style.getPropertyValue('--cpl'))||34;
  for(const[to,end]of[['previousElementSibling','lastElementChild'],['nextElementSibling','firstElementChild']])for(let e=p,h=0;e&&h<box.clientHeight*2;e=e[to]||e.parentNode[to]?.[end])if(e.dataset.p){e.classList.add('near');h+=((+e.style.getPropertyValue('--n')||20)/c+1)*lh}}
/* The text got another size or font: every guess is made again. */
let shape='';
export function reflow(){
  const t=box?.isConnected&&box.firstElementChild;if(!t)return;const s=getComputedStyle(t),k=[s.fontSize,s.fontFamily,s.fontWeight,s.lineHeight,s.letterSpacing,s.wordSpacing,s.textAlign,s.hyphens,t.clientWidth,s.paddingLeft].join();if(k===shape)return;const first=!shape;shape=k;if(first)return;
  for(const p of t.querySelectorAll('p[style*=contain]'))p.style.containIntrinsicHeight='';guess(t)}
/* Size, font, space and theme, with the page in view behind it. */
const SPACE=[['line','Between lines',1.1,3.2,.05],['letter','Between letters',-.02,.3,.01],['wordGap','Between words',0,1,.02]];
export function look(d,close){
  const S=A.S;d.classList.add('low');d.innerHTML=`<div class="ph"><h2>Text and colors</h2><button class="ib" data-a="look" aria-label="Close">${ic('close')}</button></div><div class="pb"><div class="size"><button data-a="smaller" aria-label="Smaller text or page">A</button><output></output><button data-a="bigger" aria-label="Bigger text or page">A</button></div>
  <div class="strip fonts">${Object.entries(FONTS).map(([k,n])=>`<button data-f="${k}" style="font-family:'${n}'" translate="no"><b>Aa</b>${n}</button>`).join('')}</div>
  <div class="grp">${SPACE.map(([k,l,a,z,s])=>`<label class="opt"><span>${l}</span><input type="range" data-s="${k}" min="${a}" max="${z}" step="${s}" value="${S[k]}" style="--v:${(S[k]-a)/(z-a)*100}%"></label>`).join('')}</div>
  <div class="strip themes">${Object.entries(THEMES).map(([n,t])=>`<button data-t="${n}" style="background:${t.bg};color:${t.ink}"><i style="background:${t.sent}">Aa</i><small>${n}</small></button>`).join('')}</div>
  <button class="wide" data-a="options">${ic('gear')}<span>All options</span>${pic('<path d="M9.500 6l6 6-6 6"/>')}</button></div>`;
  const mark=()=>{$('output',d).textContent=$('.read').classList.contains('view-page')?S.zoom+'%':S.size;for(const[k,v]of[['f',S.font],['t',S.theme]])for(const x of d.querySelectorAll(`[data-${k}]`))x.setAttribute('aria-pressed',x.dataset[k]===v)};mark();
  for(const x of d.querySelectorAll('[aria-pressed=true]'))x.scrollIntoView({inline:'center',block:'nearest'});$('.pb',d).scrollTop=0;
  d.oninput=e=>{const t=e.target,k=t.dataset.s;if(k){t.style.setProperty('--v',(t.value-t.min)/(t.max-t.min)*100+'%');save(k,+t.value)}};
  d.onclick=e=>{const x=e.target.closest('button')?.dataset;if(!x)return;if(x.f)save('font',x.f);else if(x.t){for(const c of['cBg','cInk','cAccent'])S[c]='';save('theme',x.t)}A.phone.touch();setTimeout(mark)}}
