// Your listening in numbers and graphs. The computer and the phone show the same cards. Each day is known since the first one; the hour, the book and the voice are known since January 2027.
import {A,$,$$,esc,ic,api,cover,face,mins} from '/core.js';
/* Dates and large numbers. Browsers do not know how Icelandic writes them. */
export const MONTHS='janúar febrúar mars apríl maí júní júlí ágúst september október nóvember desember'.split(' '),tongue=()=>document.documentElement.lang,day=d=>tongue()==='is'?`${d.getDate()}. ${MONTHS[d.getMonth()]}`:d.toLocaleDateString(tongue(),{day:'numeric',month:'long'}),big=n=>Math.round(n).toLocaleString(tongue()==='is'?'da':tongue());
const WEEK='sunnudagur mánudagur þriðjudagur miðvikudagur fimmtudagur föstudagur laugardagur'.split(' '),first=s=>s[0].toLocaleUpperCase()+s.slice(1);
export const weekday=(d,short)=>tongue()==='is'?first(short?WEEK[d.getDay()].slice(0,3):WEEK[d.getDay()]):first(d.toLocaleDateString(tongue(),{weekday:short?'short':'long'})),month=(d,short)=>tongue()==='is'?first(short?MONTHS[d.getMonth()].slice(0,3):MONTHS[d.getMonth()]):first(d.toLocaleDateString(tongue(),{month:short?'short':'long'}));
/* Parts that did not change stay the same elements, so covers never blink and a text field keeps its cursor. */
export function patch(box,H){
  const now=[...box.children],old=new Map(now.map(e=>[e.from,e])),L=H.filter(Boolean).map(h=>{let e=old.get(h);if(e)old.delete(h);else{const t=document.createElement('template');t.innerHTML=h;e=t.content.firstElementChild;e.from=h}return e});
  if(L.length!==now.length||L.some((e,i)=>e!==now[i]))box.replaceChildren(...L);return L}
/* ---------- the days ---------- */
const at=(y,m,d)=>new Date(y,m,d,12),ago=n=>{const d=new Date;return at(d.getFullYear(),d.getMonth(),d.getDate()-n)},key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,sum=(L,f=x=>x)=>L.reduce((a,x)=>a+f(x),0);
export const heard=s=>s<60?'0 min':mins(s);const time=heard;
export const today=()=>{const D=Object.fromEntries(A.days.map(d=>[d[0],d[1]])),k=i=>key(ago(i));let streak=0,best=0,run=0;for(let i=D[k(0)]?0:1;D[k(i)];i++)streak++;for(let i=400;i>=0;i--){run=D[k(i)]?run+1:0;best=Math.max(best,run)}return{D,now:D[k(0)]||0,streak,best}};
const days=()=>Object.fromEntries(A.days.map(d=>[d[0],d])),monday=d=>(d.getDay()+6)%7;
/* ---------- the pieces of a graph ---------- */
/* The top of a scale is a round number, and so is its half. */
const top=s=>[10,20,30,60,120,240,360,480,600,960,1200,2400,4800,9600].find(m=>m*60>=s)*60||s,tick=s=>s<3600?`${s/60} min`:`${s/3600} h`;
/* says: for each mark, where it stands from left to right, its number and its name. A finger or the mouse on the graph shows them above it. */
const head=(h,big='',small='')=>`<h2>${h}</h2><p class="gsay"><b>${big}</b><small>${small}</small></p>`,plot=(says,inside,label,c='')=>`<div class="gplot ${c}" role="img" tabindex="0" aria-label="${label}" data-says="${esc(JSON.stringify(says))}">${inside}</div>`;
const lines=(t,f=tick,low=0,skip=9)=>[1,.5].map(p=>`<u style="bottom:${p*100}%"><em>${Math.abs(p-skip)<.12?'':f(low+(t-low)*p)}</em></u>`).join('');
/* L: [seconds, name, more] of each bar, and null for a day that has not come. names: what stands below, by the number of the bar. */
function bars(L,names,label,goal=0){
  const t=top(Math.max(goal,...L.map(x=>x?.[0]||0))),n=L.length;
  return plot(L.map((x,i)=>x&&[(i+.5)/n,time(x[0]),x[1]]).filter(Boolean),`${lines(t,tick,0,goal?goal/t:9)}${goal?`<u class="goalline" style="bottom:${goal/t*100}%"><em>Goal</em></u>`:''}${L.map(x=>`<i class="${x?.[0]?'':x?'z':'no'}" style="height:${x?x[0]/t*100:0}%"></i>`).join('')}`,label)+`<div class="gx" style="--n:${n}">${Object.entries(names).map(([i,t])=>`<small style="grid-column:${+i+1}">${t}</small>`).join('')}</div>`}
