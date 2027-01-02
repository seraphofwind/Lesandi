// The bookstore: shelves with free books that open libraries give away. The app knows only their names. A book is downloaded when the reader asks for it, and then it stands in the library like any other.
import {A,$,$$,esc,api,ic,toast,dialog} from '/core.js';
import {art} from '/bookart.js';import {moving} from '/glass.js';
const P={heart:'<path d="M12 20S3.800 15.200 3.800 9.300A4.500 4.500 0 0112 6.900a4.500 4.500 0 018.200 2.400C20.200 15.200 12 20 12 20z"/>',go:'<path d="M9.500 6l6 6-6 6"/>',back:'<path d="M14.500 6l-6 6 6 6"/>'},svg=n=>ic(P[n]||n);
const KINDS={stories:'Stories',children:'For children',world:'Around the world',poetry:'Poetry and plays',mind:'Mind and faith',history:'History and lives',science:'Science and nature',life:'Home and arts',school:'School'};
let home,want,H=null,WISH=new Set(),HAVE={};                                          // H: what the front page needs. WISH: books with a heart. HAVE: books of the store that are in the library
const tongue=()=>document.documentElement.lang||'en',big=n=>Math.round(n).toLocaleString(tongue()==='is'?'da':tongue()),to=v=>`data-shop="${esc(JSON.stringify(v))}"`,wait=ms=>new Promise(r=>setTimeout(r,ms));
const speech=l=>{try{const n=new Intl.DisplayNames([tongue()],{type:'language'}).of(l);return n[0].toLocaleUpperCase(tongue())+n.slice(1)}catch{return l}};
const ask=async(what,body)=>{const r=await api('store'+(what?'/'+what:''),body);if(r.have)HAVE=r.have;return r},mine=id=>A.books.find(b=>b.id===HAVE[id]);
const load=()=>want||=ask('').then(r=>{H=r;WISH=new Set(r.wish)}).catch(e=>{want=null;throw e});
/* What comes later than its page fades in. */
const soft=e=>{if(A.phone&&moving())e.animate([{opacity:0},{opacity:1}],320)};
/* ---------- pieces ---------- */
const card=(b,lazy)=>`<button class="sb${mine(b.id)?' got':''}" data-sbook="${esc(b.id)}" aria-label="${esc(b.t+(b.a?', '+b.a:''))}">${art(b,lazy)}</button>`;
const hit=b=>`<button class="shit${mine(b.id)?' got':''}" data-sbook="${esc(b.id)}">${art(b)}<span><b translate="no">${esc(b.t)}</b><small translate="no">${esc([b.a,b.w&&/^\d{4}$/.test(b.w)&&b.w,b.l&&b.l!=='en'&&speech(b.l),b.id[0]==='w'&&'Wikisource'].filter(Boolean).join(' · '))}</small></span></button>`;
const head=(n,c,own)=>`<div class="stitle"><h1${own?' translate="no"':''}>${esc(n)}</h1>${c?`<span translate="no">${big(c)}</span>`:''}</div>`;
const row=([k,n,,c])=>`<section class="srow" data-row="${k}"><header><button ${to({k:'row',v:k})}><h2>${esc(n)}</h2>${svg('go')}</button><span><button class="ib" data-slide="-1" aria-label="Back">${svg('back')}</button><button class="ib" data-slide="1" aria-label="Forward">${svg('go')}</button></span></header><div class="sstrip"></div></section>`;
const HOLMES='<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="112" cy="96" r="84" fill="var(--s)"/><path d="M30 204c8-22 34-30 56-36l14-20 46-4 12 22c20 6 36 16 42 38z" fill="var(--g)"/><path d="M74 78l-6 20c-3 6-9 11-15 17-3 4 2 6 9 6l-2 7 4 3-3 5c3 4 2 7 2 12 1 8 12 9 22 7 8-1 12 2 14 9l2 14 46-4-3-22c12-14 18-34 16-58z" fill="var(--g)"/><path d="M40 86c10-7 20-10 30-12 2-26 22-42 48-42s46 18 47 44c9 2 16 6 20 12-14-3-28-4-40-3l-3 34c-9-2-13-16-14-33-22 0-60-8-88 0z" fill="var(--g)"/><path d="M104 33c2-8 8-10 14-8 6-3 12 0 13 7-8-1-18 0-27 1z" fill="var(--g)"/><path d="M62 130c-10 6-16 8-24 9" stroke="var(--g)" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M20 122h20v18q0 11-10 11t-10-11z" fill="var(--g)"/><path d="M30 114c-10-12 8-18 0-32s6-18 2-30" stroke="var(--w)" stroke-width="4" stroke-linecap="round" fill="none" opacity=".75"/><path d="M76 84c26-5 52-2 84 1M72 68c30-8 62-8 92-2M96 40c-6 12-8 26-8 40M140 40c6 12 8 26 7 42" stroke="var(--s)" stroke-width="1.600" opacity=".55" fill="none"/></svg>';
function banners(){const n=(k,v)=>k==='by'?H.writers.find(w=>w[0]===v)?.[2]:H.rows.find(r=>r[0]===v)?.[3];
  return`<div class="bans">${H.banners.map(([k,name,t,c,pic],i)=>{const[q,v]=[t.slice(0,t.indexOf(':')),t.slice(t.indexOf(':')+1)];return`<button class="ban" style="--g:${c[0]};--w:${c[1]};--s:${c[2]}" ${to({k:q,v})}>${pic?`<img alt="" decoding="async" ${i>2?'loading="lazy" ':''}src="/art/b-${k}">`:HOLMES}<span><b>${esc(name)}</b><small>${big(n(q,v)||0)} books</small></span></button>`}).join('')}</div>`}
