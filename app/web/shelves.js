// The pages of the library beside the books in a row: your notes, bookmarks, authors, series, collections, formats, the trash, a surprise and your goal for each day. The pages themselves are for the computer. A phone draws its own in pages.js and uses the lists from here.
import {A,$,$$,esc,api,ic,save,toast,dialog,menu,cover,mins} from '/core.js';import {patch,big} from '/graphs.js';
export const ICON={later:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.300V12l3.300 2"/>',quote:'<path d="M5 5.500h14a1.500 1.500 0 011.500 1.500v8.500A1.500 1.500 0 0119 17h-6.500L8 20.500V17H5a1.500 1.500 0 01-1.500-1.500V7A1.500 1.500 0 015 5.500zM8 9.500h8M8 13h5"/>',author:'<circle cx="12" cy="8.200" r="3.700"/><path d="M4.800 19.800c.7-3.700 3.500-5.600 7.200-5.600s6.500 1.900 7.200 5.600"/>',
  tags:'<path d="M12 3.800l8.500 4.200L12 12.200 3.500 8zM3.800 12l8.200 4.100 8.200-4.100M3.800 16l8.200 4.100 8.200-4.100"/>',series:'<path d="M5 4.500h3.500v15H5zM10.300 4.500h3.500v15h-3.500zM15.800 5.600l3.200-.9 3 14-3.200.8z"/>',form:'<path d="M6 3.500h8l4.500 4.500v12.500H6zM13.500 3.800V8.500h4.700"/>',award:'<circle cx="12" cy="9.200" r="5.400"/><path d="M8.800 13.800L7.500 20.500l4.500-2.400 4.500 2.400-1.300-6.700"/>',
  dice:'<rect x="4" y="4" width="16" height="16" rx="4"/><g fill="currentColor" stroke="none"><circle cx="8.600" cy="8.600" r="1.500"/><circle cx="15.400" cy="8.600" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="8.600" cy="15.400" r="1.500"/><circle cx="15.400" cy="15.400" r="1.500"/></g>',trash:'<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12a1.500 1.500 0 001.500 1.400h5.400a1.500 1.500 0 001.500-1.400L17 7M10.300 11v5.500M13.700 11v5.500"/>',undo:'<path d="M8.500 5L4.500 9l4 4M5 9h9a5.200 5.200 0 010 10.400H8.500"/>',mail:'<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',ready:'<circle cx="12" cy="12" r="8.500"/><path d="M8.300 12.300l2.600 2.600 4.900-5.400"/>'};