const rank=(L,all)=>`<div class="grank">${L.map(([pic,n,s,open])=>`<${open?`button data-open="${open}"`:'div'}>${pic}<span><b translate="no">${esc(n)}</b><i style="width:${Math.max(1,s/all*100)}%"></i></span><em>${time(s)}</em></${open?'button':'div'}>`).join('')}</div>`;
const facts=L=>`<div class="gfacts">${L.filter(Boolean).map(([n,x,more])=>`<p><span>${n}</span><b>${x}</b>${more?`<small>${more}</small>`:''}</p>`).join('')}</div>`;
/* ---------- a week, a month or a year ---------- */
let per='week',back=0;const PER={week:'Week',month:'Month',year:'Year'},BEFORE={week:['Last week by now','The week before'],month:['Last month by now','The month before'],year:['The year before','The year before']};
/* The days of one period. A year is twelve months with this one as the last, and its days are put together by month. */
function span(b){
  const t=ago(0),[y,m]=[t.getFullYear(),t.getMonth()],a=per==='week'?at(y,m,t.getDate()-monday(t)-7*b):per==='month'?at(y,m-b,1):at(y-b,m-11,1),z=per==='week'?at(a.getFullYear(),a.getMonth(),a.getDate()+6):per==='month'?at(a.getFullYear(),a.getMonth()+1,0):at(y-b,m+1,0),L=[];
  for(let d=a;d<=z;d=at(d.getFullYear(),d.getMonth(),d.getDate()+1))L.push(d);return L}
function period(D,goal){
  const t=key(ago(0)),all=span(back),L=all.filter(d=>key(d)<=t),s=d=>D[key(d)]?.[1]||0,w=d=>D[key(d)]?.[2]||0,total=sum(L,s),with_=L.filter(d=>s(d)>0),old=span(back+1).slice(0,back?1e3:L.length),was=sum(old,s),a=all[0],z=all.at(-1),year=per==='year';
  const B=year?[...Array(12)].map((_,m)=>{const M=L.filter(d=>d.getMonth()===(a.getMonth()+m)%12);return[sum(M,s),`${month(M[0])} ${M[0].getFullYear()}`]}):all.map(d=>key(d)<=t?[s(d),`${weekday(d)}, ${day(d)}`]:null);
  const names=per==='week'?all.map(d=>weekday(d,true)):year?B.map((_,i)=>{const d=at(2027,a.getMonth()+i,1);return tongue()==='zh'?d.getMonth()+1:month(d,true)[0]}):Object.fromEntries([0,7,14,21,28].filter(i=>i<all.length).map(i=>[i,i+1])),best=B.reduce((b,x)=>x&&x[0]>(b?.[0]||0)?x:b,null);
  const range=per==='week'?`${day(a)} – ${day(z)}`:`${month(a)} ${a.getFullYear()}${year?` – ${month(z)} ${z.getFullYear()}`:''}`,start=A.days.length&&A.days.at(-1)[0];
  return`<section class="gcard gmain"><div class="gtop"><div class="gsw" role="group">${Object.entries(PER).map(([k,n])=>`<button data-per="${k}" aria-pressed="${k===per}">${n}</button>`).join('')}</div><button class="ib" data-span="1" aria-label="Earlier"${start&&start<key(a)?'':' disabled'}>${ic('back')}</button><button class="ib" data-span="-1" aria-label="Later"${back?'':' disabled'}>${ic('back')}</button></div><p class="gsay"><b>${time(total)}</b><small>${range}</small></p>${bars(B,names,'Minutes listened',year?0:goal)}${facts([['Average for a day',time(total/L.length)],['Days with a book',`${with_.length} / ${L.length}`],[year?'Best month':'Best day',time(best?.[0]||0),best?.[1]],[BEFORE[per][back?1:0],time(was)],['Words heard',big(sum(L,w))],goal&&!year&&['Goal reached',`${L.filter(d=>s(d)>=goal).length} / ${L.length}`]])}</section>`}
