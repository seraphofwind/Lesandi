// The library on a phone: a painting on top, one slim card to go on reading, the books, four tabs, and a small player that stays when a book is left.
// app.js owns the books and everything that can be done with them. This file only draws them.
import {A,$,$$,esc,ic,cover,mins,menu,save} from '/core.js';
import {melt,moving} from '/glass.js';import {show} from '/prepare.js';import {LANGS} from '/lang.js';
import {pic,icon} from '/icons.js';import {LIB,NAMES,name,tests,front,hello,listening,fresh,seek} from '/pages.js';import {side} from '/side.js';
let K,tab='books',view=null,trail=[],chip={k:'all'},words='',leaving=false;const places={},kept=new Map(),shown={};      // K: what app.js shares. view: a page above the tabs, and trail the way back. places: how far each page was scrolled. kept: the pages themselves
export const kit=()=>K,here=()=>view?JSON.stringify(view):A.books.length?tab:'first';
export {pic} from '/icons.js';
const TABS={books:'Books',reading:'Reading',listening:'Listening',search:'Search'};
const R=()=>A.reader?.R,away=()=>$('.read.away'),same=(a,b)=>a.k===b.k&&a.v===b.v;
/* Parts that did not change stay the same elements, so covers never blink and a text field keeps its cursor. */
function patch(box,H){
  const now=[...box.children],old=new Map(now.map(e=>[e.from,e])),L=H.filter(Boolean).map(h=>{let e=old.get(h);if(e)old.delete(h);else{const t=document.createElement('template');t.innerHTML=h;e=t.content.firstElementChild;e.from=h}return e});
  if(L.length!==now.length||L.some((e,i)=>e!==now[i]))box.replaceChildren(...L);return L}
/* ---------- pieces ---------- */
export const heard=s=>s<60?'0 min':mins(s),left=b=>mins(b.words*(1-b.progress)/2.5/A.S.speed)+' left',line=b=>`<span class="line"${b.progress>0?'':' hidden'}><i style="width:${Math.max(3,b.progress*100)}%"></i></span>`,by=b=>(b.fav?ic('star'):'')+esc(b.author||b.tags?.[0]||K.KIND[b.kind]);
const MENU=()=>`<button class="logo" data-menu aria-label="Menu">${K.LOGO}</button>`;
const head=()=>`<header class="head">${MENU()}<span class="cap"><button class="ib" data-opt aria-label="Options">${ic('gear')}</button><button class="ib" data-addmenu aria-label="Add books">${ic('plus')}</button></span></header>`;
/* A book that is being read: a tap opens it, the round button starts the voice. */
export const going=(b,label)=>`<section class="going" data-hold="${b.id}"><button class="all" data-open="${b.id}" aria-label="Open"></button>${cover(b)}<div>${label?`<small class="up">${label}</small>`:''}<h2 translate="no">${esc(b.title)}</h2><p>${left(b)}</p>${line(b)}</div><button class="hear" data-play="${b.id}" aria-label="Listen">${ic('play')}</button></section>`;
const vn=(b,i)=>i<12?` style="--vn:b${b.id}"`:'';
export const book=(b,i)=>`<article class="book b" data-hold="${b.id}"${vn(b,i)}><button data-open="${b.id}"><span class="stand">${cover(b)}${b.ready?`<span class="ready">${ic('check')}Ready</span>`:''}</span>${line(b)}<h3 translate="no">${esc(b.title)}</h3></button><div><p translate="no">${by(b)}</p><button class="dots" data-more="${b.id}" aria-label="More">${icon('dots')}</button></div></article>`;
export const row=(b,i)=>`<article class="entry b" data-hold="${b.id}"${vn(b,i)}><button data-open="${b.id}">${cover(b)}<span><b translate="no">${esc(b.title)}</b><small translate="no">${by(b)}</small><small>${b.status==='done'?'Finished':left(b)}</small></span></button><button class="dots" data-more="${b.id}" aria-label="More">${icon('dots')}</button></article>`;
/* Lists that would show something else than all books. */
function chips(){
  const B=A.books,tags=[...new Set(B.flatMap(b=>b.tags||[]))].sort(),series=[...new Set(B.map(b=>b.series).filter(Boolean))].sort();
  const C=[...['unread','fav','done'].map(k=>[{k},NAMES[k]]),...Object.entries(K.KIND).map(([v,n])=>[{k:'kind',v},n]),...series.map(v=>[{k:'series',v},v,1]),...tags.map(v=>[{k:'tag',v},v,1])].map(([p,n,own])=>({p,n,own,c:B.filter(b=>K.tests[p.k](b,p.v)).length,on:same(p,chip)})).filter(x=>x.on||x.c&&x.c<B.length);
  return C.length?`<div class="chips" role="group">${C.map(x=>`<button data-list="${esc(JSON.stringify(x.p))}" aria-pressed="${x.on}"${x.own?' translate="no"':''}>${esc(x.n)}${x.on?ic('close'):`<small>${x.c}</small>`}</button>`).join('')}</div>`:''}
