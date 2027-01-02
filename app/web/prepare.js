// Making a whole book ahead of time, so listening needs no graphics card.
import {A,$,$$,esc,api,ic,save,toast,dialog,mins,follow} from '/core.js';import {need} from '/voices.js';
const speedOf=()=>{const v=A.voices.find(v=>v.id===A.S.voice);return v?.engine==='big'?v.pack:v?.engine},rate=()=>({kokoro:2,tiny:4,copy:4,studio:.85})[speedOf()]||{6:2.3,10:1.8,16:1.3,20:1.5}[A.S.steps]||1.8;
export function prepareBook(b){if(!need())return;
  const sound=b.words/2.5,g=dialog(`<h2>Prepare the whole book</h2><p>Lesandi makes all the speech for <b>${esc(b.title)}</b> and saves it. After that, listening needs almost nothing from your graphics card, at any speed.</p>
  <label class="f" style="margin-top:1em"><span>Voice</span><select id="pv">${A.voices.map(v=>`<option value="${v.id}" ${v.id===A.S.voice?'selected':''}>${esc(v.name)}: ${esc(v.about)}</option>`).join('')}</select></label>
  <label class="f"><span>Voice quality</span><select id="pq">${[[6,'Quick'],[10,'Normal'],[16,'Extra detail (slow)'],[20,'Storyteller (most natural)']].map(([n,l])=>`<option value="${n}" ${n===+A.S.steps?'selected':''}>${l}</option>`).join('')}</select></label>
  <p id="pe"></p><p style="color:var(--soft);margin-top:.7em">Choose the voice now. Changing the voice, the quality or the Skip options later means making the book again. Speed, pauses, fonts and colors can change any time.</p>
  <div class="row"><button class="btn" data-x>Cancel</button><button class="btn main" data-ok>${ic('down')}Start preparing</button></div>`);
  const est=()=>{$('#pe',g).innerHTML=`About <b>${mins(sound/rate())}</b> of work and ${Math.max(1,Math.round(sound/3600*28))} MB of space. You can pause, or close the app and continue another day.`};est();
  g.onchange=e=>{if(e.target.id==='pv')save('voice',e.target.value);if(e.target.id==='pq')save('steps',+e.target.value);est()};
  $('[data-ok]',g).onclick=async()=>{g.close();if(!need())return;await api('settings',A.S);await api(`book/${b.id}/prepare`,{whole:true});toast('Preparing started. Keep Lesandi open. You can make its window small.',6000);poll()}}
export async function prepareParts(b,secs){if(!need())return;await api(`book/${b.id}/prepare`,{secs});toast('Preparing this chapter');poll()}
const name=id=>A.books.find(b=>b.id===id)?.title||'this book',pct=p=>Math.floor(p.at/Math.max(1,p.total)*100);
let seen=null,timer;
export async function poll(){clearTimeout(timer);const s=await api('status').catch(()=>null);if(s){A.st=s;show();
    if(s.ended&&seen!==null&&s.ended.n!==seen){const e=s.ended;toast(e.bad?`${e.bad} sentences of ${esc(name(e.book))} could not be made. Prepare it once more to retry them.`:`<b>${esc(name(e.book))}</b> is ${e.whole?'ready. Your graphics card is free again.':'prepared: that chapter is ready.'}`,12000);document.dispatchEvent(new Event('prepared'))}seen=s.ended?.n||0}
  timer=setTimeout(poll,s?.queue?.length?2000:5000)}
export function show(){const q=A.st?.queue||[],p=q[0];
  $$('.prepbox').forEach(x=>{x.hidden=!p;if(p)x.innerHTML=`<b>${p.paused?'Paused':'Preparing'}: ${pct(p)}%</b><span>${esc(name(p.book))}</span><span class="bar" style="display:block"><i style="width:${p.at/Math.max(1,p.total)*100}%"></i></span><small>${p.paused?'Your progress is saved':'About '+mins(p.left)+' left'}${q.length>1?`, then ${q.length-1} more`:''}</small><div><button class="btn" data-prep="${p.paused?'go':'pause'}">${ic(p.paused?'play':'pause')}${p.paused?'Continue':'Pause'}</button><button class="btn" data-prep="drop" data-id="${p.book}">Cancel</button></div>`});
  const c=$('#prepchip');if(c){c.hidden=!p;if(p)c.innerHTML=(p.paused?'Paused ':'Preparing ')+pct(p)+'%'}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-prep]');if(!b)return;e.stopPropagation();const d=b.dataset.prep;
  if(d==='drop'){const id=b.dataset.id,g=dialog(`<h2>Stop preparing?</h2><p>The sentences already made stay saved. You can prepare the rest another time.</p><div class="row"><button class="btn" data-x>Keep going</button><button class="btn main" data-ok>Stop</button></div>`);$('[data-ok]',g).onclick=async()=>{g.close();await api('pause',{paused:!!A.st.queue[0]?.paused,drop:id});poll()};return}
  if(d==='toggle'){await api('pause',{paused:!A.st.queue[0].paused});toast(A.st.queue[0].paused?'Preparing again':'Preparing is paused. Your progress is saved.')}else await api('pause',{paused:d==='pause'});poll()},true);
/* Any book as an EPUB file, made by the app itself. */
export async function saveEpub(b){const r=await follow(await api(`book/${b.id}/epub`,{}),'Making an EPUB of '+b.title);if(r&&!r.error){toast('EPUB saved');api('exports',{})}}