/* ---------- the other cards ---------- */
/* N: what the program adds up by hour, book and voice. It is asked again each time the page comes up. */
let N=null,asked=-1e9,again;
async function ask(){if(performance.now()-asked<3000)return;asked=performance.now();const r=await api('stats').catch(()=>null);if(r&&JSON.stringify(r)!==JSON.stringify(N)){N=r;again()}}
const PART=['You listen most at night','You listen most in the morning','You listen most in the afternoon','You listen most in the evening'],clock=h=>`${h%24}:00`;
function hours(){
  const H=Array(24).fill(0);for(const[h,s]of N.hours)H[h]=s;const P=[0,1,2,3].map(i=>sum(H.slice(i*6,i*6+6)));
  return`<section class="gcard half">${head('Time of day',(h=>`${clock(h)} – ${clock(h+1)}`)(H.indexOf(Math.max(...H))),PART[P.indexOf(Math.max(...P))])}${bars(H.map((s,h)=>[s,`${clock(h)} – ${clock(h+1)}`]),{0:0,6:6,12:12,18:18},'Listening at each hour of the day')}</section>`}
function week(D){
  const n=Math.min(399,Math.round((ago(0)-new Date(A.days.at(-1)[0]+'T12:00'))/864e5)),S=Array(7).fill(0),C=Array(7).fill(0);if(n<7)return'';for(let i=0;i<=n;i++){const d=ago(i),w=monday(d);S[w]+=D[key(d)]?.[1]||0;C[w]++}
  const L=S.map((s,i)=>[s/C[i],weekday(at(2027,0,4+i))]),b=L.reduce((a,x)=>x[0]>a[0]?x:a);return`<section class="gcard half">${head('Days of the week',time(b[0]),`${b[1]} is your best day`)}${bars(L,L.map((_,i)=>weekday(at(2027,0,4+i),true)),'Average for each day of the week')}</section>`}