const writers=()=>`<section class="srow who"><header><h2>Great writers</h2></header><div class="sstrip">${H.writers.map(([n,id])=>`<button class="swho" ${to({k:'by',v:n})}>${id?`<img alt="" loading="lazy" decoding="async" src="/art/${id}">`:`<i translate="no">${esc(n.split(' ').map(x=>x[0]).filter((_,i,L)=>!i||i===L.length-1).join(''))}</i>`}<span translate="no">${esc(n)}</span></button>`).join('')}</div></section>`;
const langs=()=>`<section class="srow"><header><h2>Books in other languages</h2></header><div class="skinds">${H.langs.filter(l=>l[0]!=='en').map(([l,n])=>`<button ${to({k:'lang',v:l})}><span translate="no">${esc(speech(l))}</span><small translate="no">${big(n)}</small></button>`).join('')}</div></section>`;
const kinds=on=>`<div class="skinds">${Object.entries(KINDS).map(([k,n])=>`<button ${to({k:'kind',v:k})}>${n}</button>`).join('')}</div>`;
const look=()=>`<button class="slook" ${to({k:'find'})}>${ic('search')}<span>Search ${big(H.total)} free books</span></button>`;
/* ---------- the pages ---------- */
const PAGES={
  home:()=>head('Bookstore')+banners()+look()+kinds()+H.rows.map((r,i)=>row(r)+(i===5?writers():i===12?langs():'')).join('')+'<p class="snote">These books are free because nobody owns them any more, or because their makers give them away. They come from Project Gutenberg, OpenStax and the Icelandic Saga Database. Your search can also reach the Internet Archive and Wikisource.</p>',
  kind:v=>head(KINDS[v])+H.rows.filter(r=>r[2]===v).map(row).join(''),
  find:()=>`<label class="sfind">${ic('search')}<input type="search" placeholder="Title, writer or subject" aria-label="Title, writer or subject" enterkeyhint="search" autocomplete="off" spellcheck="false"></label><div class="shits"></div>`};
