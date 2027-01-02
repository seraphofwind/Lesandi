// Sheets that come up from below: the options as pages, a list for every choice, the top of the chapters, and how a sheet follows the finger.
import {A,$,$$,esc,ic,cover,dialog} from '/core.js';import {moving} from '/glass.js';import {OPTIONS} from '/options.js';
import {pic} from '/home.js';
const GO=pic('<path d="M9.500 6l6 6-6 6"/>'),UPDOWN=pic('<path d="M8 9.500l4-4 4 4M8 14.500l4 4 4-4"/>');
/* ---------- options ---------- */
/* One list of topics, and one page for each. The voice and the font have long lists, so they get a page of their own. */
const COLOR={Voice:'#d9570b',Skip:'#737a89',Text:'#2f6fe0',Colors:'#d1366f',Focus:'#a87400',Screen:'#0c8a6b',Profiles:'#7048e0'},CARDS=[['Voice','Skip'],['Text','Colors','Focus'],['Screen','Profiles']];
const LONG={voice:'Voice',font:'Text'},one=k=>Object.values(OPTIONS).flatMap(t=>Object.values(t.groups).flat()).find(o=>o.k===k);
const now={Voice:()=>A.voices.find(v=>v.id===A.S.voice)?.name,Text:()=>A.S.font,Colors:()=>A.S.theme};now.voice=now.Voice;now.font=now.Text;
const link=(to,icon,text,value)=>`<button class="link" data-tab="${to}">${icon}<span>${text}</span>${value?`<em${LONG[to]||to==='Voice'?' translate="no"':''}>${esc(value)}</em>`:''}${GO}</button>`;
const tile=n=>`<i class="tile" style="--c:${COLOR[n]}">${ic(OPTIONS[n].icon)}</i>`;
export function page(host,tab,q,gs,ctl){
  const at=q?'find':tab||'start',was=host.dataset.page,box=$('.pb',host),up=LONG[tab]??'',H=$('.ph',host);host.pl??=$('.pl',host);
  if(!$('.ret',H))H.insertAdjacentHTML('afterbegin',`<button class="ib ret" aria-label="Back">${ic('back')}</button>`);const b=$('.ret',H);b.hidden=at==='start'||at==='find';b.dataset.tab=up;$('h2',H).textContent=LONG[tab]?one(tab).l:tab||'Options';
  const row=o=>LONG[o.k]&&!q?link(o.k,'',o.l,now[o.k]()):ctl(o);
  box.innerHTML=LONG[tab]&&!q?`<div class="grp">${ctl(one(tab))}</div>`:at==='start'?`<div class="grp"></div>`+CARDS.map(c=>`<div class="grp">${c.filter(n=>OPTIONS[n]).map(n=>link(n,tile(n),n,now[n]?.())).join('')}</div>`).join(''):gs.map(([g,os])=>`<h3>${g}</h3><div class="grp">${os.map(row).join('')}</div>`).join('')||'<p class="none">No option with that name. Try another word, such as "color" or "pause".</p>';
  if(at==='start')$('.grp',box).append(host.pl);
  /* A color that nobody chose shows what the theme uses. */
  for(const i of $$('.sw input',box))if(!A.S[i.dataset.k])i.value=getComputedStyle(document.documentElement).getPropertyValue({cBg:'--bg',cAccent:'--accent'}[i.dataset.k]||'--ink').trim();
  host.dataset.page=at;if(was===at)return;box.scrollTop=0;
  if(was&&at!=='find'&&was!=='find'){A.phone.touch();if(moving())for(const e of[box,$('h2',H)])e.animate([{transform:`translateX(${at==='start'||LONG[was]===at?-44:44}px)`,opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}
  if(LONG[tab])$('.on',box)?.scrollIntoView({block:'center'})}
/* ---------- choices ---------- */
/* Android draws its own list for a choice. Ours looks the same on every phone and has large rows. */
function choose(s){
  const l=s.closest('label'),d=dialog(`<div class="ph"><h2>${esc($('span',l)?.textContent||s.getAttribute('aria-label'))}</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb">${[...s.options].map((o,i)=>`<button data-i="${i}" aria-pressed="${o.selected}"${s.dataset.k==='lang'?' translate="no"':''}><span>${esc(o.text)}</span>${ic('check')}</button>`).join('')}</div>`);
  d.className='choice';$('[aria-pressed=true]',d)?.scrollIntoView({block:'center'});
  d.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;A.phone.touch();s.selectedIndex=b.dataset.i;d.close();s.dispatchEvent(new Event('change',{bubbles:true}))})}
/* phone.css keeps fingers off the real field, so the touch lands on its label. */
document.addEventListener('click',e=>{const s=e.target.closest('label')?.querySelector('select');if(s){e.preventDefault();choose(s)}});
/* A color: one field from light to dark. It is worn at once and the sheet stays, so more can be tried. Android's own window is behind the last button. */
const hex=(h,s,l)=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('');
const HUES=[[2,.74],[24,.84],[44,.88],[88,.5],[150,.48],[188,.6],[214,.74],[256,.62],[326,.64]],FIELD=[...HUES.map((_,i)=>hex(0,0,1-i/8)),...[.95,.88,.78,.67,.55,.43,.31,.2,.12].flatMap(l=>HUES.map(([h,s])=>hex(h,s,l)))];
function tint(i){
  const k=i.dataset.k,it=()=>$(`.panel input[type=color][data-k="${k}"]`),d=dialog(`<div class="ph"><h2>${esc($('span',i.closest('.opt')).textContent)}</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb"><div class="field">${FIELD.map(c=>`<button data-c="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${c===i.value}"></button>`).join('')}</div><button data-any><span>Any color</span>${GO}</button></div>`);
  d.className='choice';
  d.addEventListener('click',e=>{const b=e.target.closest('[data-c]'),f=it();if(e.target.closest('[data-any]')){d.close();f.free=true;f.click()}if(!b||!f)return;A.phone.touch();$('.field [aria-pressed=true]',d)?.setAttribute('aria-pressed',false);b.setAttribute('aria-pressed',true);f.value=b.dataset.c;for(const t of['input','change'])f.dispatchEvent(new Event(t,{bubbles:true}))})}
document.addEventListener('click',e=>{const i=e.target.closest('input[type=color]');if(i&&!i.free){e.preventDefault();tint(i)}if(i)i.free=false});
/* ---------- the chapters ---------- */
export const top=(b,sum)=>`<div class="ph about">${cover(b)}<div><h2 translate="no">${esc(b.title)}</h2>${sum}</div><button class="ib" data-a="contents" aria-label="Close">${ic('close')}</button></div>`;
/* ---------- a sheet under the finger ---------- */
/* Up makes it taller, down makes it smaller and then closes it. A list inside moves the sheet only when it is at its own top. */
const px=v=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v))||0,half=()=>innerHeight*.62,full=()=>innerHeight-px('--top')-px('--bot')-20;      // the same heights as in phone.css
const fixed=p=>innerHeight<520&&innerWidth>=600||p.matches('.low,dialog'),shutIt=p=>p.matches('dialog')?p.close():$('.ph .ib:last-child',p).click();
function follow(p){
  let s=null;
  p.addEventListener('touchstart',e=>{const t=e.touches[0];s=e.touches.length>1||e.target.closest('input[type=range],.strip')?null:{x:t.clientX,y:t.clientY,at:t.clientY,t:e.timeStamp,v:0,h:p.offsetHeight,on:e.target.closest('.ph')?1:0,box:e.target.closest('.pb')}},{passive:true});
  p.addEventListener('touchmove',e=>{
    if(!s)return;const t=e.touches[0],dy=t.clientY-s.y;
    if(!s.on){if(Math.abs(dy)<4)return;s.on=Math.abs(dy)>Math.abs(t.clientX-s.x)&&!(s.box?.scrollTop>0)&&(dy>0||!fixed(p)&&s.h<full()-2)?1:-1;if(s.on>0)s.y=t.clientY}
    if(s.on<0)return;e.preventDefault();s.v=.6*s.v+.4*(t.clientY-s.at)/Math.max(1,e.timeStamp-s.t);s.at=t.clientY;s.t=e.timeStamp;s.moved=true;p.classList.add('drag');
    const want=s.h-(t.clientY-s.y),low=fixed(p)?s.h:half();if(!fixed(p))p.style.height=Math.min(full(),Math.max(low,want))+'px';p.style.transform=want<low?`translateY(${low-want}px)`:''},{passive:false});
  const end=()=>{
    const g=s;s=null;if(!g?.moved)return;const low=fixed(p)?g.h:half(),h=p.offsetHeight,down=new DOMMatrix(getComputedStyle(p).transform).m42;p.classList.remove('drag');
    if(down>low*.3||g.v>.5&&h<=low+1||g.v>1.6&&h<low+80){A.phone.touch();return shutIt(p)}
    if(down&&moving())p.animate([{transform:`translateY(${down}px)`},{transform:'none'}],{duration:300,easing:'cubic-bezier(.32,.72,0,1)'});p.style.transform='';
    if(!fixed(p)){p.toggleAttribute('data-tall',Math.abs(g.v)>.35?g.v<0:h>(low+full())/2);p.style.height=''}};
  p.addEventListener('touchend',end);p.addEventListener('touchcancel',end)}
