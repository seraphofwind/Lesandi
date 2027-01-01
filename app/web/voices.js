// Voices are downloaded inside the app, straight from their makers.
import {A,$,esc,api,ic,save,toast,dialog,face} from '/core.js';
const voice=()=>A.voices.find(v=>v.id===A.S.voice)||A.voices[0];
/* True when this voice is on the computer. */
export const has=(v=voice())=>A.packs.have.includes(v.pack)||own(v);
/* True when this voice came with the app. */
export const own=v=>A.packs.own.includes(v.id);
/* The same, but offers the download when it is not. */
export function need(id=A.S.voice){if(has(A.voices.find(v=>v.id===id)))return true;getVoices();return false}
/* A new reader gets the voice that came with the app in the language of the app. So does everyone whose voice is not on the computer any more, or who changes the language and never chose another voice. */
export function settle(before){const first=l=>A.voices.find(v=>own(v)&&(v.lang||'en')===l)?.id,id=first(A.S.lang)||first('en');if(id&&(!has()||A.S.voice===first(before)))A.S.voice=id}
const amount=gb=>gb<.1?Math.max(1,Math.round(gb*1000))+' MB':gb.toFixed(1)+' GB';
const LIST=[['human','Most human'],['quick','Quick'],['is','Icelandic'],['nb','Norwegian'],['fi','Finnish'],['zh','Chinese']];
export function getVoices(){
  const g=A.packs.gpu,ok=!!g.kind;
  const about={human:ok?`English, Norwegian, Finnish and Chinese. They sound like real people, and they will use your ${esc(g.name)}.`:`English, Norwegian, Finnish and Chinese. They sound like real people, and they need a strong graphics card: NVIDIA or AMD with 10 GB of memory or more.`,quick:'English, clear and light. They work on any computer.'};
  const all=k=>A.voices.filter(v=>v.pack===k&&v.group!=='Made by you');
  const card=([k,t])=>{const V=all(k),n=V.length;return `<section class="pack"><h3>${t}</h3><small>${n} ${n===1?'voice':'voices'}${V.some(own)?'':`, ${A.packs.full[k]} GB`}</small><p>${about[k]||'For books in this language. They work on any computer.'}</p>${k==='human'&&!ok&&g.name?`<p>Yours is ${esc(g.name)}, ${g.gb} GB.</p>`:''}<div class="act" data-act="${k}"></div><details><summary style="cursor:pointer">Hear the voices</summary><div style="max-height:15em;overflow:auto">${V.map(v=>`<div class="voice" data-voice="${v.id}" style="padding:.4em 0">${face(v)}<span><b>${esc(v.name)}</b><small>${esc(v.about)}</small></span></div>`).join('')}</div></details></section>`};
  const act=k=>{const P=A.packs,here=P.have.includes(k),busy=job?'disabled':'',mine=all(k).filter(own),more=all(k).length-mine.length;return job?.kind===k?BAR:here?`<p class="has">${ic('check')}<span>Ready to use</span></p>${P.source||!more?'':`<button class="btn" data-del="${k}" ${busy}>Remove</button>`}`:k!=='human'||ok?`${mine.length?`<p class="has">${ic('check')}<span>Ready to use: ${mine.map(v=>esc(v.name)).join(', ')}</span></p>`:''}<button class="btn" data-get="${k}" ${busy}>${ic('down')}${mine.length?more+' more':'Download'}, about ${amount(P.size[k])}</button>`:''};
  const d=dialog(`<h2>Get voices</h2><p>${A.packs.own.length?'Some voices come with the app. The others come straight from the people who made them, and you download only the ones you want, once. After that they work without internet.':'Lesandi reads aloud without internet, so it needs its voices on your computer. They come straight from the people who made them, and you download only the ones you want, once.'}</p><div class="packs">${LIST.filter(([k])=>all(k).length).map(card).join('')}</div><p class="soft">Free space on this disk: ${A.packs.free} GB. Reading without voices always works.</p><div class="row"><button class="btn" data-x>Close</button></div>`);
  const again=()=>{d.querySelectorAll('[data-act]').forEach(e=>e.innerHTML=act(e.dataset.act));draw()};again();document.addEventListener('packs',again);
  d.addEventListener('close',()=>{hush();document.removeEventListener('packs',again)});d.addEventListener('click',async e=>{const b=e.target.closest('[data-get],[data-del]');if(!b)return;const k=b.dataset.get;
    if(k){if(!job){await api('packs',{install:k});watch(k)}}
    else if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Remove for good?'}else{b.disabled=true;A.packs=await api('packs',{remove:b.dataset.del});const was=A.S.voice;settle();if(A.S.voice!==was)save('voice',A.S.voice);d.close();toast('The voices were removed.');document.dispatchEvent(new Event('packs'))}})}
/* ---------- samples ---------- */
/* A click on a voice's circle plays a short sample that is stored in the app, so it starts at once, also for voices that are not downloaded yet. The bars in the circle move with the sound. */
let au=null,turning=false;const moving=new Set();
function hush(){au?.pause();au=null}
function sample(id){
  if(au?.id===id)return hush();hush();if(A.reader?.R?.playing)A.reader.toggle();
  const url=`/samples/${id}.ogg`,a=au=new Audio(url),end=()=>{if(au===a)hush()};a.id=id;a.volume=A.S.volume;a.onended=end;a.onerror=end;a.play().catch(end);
  if(!turning){turning=true;requestAnimationFrame(move)}
  fetch(url).then(r=>r.arrayBuffer()).then(b=>new OfflineAudioContext(1,1,RATE).decodeAudioData(b)).then(x=>{a.wave=x.getChannelData(0)}).catch(()=>{})}
/* How loud the sample is at this moment, from 0 to 1. Each bar listens a little later than the one in the middle, so the sound runs outward. */
const RATE=24000,LIVELY=[.7,.95,.85,1.1,.9,1,.75];
function loud(a,i){const w=a.wave,from=Math.floor((a.currentTime-Math.abs(i-3)*.035)*RATE);if(!w||a.paused||from<0)return 0;let s=0;for(let j=from;j<from+1024;j+=4)s+=(w[j]||0)**2;return Math.min(1,(Math.sqrt(s/256)*6.5)**.7*LIVELY[i])}
function move(){
  const now=new Set(au?document.querySelectorAll(`.voice[data-voice="${au.id}"] .face`):[]);now.forEach(f=>moving.add(f));
  for(const f of moving){
    const on=now.has(f),bars=f.querySelectorAll('rect');f.rest??=[...bars].map(b=>+b.getAttribute('height'));f.high??=[...f.rest];f.classList.toggle('on',on);let ring=f.querySelector('.ring');
    if(on){if(!ring){f.insertAdjacentHTML('beforeend','<circle class="ring" cx="25" cy="25" r="23.200" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" pathLength="100" transform="rotate(-90 25 25)"/>');ring=f.lastChild}ring.setAttribute('stroke-dasharray',`${au.currentTime/(au.duration||9)*100} 100`)}else ring?.remove();
    let still=!on;bars.forEach((b,i)=>{const want=on&&A.S.motion?5+31*loud(au,i):f.rest[i];let h=f.high[i]+(want-f.high[i])*(on?.45:.18);if(Math.abs(h-want)<.2)h=want;else still=false;f.high[i]=h;b.setAttribute('height',h);b.setAttribute('y',25-h/2)});
    if(still||!f.isConnected)moving.delete(f)}
  turning=!!au||moving.size>0;if(turning)requestAnimationFrame(move)}
const size=mb=>mb<1000?mb+' MB':(mb/1000).toFixed(1)+' GB';
/* Every voice in a list gets its size and a circle that can be pressed. */
function dress(){document.querySelectorAll('.voice[data-voice]:not([data-size])').forEach(r=>{const v=A.voices.find(v=>v.id===r.dataset.voice),f=r.querySelector('.face');r.dataset.size=v?.mb||0;if(!v||!f)return;
  if(v.mb&&!r.closest('dialog'))r.querySelector('small').insertAdjacentHTML('afterend',`<small>${v.mb>300?'Shared voice model':'Voice model'}: ${size(v.mb)}</small>`);f.setAttribute('role','button');f.setAttribute('tabindex',0);f.removeAttribute('aria-hidden');f.setAttribute('aria-label','Hear '+v.name);f.insertAdjacentHTML('afterbegin','<title>Hear this voice</title>')})}
new MutationObserver(dress).observe(document.body,{childList:true,subtree:true});
for(const t of['click','keydown'])document.addEventListener(t,e=>{const f=e.target.closest?.('.voice .face[role]');if(!f||t==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();e.stopPropagation();sample(f.closest('.voice').dataset.voice)},true);
/* ---------- downloading ---------- */
/* Progress stays on the screen while the download runs, whatever the person does. The cross cancels it. After a lot is downloaded, it asks first. */
let job=null;
const BAR=`<div class="load"><div><span class="note"></span><button class="ib" data-cancel title="Cancel the download" aria-label="Cancel the download">${ic('close')}</button><button class="btn" data-cancel="sure">Yes, cancel</button></div><div class="bar"><i style="width:1%"></i></div></div>`;
function draw(){if(job)for(const l of document.querySelectorAll('.load')){const{t,ask,off}=job;l.classList.toggle('ask',ask);$('.note',l).textContent=off?'Cancelling':ask?'Cancel and delete what is already downloaded?':t.note||'Starting';$('i',l).style.width=Math.max(1,t.part*100)+'%';l.querySelectorAll('button').forEach(b=>b.disabled=off)}}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-cancel]');if(!b||!job||job.off)return;
  if(b.dataset.cancel!=='sure'&&job.t.part*A.packs.size[job.kind]>.5){const j=job;j.ask=true;setTimeout(()=>{j.ask=false;draw()},6000)}else{job.off=true;job.ask=false;api('packs',{cancel:true})}draw()});
export async function watch(k){
  if(job)return;const now=async()=>(await api('status').catch(()=>null))?.tasks.find(t=>t.name==='voices'),t=await now();if(!t||t.done&&!k||job)return;
  const j=job={t,kind:k||t.kind,ask:false,off:false},e=toast(BAR,0);document.dispatchEvent(new Event('packs'));draw();
  while(!j.t.done){await new Promise(r=>setTimeout(r,600));j.t=await now()||j.t;draw()}
  job=null;e.remove();A.packs=await api('packs');document.dispatchEvent(new Event('packs'));
  if(j.t.error){const box=document.querySelector(`[data-act="${j.kind}"]`);return box?box.insertAdjacentHTML('afterbegin',`<p>${esc(j.t.error)}</p>`):toast(esc(j.t.error),j.off?4000:12000)}
  if(!has()){const v=A.voices.find(v=>v.pack===j.kind);if(v)save('voice',v.id)}toast('Your voices are ready. Open a book and choose Listen.',9000)}
