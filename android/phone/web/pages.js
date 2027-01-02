// Everything the library holds besides the books in a row: authors, collections, your notes and words, the files on the phone, free books, the trash, and what the front page shows of them.
import {A,$,$$,esc,ic,api,cover,mins,menu,save,toast,follow,dialog} from '/core.js';
import {icon,raw} from '/icons.js';import {kit,title,shelf,many,heard,big,day,visit,draw,go,here} from '/home.js';import {need} from '/voices.js';import {LANGS} from '/lang.js';import {FIT} from '/art.js';import {moving} from '/glass.js';
const P=window.Phone,data={marks:null,words:null,files:null,found:[]},at=(k,v)=>`data-visit="${esc(JSON.stringify(v===undefined?[k]:[k,v]))}"`,act=(k,v='')=>`data-do="${k}" data-arg="${esc(v)}"`,some=(n,one,more)=>n===1?'1 '+one:big(n)+' '+more,books=n=>some(n,'book','books');
const same=(a,b)=>A.books.find(x=>x.id===a),none=t=>`<p class="none">${t}</p>`,group=f=>{const M=new Map();for(const b of A.books){const k=f(b);for(const x of Array.isArray(k)?k:[k])if(x!==undefined)M.set(x,[...M.get(x)||[],b])}return[...M]},abc=(a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true});
/* ---------- lists of books ---------- */
const hours=b=>b.words/2.5/3600,FORMS={pdf:'PDF',epub:'EPUB',docx:'Word file',fb2:'FB2',mobi:'MOBI',html:'Web page',htm:'Web page',txt:'Text',md:'Notes'},form=b=>FORMS[/\.(\w+)$/.exec(b.path||'')?.[1].toLowerCase()]||'Notes';
export const NAMES={all:'All books',reading:'Reading now',later:'To read',unread:'Not started',fav:'Favorites',done:'Finished',ready:'Ready to listen',rated:'Your best rated'},LENGTH={short:'Under one hour',middle:'1 to 5 hours',long:'5 to 12 hours',huge:'Over 12 hours'};
const len=b=>{const h=hours(b);return h<1?'short':h<5?'middle':h<12?'long':'huge'};
export const tests={later:b=>!!b.later&&b.status!=='done',ready:b=>!!b.ready,rated:b=>b.rating>3,author:(b,v)=>(b.author||'')===v,form:(b,v)=>form(b)===v,len:(b,v)=>len(b)===v};
/* The name of a list, and whether it is a name that must not be translated. */
export const name=p=>p.k==='kind'?[kit().KIND[p.v]]:p.k==='len'?[LENGTH[p.v]]:p.k==='form'?[p.v]:p.k==='author'&&!p.v?['Unknown author']:p.v?[p.v,true]:[NAMES[p.k]];
const EMPTY={later:'Hold a finger on a book and choose Read later. Then it waits for you here.',fav:'Hold a finger on a book and choose Add to favorites.',done:'Books you finish stand here.',reading:'When you start a book, you find it here.',ready:'Hold a finger on a book and choose Prepare the whole book. Then it plays at once and saves battery.',rated:'Give a book four or five stars in its details, and you find it here.'};
const count=(k,v)=>A.books.filter(b=>kit().tests[k](b,v)).length;
/* ---------- pieces ---------- */
const fan=L=>`<span class="fan n${Math.min(3,L.length)}">${[...L].sort((a,b)=>!!b.cover-!!a.cover).slice(0,3).reverse().map(cover).join('')}</span>`;
const line=(to,pic,label,note,own)=>`<article class="entry pile"><button ${to}>${pic}<span><b${own?' translate="no"':''}>${esc(label)}</b><small>${note}</small></span></button>${icon('go')}</article>`;
const album=([n,L],k)=>`<article class="album"><button ${at('list',{k,v:n})}>${fan(L)}<b translate="no">${esc(n)}</b><small>${books(L.length)}</small></button></article>`;
const tile=(i,c)=>`<i class="tile" style="--c:${c}">${icon(i)}</i>`,chip=(on,a,t,n,own)=>`<button ${a} aria-pressed="${on}"${own?' translate="no"':''}>${esc(t)}${n==null?'':`<small>${n}</small>`}</button>`;
const sub=(t,to)=>`<div class="sub"><h2>${t}</h2>${to?`<button ${to}>${'See all'}${icon('go')}</button>`:''}</div>`;
const small=b=>`<article class="pick" data-hold="${b.id}"><button data-open="${b.id}">${cover(b)}<b translate="no">${esc(b.title)}</b></button></article>`;
const strip=(t,L,to,id,f=small)=>L.length?[sub(t,L.length>11||to?to:''),['strip picks',L.slice(0,12).map(f),id]]:[];
/* ---------- the front page ---------- */
const PLACES=[['all','books','#2f6fe0'],['reading','reading','#0c8a6b'],['later','later','#7048e0'],['fav','star','#c98600'],['done','done','#1f8f4d']];
const ring=(part,n)=>`<svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="${Math.min(100,part*100).toFixed(0)} 100"/>${n}</svg>`;
const key=n=>{const d=new Date(Date.now()-n*864e5);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
export const today=()=>{const D=Object.fromEntries(A.days.map(d=>[d[0],d[1]]));let streak=0,best=0,run=0;for(let i=D[key(0)]?0:1;D[key(i)];i++)streak++;for(let i=400;i>=0;i--){run=D[key(i)]?run+1:0;best=Math.max(best,run)}return{D,now:D[key(0)]||0,streak,best}};
const streakText=n=>n?some(n,'day in a row','days in a row'):'A little every day makes a habit.';
export function front(now){
  const B=A.books,S=A.state,t=today(),goal=(A.S.goal||0)*60,by=k=>[...B].sort((a,b)=>b[k]-a[k]),q=S.quote,near=by('opened').filter(b=>b.status==='reading'&&b!==now);
  return[ask(),
    goal?`<button class="goal" data-tabs="listening">${ring(t.now/goal,t.now>=goal?'<path d="M15.500 22.500l4.500 4.500 9-10"/>':'')}<span><b>${Math.floor(t.now/60)} of ${A.S.goal} min today</b><small>${streakText(t.streak)}</small></span>${icon('go')}</button>`:'',
    `<section class="places">${PLACES.map(([k,i,c])=>`<button ${at('list',{k})}>${tile(i,c)}<span>${NAMES[k]}</span><b>${count(k)}</b></button>`).join('')}<button ${at('quotes')}>${tile('quote','#d1366f')}<span>Your notes</span><b>${S.notes||0}</b></button></section>`,
    ...strip('Keep reading',near,at('list',{k:'reading'}),'near'),...strip('Found on this phone',foundNew(),at('found'),'found',lying),
    q&&B.some(b=>b.id===q.book)?`<button class="quote day" data-do="mark" data-arg="${q.id}"><small class="up">From your notes</small><p translate="no">${esc(q.text)}</p><small translate="no">${esc(B.find(b=>b.id===q.book).title)}</small></button>`:'',
    ...strip('Recently added',B.length>6?by('added'):[],'','new'),...strip('To read',B.filter(tests.later),at('list',{k:'later'}),'later'),...strip('Favorites',B.filter(b=>b.fav),at('list',{k:'fav'}),'fav')]}
/* Below the books of the tab Reading. */
front.next=()=>[...strip('To read',A.books.filter(tests.later),at('list',{k:'later'}),'later'),...strip('Finished',[...A.books].filter(b=>b.status==='done').sort((a,b)=>b.opened-a.opened),at('list',{k:'done'}),'done')];
export const hello=()=>`<section class="first"><h1>Add your first book</h1><p>Lesandi reads it to you and lights up every sentence.</p>${data.found.length?`<button class="btn main" ${at('found')}>${icon('found')}${data.found.length===1?'1 book found on this phone':`${data.found.length} books found on this phone`}</button>`:may()?'':`<button class="btn main" ${act('allow')}>${icon('found')}Find books on this phone</button>`}<div class="two"><button class="btn" data-add="files">${ic('book')}Choose books</button><button class="btn" data-add="folder">${ic('folder')}Choose a folder</button><button class="btn" ${at('free')}>${icon('free')}Free books</button><button class="btn" data-add="paste">${ic('paste')}Paste text</button></div><button class="btn plain" data-getvoices>${ic('voice')}Get voices</button></section>`;
/* While you search: authors, series and collections with that name. */
export const seek=q=>{q=q.trim().toLowerCase();if(!q)return[];const hit=[...group(b=>b.author||undefined).map(g=>['author',g]),...group(b=>b.series||undefined).map(g=>['series',g]),...group(b=>b.tags||[]).map(g=>['tag',g])].filter(([,[n]])=>n.toLowerCase().includes(q)).slice(0,6);return hit.length?[['rows hits',hit.map(([k,[n,L]])=>line(at('list',{k,v:n}),`<i class="tile" style="--c:#737a89">${icon({author:'author',series:'series',tag:'tags'}[k])}</i>`,n,books(L.length),true))]]:[]};
/* ---------- files on the phone ---------- */
const may=()=>P?.files?P.files():true;let looked=0;
const size=n=>n<1e6?Math.max(1,Math.round(n/1e3))+' KB':(n/1e6).toFixed(n<1e7?1:0)+' MB',where=f=>{const d=f.path.split(/[\\/]/).slice(0,-1);return d.at(-1)==='0'?'':d.at(-1)};
const foundNew=()=>!may()?[]:data.found.length||looked?data.found:A.state.files||[];
const lying=f=>`<article class="pick"><button ${act('take',f.id)}>${cover(f)}<b translate="no">${esc(f.title)}</b></button></article>`;
const ask=()=>may()||A.S.askFiles==='no'?'':`<section class="ask"><h2>Find the books on this phone</h2><p>Lesandi can look for PDF, EPUB, Word and other book files by itself. Android asks for your permission once. Nothing leaves your phone.</p><div class="row"><button class="btn" ${act('later')}>Not now</button><button class="btn main" ${act('allow')}>Allow</button></div></section>`;
/* Looks through the folders in the background. The page shows what is found as soon as it is known. */
export async function look(force){
  if(!may()||!force&&Date.now()-looked<6e4)return;looked=Date.now();data.found=(await api('files',{})).files;const old=new Set(data.found.map(f=>f.id));let r=await api('files',{scan:1});
  for(let i=0;i<400;i++){await new Promise(f=>setTimeout(f,i<4?700:2500));r=await api('files',{}).catch(()=>r);if(r.files.length!==data.found.length||!r.busy||i%4===3){data.found=r.files;A.state.scan=r;if(/^(books|first)$|"k":"(found|folders)"/.test(here()))draw()}if(!r.busy)break}
  const n=r.files.filter(f=>!old.has(f.id)).length;if(old.size&&n)toast(n===1?'1 new book found on this phone':`${n} new books found on this phone`)}
window.filesBack=()=>{draw();look()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&looked)look()});
async function take(ids,open){
  const r=await follow(await api('files',{add:ids}),ids.length===1?'Opening the book':'Adding books'),done=r?.result?.added||[];for(const b of r?.result?.bad||[])toast('Could not add '+esc(b),9000);
  data.found=data.found.filter(f=>!ids.includes(f.id)||!done.length);await kit().load();if(open&&done.length)return A.open(done[0]);draw();if(done.length)toast(done.length===1?'1 book ready':`${done.length} books ready`)}