/* Lists that grow when their end comes near. */
const LISTS={row:v=>head(H.rows.find(r=>r[0]===v)[1],H.rows.find(r=>r[0]===v)[3]),by:v=>head(v,0,true),words:v=>head(v,0,true),lang:v=>head(speech(v),H.langs.find(l=>l[0]===v)?.[1],true),wish:()=>head('Saved for later')};
class Store extends HTMLElement{
  connectedCallback(){const s=this.closest('.shelf');if(!A.phone&&s)s.addEventListener('scroll',()=>this.y=s.scrollTop,{passive:true});if(this.view){if(!A.phone&&s)s.scrollTop=this.y||0;if(this.view.k==='wish')this.draw();return}this.view=JSON.parse(this.getAttribute('v')||'{}');this.trail=[];this.draw()}
  /* On a computer the pages follow each other in the same place. On a phone home.js turns them. */
  open(v){this.trail.push([this.view,$('.shelf').scrollTop,[...this.childNodes],this.near]);this.near=null;this.view=v;this.draw();$('.shelf').scrollTop=0}
  back(){const t=this.trail.pop();if(!t)return;this.near?.disconnect();[this.view,,,this.near]=t;this.replaceChildren(...t[2]);$('.shelf').scrollTop=t[1]}
  top(){return A.phone?'':`<div class="stop">${this.trail.length?`<span class="cap"><button class="ib" data-sback aria-label="Back">${svg('back')}</button></span>`:''}<span class="sp"></span><span class="cap"><button class="ib" ${to({k:'find'})} aria-label="Search">${ic('search')}</button><button class="ib" ${to({k:'wish'})} aria-label="Saved for later">${svg('heart')}</button></span></div>`}
  async draw(){
    const{k='home',v}=this.view;if(!H){this.innerHTML=this.top()+(k==='home'?head('Bookstore'):'')+'<div class="swait"></div>';try{await load()}catch(e){$('.swait',this).outerHTML=`<p class="snote">${esc(e.message)}</p>`;return}soft(this)}
    this.near?.disconnect();this.near=new IntersectionObserver(L=>{for(const e of L)if(e.isIntersecting){if(e.target.dataset.row){this.near.unobserve(e.target);this.fill(e.target)}else if(k==='find')this.far(e.target.parentNode);else this.more()}},{rootMargin:'500px 0px'});
    this.innerHTML=this.top()+(PAGES[k]?PAGES[k](v):LISTS[k](v)+'<div class="sgrid"></div><i class="send"></i>');this.n=0;this.total=1;this.busy=false;
    for(const r of $$('[data-row]',this))this.near.observe(r);if($('.send',this))this.near.observe($('.send',this));if(k==='find')this.search()}
  /* The covers of a shelf are drawn when it comes near, and more of them when a finger moves along. */
  fill(e){
    const r=H.rows.find(r=>r[0]===e.dataset.row),s=$('.sstrip',e);let n=r[4].length,busy=false;s.innerHTML=r[4].map(b=>card(b,false)).join('');
    if(n<r[3])s.addEventListener('scroll',async()=>{if(busy||n>=r[3]||s.scrollWidth-s.scrollLeft>s.clientWidth*3)return;busy=true;const L=(await ask('list',{k:'row',v:r[0],from:n}).catch(()=>({books:[]}))).books;n=L.length?n+L.length:r[3];s.insertAdjacentHTML('beforeend',L.map(b=>card(b)).join(''));busy=false},{passive:true})}
  async more(){
    const v=this.view;if(this.busy||this.n>=this.total)return;this.busy=true;const r=await(v.k==='words'?ask('find',{q:v.v,from:this.n}):ask('list',{...v,from:this.n})).catch(()=>null);if(v!==this.view||!r){this.busy=false;return}
    this.total=r.total;this.n+=r.books.length||1e9;const g=$('.sgrid',this);if((v.k==='by'||v.k==='words')&&this.n===r.books.length)$('.stitle',this).insertAdjacentHTML('beforeend',`<span translate="no">${big(r.total)}</span>`);if(!r.total)g.outerHTML='<p class="snote">Touch the heart on a book, and you find it here.</p>';else{g.insertAdjacentHTML('beforeend',r.books.map(b=>card(b)).join(''));if(this.n===r.books.length)soft(g)}
    this.busy=false;const e=$('.send',this);if(e){this.near.unobserve(e);this.near.observe(e)}}
  search(){
    const i=$('input',this),box=$('.shits',this),none=()=>box.innerHTML=`${writers()}<h2 class="shd">Kinds of books</h2>${kinds()}`;let late;none();i.focus({preventScroll:true});
    i.addEventListener('input',()=>{clearTimeout(late);late=setTimeout(go,110)});i.addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(late);go();i.blur()}});
    const go=async()=>{const q=i.value.trim();if(q===this.q)return;this.q=q;if(q.length<2){this.q='';return none()}
      const r=await ask('find',{q}).catch(e=>({q,books:[],total:0,bad:e.message}));if(r.q!==this.q)return;const say=r.mended||q;
      box.innerHTML=(r.mended?`<p class="snote">Showing books for <b translate="no">${esc(r.mended)}</b></p>`:r.hint?`<p class="snote">Did you mean <button data-say="${esc(r.hint)}" translate="no">${esc(r.hint)}</button></p>`:'')+(r.total?'':`<p class="snote">${esc(r.bad||'No book with these words in the list.')}</p>`)+`<div class="sgrid slines">${r.books.slice(0,10).map(hit).join('')}</div>${r.total>10?`<button class="btn sall" ${to({k:'words',v:say})}>See all ${big(r.total)} books</button>`:''}<section class="sfar"><h2 class="shd">Internet Archive</h2><div class="sgrid slines"></div><p class="snote">Searching the Internet Archive…</p><i class="send"></i></section>`;
      const e=$('.sfar',box),near=this.near;e.q=say;e.at=[0,1];e.had=new Set;setTimeout(()=>{if(e.isConnected)this.far(e);near.observe($('.send',e))},600)};this.go=q=>{i.value=q;go()}}
  /* The Internet Archive has millions of books, so the app keeps no list of them. It is asked only for a search: when the typing stops, and again each time the end of its books comes near. */
  async far(e){
    const{at}=e,near=this.near,s=$('.send',e),p=$('p',e);if(!at)return;e.at=null;p.textContent='Searching the Internet Archive…';
    const r=await ask('more',{q:e.q,at}).catch(x=>({books:[],error:x.message})),L=r.books.filter(b=>{const k=[b.t,b.a,b.w].join('|').toLowerCase();return!e.had.has(k)&&e.had.add(k)});
    if(r.total&&at[1]===1){if(at[0])p.insertAdjacentHTML('beforebegin','<h2 class="shd">On this subject</h2><div class="sgrid slines"></div>');$$('h2',e).at(-1).insertAdjacentHTML('beforeend',` <small translate="no">${big(r.total)}</small>`)}
    const g=$$('.sgrid',e).at(-1);if(!g.firstChild)soft(g);for(let i=0;i<L.length;i+=5){g.insertAdjacentHTML('beforeend',L.slice(i,i+5).map(hit).join(''));await new Promise(requestAnimationFrame)}e.at=r.error?at:r.next;
    p.innerHTML=r.error?`${esc(r.error)} <button data-far>Try again</button>`:r.next||$('.shit',e)?'':'The Internet Archive has no free book with these words.';if(!r.error){near.unobserve(s);near.observe(s)}}}
