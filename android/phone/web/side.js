// The menu behind the logo: everything in the library, with how much there is of it.
import {A,$} from '/core.js';
import {icon} from '/icons.js';import {kit,visit,go,here,heard} from '/home.js';import {today,surprise} from '/pages.js';import {moving,part} from '/glass.js';import {options} from '/panel.js';
const open=()=>$('.side2:not(.gone)');
/* Name, icon, what it opens, how many. */
function groups(){
  const B=A.books,S=A.state,n=k=>B.filter(b=>kit().tests[k](b)).length,uniq=f=>new Set(B.flatMap(f).filter(Boolean)).size,L=(k,i,t)=>[t,i,['list',{k}],n(k)];
  return[['',[L('all','books','All books'),L('reading','reading','Reading now'),L('later','later','To read'),L('fav','star','Favorites'),L('unread','unread','Not started'),L('done','done','Finished')]],
    ['Browse',[['Authors','author',['authors'],uniq(b=>b.author)],['Book series','series',['series'],uniq(b=>b.series)],['Collections','tags',['tags'],uniq(b=>b.tags||[])],['Formats and length','form',['forms']],['Your best rated','award',['list',{k:'rated'}],n('rated')],['Surprise me','dice',surprise]]],
    ['Yours',[['Your notes','quote',['quotes'],S.notes],['Bookmarks','mark',['places'],S.places],['Your words','word',['words'],S.words]]],
    ['Listening',[['Your listening','listening',()=>go('listening')],['Ready to listen','ready',['list',{k:'ready'}],n('ready')],['Voices','voice',()=>panel('voice')]]],
    ['More books',[['On this phone','found',['found'],S.nfiles],['Folders','folder',['folders']],['Downloads','ready',['found','Download']],['Bookstore','store',()=>A.books.length?go('store'):visit('store',undefined,true)],['Trash','trash',['trash'],S.trash?.length]]],
    ['Lesandi',[['The paintings','frame',['frames']],['Options','gear',()=>panel('')],['Send feedback','mail',()=>location.href='https://github.com/seraphofwind/Lesandi/issues']]]]}
function panel(tab){const p=document.createElement('aside');p.className='panel';A.phone.rise(p,$('.lib'));options(p,()=>part(p),tab)}
export function side(painting){
  if(open())return shutSide();const t=today(),G=groups(),d=document.createElement('aside');d.className='side2';d.setAttribute('aria-label','Menu');
  d.innerHTML=`<div class="sh"><img alt="" src="/paintings/tall/${painting}.webp"><span class="brand2">${kit().LOGO}<b translate="no">Lesandi</b></span><button class="goal" data-tabs="listening"><span><b>${heard(t.now)}</b><small>Today</small></span><span><b>${t.streak}</b><small>${t.streak===1?'day in a row':'days in a row'}</small></span></button></div><nav>${G.map(([h,L],g)=>`${h?`<h3>${h}</h3>`:''}${L.map(([n,i,to,c],k)=>`<button data-side="${g},${k}"${Array.isArray(to)&&here()===JSON.stringify(to[1]?{k:to[0],v:to[1]}:{k:to[0]})?' aria-current="page"':''}>${icon(i)}<span>${n}</span>${c?`<b>${c}</b>`:''}</button>`).join('')}`).join('')}</nav>`;
  d.addEventListener('click',e=>{const b=e.target.closest('[data-side]');if(e.target.closest('.goal'))return shutSide();if(!b)return;const[g,k]=b.dataset.side.split(','),to=G[g][1][k][2];A.phone.touch();shutSide();Array.isArray(to)?visit(to[0],to[1],true):to()});
  pull(d);$('.lib').append(d)}
export function shutSide(){const d=open();if(!d)return false;if(!moving())d.remove();else{d.style.transform='';d.classList.add('gone');setTimeout(()=>d.remove(),260)}return true}
/* A finger pushes the menu back to the side. */
function pull(d){
  let s=null;d.addEventListener('touchstart',e=>{const t=e.touches[0];s=e.touches.length>1?null:{x:t.clientX,y:t.clientY,on:0,t:e.timeStamp}},{passive:true});
  d.addEventListener('touchmove',e=>{if(!s||s.on<0)return;const t=e.touches[0],x=t.clientX-s.x;if(!s.on){const y=t.clientY-s.y;if(Math.hypot(x,y)<6)return;s.on=x<0&&Math.abs(x)>Math.abs(y)*1.2?1:-1}if(s.on>0){e.preventDefault();s.d=Math.min(0,x);d.classList.add('drag');d.style.transform=`translateX(${s.d}px)`}},{passive:false});
  const end=e=>{const g=s;s=null;if(!g?.on||g.on<0)return;d.classList.remove('drag');if(-g.d>d.offsetWidth*.3||-g.d/(e.timeStamp-g.t)>.45){A.phone.touch();if(moving())d.animate([{transform:`translateX(${g.d}px)`},{transform:'translateX(-105%)'}],{duration:200,easing:'ease-out',fill:'forwards'});d.style.transform='';d.classList.add('gone');setTimeout(()=>d.remove(),200)}else{d.style.transform=''}};
  d.addEventListener('touchend',end);d.addEventListener('touchcancel',end)}
document.addEventListener('click',e=>{if(e.target.matches('.dim')&&open())shutSide()});