/* ---------- the pages ---------- */
let color='all',folder='',tongue='',kind='',asked='',answer=null;
const FREE=()=>import('/classics.js').then(m=>data.free=m);
export async function fresh(k){
  if(k==='quotes'||k==='places')data.marks=await api('marks');else if(k==='words')data.words=await api('words');else if(k==='free')await FREE();else if(k==='found'||k==='folders'){look();return}else return;if($('.lib'))draw()}
const mark=m=>{const b=A.books.find(b=>b.id===m.book);return b&&`<article class="quote"><button ${act('mark',m.id)}>${cover(b)}<span><p class="${m.kind==='mark'?'h-'+m.color:''}" translate="no">${esc(m.text)}</p>${m.note?`<em translate="no">${esc(m.note)}</em>`:''}<small translate="no">${esc(b.title)}${m.part?', '+esc(m.part):''}</small></span></button><button class="dots" ${act('about',m.id)} aria-label="More">${icon('dots')}</button></article>`};
const marks=(name,L,hint,all)=>[title(name,L.length),all,['quotes',L.length?many(L,mark):[none(hint)]]];
export const LIB={
  list:p=>shelf(p,EMPTY[p.k]),
  authors(){const G=group(b=>b.author||'').sort((a,b)=>!a[0]-!b[0]||abc(a,b));return[title('Authors',G.length),['rows',G.length?many(G,([n,L])=>line(at('list',{k:'author',v:n}),fan(L),n||'Unknown author',books(L.length),!!n)):[none('No books here yet.')]]]},
  series(){const G=group(b=>b.series||undefined).sort(abc);return[title('Book series',G.length),['albums',G.length?G.map(g=>album(g,'series')):[none('Books that belong together stand here. Write the name of the series in the details of a book.')]]]},
  tags(){const G=group(b=>b.tags||[]).sort(abc);return[title('Collections',G.length),`<button class="btn wideb" ${act('collect')}>${ic('plus')}New collection</button>`,['albums',G.length?G.map(g=>album(g,'tag')):[none('Make your own shelves, such as School, Summer or Before sleep.')]]]},
  forms(){const G=group(form).sort((a,b)=>b[1].length-a[1].length);return[title('Formats'),['rows',G.map(([n,L])=>line(at('list',{k:'form',v:n}),fan(L),n,books(L.length)))],sub('Short and long books'),['rows',Object.entries(LENGTH).filter(([k])=>count('len',k)).map(([k,n])=>line(at('list',{k:'len',v:k}),tile('len',{short:'#0c8a6b',middle:'#2f6fe0',long:'#a87400',huge:'#c2452d'}[k]),n,books(count('len',k))))]]},
  quotes(){const M=(data.marks||[]).filter(m=>m.kind==='mark'),C=['gold','green','pink','blue'].filter(c=>M.some(m=>m.color===c)),L=M.filter(m=>color==='all'||(color==='note'?m.note:m.color===color));
    return marks('Your notes',L,'Hold a finger on words in a book, and choose a color. Everything you highlight stands here.',M.length?`<div class="chips">${chip(color==='all',act('color','all'),'All',M.length)}${M.some(m=>m.note)?chip(color==='note',act('color','note'),'With a note',M.filter(m=>m.note).length):''}${C.map(c=>`<button class="hue h-${c}" ${act('color',c)} aria-pressed="${color===c}" aria-label="${c}"></button>`).join('')}<button ${act('saveall')}>${icon('ready')}Save all as a file</button></div>`:'')},
  places(){return marks('Bookmarks',(data.marks||[]).filter(m=>m.kind!=='mark'),'Open Bookmarks in a book to keep a place. You find it here again.')},
  words(){const W=data.words||[],open=W.filter(w=>(w.known||0)<3);
    return[title('Your words',W.length),`<label class="find look">${icon('search')}<input type="search" placeholder="Look up an English word" aria-label="Look up an English word" enterkeyhint="search" data-look></label>`,['means',asked?meaning(asked,answer):[]],
      open.length>2&&!asked?`<button class="btn main wideb" ${act('practice')}>${icon('award')}Practice ${open.length} words</button>`:'',
      asked?'':['cards',W.length?many(W,w=>`<article class="word"><button ${act('word',w.word)}><b translate="no">${esc(w.word)}</b><p translate="no">${esc(w.mean||w.text||'')}</p></button>${w.known>=3?`<span class="knows">${ic('check')}</span>`:''}</article>`):[none('Hold a finger on a word in a book and choose the book with the A. You see what it means, and you can keep it here.')]]]},
  folders(){
    if(!may())return LIB.found();const G=new Map();for(const f of data.found)G.set(where(f),(G.get(where(f))||0)+1);
    return[title('Folders',G.size),['rows',G.size?[...G].sort((a,b)=>b[1]-a[1]).map(([d,n])=>line(at('found',d),tile('folder','#2f6fe0'),d||'Main folder',some(n,'file','files'),!!d)):[none('Folders with book files stand here.')]]]},
  found(v){
    if(!may())return[title('On this phone'),ask()||`<button class="btn main wideb" ${act('allow')}>${icon('found')}Find books on this phone</button>`];
    const F=data.found,dir=v??folder,all=v===undefined&&!folder,G=[...new Set(F.map(where))].sort((a,b)=>F.filter(f=>where(f)===b).length-F.filter(f=>where(f)===a).length),L=F.filter(f=>all||where(f)===dir),busy=A.state.scan?.busy;
    return[v?v==='Download'?title('Downloads',L.length):title(v,L.length,true):title('On this phone',L.length),v===undefined&&G.length>1?`<div class="chips">${chip(!folder,act('folder',''),'All',F.length)}${G.slice(0,12).filter(Boolean).map(g=>chip(folder===g,act('folder',g),g,F.filter(f=>where(f)===g).length,true)).join('')}</div>`:'',
      `<div class="row wideb">${L.length>1?`<button class="btn main" ${act('takeall',all?'':JSON.stringify(dir))}>${ic('plus')}Add all ${L.length}</button>`:''}<button class="btn" ${act('scan')}>${ic('search')}${busy?'Searching':'Search again'}</button></div>`,
      ['rows',L.length?many(L,f=>`<article class="entry"><button ${act('take',f.id)}>${cover(f)}<span><b translate="no">${esc(f.title)}</b>${f.author?`<small translate="no">${esc(f.author)}</small>`:''}<small><bdi>${form(f)}</bdi> · ${size(f.size)}${where(f)?` · <bdi translate="no">${esc(where(f))}</bdi>`:''}</small></span></button><button class="dots" ${act('file',f.id)} aria-label="More">${icon('dots')}</button></article>`):[none(busy?'Looking through your folders.':v===undefined?'All book files on this phone are in your library.':'All book files in this folder are in your library.')]]]},
  free(){
    const C=data.free;if(!C)return[title('Free books')];const own=C.default[A.S.lang]?A.S.lang:'en',t=tongue||own,all=C.default[t],ks=[...new Set(all.map(b=>b[3]))],L=all.filter(b=>!kind||b[3]===kind),has=n=>A.books.find(b=>b.path?.includes(`pg${n}.epub`));
    return[title('Free books',L.length),'<p class="tell">Great books that belong to everyone. Touch one and it comes to your library. This needs internet, once for each book. They come from Project Gutenberg.</p>',
      `<div class="chips tight">${[own,...Object.keys(C.default).filter(k=>k!==own)].map(k=>chip(t===k,act('tongue',k),LANGS[k],null,true)).join('')}</div>`,ks.length>2?`<div class="chips">${chip(!kind,act('kind',''),'All')}${ks.map(k=>chip(kind===k,act('kind',k),C.KINDS[k])).join('')}</div>`:'',
      ['rows',L.map(([n,name,who])=>{const b=has(n);return`<article class="entry"><button ${b?`data-open="${b.id}"`:act('free',n)}>${cover(b||{id:'pg'+n,title:name,author:who})}<span><b translate="no">${esc(name)}</b><small translate="no">${esc(who)}</small></span></button><span class="get">${b?ic('check'):ic('down')}</span></article>`})]]},
  trash(){const L=A.state.trash||[];return[title('Trash',L.length),L.length?`<button class="btn wideb" ${act('empty')}>${icon('trash')}Empty the trash</button>`:'',['rows',L.length?many(L,b=>`<article class="entry"><button ${act('undo',b.id)}>${cover(b)}<span><b translate="no">${esc(b.title)}</b><small translate="no">${esc(b.author||'')}</small></span></button><button class="btn" ${act('undo',b.id)}>${icon('undo')}Bring back</button></article>`):[none('Books you remove wait here, with their notes, until you empty the trash.')]]]},
  frames(){const mine=FIT[A.S.theme];return[title('The paintings'),'<p class="tell">Each look of Lesandi has a painting of an old master. Touch one to wear it.</p>',['frames',Object.entries(ART).map(([k,[n,who,year]])=>`<article class="frame${k===mine?' on':''}"><button ${act('wear',k)}><img loading="lazy" alt="" src="/paintings/small/${k}.webp"><b>${n}</b><small><span translate="no">${who}, ${year}</span></small><small translate="no" class="looks">${Object.keys(FIT).filter(t=>FIT[t]===k).map(t=>`<i>${t}</i>`).join('')}</small></button></article>`)]]}};