/* A menu stays between the clock and the line at the bottom. */
const seat=p=>{const end=innerHeight-px('--bot')-8;if(p.offsetTop+p.offsetHeight>end)p.style.top=Math.max(px('--top')+8,end-p.offsetHeight)+'px'};
/* Every new sheet learns to follow. A field that is being typed in needs the whole height. */
new MutationObserver(L=>{for(const m of L)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches('.pop'))seat(n);for(const p of[n,...$$('.panel',n)])if(p.matches('.panel,.choice')&&!p.follows){p.follows=true;follow(p)}}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('focusin',e=>{if(e.target.matches('input[type=search],input[type=text]'))e.target.closest('.panel')?.setAttribute('data-tall','')});
/* ---------- the sound wave ---------- */
/* A finger slides over the chapter and sees the time. The voice goes there when the finger lifts. */
let w=null;document.addEventListener('pointerdown',e=>{const x=e.target.closest('.wave');if(x){w={x,at:e.clientX,id:e.pointerId};x.setPointerCapture(e.pointerId)}});
document.addEventListener('pointermove',e=>{if(!w||e.pointerId!==w.id||!w.on&&Math.abs(e.clientX-w.at)<5)return;if(!w.on){w.on=true;w.x.classList.add('drag');A.phone.touch()}const q=w.x.getBoundingClientRect();w.f=Math.min(1,Math.max(0,(e.clientX-q.left)/q.width));A.reader.tick(w.f)});
let quiet=0;for(const t of['pointerup','pointercancel'])document.addEventListener(t,e=>{const g=w;w=null;if(!g?.on)return;g.x.classList.remove('drag');quiet=e.timeStamp+400;if(t==='pointercancel')return A.reader.tick();const q=g.x.getBoundingClientRect();A.phone.touch();g.x.onclick({stopPropagation(){},clientX:q.left+g.f*(q.width-1)})});
document.addEventListener('click',e=>{if(e.timeStamp<quiet&&e.target.closest('.wave,.player')){quiet=0;e.stopImmediatePropagation();e.preventDefault()}},true);