customElements.define('book-store',Store);
/* One store for the computer, so that its pages and places stay while the library is open. */
export const shop=()=>{home||=document.createElement('book-store');return home};
/* ---------- one book ---------- */
const getting=new Map(),WHEN={e:'Early {}th century',m:'Middle of the {}th century',l:'Late {}th century','':'{}th century'};
const when=w=>{if(!w)return'';if(/^\d{4}$/.test(w))return w;const n=parseInt(w),th=n%10>3||n%10===0||n>10&&n<14;return th?WHEN[w.replace(/\d/g,'')].replace('{}',n):''},size=kb=>kb>=1e5?Math.round(kb/1024)+' MB':kb>=1024?(kb/1024).toLocaleString(tongue()==='is'?'da':tongue(),{maximumFractionDigits:1})+' MB':kb+' kB';
const NOTE={g:'This book is free in the United States. In other countries the rules can differ, so please check the rules where you live.',o:'Schools and students may use this book for free. It may not be sold.',i:'A library scanned this old book. A computer read the pages, so some words may be wrong. It is free in the United States. In other countries the rules can differ.'};
function facts(b){return[when(b.w),speech(b.l),b.kb?size(b.kb):'',(b.k||'').toUpperCase()].filter(Boolean).map((x,i)=>`<span${i||/^\d{4}$/.test(x)?' translate="no"':''}>${esc(x)}</span>`).join('')}
function buttons(b){const m=mine(b.id),p=getting.get(b.id);return p!==undefined?`<button class="btn main sget" disabled style="--p:${Math.round(p*100)}%"><span>Getting the book</span><b translate="no">${Math.round(p*100)}%</b></button>`:m?`<button class="btn main" data-sopen="${m.id}" data-play>${ic('play')}Listen</button><button class="btn" data-sopen="${m.id}">Open</button>`:b.none?'<button class="btn" disabled>This book can only be borrowed.</button>':`<button class="btn main" data-sget>${ic('down')}Get this book</button>`}
export async function sheet(id,from){
  await load();const b=await ask('book',{id}),d=dialog(`<div class="ph"><h2>About this book</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb"><div class="sone">${art(b,false)}<div><h3 translate="no">${esc(b.full||b.t)}</h3>${b.by?`<button class="sby" ${b.writes>1?to({k:'by',v:b.by.split(' & ')[0]}):'disabled'} translate="no">${esc(b.a||b.by)}</button>`:''}<p class="sfacts">${facts(b)}</p></div></div><div class="sact"><div></div><button class="ib sheart" aria-label="Save for later" aria-pressed="${!!b.wish}">${svg('heart')}</button></div><div class="stext"></div>${b.more.length?`<section class="srow"><header><button ${to({k:'by',v:b.by.split(' & ')[0]})}><h2>More by this writer</h2>${svg('go')}</button></header><div class="sstrip">${b.more.map(x=>card(x)).join('')}</div></section>`:''}<p class="snote">This book comes from <b translate="no">${b.source}</b>.</p><p class="snote">${NOTE[id[1]===':'?id[0]:'g']||NOTE.g}</p></div>`,A.phone?'choice wordy sheet1':'sheet1');
  d.dataset.sid=id;d.book=b;const act=()=>$('.sact>div',d).innerHTML=buttons(b),text=x=>$('.stext',d).innerHTML=x?`<h3>What it is about</h3><p translate="no" lang="en">${esc(x)}</p>`:b.about.length?`<h3>What it is about</h3><p translate="no" lang="en">${esc(b.about.map(w=>w[0].toUpperCase()+w.slice(1)).join(', '))}</p>`:'';
  d.again=act;act();text(b.x);const up=A.phone?.fly(from,$('.sone .cover',d),d);
  $('.sheart',d).onclick=async e=>{const h=e.currentTarget,on=h.getAttribute('aria-pressed')!=='true';h.setAttribute('aria-pressed',on);A.phone?.touch();WISH=new Set((await ask('wish',{id,on})).wish)};
  if(!b.x&&!/^[osw]:/.test(id))ask('about',{id}).then(async r=>{if(r.none)b.none=true;if(r.kb)Object.assign(b,{kb:r.kb,k:r.k});const late=()=>{if(r.x)text(b.x=r.x);$('.sfacts',d).innerHTML=facts(b);act()};await up;A.phone?A.phone.grow(d,$('.stext',d),late):late()}).catch(()=>{})}
