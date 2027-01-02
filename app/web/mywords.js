// Words in a book on the computer: the bar above the words you choose, what an English word means, and the page with the words you keep. A phone has its own: hold.js and pages.js.
import {A,$,$$,esc,api,ic,save,toast,dialog,shut} from '/core.js';import {need,has,own} from '/voices.js';
export const WORD='<path d="M5 5.500A1.500 1.500 0 016.500 4H18v16H6.500A1.500 1.500 0 015 18.500z"/><path d="M8.700 15l2.900-7 2.900 7M9.700 12.800h3.800"/>';
const HUES=['gold','orange','red','pink','purple','blue','green'],
  TRASH='<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12a1.500 1.500 0 001.500 1.400h5.400a1.500 1.500 0 001.500-1.400L17 7M10.300 11v5.500M13.700 11v5.500"/>',
  SOUND='<path d="M4 9.500v5h3.300L12 18.500v-13L7.300 9.500z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 010 6M18 6.300a8 8 0 010 11.400"/>';
const bare=t=>t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'')||t;
/* A link outside the app opens in the browser. */
const search=t=>Object.assign(document.createElement('a'),{href:'https://www.google.com/search?q='+encodeURIComponent(t),target:'_blank',rel:'noreferrer'}).click();
/* ---------- the bar ---------- */
/* o comes from reader.js: the words, where they stand, and the marks that are already drawn on them. Then a color changes the newest of these marks, and it can be deleted. */
export function bar(o){
  shut();const last=o.marks.at(-1),few=o.at.e-o.at.a<4,q=o.spot,b=(k,i,t)=>`<button class="ib" data-k="${k}" title="${t}" aria-label="${t}">${i}</button>`,e=document.createElement('div');
  const DO={drop:()=>forget(o,last),line:()=>keep(o,o.marks.findLast(m=>m.line),few),note:()=>o.note(o.marks.findLast(m=>!m.line)||{at:o.at,text:o.text,color:'gold'}),copy(){navigator.clipboard.writeText(o.text);toast('Copied',1200)},hear:o.hear,
    mean:()=>look(o.text,{book:o.book,at:{sec:o.at.sec,chunk:o.at.chunk},text:o.sentence}),search:()=>search(o.text)};
  e.className='pop mw-bar';e.innerHTML=HUES.map(c=>`<button class="dot h-${c}" data-hue="${c}" aria-label="Highlight ${c}" aria-pressed="${last?.color===c}"></button>`).join('')+'<i></i>'+(last?b('drop',ic(TRASH),'Delete'):'')+b('line','<b>A</b>','Underline and keep')+b('note',ic('note'),'Add a note')+b('copy',ic('paste'),'Copy')+b('hear',ic('play'),'Listen from here')+(few?b('mean',ic(WORD),'Dictionary'):'')+b('search',ic('search'),'Web search');
  document.body.append(e);const y=q.top-e.offsetHeight-8;e.style.left=Math.max(8,Math.min(q.left,innerWidth-e.offsetWidth-10))+'px';e.style.top=(y<8?Math.min(q.bottom+8,innerHeight-e.offsetHeight-8):y)+'px';
  e.onclick=x=>{const d=x.target.closest('button')?.dataset;if(!d)return;shut();getSelection().removeAllRanges();if(!d.hue)return DO[d.k]();if(!last)return o.add({color:d.hue,text:o.text});if(last.line)save('hueLine',d.hue);o.change(last,{color:d.hue})};
  const away=x=>{if(e.isConnected&&e.contains(x.target))return;removeEventListener('pointerdown',away);if(e.classList.contains('pop'))shut()};setTimeout(()=>addEventListener('pointerdown',away))}