const ART={harvest:['The Harvesters','Pieter Bruegel','1565'],hunters:['Hunters in the Snow','Pieter Bruegel','1565'],babel:['The Tower of Babel','Pieter Bruegel','1563'],athens:['The School of Athens','Raphael','1511'],annunciation:['Annunciation','Leonardo da Vinci','1472'],jerome:['Saint Jerome in His Study','Antonello da Messina','1475'],issus:['The Battle of Alexander','Albrecht Altdorfer','1529'],matthew:['The Calling of Saint Matthew','Caravaggio','1600'],baptist:['Landscape with Saint John the Baptist','Herri met de Bles','1540']};
/* ---------- your listening ---------- */
export function listening(){
  const t=today(),last=Array.from({length:30},(_,i)=>t.D[key(29-i)]||0),top=Math.max(...last,60),sum=(a,i)=>a.reduce((x,d)=>x+d[i],0),goal=(A.S.goal||0)*60,all=sum(A.days,1),done=A.books.filter(b=>b.status==='done').length,S=A.state;
  const back=(new Date().getDay()+6)%7+7*16,cal=Array.from({length:back+1},(_,i)=>t.D[key(back-i)]||0),shade=s=>!s?0:s<300?1:s<900?2:s<2400?3:4;
  const M=[['First book finished',done,1,'done'],['5 books finished',done,5,'done'],['20 books finished',done,20,'done'],['3 days in a row',t.best,3,'later'],['7 days in a row',t.best,7,'later'],['30 days in a row',t.best,30,'later'],['1 hour listened',all/3600,1,'listening'],['10 hours listened',all/3600,10,'listening'],['50 hours listened',all/3600,50,'listening'],['First note',S.notes||0,1,'quote'],['50 notes',S.notes||0,50,'quote'],['First word kept',S.words||0,1,'word'],['50 words kept',S.words||0,50,'word']].sort((a,b)=>(b[1]>=b[2])-(a[1]>=a[2])||b[1]/b[2]-a[1]/a[2]);
  return[`<section class="today"><button ${act('goal')} aria-label="Your goal for each day">${ring(goal?t.now/goal:0,t.now>=goal&&goal?'<path d="M15.500 22.500l4.500 4.500 9-10"/>':'')}</button><div><small class="up">Today</small><b>${heard(t.now)}</b><small>${goal?`Goal: ${A.S.goal} min`:'No goal'}</small></div><div><b>${t.streak}</b><small>${t.streak===1?'day in a row':'days in a row'}</small></div></section>`,title('Your listening'),
    `<section class="plot"><h2>Last 30 days</h2><div role="img" aria-label="Minutes listened on each of the last 30 days">${last.map(s=>`<i class="${s?'':'z'}" style="height:${s/top*100}%"></i>`).join('')}</div><p><span>${day(new Date(Date.now()-29*864e5))}</span><span>Today</span></p></section>`,
    `<section class="sums">${[[heard(all),'in total'],[big(sum(A.days,2)),'words heard'],[done,'books finished'],[t.best,'days in a row at best'],[A.days.length,'days with a book']].map(([n,x])=>`<p><span>${x}</span><b>${n}</b></p>`).join('')}</section>`,
    `<section class="plot"><h2>The last four months</h2><div class="cal" role="img" aria-label="Days on which you listened">${cal.map(s=>`<i class="s${shade(s)}"></i>`).join('')}</div></section>`,
    sub('Milestones'),['strip medals',M.map(([n,have,want,i])=>`<article class="medal${have>=want?' won':''}"><i>${icon(i)}</i><b>${n}</b><span class="line"><i style="width:${Math.min(100,have/want*100)}%"></i></span></article>`),'medals'],
    ...strip('Ready to listen',A.books.filter(b=>b.ready),at('list',{k:'ready'}),'ready')]}
