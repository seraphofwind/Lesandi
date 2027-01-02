// The window of one day on the climb: what you listened to, when, with which voice, and what you reached and noted that day. climb.js opens it beside the light that was touched.
import {A,$,esc,ic,api,cover,dialog} from '/core.js';import {T} from '/lang.js';import {heard,day,weekday,big,tongue} from '/graphs.js';
/* The whole date, the way each language writes it. */
const whole=d=>{const t=tongue()==='is'?`${weekday(d)}, ${day(d)} ${d.getFullYear()}`:d.toLocaleDateString(tongue(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});return t[0].toLocaleUpperCase()+t.slice(1)};
const part=(name,inside)=>inside?`<section><h4>${name}</h4>${inside}</section>`:'',most=3;
document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'/climb/day.css'}));
/* One book of the day. It opens at a touch, unless it is no longer in the library. */
const book=(b,top)=>`<button class="cd-book" ${b.title&&!b.gone?`data-open="${b.id}"`:'disabled'}>${cover(b.title?b:{...b,title:'…',author:''})}<span><b${b.title?' translate="no"':''}>${esc(b.title||'A book you removed')}</b>${b.author?`<small translate="no">${esc(b.author)}</small>`:''}${b.gone?'<small>In the trash</small>':b.finished?`<small class="cd-done">${ic('check')}<span>Finished</span></small>`:''}<i style="width:${Math.max(4,b.seconds/top*100).toFixed(0)}%"></i></span><em>${b.seconds<60?'&lt;1 min':heard(b.seconds)}</em></button>`;
/* The 24 hours as small columns, the longest one full. */
const hours=H=>{const M=new Map(H),top=Math.max(...M.values());return`<div class="cd-hours">${[...Array(24)].map((_,h)=>`<i${M.has(h)?` class="on" style="--h:${(25+75*M.get(h)/top).toFixed(0)}%"`:''}></i>`).join('')}</div><p class="cd-at" translate="no">${[0,6,12,18,24].map(h=>`<small>${h}</small>`).join('')}</p>`};
/* b: the light. t: the day as climb.js knows it: n its number, D the date, key, s [seconds, words], won the milestones, ahead: still to come, page: words on a page. leave: closes the climb. */
export async function oneDay(b,t,leave){
  const I=t.ahead?{books:[],hours:[],voices:[],notes:[],words:[]}:await api('day',{day:t.key}).catch(()=>null);if(!I||$('.cl-oneday'))return;
  const s=t.s,names=I.voices.map(v=>A.voices.find(x=>x.id===v)?.name).filter(Boolean),d=dialog(`<button class="cd-x" data-x aria-label="Close">${ic('close')}</button><small>Day ${big(t.n)}</small><h3 translate="no">${esc(whole(t.D))}</h3>`
    +(s?`<div class="cd-sum"><span><b>${heard(s[0])}</b><small>Listening time</small></span><span><b translate="no">${big(s[1])}</b><small>Words heard</small></span><span><b translate="no">${big(s[1]/t.page)}</b><small>Pages heard</small></span></div>`:t.ahead?'':'<p>No listening on this day</p>')
    +(I.books.length?part('You listened to',I.books.map(x=>book(x,I.books[0].seconds)).join('')):s?'<p>On this day Lesandi did not note the books yet. Newer days show them.</p>':'')
    +(I.hours.length?part('When you listened',hours(I.hours)):'')
    +part('Voice',names.length?`<p translate="no">${names.map(esc).join(', ')}</p>`:'')
    +part('Milestones',t.won.map(x=>`<p class="cd-won" translate="no">${esc(x)}</p>`).join(''))
    +part('Notes from this day',I.notes.slice(0,most).map((m,i)=>`<button class="cd-note" data-note="${i}"><q translate="no">${esc(m.text)}</q>${m.note?`<small translate="no">${esc(m.note)}</small>`:''}</button>`).join('')+(I.notes.length>most?`<p>and ${big(I.notes.length-most)} more</p>`:''))
    +part('Words you kept',I.words.length?`<p translate="no">${I.words.map(esc).join(', ')}</p>`:''),'cl-oneday');
  document.activeElement?.blur();
  /* Beside the light on a wide screen, above or below it on a narrow one. */
  const q=b.getBoundingClientRect(),W=innerWidth,H=innerHeight,w=d.offsetWidth,h=d.offsetHeight,x=q.left+q.width/2,y=q.top+q.height/2,wide=W>=620,fit=(a,z,v)=>Math.max(a,Math.min(z,v)),
    left=fit(12,W-w-12,wide?x<W/2?q.right+14:q.left-14-w:(W-w)/2),top=fit(12+(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'))||0),H-h-12,wide?y-h*.4:y>H/2?q.top-12-h:q.bottom+12);
  Object.assign(d.style,{left:left+'px',top:top+'px',transformOrigin:`${x-left}px ${y-top}px`});
  d.addEventListener('click',e=>{const o=e.target.closest('[data-open]'),m=I.notes[e.target.closest('[data-note]')?.dataset.note];if(!o&&!m)return;d.close();leave();o?A.open(o.dataset.open):A.open(m.book,{sec:m.at.sec,chunk:m.at.chunk})})}