/* ---------- lists of books, also for the phone ---------- */
const FORMS={pdf:'PDF',epub:'EPUB',docx:'Word file',fb2:'FB2',mobi:'MOBI',html:'Web page',htm:'Web page',txt:'Text',md:'Notes'},hours=b=>b.words/2.5/3600;
export const form=b=>FORMS[/\.(\w+)$/.exec(b.path||'')?.[1].toLowerCase()]||'Notes',LENGTH={short:'Under one hour',middle:'1 to 5 hours',long:'5 to 12 hours',huge:'Over 12 hours'},len=b=>{const h=hours(b);return h<1?'short':h<5?'middle':h<12?'long':'huge'};
export const tests={later:b=>!!b.later&&b.status!=='done',ready:b=>!!b.ready,rated:b=>b.rating>3,author:(b,v)=>(b.author||'')===v,form:(b,v)=>form(b)===v,len:(b,v)=>len(b)===v};
/* Books under each value of f, which gives one value, several or none. */
export const group=f=>{const M=new Map();for(const b of A.books){const k=f(b);for(const x of Array.isArray(k)?k:[k])if(x!==undefined)M.set(x,[...M.get(x)||[],b])}return[...M]};
export const ring=(part,n='')=>`<svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="${Math.min(100,part*100).toFixed(0)} 100"/>${n}</svg>`;
export const HUES=['gold','orange','red','pink','purple','blue','green'];                // the colors for words in a book
/* ---------- the pages ---------- */
const abc=(a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}),books=n=>n===1?'1 book':`${big(n)} books`,none=t=>`<p class="sh-none">${t}</p>`,act=(k,v='')=>`data-sh="${k}" data-arg="${esc(v)}"`;
const fan=L=>`<span class="sh-fan n${Math.min(3,L.length)}">${[...L].sort((a,b)=>!!b.cover-!!a.cover).slice(0,3).reverse().map(cover).join('')}</span>`;
const album=(k,v,L,name,own)=>`<button class="sh-album" data-sh-list="${k}" data-arg="${esc(v)}">${fan(L)}<b${own?' translate="no"':''}>${esc(name)}</b><small>${books(L.length)}</small></button>`,albums=L=>`<div class="sh-albums">${L.join('')}</div>`;
const head=(t,n,...more)=>`<div class="sh-head"><h1>${t}${n?`<small>${big(n)}</small>`:''}</h1><i></i>${more.join('')}</div>`;
let notes=null,color='all',host,at,draw=()=>{},load,pick;
const note=m=>{const b=A.books.find(b=>b.id===m.book);return b?`<article class="sh-note"><button ${act('go',m.id)}>${cover(b)}<span><q class="${m.kind==='mark'?(m.line?'l-':'h-')+m.color:''}" translate="no">${esc(m.text)}</q>${m.note?`<em translate="no">${esc(m.note)}</em>`:''}<small translate="no">${esc(b.title)}${m.part?', '+esc(m.part):''}</small></span></button><button class="ib" ${act('about',m.id)} title="More" aria-label="More">${ic('more')}</button></article>`:''};
const list=(L,hint)=>L.length?`<div class="sh-notes">${L.map(note).join('')}</div>`:notes?none(hint):'';
const PAGES={
  notes(){const M=(notes||[]).filter(m=>m.kind==='mark'),C=HUES.filter(c=>M.some(m=>m.color===c)),N=M.filter(m=>m.note);if(color==='note'?!N.length:!C.includes(color))color='all';const chip=(k,t,n)=>`<button class="chip" ${act('color',k)} aria-pressed="${color===k}">${t}<small>${big(n)}</small></button>`;
    return head('Your notes',M.length,M.length?`<button class="btn" ${act('saveall')}>${ic('down')}Save all as a file</button>`:'')+(M.length?`<div class="sh-chips">${chip('all','All',M.length)}${N.length?chip('note','With a note',N.length):''}${C.length>1?C.map(c=>`<button class="dot h-${c}" ${act('color',c)} aria-pressed="${color===c}" aria-label="${c}" title="${c}"></button>`).join(''):''}</div>`:'')
      +list(M.filter(m=>color==='all'||(color==='note'?m.note:m.color===color)),'Select words in a book and choose a color. Everything you highlight stands here.')},
  places(){const M=(notes||[]).filter(m=>m.kind!=='mark');return head('Bookmarks',M.length)+list(M,'Press B in a book to keep a place. You find it here again.')},
  authors(){const G=group(b=>b.author||'').sort((a,b)=>!a[0]-!b[0]||abc(a,b));return head('Authors',G.filter(g=>g[0]).length)+(G.length?albums(G.map(([n,L])=>album('author',n,L,n||'Unknown author',!!n))):none('No books here yet.'))},
  allseries(){const G=group(b=>b.series||undefined).sort(abc);return head('Book series',G.length)+(G.length?albums(G.map(([n,L])=>album('series',n,L,n,true))):none('Books that belong together stand here. Write the name of the series in the details of a book.'))},
  alltags(){const G=group(b=>b.tags||[]).sort(abc);return head('Collections',G.length,A.books.length?`<button class="btn main" ${act('collect')}>${ic('plus')}New collection</button>`:'')+(G.length?albums(G.map(([n,L])=>album('tag',n,L,n,true))):none('Make your own shelves, such as School, Summer or Before sleep.'))},
  forms(){const G=group(form).sort((a,b)=>b[1].length-a[1].length);return head('Formats and length')+albums(G.map(([n,L])=>album('form',n,L,n)))+'<h2 class="sh-sub">Short and long books</h2>'+albums(Object.entries(LENGTH).map(([k,n])=>[k,A.books.filter(b=>len(b)===k),n]).filter(x=>x[1].length).map(([k,L,n])=>album('len',k,L,n)))},
  trash(){const L=A.state.trash||[];return head('Trash',L.length,L.length?`<button class="btn" ${act('empty')}>${ic(ICON.trash)}Empty the trash</button>`:'')+(L.length?`<div class="sh-notes">${L.map(b=>`<article class="sh-gone">${cover(b)}<span><b translate="no">${esc(b.title)}</b><small translate="no">${esc(b.author||'')}</small></span><button class="btn" ${act('undo',b.id)}>${ic(ICON.undo)}Bring back</button></article>`).join('')}</div>`:'')+none('Books you remove wait here, with their notes, until you empty the trash.')}};
