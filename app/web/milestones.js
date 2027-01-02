// Milestones, and the card that opens the climbing plant. The computer and the phone show the same ones. mine.py knows on which day each one was reached.
import {A,api} from '/core.js';import {big} from '/graphs.js';
const svg=p=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,I={books:'<circle cx="12" cy="12" r="8.300"/><path d="M8.300 12.300l2.600 2.600 4.900-5.300"/>',streak:'<circle cx="12" cy="12" r="8.300"/><path d="M12 7.300V12l3.200 2"/>',
  hours:'<path d="M4.200 15v-2.400a7.800 7.800 0 0115.600 0V15"/><rect x="3.400" y="13.400" width="4.200" height="6.800" rx="1.900"/><rect x="16.400" y="13.400" width="4.200" height="6.800" rx="1.900"/>',
  note:'<path d="M9.800 6.500C6.800 7.600 5 10 5 13.400v3.100a1 1 0 001 1h3.300a1 1 0 001-1v-3.100a1 1 0 00-1-1H7.500M18.800 6.500c-3 1.100-4.800 3.500-4.800 6.900v3.100a1 1 0 001 1h3.300a1 1 0 001-1v-3.100a1 1 0 00-1-1h-1.800"/>',
  word:'<path d="M5 5.500A1.500 1.500 0 016.500 4H18v16H6.500A1.500 1.500 0 015 18.500z"/><path d="M8.700 15l2.900-7 2.900 7M9.700 12.800h3.800"/>',award:'<circle cx="12" cy="9" r="5.200"/><path d="M8.600 13.200L7.200 20.500l4.800-2.600 4.800 2.600-1.400-7.300"/>',go:'<path d="M9.500 6l6 6-6 6"/>'};I.words=I.hours;
/* The name of a milestone. */
export const feat=(kind,n)=>({books:n===1?'First book finished':`${big(n)} books finished`,words:n<1e6?`${big(n)} words heard`:`${big(n/1e6)} million words heard`,pages:`${big(n)} pages heard`,hours:n===1?'1 hour listened':`${big(n)} hours listened`,streak:`${big(n)} days in a row`,note:n===1?'First note':`${big(n)} notes`,word:n===1?'First word kept':`${big(n)} words kept`})[kind];
/* The days of the plant are asked for when the page is shown, and the page is drawn again when something is new. */
let way=null,went=-1e9;
export async function grown(draw){if(performance.now()-went<3000)return;went=performance.now();const w=await api('climb').catch(()=>null);if(w&&JSON.stringify(w)!==JSON.stringify(way)){way=w;draw()}}
const iso=n=>{const d=new Date;d.setHours(12);d.setDate(d.getDate()-n);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
/* A dot of light for each of the last seven days, and an empty ring for a day without listening. */
function plant(D){
  const spot=t=>[10+t*188,92-t*68+13*Math.sin(t*9.4)],r=([x,y])=>x.toFixed(1)+' '+y.toFixed(1),stem=[...Array(73)].map((_,i)=>r(spot(i/72))).join('L');
  const leaf=(t,up)=>{const[x,y]=spot(t),[u,v]=spot(t+.01);return`<path class="cl-leaf" transform="translate(${r([x,y])}) rotate(${(Math.atan2(v-y,u-x)*57.3+(up?-52:58)).toFixed(0)})" d="M0 0C5-8 15-9 23-2 15 5 6 6 0 0zM1 0C8-2 14-2.500 20-2"/>`};
  return`<svg viewBox="0 0 216 112" aria-hidden="true"><radialGradient id="cl-gold"><stop offset=".1" stop-color="#fff6cf"/><stop offset=".55" stop-color="#ffd35a"/><stop offset="1" stop-color="#f7a90f"/></radialGradient><path class="cl-stem" d="M${stem}"/>${[.08,.25,.41,.58,.74,.91].map((t,i)=>leaf(t,i%2)).join('')}${[...Array(7)].map((_,i)=>{const[x,y]=spot(i/6);return`<circle class="${D[iso(6-i)]?'cl-lit':'cl-ring'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i===6?8.5:6.5}"/>`}).join('')}</svg>`}
/* t: what today() in graphs.js says. */
export const climbing=t=>{const n=way&&Math.round((new Date(way.today)-new Date(way.start))/864e5)+1,m=way?.marks.find(x=>x.day===way.marks.at(-1).day);return`<button class="cl-card" data-climb="">${plant(t.D)}<span><b>Your climb</b><small>${n?`Day ${big(n)}`:'&nbsp;'}</small>${m?`<small class="cl-last">${svg(I.award)}<span>${feat(m.kind,m.n)}</span></small>`:''}</span>${svg(I.go)}</button>`};
const sum=(a,i)=>a.reduce((x,d)=>x+d[i],0);
/* Reached ones first, then those that are nearly there. */
export const medals=t=>[['books',A.books.filter(b=>b.status==='done').length,[1,5,20]],['streak',t.best,[3,7,30]],['hours',sum(A.days,1)/3600,[1,10,50,100]],['words',sum(A.days,2),[1e6]],['note',A.state.notes||0,[1,50]],['word',A.state.words||0,[1,50]]].flatMap(([k,have,L])=>L.map(n=>[k,have,n])).sort((a,b)=>(b[1]>=b[2])-(a[1]>=a[2])||b[1]/b[2]-a[1]/a[2])
  .map(([k,have,want])=>`<button class="medal${have>=want?' won':''}" data-climb="${k} ${want}"><i>${svg(I[k])}</i><b>${feat(k,want)}</b><span class="line"><i style="width:${Math.min(100,have/want*100)}%"></i></span></button>`);
/* A milestone that was reached opens the plant at its day. When two came on one day, the bigger one stands there. */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-climb]');if(!b)return;e.stopPropagation();A.phone?.touch();const[k,n]=b.dataset.climb.split(' ');(await import('/climb.js')).climb(n?way?.marks.find(m=>m.kind===k&&m.n>=n)?.day:undefined)});
