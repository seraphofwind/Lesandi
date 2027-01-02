// Words under the finger in a book: a tile above them, and buttons at the bottom right to listen, to underline a word and to add a note. reader.js says which words, and keeps what is drawn on them.
import {A,$,ic,esc,api,save,toast,dialog,menu,shut} from '/core.js';import {pic,icon,raw} from '/icons.js';import {HUES,word,share} from '/pages.js';
const P=window.Phone,DOTS=pic('<g fill="currentColor" stroke="none"><circle cx="12" cy="5.500" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="12" cy="18.500" r="1.800"/></g>'),
  TRANSLATE=pic('<path d="M3.500 6.500h10M8.500 4v2.500M11.500 6.500c-.9 4-3.600 7-7.500 8.700M5.800 9.500c1.300 2.500 3.300 4.300 5.700 5.300M11.800 20l4.300-10.200L20.400 20M13.300 16.700h5.700"/>'),
  SOUND=pic('<path d="M4 9.500v5h3.300L12 18.500v-13L7.300 9.500z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 010 6M18 6.300a8 8 0 010 11.400"/>'),NOTE=pic('<path stroke-width="2.400" d="M5 7h14M5 12h14M5 17h8"/>');
/* Each of the two buttons remembers its own color. */
const hue=k=>A.S[k]||HUES[0],trio=k=>{const c=hue(k),i=HUES.indexOf(c);return[HUES[(i+2)%HUES.length],HUES[(i+1)%HUES.length],c].map(x=>`<i class="c-${x}"></i>`).join('')};
const clear=()=>{shut();getSelection().removeAllRanges()},px=v=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v))||0;
const translate=t=>P?P.translate(t):toast('On the phone, this opens your translate app.');
/* A link outside the app opens in the browser. */
const search=t=>Object.assign(document.createElement('a'),{href:'https://www.google.com/search?q='+encodeURIComponent(t),target:'_blank',rel:'noreferrer'}).click();
window.noTranslate=()=>toast('No translate app was found on this phone.');
const make=(cls,html,on)=>{const e=document.createElement('div');e.className='pop '+cls;e.innerHTML=html;e.onmousedown=x=>x.preventDefault();e.onclick=x=>{const b=x.target.closest('button');if(b){A.phone.touch();on(b.dataset,b)}};document.body.append(e);return e};
/* The same words are often reported twice: when the finger leaves and when the choice rests. The tile opens once, and when other words are chosen it only moves. */
let shown='';
export function hold(o){
  const k=JSON.stringify([o.at,o.marks]),was=$('.deeds.pop');if(was&&k===shown)return;shown=k;if(was)document.querySelectorAll('.pop').forEach(e=>e.remove());const last=o.marks.at(-1),few=o.at.e-o.at.a<4,line=o.marks.findLast(m=>m.line),back=o.marks.findLast(m=>!m.line),b=(k,i,t)=>`<button data-k="${k}">${i}<span>${t}</span></button>`;
  const DO={copy(){navigator.clipboard.writeText(o.text);toast('Copied',1200)},mark:()=>o.add({color:hue('hueMark'),text:o.text}),drop(){forget(o,last)},translate:()=>translate(o.text),
    mean:()=>word(o.text,{book:o.book,at:{sec:o.at.sec,chunk:o.at.chunk},text:o.sentence}),hear:o.hear,line:()=>keep(o,line,few),note:()=>o.note(back||{at:o.at,text:o.text,color:hue('hueMark')})};
  const act=(d,e)=>{if(d.hues)return colors(d.hues);if(d.hue)return pick(d.hue);if(d.k==='more'){const q=e.getBoundingClientRect();clear();return menu(q.right-250,q.bottom+12,[['search','Web search',()=>search(o.text)],['note','Note',DO.note],[raw('share'),'Share',()=>share(o.text)]])}clear();DO[d.k]()};
  const tile=make('deeds',b('copy',ic('paste'),'Copy')+(last?b('drop',icon('trash'),'Delete'):b('mark',`<i class="c-${hue('hueMark')}"></i>`,'Highlight'))+b('translate',TRANSLATE,'Translate')+(few?b('mean',icon('word'),'Dictionary'):'')+b('more',DOTS,'More'),act);
  const two=(k,name,what,label,i)=>`<span><button class="trio" data-hues="${k}" aria-label="${name}">${trio(k)}</button><button class="round" data-k="${what}" aria-label="${label}">${i}</button></span>`;
  const tools=make('tools',`<div class="inks" hidden></div><button class="round" data-k="hear" aria-label="Listen from here">${SOUND}</button><div>${two('hueLine','Color of the line','line','Underline and keep','<b>A</b>')}${two('hueMark','Highlight color','note','Add a note',NOTE)}</div>`,act);
  if(was)tile.style.animation=tools.style.animation='none';
  /* The colors of one button stand above it. A color is worn at once by what is already drawn there. */
  const H=$('.inks',tools),colors=k=>{H.hidden=!H.hidden&&H.dataset.of===k;H.dataset.of=k;H.innerHTML=HUES.map(c=>`<button class="c-${c}" data-hue="${c}" aria-label="Color ${c}" aria-pressed="${c===hue(k)}"></button>`).join('')};
  const pick=c=>{const k=H.dataset.of,m=k==='hueLine'?line:back;save(k,c);H.hidden=true;$(`[data-hues=${k}]`,tools).innerHTML=trio(k);const i=$('[data-k=mark] i',tile);if(i)i.className='c-'+hue('hueMark');if(m)o.change(m,{color:c})};
  /* The tile stands above the words, or below them when there is no room. The buttons stay clear of the player, of the tile and of the words. */
  const q=o.spot,h=tile.offsetHeight;let y=q.top-h-10;if(y<px('--top')+8)y=Math.min(q.bottom+44,innerHeight-px('--bot')-h-8);
  tile.style.top=y+'px';tile.style.left=Math.max(8,Math.min(q.left+q.width/2-tile.offsetWidth/2,innerWidth-tile.offsetWidth-8))+'px';
  const play=$('.read:not(.pl-hidden,.pl-ghost,.mode-read,.ptop) .player');let up=play?innerHeight-play.getBoundingClientRect().top+12:px('--bot')+16;const end=innerHeight-up-tools.offsetHeight-8,lift=innerHeight-Math.min(y,q.top)+12;
  if(Math.max(y+h,q.bottom)>end&&innerHeight-lift-tools.offsetHeight>px('--top')+8)up=Math.max(up,lift);tools.style.bottom=up+'px'}