/* Words a minute on each day of the last three months. */
function speed(){
  const t=ago(90),L=A.days.filter(d=>d[1]>=60&&d[2]&&d[0]>=key(t)).map(d=>[new Date(d[0]+'T12:00'),d[2]/d[1]*60]).reverse();if(L.length<4)return'';
  const V=L.map(x=>x[1]),low=Math.floor(Math.min(...V)/50)*50,hi=Math.max(low+50,Math.ceil(Math.max(...V)/50)*50),a=L[0][0],z=L.at(-1)[0],P=L.map(([d,v])=>[(d-a)/(z-a),(v-low)/(hi-low),d,v]),now=sum(V.slice(-7))/Math.min(7,V.length),pts=P.map(p=>`${(p[0]*1000).toFixed(1)},${(1000-p[1]*1000).toFixed(1)}`).join(' ');
  return`<section class="gcard half">${head('Speed',big(now),'words a minute, on your last days')}${plot(P.map(p=>[p[0],big(p[3]),`${weekday(p[2])}, ${day(p[2])}`,p[1]]),`${lines(hi,big,low)}<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,1000 ${pts} 1000,1000"/><polyline points="${pts}"/></svg><b class="dot" style="left:${P.at(-1)[0]*100}%;bottom:${P.at(-1)[1]*100}%"></b>`,'Words a minute','gline')}<div class="gx ends"><small>${day(a)}</small><small>${day(z)}</small></div></section>`}
/* When the books end, with the time of the last two weeks. */
function ends(D,goal){
  const L=A.books.filter(b=>b.status==='reading'&&b.words).sort((a,b)=>b.opened-a.opened).slice(0,4),mine=sum([...Array(14).keys()],i=>D[key(ago(i))]?.[1]||0)/14,pace=mine>=300?mine:goal;if(!L.length||!pace)return'';
  return`<section class="gcard half"><h2>When you finish</h2><p class="gnote">${mine>=300?`With ${time(pace)} a day, like in the last two weeks`:`With your goal of ${time(pace)} a day`}</p><div class="gends">${L.map(b=>{const s=b.words*(1-b.progress)/2.5/A.S.speed,d=ago(-Math.ceil(s/pace)),far=d.getFullYear()!==new Date().getFullYear();return`<button data-open="${b.id}">${cover(b)}<span><b translate="no">${esc(b.title)}</b><i class="gmeter"><i style="width:${Math.max(2,b.progress*100)}%"></i></i><small>${mins(s)} left</small></span><em>${far?`${month(d,true)} ${d.getFullYear()}`:day(d)}</em></button>`}).join('')}</div></section>`}
function books(){
  const L=N.books.map(([id,s])=>[A.books.find(b=>b.id===id),s]).filter(x=>x[0]&&x[1]>=60).slice(0,6);if(!L.length)return'';
  return`<section class="gcard half"><h2>Your books by time</h2>${rank(L.map(([b,s])=>[cover(b),b.title,s,b.id]),L[0][1])}</section>`}
function voices(){
  const L=N.voices.map(([id,s])=>[A.voices.find(v=>v.id===id),s]).filter(x=>x[0]&&x[1]>=60).slice(0,5);if(L.length<2)return'';
  return`<section class="gcard half"><h2>Voices you hear most</h2>${rank(L.map(([v,s])=>[face(v),v.name,s]),L[0][1])}</section>`}
function library(){
  const B=A.books,S=[['Finished','done'],['Reading now','reading'],['Not started','new']].map(([n,k])=>[n,B.filter(b=>b.status===k).length]),s=sum(B.filter(b=>b.status!=='done'),b=>b.words*(1-b.progress)/2.5/A.S.speed);
  return`<section class="gcard half">${head('Your library',time(s),'of listening waits for you')}<div class="gsplit" aria-hidden="true">${S.map(([,n],i)=>n?`<i class="p${i}" style="flex:${n}"></i>`:'').join('')}</div><div class="gkeys">${S.map(([n,c],i)=>`<p><i class="p${i}"></i><span>${n}</span><b>${big(c)}</b></p>`).join('')}</div></section>`}
/* One square for each day, a column for each week. */
function calendar(D,weeks){
  const n=monday(ago(0))+7*weeks,L=Array.from({length:n+1},(_,i)=>ago(n-i)),s=d=>D[key(d)]?.[1]||0,shade=s=>!s?0:s<300?1:s<900?2:s<2400?3:4,names=[];
  for(let c=0;c<=weeks;c++){const d=L[c*7];if(d.getDate()<8&&c<weeks-1)names.push(`<small style="grid-column:${c+1}">${month(d,true)}</small>`)}
  return`<section class="gcard gyear">${head(weeks>20?'The last year':'The last four months',L.filter(s).length,'days with a book')}<div class="gx cols" style="--n:${weeks+1}">${names.join('')}</div>${plot(L.map(d=>[0,time(s(d)),`${weekday(d)}, ${day(d)}`]),L.map(d=>`<i class="s${shade(s(d))}"></i>`).join(''),'Days on which you listened','gcal')}<p class="gless"><small>Less time</small>${[0,1,2,3,4].map(i=>`<i class="s${i}"></i>`).join('')}<small>More time</small></p></section>`}
/* Everything, as a list of cards. draw: shows them again when more is known. */
export function cards(draw,{streak,best,weeks,more=[]}){
  again=draw;ask();const D=days(),goal=(A.S.goal||0)*60,all=N?N.all[0]:sum(A.days,d=>d[1]),words=N?N.all[1]:sum(A.days,d=>d[2]),n=N?N.all[2]:A.days.length,saved=N?N.saved:0;
  return[period(D,goal),
    `<section class="gcard gsums"><h2>In numbers</h2>${facts([...more,['In total',time(all)],['Words heard',big(words)],['Book pages, about',big(words/275)],['Books finished',big(A.books.filter(b=>b.status==='done').length)],['Days with a book',big(n)],['Longest row of days',big(best)],['Average day with a book',time(n?all/n:0)],saved>=60&&['Saved by a faster voice',time(saved)]])}</section>`,
    ends(D,goal),N?.books.length?books():'',N?.hours.length?hours():'',n?week(D):'',n?speed():'',N?.voices.length?voices():'',library(),calendar(D,weeks),
    !N||N.hours.length?'':'<p class="gnote">Listen a little, and graphs of the time of day, your books and your voices come here too.</p>']}
/* ---------- touch ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-per],[data-span]');if(!b)return;A.phone?.touch();if(b.dataset.per){per=b.dataset.per;back=0}else back=Math.max(0,back+ +b.dataset.span);again()});
/* What a graph says stands in the place of its large number for as long as it is touched. */
let on=null;
const quiet=()=>{if(!on)return;on.say.innerHTML=on.was;on.p.classList.remove('on');for(const e of on.p.querySelectorAll('.at'))e.classList.remove('at');on=null};
function say(p,i){
  const S=JSON.parse(p.dataset.says);i=Math.min(S.length-1,Math.max(0,i));if(on?.p!==p){quiet();const s=$('.gsay',p.closest('.gcard'));on={p,say:s,was:s.innerHTML};p.classList.add('on')}if(on.i===i)return;on.i=i;
  on.say.innerHTML=`<b>${S[i][1]}</b><small>${S[i][2]}</small>`;const M=$$(':scope>i',p);for(const e of M)e.classList.toggle('at',e===M[i]);const d=$('.dot',p);if(d){on.dot??=d.style.cssText;d.style.cssText=`left:${S[i][0]*100}%;bottom:${S[i][3]*100}%`}}
const find=(p,e)=>{const q=p.getBoundingClientRect(),x=(e.clientX-q.left)/q.width,S=JSON.parse(p.dataset.says);if(p.matches('.gcal'))return Math.floor(x*Math.ceil(S.length/7))*7+Math.min(6,Math.max(0,Math.floor((e.clientY-q.top)/q.height*7)));return S.reduce((b,s,i)=>Math.abs(s[0]-x)<Math.abs(S[b][0]-x)?i:b,0)};
document.addEventListener('pointerdown',e=>{const p=e.target.closest?.('.gplot');if(p){if(on?.p!==p)A.phone?.touch();say(p,find(p,e))}else quiet()});
document.addEventListener('pointermove',e=>{const p=e.target.closest?.('.gplot');if(p)say(p,find(p,e));else if(on&&e.pointerType==='mouse')quiet()},{passive:true});
document.addEventListener('pointercancel',quiet);
document.addEventListener('keydown',e=>{const p=e.target.closest?.('.gplot'),d={ArrowLeft:-1,ArrowRight:1}[e.key];if(p&&d){e.preventDefault();say(p,on?.p===p?on.i+d:d<0?1e6:0)}});