/* What goes with a mark: a word that was kept because of it leaves your words too. */
async function forget(o,m){o.drop(m.id);if(m.word)count(await api('words',{word:m.word,delete:1}))}
/* ---------- a word to keep ---------- */
const SORTS=[['word','Word'],['person','Person'],['subject','Subject']];
async function keep(o,m,few){
  m??=await o.add({line:1,color:A.S.hueLine||HUES[0],text:o.text});const w=bare(o.text),[G,K]=few?await Promise.all([api('mean',{word:w}),api('words',{})]):[];
  /* The word stands in your words the way the dictionary writes it. A word you already had stays there when this line goes. */
  const name=m.word||G?.[0]?.[0]||w,mean=G?.[0]?.[1]?.[0]?.[1]||'',mine=!!m.word||few&&!K.some(x=>x.word===name);let sort=m.sort||'word',gone=false;
  const store=()=>few&&api('words',{word:name,data:{mean,text:o.sentence,book:o.book,at:{sec:o.at.sec,chunk:o.at.chunk},sort,note:m.note||''}}).then(count);
  if(few&&!m.word){store();if(mine)o.change(m,{word:name})}
  const d=dialog(`<h2>${few?'Add to your words':'Underlined'}</h2>${few?`<div class="mw-sorts">${SORTS.map(([k,t])=>`<button data-sort="${k}" aria-pressed="${k===sort}">${t}</button>`).join('')}</div>`:''}<div class="mw-kept"><p translate="no">${esc(w)}</p>${mean?`<small translate="no">${esc(mean)}</small>`:''}</div>
    <label class="f"><span>Comment</span><textarea rows="2" autofocus>${esc(m.note||'')}</textarea></label>${few?`<small>Where you met it</small><p class="mw-met" translate="no">${esc(o.sentence)}</p>`:''}<div class="row"><button class="btn" data-drop>${ic(TRASH)}Delete</button><button class="btn main" data-x>Done</button></div>`,'mw-keep');
  d.addEventListener('click',e=>{const b=e.target.closest('button'),x=b?.dataset;if(!x)return;if(x.sort){sort=x.sort;for(const s of $$('[data-sort]',d))s.setAttribute('aria-pressed',s===b)}else if('drop'in x){gone=true;d.close();forget(o,m)}});
  d.addEventListener('close',()=>{if(gone)return;const note=$('textarea',d).value.trim();if(note===(m.note||'')&&sort===(m.sort||'word'))return;o.change(m,{note,sort});store()})}
/* ---------- what it means ---------- */
let W=[];
/* The newest list of your words, and how many there are, in the list on the left. */
function count(L){W=L;A.state.words=L.length;const b=$('.side [data-k=words] b');if(b)b.textContent=L.length;return L}
const hear=w=>`<button class="ib" data-say="${esc(w)}" title="Hear this word" aria-label="Hear this word">${ic(SOUND)}</button>`,keeps=(w,m='')=>{const on=W.some(k=>k.word===w);return `<button class="btn${on?'':' main'}" data-${on?'lose':'save'}="${esc(w)}" data-mean="${esc(m)}">${ic(on?'close':'plus')}${on?'Forget this word':'Keep this word'}</button>`};
function meaning(w,G){
  if(!G.length)return `<section class="mw-sense"><div class="mw-head"><h3 translate="no">${esc(w)}</h3>${hear(w)}</div><p>This word is not in the dictionary.</p>${keeps(w)}</section>`;
  return G.map(([x,L])=>`<section class="mw-sense"><div class="mw-head"><h3 translate="no">${esc(x)}</h3>${hear(x)}</div><ol>${L.slice(0,4).map(([k,t,e,also])=>`<li><small>${k}</small><p translate="no">${esc(t)}</p>${e?`<em translate="no">${esc(e)}</em>`:''}${also.length?`<small translate="no" class="mw-also">${also.map(esc).join(', ')}</small>`:''}</li>`).join('')}</ol>${keeps(x,L[0][1])}</section>`).join('')}
/* The buttons of a meaning. from: where the word was chosen in a book. again draws the place once more. */
const deal=(box,from,again)=>box.addEventListener('click',async e=>{const b=e.target.closest('button'),d=b?.dataset;if(!d)return;
  if(d.say)say(d.say,b);else if(d.save){count(await api('words',{word:d.save,data:{mean:d.mean,...from||{}}}));again()}else if(d.lose){count(await api('words',{word:d.lose,delete:1}));again(true)}});
async function look(text,from){
  const w=bare(text),[G,L]=await Promise.all([api('mean',{word:w}),api('words',{})]);count(L);const d=dialog(`<h2>What it means</h2><div class="mw-senses">${meaning(w,G)}</div><div class="row"><button class="btn" data-x>Close</button></div>`,'mw-look');deal(d,from,()=>{$('.mw-senses',d).innerHTML=meaning(w,G)})}
/* One word is said by the chosen voice when it is a light one, else by a light voice that came with the app: a big one needs half a minute to begin. */
let voice;
async function say(w,b){
  const v=A.voices.find(v=>v.id===A.S.voice),light=v&&!['vox','big'].includes(v.engine)&&has(v)&&(v.lang||'en')==='en'?v:A.voices.find(v=>own(v)&&(v.lang||'en')==='en')||v;if(!need(light?.id))return;
  voice?.pause();if(A.reader?.R?.playing)A.reader.toggle();b.classList.add('mw-wait');const r=await api('voice/try',{voice:light.id,text:w}).catch(()=>null);b.classList.remove('mw-wait');if(r?.url){voice=new Audio(r.url);voice.volume=A.S.volume;voice.play()}}
