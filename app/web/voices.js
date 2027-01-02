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
const WARN='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3zM12 10v4.500M12 17.200v.1"/></svg>';
const amount=gb=>gb<.1?Math.max(1,Math.round(gb*1000))+' MB':gb.toFixed(1)+' GB';
const LIST=[['studio','Studio'],['human','Most human'],['sebastian','Sebastian'],['natural','Natural'],['quick','Quick'],['is','Icelandic'],['nb','Norwegian'],['fi','Finnish'],['suomi','More Finnish'],['zh','Chinese']];
export function getVoices(){
  const g=A.packs.gpu,ok=!!g.kind;
  const fit=k=>A.packs.fit?.[k]||'good',all=k=>A.voices.filter(v=>v.pack===k&&v.group!=='Made by you'),best=['human','studio','quick'].map(k=>LIST.find(l=>l[0]===k)).find(([k])=>all(k).length&&fit(k)==='good')||LIST[0];
  const about={studio:'Big voices that read whole paragraphs at once, like a storyteller.',human:ok?`English, Norwegian, Finnish and Chinese. They sound like real people, and they will use your ${esc(g.name)}.`:`English, Norwegian, Finnish and Chinese. They sound like real people, and they need a strong graphics card: NVIDIA or AMD with 10 GB of memory or more.`,quick:'English, clear and light. They work on any computer.',sebastian:A.phone?'A small copy of Sebastian from the computer app. He uses more battery than the small voices.':'English. A small copy of the Most human Sebastian. He works on any computer.',natural:'English, American and British. Lively and clear.',suomi:'Five men and five women. They are big, so they need a newer phone with much memory.'};
  /* What this computer can do with a group, in plain words, with a better choice when it is too much. */
  const say=(i,t)=>`<p class="fit" style="display:flex;gap:.4em;align-items:center;font-weight:600">${i?ic(i):WARN}<span>${t}</span></p>`;
  const verdict=k=>A.phone?'':k===best[0]?say('star','Best for this computer'):!A.packs.fit?.[k]?'':fit(k)==='good'?say('check','Works well on this computer'):say('',fit(k)==='slow'?'Slow on this computer':'Too heavy for this computer');
  const advice=k=>fit(k)==='good'?'':(k==='studio'?'<p>They need a graphics card with 16 GB of memory to keep up.</p>':'')+(fit(k)==='slow'?`<p>They can fall behind while you listen. Prepare the book first, or choose ${best[1]}.</p>`:`<p>Choose ${best[1]} instead.</p>`);
  const terms=k=>k==='studio'?`<p class="soft"><small>For your own use, not for business. Never use them to copy a real person without permission. Built with Fish Audio.</small> <small><a href="https://huggingface.co/fishaudio/s2-pro/blob/main/LICENSE.md" target="_blank" style="color:inherit">Terms</a></small></p>`:k==='suomi'?`<p class="soft"><small>Never use them to harm or mislead anyone.</small> <small><a href="https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE" target="_blank" style="color:inherit">Terms</a></small></p>`:'';
  const card=([k,t])=>{const V=all(k),n=V.length;return `<section class="pack"><h3>${t}</h3><small>${n} ${n===1?'voice':'voices'}${V.some(own)?'':`, ${amount(A.packs.full[k])}`}</small>${verdict(k)}<p>${about[k]||'For books in this language. They work on any computer.'}</p>${advice(k)}${terms(k)}<div class="act" data-act="${k}"></div><details><summary style="cursor:pointer">Hear the voices</summary><div class="samples">${V.map(v=>`<div class="voice" data-voice="${v.id}">${face(v)}<span><b>${esc(v.name)}</b><small>${esc(v.about)}</small></span></div>`).join('')}</div></details></section>`};
  const act=k=>{const P=A.packs,here=P.have.includes(k),busy=job?'disabled':'',mine=all(k).filter(own),more=all(k).length-mine.length;return job?.kind===k?BAR:here?`<p class="has">${ic('check')}<span>Ready to use</span></p>${P.source||!more||A.phone&&k==='sebastian'&&P.have.includes('quick')?'':`<button class="btn" data-del="${k}" ${busy}>Remove</button>`}`:k!=='human'&&fit(k)!=='no'||k==='human'&&ok?`${mine.length?`<p class="has">${ic('check')}<span>Ready to use: ${mine.map(v=>esc(v.name)).join(', ')}</span></p>`:''}<button class="btn" data-get="${k}" ${busy}>${ic('down')}${mine.length?more+' more':fit(k)==='slow'?'Download anyway':'Download'}, about ${amount(P.size[k])}</button>`:''};
  const d=dialog(`<h2>Get voices</h2><p>${A.packs.own.length?'Some voices come with the app. The others come straight from the people who made them, and you download only the ones you want, once. After that they work without internet.':'Lesandi reads aloud without internet, so it needs its voices on your computer. They come straight from the people who made them, and you download only the ones you want, once.'}</p>${A.phone?'':`<p style="margin-top:.7em"><span>${g.gb?`Your graphics card: ${esc(g.name)}, ${g.gb} GB.`:'This computer has no graphics card of its own.'}</span> <span>Best voices for this computer: ${best[1]}.</span></p>`}<div class="packs">${LIST.filter(([k])=>all(k).length).map(card).join('')}</div><p class="soft">Free space on this disk: ${A.packs.free} GB. Reading without voices always works.</p><div class="row"><button class="btn" data-x>Close</button></div>`);
  const again=()=>{d.querySelectorAll('[data-act]').forEach(e=>e.innerHTML=act(e.dataset.act));draw()};again();document.addEventListener('packs',again);
  /* “Your phone” may have brought Sebastian in the meantime: the two use the same model. */
  if(!A.phone)api('packs').then(p=>{if(p.have.join()!==A.packs.have.join()){A.packs=p;document.dispatchEvent(new Event('packs'))}}).catch(()=>{});
  d.addEventListener('close',()=>{hush();document.removeEventListener('packs',again)});d.addEventListener('click',async e=>{const b=e.target.closest('[data-get],[data-del]');if(!b)return;const k=b.dataset.get;
    if(k){if(!job){await api('packs',{install:k});watch(k)}}
    else if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Remove for good?'}else{b.disabled=true;try{A.packs=await api('packs',{remove:b.dataset.del})}catch(x){again();return toast(esc(x.message),7000)}const was=A.S.voice;settle();if(A.S.voice!==was)save('voice',A.S.voice);d.close();toast('The voices were removed.');document.dispatchEvent(new Event('packs'))}})}
/* ---------- a voice from a clip ---------- */
/* The recording goes to the program on this computer, nowhere else. Formats it cannot open are opened here and sent as plain sound. */
const send=b=>fetch('/api/voice/file',{method:'POST',headers:{'X-Lesandi':'1'},body:b}).then(r=>r.json());
async function plain(f){
  const x=await new OfflineAudioContext(1,1,48000).decodeAudioData(await f.arrayBuffer()),n=x.length,C=[...Array(x.numberOfChannels)].map((_,i)=>x.getChannelData(i)),d=new DataView(new ArrayBuffer(44+n*2)),s=(o,t)=>[...t].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));
  s(0,'RIFF');d.setUint32(4,36+n*2,true);s(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,48000,true);d.setUint32(28,96000,true);d.setUint16(32,2,true);d.setUint16(34,16,true);s(36,'data');d.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){let v=0;for(const c of C)v+=c[i];d.setInt16(44+i*2,Math.max(-1,Math.min(1,v/C.length))*32767,true)}return new Blob([d])}