export const title=(n,c,more='',own)=>`<div class="title"><h1${own?' translate="no"':''}>${esc(n)}</h1>${c?`<span>${c}</span>`:''}${more}</div>`;
/* Dates and large numbers. Browsers do not know how Icelandic writes them. */
export const MONTHS='janúar febrúar mars apríl maí júní júlí ágúst september október nóvember desember'.split(' '),tongue=()=>document.documentElement.lang,day=d=>tongue()==='is'?`${d.getDate()}. ${MONTHS[d.getMonth()]}`:d.toLocaleDateString(tongue(),{day:'numeric',month:'long'}),big=n=>Math.round(n).toLocaleString(tongue()==='is'?'da':tongue());
/* The head of a page above the tabs: back on one side, the menu on the other. */
export const bar=(more='')=>`<header class="head"><button class="logo" data-up aria-label="Back">${ic('back')}</button><span class="cap">${more}<button class="ib" data-menu aria-label="Menu">${K.LOGO}</button></span></header>`;
/* A long list is drawn piece by piece: more of it comes when the end is near. */
export function many(L,f,none){const n=shown[here()]||=36;longer=L.length>n;return L.length?L.slice(0,n).map(f):[`<p class="none">${none}</p>`]}
let longer=false;
/* The books of one list, with the two buttons for how it is sorted and shown. */
export function shelf(p,none='No books here yet.'){
  const L=K.list(),rows=A.S.libView==='list',[n,own]=name(p);
  return[title(n,L.length,L.length?`<button class="ib" data-sort aria-label="Sort by">${icon('sort')}</button><button class="ib" data-v aria-label="Covers or list">${rows?icon('tiles'):ic('list')}</button>`:'',own),p===chip&&chips(),[rows?'rows':'grid',many(L,rows?row:book,none)]]}
/* ---------- the four tabs ---------- */
const PAGES={
  books(){
    const now=[...A.books].filter(b=>b.opened&&b.status!=='done').sort((a,b)=>b.opened-a.opened)[0];
    return[head(),now?going(now,'Continue'):'<div class="sky"></div>','<div class="prepbox" hidden></div>',...front(now),...shelf(chip)]},
  reading(){const L=A.books.filter(b=>b.status==='reading').sort((a,b)=>(b.opened||0)-(a.opened||0));
    return[head(),'<div class="sky"></div>','<div class="prepbox" hidden></div>',title('Reading now',L.length),['list',L.length?L.map(b=>going(b)):['<p class="none">When you start a book, you find it here.</p>']],...front.next()]},
  listening(){return[head(),...listening()]},
  search(){const L=K.list();return[`<label class="find">${icon('search')}<input type="search" placeholder="Search your books" aria-label="Search your books" enterkeyhint="search"></label>`,...seek(words),['rows',many(L,row,'No book with that name.')]]}};
const welcome=()=>[`<header class="head">${MENU()}<button class="tongue" data-tongue aria-label="Language">${ic('globe')}<span translate="no">${LANGS[A.S.lang]}</span></button></header>`,'<div class="sky"></div>',hello()];
/* ---------- drawing ---------- */
export function library(k){
  /* In version 1.0.0 the chapters had a button on the bar. They have their own place now, so that button goes away once. */
  if(!K&&A.S.layout!==2){A.S.layout=2;if(A.S.tb_contents)save('tb_contents',false)}
  if(k&&!K)Object.assign(k.tests,tests);K=k||K;
  if(!$('.lib')){const h=`<div class="lib"><main class="shelf"><div class="art" aria-hidden="true"></div><div class="page"></div></main><div class="mini" hidden></div><div class="dim"></div><nav class="dock"><i></i>${Object.entries(TABS).map(([k,n])=>`<button data-tab="${k}">${icon(k)}<span>${n}</span></button>`).join('')}</nav></div>`,r=$('.read');
    if(leaving&&r){r.classList.add('away');r.insertAdjacentHTML('afterend',h)}else $('#app').innerHTML=h;leaving=false;hang();$('.shelf').addEventListener('scroll',()=>{const s=$('.shelf');places[here()]=s.scrollTop;strip();if(longer&&s.scrollHeight-s.scrollTop<s.clientHeight*3){shown[here()]+=36;draw()}},{passive:true})}
  draw();if(view)fresh(view.k)}