/* Every place that shows this book learns how far it is. */
const tell=id=>{for(const d of $$('dialog.sheet1'))if(d.dataset.sid===id)d.again();for(const e of $$('[data-sbook]'))if(e.dataset.sbook===id)e.classList.toggle('got',!!mine(id))};
async function get(b){
  const id=b.id;if(getting.has(id))return;getting.set(id,0);tell(id);let r,bad='';
  try{const t=await ask('get',{id});for(;;){await wait(400);r=(await api('status')).tasks.find(x=>x.name===t.name);if(!r||r.done)break;getting.set(id,r.part);tell(id)}bad=r?.error}catch(e){bad=e.message}
  if(!bad&&r){await api('store/cover',{book:r.result,jpg:await picture(b)}).catch(()=>{});HAVE[id]=r.result;await A.load()}
  getting.delete(id);tell(id);if(bad)toast(esc(bad),8000);else if(r&&!$$('dialog[open].sheet1').some(d=>d.dataset.sid===id))toast(`<span>Ready to read</span>: <b translate="no">${esc(b.t)}</b>`)}
/* The same cover as a picture, for the library. */
async function picture(b){
  const W=480,Z=2.4,box=document.createElement('div');box.innerHTML=art(b,false);const e=box.firstElementChild,s=$('svg',e),c=document.createElement('canvas'),x=c.getContext('2d'),T=$$('text',s);c.width=W;c.height=720;
  if(b.c){const i=$('img',e),p=+/ p(\d)/.exec(e.className)[1],h=parseFloat(e.style.getPropertyValue('--h'))*7.2||0,[l,t,w,g]=[[0,0,W,h],[0,720-h,W,h],[0,0,W,720],[W*.09,h,W*.82,648-h],[0,0,W,720]][p];await i.decode();x.fillStyle=b.c[0];x.fillRect(0,0,W,720);x.save();if(p===3){x.beginPath();x.roundRect(l,t,w,g,[w/2,w/2,10,10]);x.clip()}
    const f=Math.max(w/i.naturalWidth,g/i.naturalHeight),a=i.naturalWidth*f,z=i.naturalHeight*f;x.beginPath();x.rect(l,t,w,g);x.clip();x.drawImage(i,l-(a-w)/2,t-(z-g)*.3,a,z);x.restore();if(p===2){const q=x.createLinearGradient(0,260,0,720);q.addColorStop(0,'rgb(10 12 20/0)');q.addColorStop(.7,'rgb(10 12 20/.84)');q.addColorStop(1,'rgb(10 12 20/.9)');x.fillStyle=q;x.fillRect(0,260,W,460)}}
  T.forEach(t=>t.remove());s.setAttribute('xmlns','http://www.w3.org/2000/svg');s.setAttribute('width',W);s.setAttribute('height',720);const v=new Image();v.src='data:image/svg+xml,'+encodeURIComponent(s.outerHTML);await v.decode();x.drawImage(v,0,0,W,720);
  await Promise.all([document.fonts.load('700 40px Bricolage'),document.fonts.load('500 20px Lexend')]);
  for(const t of T){const by=t.classList.contains('by'),f=t.getAttribute('font-size')*Z;x.font=by?`500 ${f}px Lexend`:`700 ${f}px Bricolage,sans-serif`;x.letterSpacing=by?'0px':`${-.02*f}px`;x.fillStyle=t.getAttribute('fill');x.textAlign=t.getAttribute('text-anchor')==='middle'?'center':'left';x.fillText(t.textContent,t.getAttribute('x')*Z,t.getAttribute('y')*Z)}
  return c.toDataURL('image/jpeg',.9)}
/* ---------- touch ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset,s=b.closest('book-store');
  if(d.sbook){A.phone?.touch();const old=b.closest('dialog');sheet(d.sbook,$('.cover',b)).then(()=>old?.close()).catch(x=>toast(esc(x.message)))}
  else if(d.shop){const v=JSON.parse(d.shop);b.closest('dialog')?.close();if(A.phone)document.dispatchEvent(new CustomEvent('shop',{detail:v}));else shop().open(v)}
  else if('sback'in d)s.back();else if('far'in d)s.far(b.closest('.sfar'));else if(d.say)s.go(d.say);
  else if(d.slide){const t=$('.sstrip',b.closest('.srow'));t.scrollBy({left:d.slide*t.clientWidth*.85,behavior:'smooth'})}
  else if('sget'in d)get(b.closest('dialog').book);
  else if(d.sopen){b.closest('dialog').close();A.open(d.sopen,null,'play'in d)}});