/* ---------- words ---------- */
function meaning(w,G){
  if(!G)return[];const kept=x=>data.words?.some(k=>k.word===x);if(!G.length)return[`<article class="sense"><div class="wh"><h2 translate="no">${esc(w)}</h2>${hearIt(w)}</div><p>This word is not in the dictionary.</p>${keep(w,kept(w))}</article>`];
  return G.map(([x,L])=>`<article class="sense"><div class="wh"><h2 translate="no">${esc(x)}</h2>${hearIt(x)}</div><ol>${L.slice(0,4).map(([k,t,e,also])=>`<li><small>${k}</small><p translate="no">${esc(t)}</p>${e?`<em translate="no">${esc(e)}</em>`:''}${also.length?`<small translate="no" class="also">${also.map(esc).join(', ')}</small>`:''}</li>`).join('')}</ol>${keep(x,kept(x),L[0][1])}</article>`)}
const hearIt=w=>`<button class="ib" ${act('say',w)} aria-label="Hear this word">${icon('listening')}</button>`,keep=(w,on,m='')=>`<button class="btn${on?'':' main'}" ${act(on?'drop':'keep',w)} data-mean="${esc(m)}">${on?ic('close')+'Forget this word':ic('plus')+'Keep this word'}</button>`;
/* A word that was chosen in a book. */
let from=null;
export async function word(text,place){
  const w=text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');if(!w)return;from=place;const[G,W]=await Promise.all([api('mean',{word:w}),api('words',{})]);data.words=W;
  const d=dialog(`<div class="ph"><h2>What it means</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb senses">${meaning(w,G).join('')}</div>`);d.className='choice wordy';d.again=()=>$('.senses',d).innerHTML=meaning(w,G).join('')}
