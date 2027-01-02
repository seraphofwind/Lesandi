// Covers for the books in the bookstore. A book that has a painting gets a title beside it. Every other book gets a drawing that fits what it is about. Nothing is downloaded for them.
import {esc} from '/core.js';
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0};
const rnd=seed=>()=>{seed=Math.imul(seed^seed>>>15,2246822507)+0x9e3779b9|0;return((seed^seed>>>13)>>>0)/4294967296};
/* Ground, first color, second color, words. */
const PAL=['1e2547ffc12e5b6bd6fdf5dc','c2452dffd9b87d1f18fff7f0','0d5c46a9ecc8f2c14ef4fbf5','4547d6ffc9dc1b1c6bffffff','f2b6322a2250e2622c1e1a33','0b5a86ffd2577cc7e8f3f9fe','7b2d52ffb3a0f6d365fff5f8','e7dfd0c2452d2f4a3c2b2018','25352ce8b15f7fa88bf2ecdc','ff8f6b3a1530ffe0b534122b','cfe3dc1f4e5fe5734a12303b','f4d9d07a2048408ec64a1230','101820f2aa4ce1584bf8f1e4','b8d8ee20457cf6c445122b52'].map(p=>p.match(/.{6}/g).map(c=>'#'+c));
const c=(x,y,r,f,o='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`,p=(d,f,o='')=>`<path d="${d}" fill="${f}" ${o}/>`,l=(d,s,w=3,o='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`,b=(x,y,w,h,f,r=0,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`,many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),turn=(a,x,y)=>`transform="rotate(${a} ${x} ${y})"`;
const wave=(y,f,x=0,h=12)=>p(`M${-60+x} ${y}q16 -${h} 32 0${'t32 0'.repeat(9)}V300H-60z`,f);
/* One drawing for each kind of book. r: chance, f and g: the two colors, t: the color of the words, k: the ground. */
const D={
  a:(r,f,g)=>c(146-r()*90,176,26,f)+wave(222,g,r()*30)+p('M70 226h62l-10 18H82z',f)+p('M100 222V160l34 56z',f)+p('M95 222v-48l-24 42z',f,'opacity=".7"')+wave(246,f,-r()*30,10)+wave(268,g,r()*30),
  b:(r,f,g)=>c(60+r()*90,178,24,g)+p('M-10 300L62 176l52 84 30-42 76 82z',f,'opacity=".55"')+p('M-10 300l70-70 36 34 48-60 66 96z',f)+p('M144 204l-15 19 12-3 8 9 7-10 8 4z',g),
  c:(r,f,g,t,k)=>c(138,182,46,f)+p('M0 300v-26q50-22 100-14t100-6v46z',g)+p('M48 264v-66l22-28 22 28v22h14v-34l13-18 13 18v78z',k)+b(64,206,11,15,f,5)+b(114,204,9,13,f,4)+b(66,238,13,26,f,6)+many(3,i=>l(`M${22+i*24+r()*20} ${150+i*13}q6 -8 11 0q5 -8 11 0`,t,2.5)),
  d:(r,f,g)=>c(150,176,18,g)+p('M26 300V204h10v9h10v-9h10v9h10v-9h10v32h20v-52h9v9h11v-9h11v9h11v-9h9v52h16v-24h9v8h9v-8h9v88z',f)+p('M86 300v-32a16 16 0 0132 0v32z',g)+b(46,232,8,16,g,4)+b(100,202,9,18,g,4)+b(162,240,8,16,g,4)+l('M102 184v-26',f,3)+p('M102 156l24 8-24 8z',g),
  e:(r,f,g)=>many(3,i=>{const x=[52,102,150][i],y=[214,180,222][i];return l(`M${x} ${y+20}Q${x+(i-1)*8} 262 ${100+(i-1)*18} 306`,g,4)+p(`M${x-22} ${y-20}q11 6 11 14 3-16 11-22 8 6 11 22 0-8 11-14 6 42-22 44-28-2-22-44z`,f)})+p('M78 262q-34-8-42-34 34 2 42 34zM122 266q34-10 40-36-32 4-40 36z',g),
  f:(r,f,g)=>l('M100 306V160',g,4)+many(5,i=>{const y=180+i*26,w=62-Math.abs(i-2.5)*7,q=i%2?f:g;return p(`M100 ${y}q-14 -28 -${w} -20q10 30 ${w} 20zM100 ${y}q14 -28 ${w} -20q-10 30 -${w} 20z`,i%2?f:f,i%2?'opacity=".75"':'')})+p('M100 166q-14-14 0-34 14 20 0 34z',f),
  g:(r,f,g,t)=>p('M36 226a62 62 0 01124 0H98a31 31 0 01-62 0z',f)+p('M160 226l26 10-26 10z',g)+p('M36 226a31 31 0 0062 0a31 31 0 01-31-31z',g,'opacity=".8"')+c(142,206,5,t)+p('M36 226L4 206l6 34z',f)+l('M-10 282H210M84 252v30M104 246v36',t,3,'opacity=".7"'),
  h:(r,f,g,t)=>many(26,()=>c(r()*200,136+r()*164,.8+r()*1.600,t,'opacity=".8"'))+`<g ${turn(-18+r()*10,100,222)}>`+c(100,222,44,f)+p('M57 212q43 18 86 0v10q-43 18-86 0zM62 238q38 15 76 0l-5 9q-33 11-66 0z',g,'opacity=".85"')+l('M57 226C10 240 8 262 60 250M143 218c46-14 48-36-6-26',t,4)+'</g>'+c(30+r()*20,166,8,g),
  i:(r,f,g,t,k)=>{const G=(x,y,R,q,n)=>c(x,y,R,q)+c(x,y,R+5,'none',`stroke="${q}" stroke-width="12" stroke-dasharray="${Math.PI*(R+5)/n} ${Math.PI*(R+5)/n}"`)+c(x,y,R*.42,k);return G(76,214,40,f,10)+G(150,262,26,g,8)+G(152,172,14,t,6)},
  j:(r,f,g)=>p('M24 190l76-38 76 38z',f)+b(28,194,144,10,g)+many(5,i=>b(36+i*28,208,16,62,f,2)+b(33+i*28,206,22,5,f))+b(26,272,148,10,g)+b(16,284,168,16,f),
  k:(r,f,g)=>c(100,236,48,g,'opacity=".9"')+many(4,i=>p(`M${i*15} 140q4 90 ${-10-i*3} 160h16q14-80 10-160z`,f,`opacity="${1-i*.17}"`)+p(`M${200-i*15} 140q-4 90 ${10+i*3} 160h-16q-14-80-10-160z`,f,`opacity="${1-i*.17}"`))+p('M0 140h200v12q-17 16-33 0-17 16-34 0-16 16-33 0-17 16-33 0-17 16-34 0-16 16-33 0z',f)+p('M76 222q24 12 48 0 2 46-24 46t-24-46z',f)+l('M85 234q5-4 9 0M106 234q5-4 9 0M88 250q12 10 24 0',g,3),
  l:(r,f,g)=>p('M100 148l56 16v56q0 48-56 72-56-24-56-72v-56z',f)+p('M100 162l43 12v46q0 38-43 58z',g)+l('M62 196l38 20 38-20M62 222l38 20 38-20',f===g?'#fff':'#0003',8),
  m:(r,f,g,t)=>many(5,i=>l(`M-10 ${196+i*15}C50 ${170+i*15} 110 ${232+i*15} 210 ${190+i*15}`,g,2))+[[44,236,1],[98,222,0],[150,236,1]].map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="13" ry="9.500" fill="${f}" ${turn(-20,x,y)}/>`+l(`M${x+12} ${y-3}V${y-58}`,f,4)).join('')+p('M108 161l54 14v13l-54-14z',f)+l('M56 176q20 8 14 28',f,4),
  n:(r,f,g,t)=>p('M40 214h112q0 62-56 62t-56-62z',f)+l('M150 224q26-4 24 16t-32 18',f,8)+b(28,280,136,8,g,4)+many(3,i=>l(`M${70+i*26} 202q-10-12 0-24t0-24`,g,4)),
  o:(r,f,g)=>many(13,i=>p('M96 300L88 120h24l-8 180z',i%2?f:g,`opacity="${i%2?.95:.6}" ${turn(-90+i*15,100,290)}`))+c(100,290,46,f)+c(100,290,32,g),
  p:(r,f,g)=>many(6,i=>l(`M${100-(12+i*13)} 226a${12+i*13} ${12+i*13} 0 11${(12+i*13)*(i%2?1.700:1.300)} ${(12+i*13)*(i%2?.72:.95)}`,i%2?g:f,6,turn(i*58+r()*30,100,226)))+c(100,226,5,f),
  q:(r,f,g,t)=>many(7,i=>l(`M${i*33.300} 140V300M0 ${146+i*26}H200`,t,.7,'opacity=".35"'))+c(76,210,42,f,'opacity=".92"')+p('M84 270L134 168l50 102z',g,'opacity=".85"')+l('M30 286h140M30 286V160',t,3),
  r:(r,f,g)=>c(104,196,30,f)+p('M0 214q60-22 104-8t96-10v104H0z',g)+p('M96 208c26 12-44 24-26 42s54 16 30 50h62c12-44-56-44-58-62s22-20 2-30z',f)+p('M164 262v-44q0-7 6-7t6 7v14h6v-8q0-4 4-4t4 4v12q0 6-6 6h-8v20z',f),
  s:(r,f,g,t)=>c(154,166,16,t,'opacity=".9"')+p('M-10 300v-52q60-34 116-6t104-8v66z',g)+b(58,214,6,30,f)+c(61,198,24,f)+c(44,210,14,f)+c(78,210,14,f)+p('M118 256v-26l18-16 18 16v26z',f)+b(131,238,10,18,g)+p('M-10 300v-22q70-22 220 0v22z',f)+many(5,i=>c(20+i*18+r()*8,150+r()*26,1.800,t)),
  t:(r,f,g,t,k)=>l('M128 250l40 42',g,16)+c(92,212,54,f)+c(92,212,42,k)+c(92,202,13,f)+p('M86 208h12l7 30H79z',f),
  u:(r,f,g)=>p('M52 282C40 196 92 148 166 140 160 214 120 262 66 268z',f)+l('M34 300C60 238 100 190 150 154',g,4)+l('M84 222l-22-6M100 204l-26-10M118 186l-24-12M88 232l32 6M106 212l34 4M124 194l30-2',g,2.5),
  v:(r,f,g,t)=>{let s='',x=-6;while(x<200){const w=22+r()*18|0,h=54+r()*92|0,q=r()<.5?f:g;s+=b(x,300-h,w,h,q);for(let y=306-h+6;y<292;y+=14)for(let i=5;i<w-7;i+=9)if(r()<.62)s+=b(x+i,y,4.500,7,q===f?g:f,0,'opacity=".8"');x+=w+2}return c(158-r()*100,160,14,t)+s},
  w:(r,f,g,t,k)=>b(44,150,112,126,g,4)+b(52,158,46,52,k)+b(102,158,46,52,k)+b(52,214,46,54,k)+b(102,214,46,54,k)+c(128,180,11,f)+p('M34 276h132v10H34z',f)+p('M66 276l-4-22h26l-4 22z',f)+l('M75 254q-4-22-16-30M75 254q0-24 4-36M75 254q4-18 18-24',f,4)+p('M44 150q34 30 0 88zM156 150q-34 30 0 88z',f),
  x:(r,f,g)=>`<ellipse cx="100" cy="220" rx="62" ry="76" fill="${g}"/><ellipse cx="100" cy="220" rx="52" ry="66" fill="${f}"/>`+p('M56 262q6-22 32-26v-12q-16-10-14-32 2-22 26-24 26 0 27 26 6 10 5 14l-5 2q0 18-14 18v8q26 6 31 26-20 24-44 24t-44-24z',g),
  y:(r,f,g)=>c(128,196,40,f)+p('M-10 300l66-74q14-10 26 0l66 74z',g)+p('M42 242l14-16q14-10 26 0l14 16-12-4-12 8-10-9-10 8z',f)+[24,170,186].map((x,i)=>l(`M${x} 306V${144+i*12}`,f,5)+many(4,j=>l(`M${x-4} ${176+j*34}h8`,g,2))+p(`M${x} ${166+i*14}q22-14 30 4-18 4-30-4z`,f)).join(''),
  z:(r,f,g,t)=>many(4,i=>p(`M${-10} ${150+i*16}C50 ${120+i*20} 90 ${190+i*10} 210 ${140+i*18}v12C90 ${206+i*10} 50 ${140+i*20} -10 ${168+i*16}z`,i%2?f:g,`opacity="${.9-i*.15}"`))+p('M0 300v-34q80-22 200-4v38z',t)+[[30,284,1],[58,290,.8],[150,286,1.100],[178,292,.8]].map(([x,y,s])=>p(`M${x} ${y-62*s}l${13*s} ${24*s}h${-6*s}l${10*s} ${20*s}h${-7*s}l${8*s} ${18*s}h${-36*s}l${8*s} ${-18*s}h${-7*s}l${10*s} ${-20*s}h${-6*s}z`,g)).join(''),
  A:(r,f,g,t,k)=>p('M46 160l36 26h36l36-26 4 62-58 64-58-64z',f)+p('M100 286l-58-64 40 6 18 30 18-30 40-6z',t)+p('M54 176l18 14-16 12zM146 176l-18 14 16 12z',g)+c(78,216,5,k)+c(122,216,5,k)+p('M91 262h18l-9 12z',k),
  B:(r,f,g)=>p('M42 256l-12-76 38 32 32-54 32 54 38-32-12 76z',f)+b(42,262,116,16,g,3)+[[30,176],[100,152],[170,176]].map(([x,y])=>c(x,y,8,g)).join('')+c(100,238,8,g)+c(70,242,5,g)+c(130,242,5,g),
  C:(r,f,g)=>c(100,216,62,f)+`<g fill="none" stroke="${g}" stroke-width="4">`+c(100,216,62,'none')+'<ellipse cx="100" cy="216" rx="28" ry="62"/><path d="M100 154v124M38 216h124M47 186q53 18 106 0M47 246q53-18 106 0"/></g>'+l('M150 158a78 78 0 01-46 138',g,5)+b(76,290,52,8,g,4),
  D:(r,f,g)=>l('M100 156v124M48 184l104-12',f,6)+c(100,156,8,g)+b(66,280,68,10,f,5)+l('M48 184l-20 48M48 184l20 48M152 172l-20 48M152 172l20 48',g,3)+p('M24 232h48q-4 22-24 22t-24-22zM128 220h48q-4 22-24 22t-24-22z',f),
  E:(r,f,g)=>[0,60,120].map(a=>`<ellipse cx="100" cy="220" rx="76" ry="28" fill="none" stroke="${a===60?g:f}" stroke-width="5" ${turn(a+r()*6,100,220)}/>`).join('')+c(100,220,13,f)+c(172,212,7,g)+c(66,156,7,f)+c(62,282,7,g),
  F:(r,f,g,t)=>many(5,i=>l(`M${26+i*15} 306A${84-i*15} ${84-i*15} 0 01${194-i*15} 306`,[f,g,t][i%3],12,'stroke-linecap="butt"'))+c(44,176,20,g)+p('M146 156l26 42h-52z',f),
  G:(r,f,g,t)=>p('M100 166l30 42h-14l26 36h-18l28 40H48l28-40H58l26-36H70z',f)+b(92,284,16,18,g)+p('M100 146l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z',g)+c(88,214,5,g)+c(112,232,5,g)+c(84,258,5,g)+c(116,266,5,g)+many(14,()=>c(r()*200,140+r()*150,1.800,t,'opacity=".8"')),
  H:(r,f,g,t)=>{let s='',x=18;const q=[f,g,t];for(let i=0;x<176&&i<9;i++){const w=14+r()*12|0,h=74+r()*56|0;s+=b(x,284-h,w,h,q[i%3],2)+b(x+3,284-h+10,w-6,4,q[(i+1)%3])+b(x+3,266,w-6,4,q[(i+1)%3]);x+=w+2}return s+b(8,286,184,6,f,3)}};
/* A title in lines that fit, and as large as they allow. */
const wide=/[\u2e80-\ud7ff\uf900-\ufaff]/,size=(s,f)=>{let n=0;for(const ch of s)n+=wide.test(ch)?1:/[iIl.,'’!|:;j]/.test(ch)?.3:/[mwMW]/.test(ch)?.88:/[A-ZÀ-Ý]/.test(ch)?.68:.55;return n*f};
function lines(t,w,sizes,max){
  const W=wide.test(t)?[...t]:t.split(/\s+/),j=wide.test(t)?'':' ';
  for(const f of sizes){const L=[''];for(const x of W){const y=(L.at(-1)+j+x).trim();if(L.at(-1)&&size(y,f)>w)L.push(x);else L[L.length-1]=y}if(L.length<=max(f)&&L.every(x=>size(x,f)<=w))return[L,f]}
  const f=sizes.at(-1),L=[''];for(const x of W){const y=(L.at(-1)+j+x).trim();if(L.at(-1)&&size(y,f)>w)L.push(x);else L[L.length-1]=y}const m=max(f);return[L.length>m?[...L.slice(0,m-1),L[m-1]+'…']:L,f]}
const words=(L,f,x,y,c,a='start')=>L.map((s,i)=>`<text x="${x}" y="${(y+i*f*1.080).toFixed(1)}" font-size="${f}" fill="${c}" text-anchor="${a}">${esc(s)}</text>`).join('');
const by=(s,x,y,c,a='start',w=168)=>{if(!s)return'';let f=11.500,t=s;while(size(t,f)>w&&f>8.500)f-=.5;while(size(t,f)>w)t=t.slice(0,-2);return`<text class="by" x="${x}" y="${y}" font-size="${f}" fill="${c}" text-anchor="${a}">${esc(t===s?s:t+'…')}</text>`};
const svg=s=>`<svg viewBox="0 0 200 300" aria-hidden="true">${s}</svg>`,BIG=[34,30,27,24,21,18.500,16.500,14.500];
/* b: id, t title, a author, m kind of drawing, c colors of its painting (ground, words, second color), if there is one. */
export function art(b,lazy=true){
  const h=hash(b.id+b.t);
  if(b.c){
    const[k,t,g]=b.c,y=h%5,img=`<img ${lazy?'loading="lazy" ':''}decoding="async" alt="" src="/art/${b.id}">`;
    if(y===0){const[L,f]=lines(b.t,170,BIG,f=>Math.floor(74/f/1.080)),H=L.length*f*1.080+44;return`<span class="cover sc p0" translate="no" style="--h:${(100-H/3).toFixed(1)}%">${img}${svg(b_(0,300-H,200,H,k)+words(L,f,15,300-H+f*1.020+7,t)+by(b.a,15,288,g))}</span>`}
    if(y===1){const[L,f]=lines(b.t,170,BIG,f=>Math.floor(84/f/1.080)),H=L.length*f*1.080+40;return`<span class="cover sc p1" translate="no" style="--h:${(100-H/3).toFixed(1)}%">${img}${svg(b_(0,0,200,H,k)+words(L,f,15,f*1.020+10,t)+by(b.a,15,H-11,g))}</span>`}
    if(y===2){const[L,f]=lines(b.t,172,BIG,f=>Math.floor(112/f/1.080)),n=L.length*f*1.080;return`<span class="cover sc p2" translate="no">${img}<i></i>${svg(words(L,f,14,274-n+f*.9,'#fffaf0')+by(b.a,14,287,'#ffe9b8'))}</span>`}
    if(y===3){const[L,f]=lines(b.t,172,BIG,f=>Math.floor(70/f/1.080)),n=L.length*f*1.080;return`<span class="cover sc p3" translate="no" style="background:${k};--h:${((n+26)/3).toFixed(1)}%">${img}${svg(words(L,f,100,f+12,t,'middle')+by(b.a,100,289,g,'middle'))}</span>`}
    const[L,f]=lines(b.t,136,[26,23,20,18,16,14],f=>Math.floor(86/f/1.080)),n=L.length*f*1.080+36,Y=h>>4&1?24:276-n;return`<span class="cover sc p4" translate="no">${img}${svg(b_(20,Y,160,n,k,5)+words(L,f,100,Y+f+8,t,'middle')+by(b.a,100,Y+n-11,g,'middle',140))}</span>`}
  const[k,f0,g,t]=PAL[h%PAL.length],[L,f]=lines(b.t,172,BIG,f=>Math.floor(96/f/1.080));
  return`<span class="cover sc" translate="no">${svg(b_(0,0,200,300,k)+(D[b.m]||D.H)(rnd(h),f0,g,t,k)+(L.length*f>84?b_(0,0,200,130,k):'')+words(L,f,14,f+12,t)+by(b.a,14,f+12+L.length*f*1.080-f*.35+6,f0))}</span>`}
const b_=(x,y,w,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
