// Sebastian uses much battery. When he is chosen, a box says so and asks who makes his speech: this phone, or the computer at home.
import {A,$,ic,esc,api,save,dialog,face} from '/core.js';import {getVoices} from '/voices.js';import {pic} from '/icons.js';
/* How much of the battery two hours of listening take, in percent: Sebastian made here, Sebastian made by the computer, a small voice, and a video. Measured on a phone. null is not measured, and then the box shows no number. */
export const TWO_HOURS={here:null,computer:null,small:null,video:null};
const WHO='sebastian',PHONE=pic('<rect x="6.800" y="2.800" width="10.400" height="18.400" rx="2.600"/><path d="M10.700 18.300h2.600"/>'),mb=()=>Math.round(A.packs.full[WHO]*1000);
/* True when his model is on this phone. The Quick and the Chinese voices use the same one. */
export const here=()=>A.packs.have.includes(WHO);
const top=t=>`<div class="ph"><h2>${t}</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div>`;
/* The two choices, with the one that counts now. They stand in the box and in Options, Voice, Your computer. */
export const pair=()=>{const{use,computer}=A.link||{},far=TWO_HOURS.computer;return `<div class="pair">${[['phone',PHONE,'This Device',here()?'<small>Works everywhere, also without internet.</small>':`<small>Works everywhere. Download him once, ${mb()} MB.</small>`],
  ['computer',ic('screen'),'My computer',`<small>${computer?`Saves battery. ${esc(computer)} makes the speech.`:'Saves battery. You connect it once, on the same Wi-Fi.'}</small>${far==null?'':`<small>About ${far}% in two hours.</small>`}`]].map(([k,i,t,s])=>`<button data-use="${k}" aria-pressed="${k===(use||'phone')}"><i>${i}</i><span><b>${t}</b>${s}</span>${ic('check')}</button>`).join('')}</div>`};
/* What two hours cost, only with numbers that were measured. */
function cost(){
  const{here:a,small:b,video:v}=TWO_HOURS;if(a==null||b==null)return'';const row=(t,n)=>`<div><span>${t}</span><b>about ${n}%</b><i style="width:${n/Math.max(a,b)*100}%"></i></div>`;
  return `<div class="cost">${row('Two hours with Sebastian',a)}${row('Two hours with a small voice',b)}${v?`<p>Sebastian uses as much as watching a video for about ${Math.round(a/v*24)*5} minutes.</p>`:''}</div>`}
/* wish: he was chosen, but he still needs his download or the computer. He begins to read when it is there. */
let wish=null;
function speak(after){wish=null;if(A.S.voice!==WHO)save('voice',WHO);after()}
document.addEventListener('packs',()=>{if(wish&&here())speak(wish)});
document.addEventListener('opt',e=>{if(e.detail==='voice')wish=null});
const load=after=>{wish=after;getVoices()};
/* Everything that depends on who makes the speech is asked for again. */
export async function fresh(link){A.link=link;A.packs=await api('packs');document.dispatchEvent(new Event('packs'))}
export async function pick(use){const stuck=use==='phone'&&A.S.voice===WHO&&!here();if(stuck&&A.reader?.R?.playing)A.reader.toggle();await fresh(await api('link',{use}));if(stuck)load(()=>{})}
/* True when this voice is his and the box takes over. after draws the list of voices again. Closing the box changes nothing about who makes the speech, and at first that is this phone. */
export function ask(id,after=()=>{}){
  if(id!==WHO)return false;const d=dialog(`<div class="ph">${face(A.voices.find(v=>v.id===WHO))}<h2 translate="no">Sebastian</h2><button class="ib" data-x aria-label="Close">${ic('close')}</button></div><div class="pb"><p>Sebastian uses more battery than the small voices.</p>${cost()}<h3>Where should his speech be made?</h3>${pair()}<small>You can change this later in Options, Voice.</small></div>`,'choice wordy who');let done=false;
  d.addEventListener('click',async e=>{const use=e.target.closest('[data-use]')?.dataset.use;if(!use)return;done=true;A.phone.touch();d.close();
    if(use==='computer'&&!A.link?.computer)return connect(after);if(A.link?.computer)await fresh(await api('link',{use}));
    if(use==='phone'&&!here())return load(after);speak(after)});
  d.addEventListener('close',()=>{if(!done&&(here()||A.link?.use==='computer'))speak(after)});return true}
/* No computer yet: the page that connects one. Until then he reads from this phone, if he is on it. */
function connect(after){
  if(here())speak(after);const d=dialog(`${top('Speech from my computer')}<div class="pb"><div class="grp"><speech-link></speech-link></div></div>`,'choice wordy who'),on=()=>{d.close();speak(after)};
  document.addEventListener('linked',on,{once:true});d.addEventListener('close',()=>document.removeEventListener('linked',on))}
/* The computer is off or far away, and the phone cannot speak for him. */
export function away(error){
  if(!/^(RuntimeError: )?Your computer does not answer, and/.test(error))return false;
  const d=dialog(`${top('Your computer does not answer')}<div class="pb"><p>Is Lesandi open there, and is it the same Wi-Fi?</p><p>Sebastian is not on this phone yet. Download him once, and he reads everywhere.</p><div class="row"><button class="btn" data-again>Try again</button><button class="btn main" data-load>Download, about ${mb()} MB</button></div></div>`,'choice wordy who');
  $('[data-again]',d).onclick=()=>{d.close();if(A.reader&&!A.reader.R.playing)A.reader.toggle()};$('[data-load]',d).onclick=()=>{d.close();load(()=>{})};return true}
/* A whole book can be prepared with him too, and he may be chosen right there. */
document.addEventListener('change',e=>{if(e.target.id==='pv')ask(e.target.value)});
