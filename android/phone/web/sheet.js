// Sheets that come up from below: the options as pages, a list for every choice, the top of the chapters, and how a sheet follows the finger.
import {A,$,$$,esc,ic,cover,dialog} from '/core.js';import {moving} from '/glass.js';import {OPTIONS} from '/options.js';
import {pic} from '/home.js';import {icon,raw} from '/icons.js';import {ART,hung,theme} from '/art.js';
const GO=pic('<path d="M9.500 6l6 6-6 6"/>');
/* ---------- options ---------- */
/* One list of topics, and one page for each. The voice and the font have long lists, so they get a page of their own. */
const COLOR={Voice:'#d9570b',Skip:'#737a89',Text:'#2f6fe0',Colors:'#d1366f',Focus:'#a87400',Screen:'#0c8a6b',Profiles:'#7048e0'},CARDS=[['Voice','Skip'],['Text','Colors','Focus'],['Screen','Profiles']];
const LONG={voice:'Voice',font:'Text',paintings:'Colors',_link:'Voice'},one=k=>Object.values(OPTIONS).flatMap(t=>Object.values(t.groups).flat()).find(o=>o.k===k);
const now={Voice:()=>A.voices.find(v=>v.id===A.S.voice)?.name,Text:()=>A.S.font,Colors:()=>A.S.theme};now.voice=now.Voice;now.font=now.Text;now.paintings=()=>ART[hung(theme())][0];now._link=()=>A.link?.use==='computer'?A.link.computer:'Off';
const link=(to,icon,text,value)=>`<button class="link" data-tab="${to}">${icon}<span>${text}</span>${value?`<em${/^(voice|font)$/i.test(to)?' translate="no"':''}>${esc(value)}</em>`:''}${GO}</button>`;
const tile=n=>`<i class="tile" style="--c:${COLOR[n]}">${ic(OPTIONS[n].icon)}</i>`;
export function page(host,tab,q,gs,ctl){
  const at=q?'find':tab||'start',was=host.dataset.page,box=$('.pb',host),up=LONG[tab]??'',H=$('.ph',host);host.pl??=$('.pl',host);
  if(!$('.ret',H))H.insertAdjacentHTML('afterbegin',`<button class="ib ret" aria-label="Back">${ic('back')}</button>`);const b=$('.ret',H);b.hidden=at==='start'||at==='find';b.dataset.tab=up;$('h2',H).textContent=LONG[tab]?one(tab).l:tab||'Options';
  const row=o=>LONG[o.k]&&!q?link(o.k,'',o.l,now[o.k]()):raw(o.k)?ctl(o).replace('class="opt"','class="opt mark"').replace('<span>',`<i>${icon(o.k)}</i><span>`):ctl(o);
  box.innerHTML=LONG[tab]&&!q?`<div class="grp">${ctl(one(tab))}</div>`:at==='start'?`<div class="grp"></div>`+CARDS.map(c=>`<div class="grp">${c.filter(n=>OPTIONS[n]).map(n=>link(n,tile(n),n,now[n]?.())).join('')}</div>`).join(''):gs.map(([g,os])=>`<h3>${g}</h3><div class="grp">${os.map(row).join('')}</div>`).join('')||'<p class="none">No option with that name. Try another word, such as "color" or "pause".</p>';
  if(at==='start')$('.grp',box).append(host.pl);
  /* A real field in a sheet makes the phone lay the sheet out again at every move. So the field is hidden, and its choice stands beside it as plain text. */
  for(const s of $$('select',box))if(!s.nextElementSibling)s.insertAdjacentHTML('afterend',`<em class="chosen" role="button">${esc(s.selectedOptions[0]?.text||'')}</em>`);
  /* A color that nobody chose shows what the theme uses. */
  for(const i of $$('.sw input',box))if(!A.S[i.dataset.k])i.value=getComputedStyle(document.documentElement).getPropertyValue({cBg:'--bg',cAccent:'--accent'}[i.dataset.k]||'--ink').trim();
  host.dataset.page=at;if(was===at)return;box.scrollTop=0;
  if(was&&at!=='find'&&was!=='find'){A.phone.touch();if(moving())for(const e of[box,$('h2',H)])e.animate([{transform:`translateX(${at==='start'||LONG[was]===at?-44:44}px)`,opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}
  if(LONG[tab])$('.on',box)?.scrollIntoView({block:'center'})}
/* ---------- choices ---------- */
/* Android draws its own list for a choice. Ours looks the same on every phone and has large rows. */
function choose(s){
  const l=s.closest('label'),d=dialog(`<div class="ph"><h2>${esc($('span',l)?.textContent||s.getAttribute('aria-label'))}</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb">${[...s.options].map((o,i)=>`<button data-i="${i}" aria-pressed="${o.selected}"${s.dataset.k==='lang'?' translate="no"':''}><span>${esc(o.text)}</span>${ic('check')}</button>`).join('')}</div>`,'choice');
  $('[aria-pressed=true]',d)?.scrollIntoView({block:'center'});
  d.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;A.phone.touch();s.selectedIndex=b.dataset.i;const n=s.nextElementSibling;if(n)n.textContent=s.selectedOptions[0].text;d.close();s.dispatchEvent(new Event('change',{bubbles:true}))})}
/* phone.css keeps fingers off the real field, so the touch lands on its label. */
document.addEventListener('click',e=>{const s=e.target.closest('label')?.querySelector('select');if(s){e.preventDefault();choose(s)}});
/* A color: one field from light to dark. It is worn at once and the sheet stays, so more can be tried. Android's own window is behind the last button. */
const hex=(h,s,l)=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('');
const HUES=[[2,.74],[24,.84],[44,.88],[88,.5],[150,.48],[188,.6],[214,.74],[256,.62],[326,.64]],FIELD=[...HUES.map((_,i)=>hex(0,0,1-i/8)),...[.95,.88,.78,.67,.55,.43,.31,.2,.12].flatMap(l=>HUES.map(([h,s])=>hex(h,s,l)))];
function tint(i){
  const k=i.dataset.k,it=()=>$(`.panel input[type=color][data-k="${k}"]`),d=dialog(`<div class="ph"><h2>${esc($('span',i.closest('.opt')).textContent)}</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb"><div class="field">${FIELD.map(c=>`<button data-c="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${c===i.value}"></button>`).join('')}</div><button data-any><span>Any color</span>${GO}</button></div>`,'choice');
  
  d.addEventListener('click',e=>{const b=e.target.closest('[data-c]'),f=it();if(e.target.closest('[data-any]')){d.close();f.free=true;f.click()}if(!b||!f)return;A.phone.touch();$('.field [aria-pressed=true]',d)?.setAttribute('aria-pressed',false);b.setAttribute('aria-pressed',true);f.value=b.dataset.c;for(const t of['input','change'])f.dispatchEvent(new Event(t,{bubbles:true}))})}
document.addEventListener('click',e=>{const i=e.target.closest('input[type=color]');if(i&&!i.free){e.preventDefault();tint(i)}if(i)i.free=false});
/* ---------- the chapters ---------- */
export const top=(b,sum)=>`<div class="ph about">${cover(b)}<div><h2 translate="no">${esc(b.title)}</h2>${sum}</div><button class="ib" data-a="contents" aria-label="Close">${ic('close')}</button></div>`;
/* ---------- a book out of its shelf ---------- */
/* The cover leaves its place and lands in the sheet that comes up. On the way it hangs above everything, so no edge cuts it off. */
const GLIDE={duration:450,easing:'cubic-bezier(.32,.72,0,1)'};
export function fly(from,to,d){
  if(!from||!moving())return;const a=from.getBoundingClientRect(),z=to.getBoundingClientRect(),y=z.y-new DOMMatrix(getComputedStyle(d).transform).m42,f=to.cloneNode(true);
  f.classList.add('fly');f.popover='manual';f.style.left=z.x+'px';f.style.top=y+'px';f.style.width=z.width+'px';document.body.append(f);f.showPopover();from.style.visibility=to.style.visibility='hidden';
  const go=f.animate([{transform:`translate(${a.x-z.x}px,${a.y-y}px) scale(${a.width/z.width})`},{transform:'none'}],GLIDE);d.addEventListener('close',()=>go.finish(),{once:true});
  return go.finished.then(()=>{from.style.visibility=to.style.visibility='';f.remove()})}
/* Words that come later make a sheet taller. It glides to its new height, and the words fade in. */
export function grow(d,e,change){const h=d.offsetHeight;change();const by=d.offsetHeight-h;if(!moving())return;if(by)d.animate([{translate:`0 ${by}px`},{translate:'0 0'}],GLIDE);e.animate([{opacity:0},{opacity:1}],400)}
/* ---------- a sheet under the finger ---------- */
/* A sheet always has its full height and slides inside a frame that cuts it off at the bottom (phone.css). So a finger moves one finished picture: nothing is laid out or drawn again on the way. */
export function rise(p,host){
  const w=document.createElement('div'),cut=document.createElement('div');w.className='rise';cut.className='cut';cut.append(p);w.append(cut);
  new MutationObserver(()=>cut.firstChild||w.remove()).observe(cut,{childList:true});host.append(w);follow(p,w)}
/* Up makes it taller, down makes it smaller and then closes it. A list inside moves the sheet only when it is at its own top. w is what leaves the screen: the frame, or a list of choices itself. */
const fixed=p=>innerHeight<520&&innerWidth>=600||p.matches('.low,dialog'),shutIt=p=>{if(p.matches('dialog')){p.close();p.style.transform=''}else $('.ph .ib:last-child',p).click()},by=y=>y?`translateY(${y}px)`:'';
function follow(p,w=p){
  let s=null;
  p.addEventListener('touchstart',e=>{
    const t=e.touches[0];if(e.touches.length>1||e.target.closest('input[type=range],.strip'))return s=null;
    const H=p.offsetHeight,same=fixed(p),h=same?H:H-new DOMMatrix(getComputedStyle(p).transform).m42;                    // all of it, and how much of it is in view
    s={x:t.clientX,y:t.clientY,at:t.clientY,t:e.timeStamp,v:0,H,h,same,low:same?H:innerHeight*.62,now:h,down:0,on:e.target.closest('.ph')?1:0,box:e.target.closest('.pb')}},{passive:true});
  p.addEventListener('touchmove',e=>{
    if(!s||s.on<0)return;const t=e.touches[0],dy=t.clientY-s.y;
    if(!s.on){if(Math.abs(dy)<4)return;s.on=Math.abs(dy)>Math.abs(t.clientX-s.x)&&!(s.box?.scrollTop>0)&&(dy>0||!s.same&&s.h<s.H-2)?1:-1;if(s.on<0)return;s.y=t.clientY}
    e.preventDefault();s.v=.6*s.v+.4*(t.clientY-s.at)/Math.max(1,e.timeStamp-s.t);s.at=t.clientY;s.t=e.timeStamp;if(!s.moved){s.moved=true;p.classList.add('drag')}
    const want=s.h-(t.clientY-s.y),now=Math.min(s.H,Math.max(s.low,want)),down=Math.max(0,s.low-want);
    if(!s.same&&now!==s.now)p.style.transform=`translateY(${s.H-now}px)`;if(down!==s.down)w.style.transform=by(down);s.now=now;s.down=down},{passive:false});
  const end=()=>{
    const g=s;s=null;if(!g?.moved)return;const{low,now:h,down}=g;p.classList.remove('drag');
    if(down>low*.3||g.v>.5&&h<=low+1||g.v>1.6&&h<low+80){A.phone.touch();return shutIt(p)}
    if(down&&moving())w.animate([{transform:by(down)},{transform:'none'}],{duration:300,easing:'cubic-bezier(.32,.72,0,1)'});w.style.transform='';
    if(!g.same)tall(p,Math.abs(g.v)>.35?g.v<0:h>(low+g.H)/2)};
  p.addEventListener('touchend',end);p.addEventListener('touchcancel',end)}
/* While a sheet is half open, its list has extra room at the end, as much as the frame hides. A tall sheet needs none, except when the list stands at its end: then it keeps what it needs to stay where it is. */
function tall(p,on){
  const b=$('.pb',p),hid=p.offsetHeight-innerHeight*.62;if(on&&b&&!p.hasAttribute('data-tall')){const left=b.scrollHeight-b.clientHeight-b.scrollTop;p.style.setProperty('--rest',Math.max(0,hid-left)+'px')}else if(!on)p.style.removeProperty('--rest');
  p.toggleAttribute('data-tall',on);p.style.transform=''}
/* A menu stays between the clock and the line at the bottom. */
const px=v=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v))||0;
const seat=p=>{const end=innerHeight-px('--bot')-8;if(p.offsetTop+p.offsetHeight>end)p.style.top=Math.max(px('--top')+8,end-p.offsetHeight)+'px'};
/* Menus and lists of choices are put straight into the page. Every new one learns to follow. */
new MutationObserver(L=>{for(const m of L)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches('.pop'))seat(n);else if(n.matches('.choice'))follow(n)}}).observe(document.body,{childList:true});
document.addEventListener('focusin',e=>{if(e.target.matches('input[type=search],input[type=text]')){const p=e.target.closest('.panel');if(p&&!fixed(p))tall(p,true)}});
/* ---------- the sound wave ---------- */
/* A finger slides over the chapter and sees the time. The voice goes there when the finger lifts. */
let w=null;document.addEventListener('pointerdown',e=>{const x=e.target.closest('.wave');if(x){w={x,at:e.clientX,id:e.pointerId};x.setPointerCapture(e.pointerId)}});
document.addEventListener('pointermove',e=>{if(!w||e.pointerId!==w.id||!w.on&&Math.abs(e.clientX-w.at)<5)return;if(!w.on){w.on=true;w.x.classList.add('drag');A.phone.touch()}const q=w.x.getBoundingClientRect();w.f=Math.min(1,Math.max(0,(e.clientX-q.left)/q.width));A.reader.tick(w.f)});
let quiet=0;for(const t of['pointerup','pointercancel'])document.addEventListener(t,e=>{const g=w;w=null;if(!g?.on)return;g.x.classList.remove('drag');quiet=e.timeStamp+400;if(t==='pointercancel')return A.reader.tick();const q=g.x.getBoundingClientRect();A.phone.touch();g.x.onclick({stopPropagation(){},clientX:q.left+g.f*(q.width-1)})});
document.addEventListener('click',e=>{if(e.timeStamp<quiet&&e.target.closest('.wave,.player')){quiet=0;e.stopImmediatePropagation();e.preventDefault()}},true);