/* ---------- your words ---------- */
/* A word that was known three times counts as learned. People and subjects are no words to learn. */
const learn=w=>(w.known||0)<3&&(w.sort||'word')==='word';
export function words(host){
  host.innerHTML=`<div class="mw-page"><h1>Your words</h1><div class="mw-find"><input type="search" placeholder="Look up an English word" aria-label="Look up an English word"><button class="btn main" data-practice hidden></button></div><div class="mw-answer"></div><div class="mw-list"></div></div>`;
  const page=$('.mw-page',host),i=$('input',page),answer=$('.mw-answer',page),box=$('.mw-list',page),go=$('[data-practice]',page);let asked='',G=null,typing;
  const draw=()=>{
    const n=W.filter(learn).length;go.hidden=n<3||!!asked;go.innerHTML=`${ic('star')}<span>Practice ${n} words</span>`;answer.innerHTML=asked&&G?`<div class="gcard">${meaning(asked,G)}</div>`:'';
    box.innerHTML=asked?'':W.length?W.map((w,n)=>`<button class="gcard" data-n="${n}"><b translate="no">${esc(w.word)}</b><span translate="no">${esc(w.note||w.mean||w.text||'')}</span>${w.known>=3?ic('check'):''}</button>`).join(''):'<p class="gcard">Select a word in a book and choose Dictionary. You see what it means, and you can keep it here.</p>'};
  i.oninput=()=>{clearTimeout(typing);const w=i.value.trim();typing=setTimeout(async()=>{asked=w;G=w?await api('mean',{word:w}):null;if(asked===w&&page.isConnected)draw()},220)};
  deal(answer,null,draw);go.onclick=()=>practice(draw);box.onclick=e=>{const b=e.target.closest('[data-n]');if(b)card(W[b.dataset.n],draw)};
  count(W);api('words',{}).then(L=>{count(L);if(page.isConnected)draw()})}
async function card(k,draw){
  const G=await api('mean',{word:k.word}),d=dialog(`<h2>Your word</h2><div class="mw-senses">${k.note?`<section class="mw-sense"><small>Comment</small><p translate="no">${esc(k.note)}</p></section>`:''}${meaning(k.word,G)}${k.text?`<section class="mw-sense"><small>Where you met it</small><p translate="no">${esc(k.text)}</p>${A.books.some(b=>b.id===k.book)?`<button class="btn" data-place>${ic('book')}Open the book there</button>`:''}</section>`:''}</div><div class="row"><button class="btn" data-x>Close</button></div>`,'mw-look');
  deal(d,null,()=>{draw();d.close()});const p=$('[data-place]',d);if(p)p.onclick=()=>{d.close();A.open(k.book,k.at)}}
/* One card at a time. */
function practice(draw){
  const L=W.filter(learn).sort(()=>Math.random()-.5).slice(0,10);let i=0,good=0;const d=dialog('<h2>Practice</h2><div class="mw-turn"></div>','mw-look'),box=$('.mw-turn',d);d.addEventListener('close',async()=>{count(await api('words',{}));draw()});
  const show=()=>{const w=L[i];box.innerHTML=w?`<small>${i+1} / ${L.length}</small><h3 translate="no">${esc(w.word)}</h3>${hear(w.word)}<p translate="no" class="mw-hide">${esc(w.mean||w.text||'')}</p><div class="row"><button class="btn main" data-show>Show the meaning</button></div>`:`<h3>${good} of ${L.length} known</h3><p>${good===L.length?'You know them all.':'The others come back next time.'}</p><div class="row"><button class="btn main" data-x>Done</button></div>`;$('.main',box)?.focus()};show();
  box.addEventListener('click',e=>{const b=e.target.closest('button'),w=L[i];if(!b)return;if(b.dataset.say)say(b.dataset.say,b);else if('show'in b.dataset){$('.mw-hide',box).classList.remove('mw-hide');$('.row',box).innerHTML='<button class="btn" data-knew="0">Not yet</button><button class="btn main" data-knew="1">I knew it</button>'}
    else if(b.dataset.knew){const k=+b.dataset.knew;good+=k;api('words',{word:w.word,data:{known:k?(w.known||0)+1:0}});i++;show()}})}