/* What goes with a mark: a word that was kept because of it leaves your words too. */
async function forget(o,m){o.drop(m.id);if(m.word)await api('words',{word:m.word,delete:1})}
/* ---------- a word to keep ---------- */
const SORTS=[['word','Word'],['person','Person'],['subject','Subject']];
async function keep(o,m,few){
  m??=await o.add({line:1,color:hue('hueLine'),text:o.text});const w=o.text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'')||o.text,[G,W]=few?await Promise.all([api('mean',{word:w}),api('words',{})]):[];
  /* The word stands in your words the way the dictionary writes it. A word you already had stays there when this line goes. */
  const name=m.word||G?.[0]?.[0]||w,mean=G?.[0]?.[1]?.[0]?.[1]||'',mine=!!m.word||few&&!W.some(x=>x.word===name);let sort=m.sort||'word',gone=false;
  const store=()=>few&&api('words',{word:name,data:{mean,text:o.sentence,book:o.book,at:{sec:o.at.sec,chunk:o.at.chunk},sort,note:m.note||''}});
  if(few&&!m.word){store();if(mine)o.change(m,{word:name})}
  const d=dialog(`<div class="ph"><h2>${few?'Add to your words':'Underlined'}</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb">${few?`<div class="sorts">${SORTS.map(([k,t])=>`<button data-sort="${k}" aria-pressed="${k===sort}">${t}</button>`).join('')}</div>`:''}
    <div class="kept"><p translate="no">${esc(w)}</p><button class="ib" data-to aria-label="Translate">${TRANSLATE}</button>${mean?`<small translate="no">${esc(mean)}</small>`:''}</div>
    <label class="f"><span>Comment</span><textarea rows="2">${esc(m.note||'')}</textarea></label>${few?`<small>Where you met it</small><p class="met" translate="no">${esc(o.sentence)}</p>`:''}</div><div class="foot two"><button class="btn" data-drop>Delete</button><button class="btn main" data-x>Done</button></div>`,'choice wordy keeps');document.activeElement.blur();
  d.addEventListener('click',e=>{const b=e.target.closest('button'),x=b?.dataset;if(!x)return;A.phone.touch();if(x.sort){sort=x.sort;for(const s of d.querySelectorAll('[data-sort]'))s.setAttribute('aria-pressed',s===b)}else if('to'in x)translate(w);else if('drop'in x){gone=true;d.close();forget(o,m)}});
  d.addEventListener('close',()=>{if(gone)return;const note=$('textarea',d).value.trim();if(note===(m.note||'')&&sort===(m.sort||'word'))return;o.change(m,{note,sort});store()})}
/* ---------- when it goes ---------- */
/* A touch beside the tile closes it and does nothing else. While the page moves it is away, and it comes back when the words are still chosen. */
document.addEventListener('click',e=>{if($('.deeds.pop')&&getSelection().isCollapsed&&!e.target.closest('.pop,dialog')){e.stopImmediatePropagation();e.preventDefault();shut()}},true);
let rest;document.addEventListener('scroll',e=>{if(!e.target.matches?.('.textv')||!$('.deeds.pop')&&!rest)return;if($('.deeds.pop'))shut();clearTimeout(rest);rest=setTimeout(()=>{rest=0;if(!getSelection().isCollapsed)e.target.dispatchEvent(new MouseEvent('mouseup'))},300)},true);