let voice;
async function say(w,b){
  if(!need())return;voice?.pause();if(A.reader?.R?.playing)A.reader.toggle();b?.classList.add('wait');const r=await api('voice/try',{voice:A.S.voice,text:w}).catch(()=>null);b?.classList.remove('wait');if(r?.url)(voice=new Audio(r.url)).play()}
/* One card at a time. A word that was known three times counts as learned. */
function practice(){
  const L=(data.words||[]).filter(w=>(w.known||0)<3).sort(()=>Math.random()-.5).slice(0,10);let i=0,good=0;if(!L.length)return;
  const d=dialog(`<div class="ph"><h2>Practice</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb"><div class="turn"></div></div>`),box=$('.turn',d);d.className='choice wordy';d.addEventListener('close',async()=>{data.words=await api('words',{});draw()});
  const show=()=>{const w=L[i];box.innerHTML=w?`<small>${i+1} / ${L.length}</small><h2 translate="no">${esc(w.word)}</h2>${hearIt(w.word)}<p translate="no" class="hide">${esc(w.mean||w.text||'')}</p><div class="row"><button class="btn main" data-show>Show the meaning</button></div>`:`<h2>${good} of ${L.length} known</h2><p>${good===L.length?'You know them all.':'The others come back next time.'}</p><div class="row"><button class="btn main" data-x>Done</button></div>`};show();
  box.onclick=e=>{const b=e.target.closest('button'),w=L[i];if(!b)return;if('show'in b.dataset){$('.hide',box).classList.remove('hide');$('.row',box).innerHTML='<button class="btn" data-knew="0">Not yet</button><button class="btn main" data-knew="1">I knew it</button>'}
    else if(b.dataset.knew){const k=+b.dataset.knew;good+=k;api('words',{word:w.word,data:{known:k?(w.known||0)+1:0}});A.phone.touch();i++;show()}}}