export const has=k=>k in PAGES;
/* again: loads the library and draws everything once more. to: opens a list of books. */
export const links=(again,to)=>{load=again;pick=to};
/* Shows a page in the box m. */
export function page(k,m){
  host=m;at=k;draw=()=>{if(host.isConnected&&at===k)host.innerHTML=`<div class="sh-page">${PAGES[k]()}</div>`};draw();
  if(k==='notes'||k==='places')api('marks').then(M=>{const same=notes&&JSON.stringify(M)===JSON.stringify(notes);notes=M;if(!same)draw()})}
/* The name over a list that does not stand in the menu on the left, with the way back. */
export const UP={author:'authors',form:'forms',len:'forms'};
export const title=p=>UP[p.k]?`<div class="sh-head"><span class="cap"><button class="ib" data-sh-up="${UP[p.k]}" title="Back" aria-label="Back">${ic('back')}</button></span><h1${p.k==='author'&&p.v?' translate="no"':''}>${esc(p.k==='len'?LENGTH[p.v]:p.v||'Unknown author')}</h1></div>`:'';
/* While you search: authors, series and collections with that name. */
export const hits=q=>{q=q.trim().toLowerCase();if(!q)return'';const H=[['author',ICON.author,b=>b.author||undefined],['series',ICON.series,b=>b.series||undefined],['tag',ICON.tags,b=>b.tags||[]]].flatMap(([k,i,f])=>group(f).filter(([n])=>n.toLowerCase().includes(q)).map(([n,L])=>`<button class="chip" data-sh-list="${k}" data-arg="${esc(n)}">${ic(i)}<span translate="no">${esc(n)}</span><small>${big(L.length)}</small></button>`)).slice(0,6);return H.length?`<div class="sh-chips">${H.join('')}</div>`:''};
/* One of your highlights, another one each day. */
export const daily=()=>{const m=A.state.quote,b=m&&A.books.find(b=>b.id===m.book);return b?`<button class="sh-daily" ${act('go',m.id)}><small>From your notes</small><q translate="no">${esc(m.text)}</q><small translate="no">${esc(b.title)}</small></button>`:''};
/* ---------- collections ---------- */
/* Choose books for a new collection, or collections for one book. */
function choose(name,rows,done,field){
  const d=dialog(`<h2>${name}</h2><input type="text" class="sh-name" placeholder="${field}" aria-label="${field}" maxlength="40">${rows.length>9?`<input type="search" class="sh-find" placeholder="Search your books" aria-label="Search your books">`:''}<div class="sh-pick">${rows.map(([k,n,on,pic])=>`<button data-k2="${esc(k)}" aria-pressed="${on}">${pic||''}<span translate="no">${esc(n)}</span>${ic('check')}</button>`).join('')}</div><div class="row"><button class="btn" data-x>Cancel</button><button class="btn main" data-done>Save</button></div>`),f=$('.sh-name',d);
  $('.sh-find',d)?.addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();for(const b of $$('[data-k2]',d))b.hidden=!b.textContent.toLowerCase().includes(q)});
  const end=()=>{if(done($$('[data-k2][aria-pressed=true]',d).map(x=>x.dataset.k2),f.value.trim())!==false)d.close();else if(!f.value.trim())f.focus()};f.onkeydown=e=>{if(e.key==='Enter')end()};
  d.addEventListener('click',e=>{const b=e.target.closest('[data-k2]');if(b)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');if(e.target.closest('[data-done]'))end()})}
const tag=(b,tags)=>api('book/'+b.id,{tags});
export function collect(again){choose('New collection',[...A.books].sort((a,b)=>a.title.localeCompare(b.title)).map(b=>[b.id,b.title,false,cover(b)]),(L,f)=>{if(!f||!L.length)return false;Promise.all(L.map(id=>{const b=A.books.find(b=>b.id===id);return tag(b,[...new Set([...b.tags||[],f])])})).then(again)},'Name of the collection')}
/* What the menu of a book has for these pages. */
export const extra=(b,set)=>[[ICON.later,b.later?'Take off To read':'Read later',()=>set({later:!b.later})],[ICON.tags,'Collections',()=>{const T=[...new Set(A.books.flatMap(x=>x.tags||[]))].sort();choose('Collections',T.map(t=>[t,t,!!b.tags?.includes(t)]),(L,f)=>{set({tags:[...new Set(f?[...L,f]:L)]})},'New collection')}]];
/* ---------- a surprise ---------- */
export function surprise(){
  const L=A.books.filter(b=>b.status!=='done');if(!L.length)return;const d=dialog('<h2>How about this one?</h2><div class="sh-luck"></div>'),box=$('.sh-luck',d);let b;
  const roll=()=>{const o=b;do b=L[Math.floor(Math.random()*L.length)];while(b===o&&L.length>1);box.innerHTML=`${cover(b)}<h3 translate="no">${esc(b.title)}</h3><p translate="no">${esc(b.author||'')}</p><small>${mins(b.words*(1-b.progress)/2.5/A.S.speed)} of listening</small><div class="row">${L.length>1?`<button class="btn" data-roll>${ic(ICON.dice)}Another one</button>`:''}<button class="btn main" data-this>Open</button></div>`;if(A.S.motion)$('.cover',box).animate([{transform:'rotate(-7deg) scale(.86)',opacity:.2},{transform:'none',opacity:1}],{duration:380,easing:'cubic-bezier(.2,1.3,.4,1)'})};roll();
  box.onclick=e=>{if(e.target.closest('[data-roll]')){roll();$('[data-roll]',box).focus()}else if(e.target.closest('[data-this]')){d.close();A.open(b.id)}}}
/* ---------- your goal for each day ---------- */
export function goal(box,t,again){
  const g=A.S.goal||0,done=g&&t.now>=g*60;
  patch(box,[`<section class="gcard sh-goal">${ring(g?t.now/60/g:0,done?'<path d="M15.500 22.500l4.500 4.500 9-10"/>':'')}<span><b>${g?`${Math.floor(t.now/60)} of ${g} min today`:`${Math.floor(t.now/60)} min`}</b><small>${t.streak?t.streak===1?'1 day in a row':`${big(t.streak)} days in a row`:'A little every day makes a habit.'}</small></span><button class="btn">${ic('pen')}Your goal for each day</button></section>`]);
  $('.btn',box).onclick=e=>{const q=e.currentTarget.getBoundingClientRect();menu(q.left,q.bottom+6,[0,5,10,15,20,30,45,60,90].map(n=>[n===g?'check':'<path/>',n?`${n} min`:'No goal',()=>{save('goal',n);again()}]))}}
/* ---------- what the buttons of these pages do ---------- */
const DO={
  color(c){color=c;draw()},go(id){const m=[...notes||[],A.state.quote].find(m=>m?.id===+id);if(m)A.open(m.book,{sec:m.at.sec,chunk:m.at.chunk})},
  about(id,b){const m=notes.find(m=>m.id===+id),q=b.getBoundingClientRect(),t=`“${m.text}”\n${A.books.find(b=>b.id===m.book).title}`;menu(q.right-230,q.bottom+4,[['book','Go to this place',()=>DO.go(id)],['paste','Copy',()=>{navigator.clipboard.writeText(m.note?t+'\n\n'+m.note:t);toast('Copied',1200)}],[ICON.trash,'Delete',async()=>{notes=notes.filter(x=>x!==m);draw();await api(`book/${m.book}/mark`,{delete:m.id});load()}]])},
  async saveall(){await api('marks',{save:1});toast('Saved')},collect(){collect(load)},
  async undo(id){await api('book/'+id,{gone:null});await load();toast('The book is back in your library.')},
  empty(){const g=dialog(`<h2>Empty the trash?</h2><p>These books and their notes are deleted for good. The files on your computer stay where they are.</p><div class="row"><button class="btn" data-x>Cancel</button><button class="btn bad" data-ok>Empty the trash</button></div>`);$('[data-ok]',g).onclick=async()=>{g.close();for(const b of A.state.trash)await api('book/'+b.id,null,'DELETE');load()}}};
document.addEventListener('click',e=>{const b=e.target.closest('.shelf button'),d=b?.dataset;if(!d)return;if(d.sh)DO[d.sh](d.arg,b);else if(d.shList)pick({k:d.shList,v:d.arg});else if(d.shUp)pick({k:d.shUp})});
