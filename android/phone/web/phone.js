// What a phone does differently. Runs before app.js, so the options below are in place when the page is built.
import {A,$,$$,api,follow,toast,shut} from '/core.js';import {OPTIONS,DEFAULTS} from '/options.js';
import {library,art,keep,back,mini,up} from '/home.js';import {extra,look as seekFiles} from '/pages.js';import {hold} from '/hold.js';import {shutSide} from '/side.js';import {bar,player,voice,look,watch,around,reflow} from '/read.js';import {page,top,rise,fly,grow} from '/sheet.js';import {ask,away} from '/choose.js';
const P=window.Phone;                                                                // the Android app around this page. Not there when the page is tested in a browser
/* What the shared app asks the phone to draw in its place. touch is a light tap that the finger feels. */
A.phone={library:k=>{library(k);shown()},art:paint,keep,back,bar,player,voice,look,watch,around,reflow,page,top,rise,fly,grow,ask,away,extra,hold,touch:(how='')=>P?.touch?.(how)};
/* The app around the page knows where the clock is and how large the person likes text. It hears which theme is worn, for the next start. */
if(P?.room)for(const[k,v]of Object.entries(JSON.parse(P.room())))document.documentElement.style.setProperty(k,v);
let worn='';function paint(name,t,dark){art(name,t,dark);const n=document.documentElement.dataset.theme;if(n!==worn)P?.look?.(worn=n)}
/* Its cover with the logo stays until the library is there with its painting and the first books. */
let drawn=0;function shown(){if(drawn++)return;const first=$$('.lib img').slice(0,6).map(i=>i.decode().catch(()=>{}));Promise.race([Promise.all(first),new Promise(r=>setTimeout(r,900))]).then(()=>requestAnimationFrame(()=>{document.documentElement.classList.add('shown');P?.shown?.();setTimeout(seekFiles,1200)}))}
/* ---------- options that fit a phone ---------- */
const set=(k,o)=>{for(const t of Object.values(OPTIONS))for(const g of Object.values(t.groups))for(const x of g)if(x.k===k){Object.assign(x,o);if('d'in o)DEFAULTS[k]=o.d}};
const drop=(...K)=>{for(const t of Object.values(OPTIONS))for(const[n,g]of Object.entries(t.groups)){t.groups[n]=g.filter(x=>!K.includes(x.k));if(!t.groups[n].length)delete t.groups[n]}};
const V=OPTIONS.Voice;delete V.groups['Your phone'];V.groups={Narrator:V.groups.Narrator,'Your computer':[{k:'_link',l:'Speech from my computer',t:'link'}],...V.groups};
delete OPTIONS.Keys;drop('steps','cfg','scrollbar','zoom');DEFAULTS.scrollbar=false;DEFAULTS.goal=15;
set('size',{d:21});set('coverSize',{d:140,min:80,max:300});set('cacheGb',{d:1,max:20});set('ahead',{d:4});set('barHide',{d:true});for(const k of['contents','bare','full','search','marks'])set('tb_'+k,{d:false});
/* ---------- the app around the page ---------- */
const reader=()=>A.reader?.R,tap=s=>$(s)?.click(),inBook=()=>$('.read:not(.away)');
/* One step back: true when there was something to close. */
window.goBack=()=>{const d=$$('dialog[open]').at(-1);if(d){d.close();return true}if($('.pop')){shut();getSelection().removeAllRanges();return true}if(!getSelection().isCollapsed){getSelection().removeAllRanges();return true}if(shutSide())return true;
  const p=$$('.panel:not(.gone) .ph .ib:not([hidden])')[0];if(p){p.click();return true}if(inBook()){tap('.rtop [data-a=home]');return true}return up()};
/* Buttons on the lock screen and the headphones. */
window.press=a=>{const R=reader();if(!R)return;if(a==='next'||a==='prev')return tap(`.player [data-a=${a}]`);if((a==='play')!==R.playing)A.reader.toggle()};
/* Books that arrive from another app, or from the file chooser. */
window.addFiles=async paths=>{const r=await follow(await api('add',{paths}),'Adding books');await A.home();if(r?.result){for(const b of r.result.bad)toast('Could not add '+b.replace(/</g,'&lt;'),9000);if(r.result.added.length===1)A.open(r.result.added[0]);else if(r.result.added.length)toast(`${r.result.added.length} books ready`)}};
/* Text that another app shares becomes a book too. */
window.addText=async(title,text)=>{const r=await api('paste',{title,text});await A.home();A.open(r.id)};
/* Another app took the sound, such as a call: the reading stops too. */
const Sound=window.Audio;window.Audio=function(u){const a=new Sound(u);a.addEventListener('pause',()=>{const R=reader();if(R&&R.au===a&&R.playing&&!a.ended&&a.currentTime<a.duration-.05)A.reader.toggle()});return a};window.Audio.prototype=Sound.prototype;
let told='';const tell=()=>{const R=reader(),s=JSON.stringify(R?{on:R.playing,book:R.book.title,author:R.book.author||'',id:R.book.cover?R.book.id:'',part:$('#sect')?.textContent||''}:{on:false});if(s!==told){told=s;P?.reading(s)}mini()};
/* A touch beside a sheet closes it, and does nothing else. */
document.addEventListener('click',e=>{const p=$('.panel:not(.gone)');if(p&&!e.target.closest('.panel,.pop,.popx,dialog,#toasts,.rtop')){e.stopImmediatePropagation();e.preventDefault();$$('.ph .ib',p).at(-1).click()}},true);
/* Words stay marked only as long as their own menu is open. */
document.addEventListener('click',e=>e.target.closest('.rtop,.begin,.player')&&getSelection().removeAllRanges(),true);
/* A light tap when a switch turns or the voice starts and stops. */
document.addEventListener('change',e=>e.target.matches('.tg')&&A.phone.touch());
document.addEventListener('click',e=>e.target.closest('.play,.hear,[data-toggle],[data-a=listen]')&&A.phone.touch('play'),true);
/* ---------- the page ---------- */
const moved=new WeakSet();
function dress(){const r=$('.read');if(r&&!moved.has(r)){moved.add(r);new MutationObserver(tell).observe(r,{attributes:true,attributeFilter:['class']});new MutationObserver(tell).observe($('#sect'),{childList:true,characterData:true})}tell()}
new MutationObserver(dress).observe($('#app'),{childList:true});
/* Two fingers make the text or the page bigger and smaller. The reader already knows Ctrl and the wheel. */
let far=0;const gap=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
addEventListener('touchstart',e=>{if(e.touches.length===2&&inBook())far=gap(e)},{passive:true});
addEventListener('touchmove',e=>{if(!far||e.touches.length!==2)return;const n=Math.trunc((gap(e)-far)/16);if(!n)return;far+=n*16;for(let i=0;i<Math.abs(n);i++)dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,deltaY:-50*n,cancelable:true}))},{passive:true});
addEventListener('touchend',e=>{if(e.touches.length<2)far=0});
/* Words are selected by holding a finger on them. The menu for them comes when the selection rests. */
let rest;document.addEventListener('selectionchange',()=>{clearTimeout(rest);const s=getSelection();if(s.isCollapsed||!$('.textv')?.contains(s.anchorNode))return;rest=setTimeout(()=>$('.textv')?.dispatchEvent(new MouseEvent('mouseup')),420)});
/* Text fields keep Android's own menu, where Paste is. */
for(const t of['focusin','focusout'])document.addEventListener(t,e=>e.target.matches('input,textarea')&&P?.editing(t==='focusin'));