/* ---------- collections ---------- */
/* Choose books for a new collection, or collections for one book. */
function choose(head,rows,done,field){
  const d=dialog(`<div class="ph"><h2>${head}</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb">${field?`<input type="text" class="named" placeholder="${field}" aria-label="${field}" maxlength="40">`:''}${rows.map(([k,n,on,pic])=>`<button data-k="${esc(k)}" aria-pressed="${on}">${pic||''}<span translate="no">${esc(n)}</span>${ic('check')}</button>`).join('')}</div><div class="foot"><button class="btn main" data-done>Save</button></div>`);d.className='choice many';
  d.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){A.phone.touch();b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')}if(e.target.closest('[data-done]')){const f=$('.named',d)?.value.trim();if(done($$('[data-k][aria-pressed=true]',d).map(x=>x.dataset.k),f)!==false)d.close();else $('.named',d).focus()}})}
const tag=(b,tags)=>api('book/'+b.id,{tags});
const collect=b=>{const T=[...new Set(A.books.flatMap(x=>x.tags||[]))].sort();choose('Collections',T.map(t=>[t,t,!!b.tags?.includes(t)]),async(L,f)=>{await tag(b,[...new Set(f?[...L,f]:L)]);await kit().load();draw()},'New collection')};
/* What a phone adds to the menu of a book. */
export const extra=(b,set)=>[[raw('later'),b.later?'Take off To read':'Read later',()=>set({later:!b.later})],[raw('tags'),'Collections',()=>collect(b)]];
/* ---------- a surprise ---------- */
export function surprise(){
  const L=A.books.filter(b=>b.status!=='done');if(!L.length)return visit('free',undefined,true);const d=dialog(`<div class="ph"><h2>How about this one?</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb"><div class="luck"></div></div>`),box=$('.luck',d);d.className='choice wordy';let b;
  const roll=()=>{const o=b;do b=L[Math.floor(Math.random()*L.length)];while(b===o&&L.length>1);box.innerHTML=`${cover(b)}<h2 translate="no">${esc(b.title)}</h2><p translate="no">${esc(b.author||'')}</p><small>${mins(b.words*(1-b.progress)/2.5/A.S.speed)} of listening</small><div class="row"><button class="btn" data-roll>${icon('dice')}Another one</button><button class="btn main" data-this>Open</button></div>`;if(moving())$('.cover',box).animate([{transform:'rotate(-7deg) scale(.86)',opacity:.2},{transform:'none',opacity:1}],{duration:380,easing:'cubic-bezier(.2,1.3,.4,1)'})};roll();
  box.onclick=e=>{if(e.target.closest('[data-roll]')){A.phone.touch();roll()}else if(e.target.closest('[data-this]')){d.close();A.open(b.id)}}}
/* ---------- what the buttons of these pages do ---------- */
const sure=(h,t,yes,f)=>{const g=dialog(`<h2>${h}</h2><p>${t}</p><div class="row"><button class="btn" data-x>Cancel</button><button class="btn main" data-ok>${yes}</button></div>`);$('[data-ok]',g).onclick=()=>{g.close();f()}};
const share=t=>{if(P?.share)P.share(t);else{navigator.clipboard.writeText(t);toast('Copied',1200)}},sheet=(b,L)=>{const q=b.getBoundingClientRect();menu(q.right-250,q.bottom+4,L)},again=async()=>{await kit().load();draw()};
const DO={
  color(c){color=c;draw()},folder(f){folder=f;draw()},tongue(t){tongue=t;kind='';draw()},kind(k){kind=k;draw()},
  later(){save('askFiles','no');draw()},allow(){save('askFiles','');P?.askFiles?P.askFiles():look(true)},scan(){look(true).then(draw);draw()},
  take(id){take([id],true)},takeall(d){const L=data.found.filter(f=>!d||where(f)===JSON.parse(d)).map(f=>f.id);sure('Add them all?',`Lesandi reads ${L.length} books once to prepare their text. That can take some minutes. You can go on reading meanwhile.`,'Add them',()=>take(L))},
  file(id,b){const f=data.found.find(f=>f.id===id);sheet(b,[['plus','Add to the library',()=>take([id])],[raw('reading'),'Open',()=>take([id],true)],['eye','Hide this file',async()=>{data.found=data.found.filter(x=>x!==f);draw();await api('files',{hide:[id]})}]])},
  mark(id){const m=[...data.marks||[],A.state.quote].find(m=>m?.id===+id);if(m)A.open(m.book,{sec:m.at.sec,chunk:m.at.chunk})},
  about(id,b){const m=data.marks.find(m=>m.id===+id),t=`“${m.text}”\n${same(m.book).title}`;sheet(b,[[raw('reading'),'Go to this place',()=>DO.mark(id)],['paste','Copy',()=>{navigator.clipboard.writeText(t);toast('Copied',1200)}],[raw('share'),'Share',()=>share(t)],['close','Delete',async()=>{data.marks=data.marks.filter(x=>x!==m);draw();await api(`book/${m.book}/mark`,{delete:m.id});again()}]])},
  async saveall(){await api('marks',{save:1});if(!P)toast('Saved')},
  async free(n){const r=await follow(await api('free',{id:n}),'Getting the book');if(r?.error||!r)return;await again();toast('1 book ready')},
  async undo(id){await api('book/'+id,{gone:null});await again();toast('The book is back in your library.')},empty(){sure('Empty the trash?','These books and their notes are deleted for good. Files that Lesandi found in your own folders stay where they are.','Empty the trash',async()=>{for(const b of A.state.trash)await api('book/'+b.id,null,'DELETE');again()})},
  wear(k){const t=Object.keys(FIT).filter(t=>FIT[t]===k);for(const c of['cBg','cInk','cAccent'])A.S[c]='';save('theme',t[(t.indexOf(A.S.theme)+1)%t.length]);draw()},
  goal(_,b){const q=b.getBoundingClientRect();menu(q.left,q.bottom+6,[0,5,10,15,20,30,45,60,90].map(n=>[n===A.S.goal?'check':'',n?`${n} min`:'No goal',()=>{save('goal',n);draw()}]))},
  collect(){choose('New collection',[...A.books].sort((a,b)=>a.title.localeCompare(b.title)).map(b=>[b.id,b.title,false,cover(b)]),(L,f)=>{if(!f||!L.length)return false;Promise.all(L.map(id=>{const b=same(id);return tag(b,[...new Set([...b.tags||[],f])])})).then(again)},'Name of the collection')},
  practice,say,async word(w){const k=data.words.find(x=>x.word===w),G=await api('mean',{word:w});from=null;const d=dialog(`<div class="ph"><h2>${'Your word'}</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb senses">${meaning(w,G).join('')}${k.text?`<article class="sense"><small>Where you met it</small><p translate="no">${esc(k.text)}</p><button class="btn" data-place>${icon('reading')}Open the book there</button></article>`:''}</div>`);d.className='choice wordy';d.again=()=>d.close();$('[data-place]',d)?.addEventListener('click',()=>{d.close();if(same(k.book))A.open(k.book,k.at)})},
  async keep(w,b){data.words=await api('words',{word:w,data:{mean:b.dataset.mean,...from||{}}});A.state.words=data.words.length;A.phone.touch();b.closest('dialog')?.again?.();draw()},async drop(w,b){data.words=await api('words',{word:w,delete:1});A.state.words=data.words.length;b.closest('dialog')?.again?.();draw()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b){e.stopPropagation();A.phone.touch();DO[b.dataset.do](b.dataset.arg,b)}const t=e.target.closest('[data-tabs]');if(t)go(t.dataset.tabs)});
let typing;document.addEventListener('input',e=>{if(!e.target.matches('[data-look]'))return;clearTimeout(typing);const w=e.target.value.trim();typing=setTimeout(async()=>{asked=w;answer=w?await api('mean',{word:w}):null;if(asked===w)draw()},220)});