export function clipVoice(done){
  if(!['human','studio'].some(k=>A.packs.have.includes(k)))return getVoices();
  const clock=s=>`${s>=3600?Math.floor(s/3600)+':':''}${String(Math.floor(s/60)%60).padStart(s>=3600?2:1,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  const d=dialog(`<h2>Voice from a clip</h2><p class="f"><span>Choose a recording of a voice, and you get a narrator that sounds like it.</span></p><div class="f"><span>The clip</span><button class="btn" data-pick>${ic('folder')}Choose a clip</button><input type="file" accept="audio/*,video/mp4,video/webm,video/quicktime,.m4a,.flac,.ogg,.opus" hidden><small class="said">It can be any length. One person talking, without music or noise, works best. The clearest part is found for you.</small><button class="btn" data-hear hidden>${ic('play')}Hear the part that is used</button></div><label class="f"><span>Name</span><input type="text" id="cn" placeholder="Such as Grandpa"></label><label class="f"><span>Language of the books it reads</span><select id="cl">${[['en','English'],['nb','Norsk'],['fi','Suomi'],['zh','中文']].map(([k,n])=>`<option value="${k}" translate="no" ${k===A.S.lang?'selected':''}>${n}</option>`).join('')}</select></label><label style="display:flex;gap:1em;align-items:center;justify-content:space-between"><span>This is my own voice, or the person gave me permission.</span><input type="checkbox" class="tg" id="cy"></label><div class="row"><button class="btn" data-x>Cancel</button><button class="btn main" data-ok disabled>Make it</button></div>`);
  const ok=$('[data-ok]',d),said=$('.said',d),hear=$('[data-hear]',d),file=$('input[type=file]',d);let clip='',busy=false;const able=()=>ok.disabled=busy||!clip||!$('#cy',d).checked;
  $('[data-pick]',d).onclick=()=>file.click();$('#cy',d).onchange=able;hear.onclick=()=>sample(clip);d.addEventListener('close',hush);
  file.onchange=async()=>{const f=file.files[0];if(!f)return;hush();clip='';hear.hidden=true;busy=true;able();said.textContent='Listening to the clip…';
    try{let r=await send(f);if(r.unknown)r=await send(await plain(f).catch(()=>{throw Error('This file could not be opened. Try an MP3 or WAV file.')}));if(r.error)throw Error(r.error);clip=r.clip;said.innerHTML=`<span>The clearest part is used: ${clock(r.start)} to ${clock(r.end)}.</span>`;hear.hidden=false}catch(x){said.textContent=x.message}busy=false;file.value='';able()};
  ok.onclick=async()=>{busy=true;able();hush();$('[data-pick]',d).disabled=true;ok.textContent='Making…';
    try{const r=await api('voice/clip',{clip,name:$('#cn',d).value.trim(),lang:$('#cl',d).value});if(r.error)throw Error(r.error);A.voices=(await api('state')).voices;save('voice',r.id);d.close();done();toast('Your new voice is ready');sample(r.id)}
    catch(x){toast(esc(x.message),7000);busy=false;ok.textContent='Try again';$('[data-pick]',d).disabled=false;able()}}}
export function dropVoice(id,done){const d=dialog(`<h2>Remove this voice?</h2><p>The voice and its recording are deleted for good.</p><div class="row"><button class="btn" data-x>Keep it</button><button class="btn main" data-ok>Remove</button></div>`);
  $('[data-ok]',d).onclick=async()=>{hush();await api('voice/'+id,undefined,'DELETE');A.voices=(await api('state')).voices;const gone=()=>!A.voices.some(v=>v.id===A.S.voice);if(gone()){settle();save('voice',gone()?(A.voices.find(v=>has(v))||A.voices[0]).id:A.S.voice)}d.close();done()}}
/* ---------- samples ---------- */
/* A click on a voice's circle plays a short sample that is stored in the app, so it starts at once, also for voices that are not downloaded yet. The bars in the circle move with the sound. */
let au=null,turning=false;const moving=new Set();
function hush(){au?.pause();au=null}
function sample(id){
  if(au?.id===id)return hush();hush();if(A.reader?.R?.playing)A.reader.toggle();
  const url=`/samples/${id.replace(/^st_(?=my)/,'')}.ogg`,a=au=new Audio(url),end=()=>{if(au===a)hush()};a.id=id;a.volume=A.S.volume;a.onended=end;a.onerror=()=>{if(a.error?.code===4)toast('This voice has no sample yet.');end()};a.play().catch(end);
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
  /* A voice that is not in the app comes with its whole group and the program that speaks it, so that is the size of the download. */
  if(v.group!=='Made by you'&&!r.closest('dialog')&&(own(v)||!has(v))){const n=A.voices.filter(x=>x.pack===v.pack&&x.group!=='Made by you').length,gb=A.packs.full[v.pack];r.querySelector('small').insertAdjacentHTML('afterend',`<small>${own(v)?'Voice model: '+size(v.mb):n>1?`Download for all ${n} voices: ${amount(gb)}`:`Download, about ${amount(gb)}`}</small>`)}
  f.setAttribute('role','button');f.setAttribute('tabindex',0);f.removeAttribute('aria-hidden');f.setAttribute('aria-label','Hear '+v.name);f.insertAdjacentHTML('afterbegin','<title>Hear this voice</title>')})}
new MutationObserver(dress).observe(document.body,{childList:true,subtree:true});
for(const t of['click','keydown'])document.addEventListener(t,e=>{const f=e.target.closest?.('.voice .face[role],.samples .voice');if(!f||t==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();e.stopPropagation();sample(f.closest('.voice').dataset.voice)},true);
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