/* Books that pass under the clock fade out, so it stays readable. */
const strip=()=>$('.lib').classList.toggle('down',$('.shelf').scrollTop>$('.art').offsetHeight*.5);
export function draw(){
  const s=$('.shelf');if(!s)return;const at=here(),y=places[at]||0;K.pick=view?view.k==='list'?view.v:{k:'all'}:tab==='books'?chip:{k:'all'};K.q=tab==='search'&&!view?words:'';longer=false;
  const H=at==='first'?welcome():view?[bar(),...LIB[view.k](view.v)]:PAGES[tab]();
  /* A page that was seen before is still there, so its covers need not be made again. */
  let p=kept.get(at);if(!p){p=document.createElement('div');p.className='page';if(kept.size>11)kept.delete([...kept.keys()].find(k=>k!==at&&!TABS[k]))}kept.delete(at);kept.set(at,p);
  const E=patch(p,H.map(h=>Array.isArray(h)?`<div class="${h[0]}"${h[2]?` data-r="${h[2]}"`:''}></div>`:h));H.filter(Boolean).forEach((h,i)=>Array.isArray(h)&&patch(E[i],h[1]));if($('.page')!==p)$('.page').replaceWith(p);
  $('.lib').className=`lib at-${at==='first'?at:view?'view':tab}`;$$('.dock [data-tab]').forEach((b,i)=>{const on=b.dataset.tab===tab;on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');if(on)$('.dock').style.setProperty('--at',i)});
  const f=$('.find:not(.look) input');if(f&&f.value!==words)f.value=words;if(Math.abs(s.scrollTop-y)>1)s.scrollTop=y;strip();show();mini()}
/* Opens a page above the tabs. From the menu the way back leads to the tab, from a page it leads to that page. */
export function visit(k,v,top){
  if(top)trail=[];else if(view)trail.push(view);view={k,...(v===undefined?{}:{v})};places[here()]=0;shown[here()]=0;draw();fresh(k);come(24)}
const come=x=>{if(moving())for(const e of $('.page').children)if(!e.matches('.head'))e.animate([{transform:`translateX(${x}px)`,opacity:0},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.7,.2,1)'})};
export const go=t=>{view=null;trail=[];if(t!==tab)turn(t);else draw()};
function turn(t){
  const s=$('.shelf');if(view){view=null;trail=[];if(t===tab){draw();return come(-24)}}if(t===tab){if(s.scrollTop>4)s.scrollTo({top:0,behavior:moving()?'smooth':'auto'});else if(t==='search')$('.find input').focus();return}
  A.phone.touch();tab=t;draw();if(moving())for(const e of $('.page').children)if(!e.matches('.head'))e.animate([{transform:'translateY(12px)',opacity:e.matches('.going,.today,.find')?1:0},{transform:'none',opacity:1}],{duration:280,easing:'cubic-bezier(.2,.7,.2,1)'})}
/* One step back inside the library. */
export function up(){if(view){view=trail.pop()||null;draw();come(-24);return true}if(tab!=='books'){turn('books');return true}if(chip.k!=='all'){chip={k:'all'};draw();return true}return false}
/* ---------- the painting ---------- */
let hung=['annunciation',false];const LOOK={annunciation:12,athens:20,babel:10,baptist:42,harvest:70,hunters:50,issus:12,jerome:8,matthew:78};      // on a wide screen: how far down the painting we look, in percent
export function art(name,t,dark){if(hung[0]!==name||hung[1]!==dark){hung=[name,dark];hang()}}
function hang(){
  const a=$('.art');if(!a)return;const[n]=hung,f=document.createElement('picture');if(a.lastElementChild?.dataset.of===n)return;f.dataset.of=n;f.style.setProperty('--y',LOOK[n]+'%');f.innerHTML=`<source media="(min-aspect-ratio:1/1)" srcset="/paintings/${n}.webp"><img alt="" src="/paintings/tall/${n}.webp">`;
  const i=$('img',f),old=[...a.children];a.append(f);i.decode().catch(()=>{}).then(()=>{f.classList.add('up');setTimeout(()=>old.forEach(x=>x.remove()),moving()?700:0)})}
/* ---------- the small player ---------- */
/* phone.js calls mini() after every change of the page, so mini() only touches what is different. */
/* True when the voice is reading: then the book stays open behind the library. */
export function keep(){return leaving=!!R()?.playing}
/* Back into the book that is still open. */
export function back(id,at,play){
  const r=away();if(!r||at||R()?.book.id!==id)return false;(document.activeElement?.closest('[data-hold],.mini')||$('.mini')).querySelector('.cover').style.viewTransitionName='book';melt(()=>{$('.lib').remove();r.classList.remove('away')},'open');A.reader.wake('full');if(play&&!R().playing)A.reader.toggle();return true}
export function mini(){
  const m=$('.mini'),r=away()&&R();if(!m)return;m.hidden=!r;$('.lib').classList.toggle('with-mini',!!r);
  if(r){if(m.dataset.id!==r.book.id){m.dataset.id=r.book.id;m.innerHTML=`<button class="all" data-back aria-label="Back to the book"></button>${cover(r.book)}<span><b translate="no">${esc(r.book.title)}</b><small translate="no"></small></span><button class="ib" data-toggle aria-label="Play or pause"></button><button class="ib" data-stop aria-label="Close">${ic('close')}</button>`}
    const t=$('small',m),n=r.book.sections[r.n]?.title||'',b=$('[data-toggle]',m);if(t.textContent!==n)t.textContent=n;if(b.dataset.on!==String(r.playing)){b.dataset.on=r.playing;b.innerHTML=ic(r.playing?'pause':'play')}}
  $$('.hear[data-play]').forEach(b=>{const on=String(!!(r&&r.playing&&r.book.id===b.dataset.play));if(b.dataset.on!==on){b.dataset.on=on;b.innerHTML=ic(on==='true'?'pause':'play')}})}
/* ---------- touch ---------- */
/* A finger that rests on a book opens its menu. */
let hold=0,held=false;const let_go=()=>{clearTimeout(hold);$('.held')?.classList.remove('held')};
document.addEventListener('pointerdown',e=>{held=false;const c=e.target.closest('[data-hold]');if(!c||e.target.closest('.dots,.hear'))return;const x=e.clientX,y=e.clientY;c.classList.add('held');
  hold=setTimeout(()=>{held=true;let_go();A.phone.touch('long');K.more(A.books.find(b=>b.id===c.dataset.hold),x-40,y+14)},430)});
for(const t of['pointerup','pointercancel','scroll'])document.addEventListener(t,let_go,true);
document.addEventListener('click',e=>{if(held){held=false;e.preventDefault();e.stopImmediatePropagation()}},true);
/* The buttons of the library itself. The others are known to app.js. */
document.addEventListener('click',e=>{
  const b=e.target.closest('.lib button');if(!b||b.closest('.panel'))return;const d=b.dataset,q=b.getBoundingClientRect();
  if(d.tab)turn(d.tab);else if(d.visit)visit(...JSON.parse(d.visit));else if('up'in d)up();else if('menu'in d)side(hung[0]);
  else if(d.list){const p=JSON.parse(d.list);chip=same(p,chip)?{k:'all'}:p;A.phone.touch();draw()}
  else if('sort'in d)menu(q.right-250,q.bottom+4,Object.entries(K.SORTS).map(([k,n])=>[k===K.sort?'check':'',n,()=>{K.sort=k;melt(draw,'pick')}]));
  else if('tongue'in d)menu(q.right-250,q.bottom+6,Object.entries(LANGS).map(([k,n])=>[k===A.S.lang?'check':'',n,()=>save('lang',k)]));
  else if('back'in d)back(R().book.id);else if('toggle'in d)A.reader.toggle();else if('stop'in d){K.close();away()?.remove();K.load().then(draw)}
  else if(d.play&&away()&&R()?.book.id===d.play){e.stopImmediatePropagation();A.reader.toggle()}},true);
document.addEventListener('input',e=>{if(e.target.closest('.find:not(.look)')){words=e.target.value;places.search=0;shown.search=0;draw()}});
