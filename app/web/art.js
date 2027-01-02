// The picture behind the library: a Renaissance painting for each theme. Drawn once, then it is a still image.
import {A,$,save} from '/core.js';
/* All in the public domain: title, painter, year, then which part stays in view: x and y when the window has another shape, and how far down we look on a phone that lies on its side, in percent. */
export const ART={
  harvest:['The Harvesters','Pieter Bruegel',1565,.5,.5,70],
  hunters:['Hunters in the Snow','Pieter Bruegel',1565,.5,.4,50],
  babel:['The Tower of Babel','Pieter Bruegel',1563,.5,.2,10],
  athens:['The School of Athens','Raphael',1511,.5,.6,20],
  annunciation:['Annunciation','Leonardo da Vinci',1472,.3,.5,12],
  jerome:['Saint Jerome in His Study','Antonello da Messina',1475,.6,.5,8],
  issus:['The Battle of Alexander','Albrecht Altdorfer',1529,.5,.2,12],
  matthew:['The Calling of Saint Matthew','Caravaggio',1600,.4,.5,78],
  baptist:['Landscape with Saint John the Baptist','Herri met de Bles',1540,.6,.3,42],
  supper:['The Last Supper','Leonardo da Vinci',1498,.5,.6,72],
  keys:['The Delivery of the Keys','Pietro Perugino',1482,.5,.3,60],
  levi:['The Feast in the House of Levi','Paolo Veronese',1573,.5,.6,70],
  sanmarco:['Procession in Saint Mark’s Square','Gentile Bellini',1496,.5,.3,30],
  alexandria:['Saint Mark Preaching in Alexandria','Gentile and Giovanni Bellini',1507,.5,.5,55],
  rialto:['Miracle at the Rialto Bridge','Vittore Carpaccio',1496,.3,.5,40],
  augustine:['Saint Augustine in His Study','Vittore Carpaccio',1502,.7,.4,50],
  lion:['The Lion of Saint Mark','Vittore Carpaccio',1516,.5,.4,30],
  magi:['Journey of the Magi','Benozzo Gozzoli',1459,.5,.6,60],
  angelico:['Annunciation in San Marco','Fra Angelico',1443,.5,.4,40],
  lamb:['The Adoration of the Lamb','Jan van Eyck',1432,.5,.4,30],
  george:['Saint George and the Dragon','Paolo Uccello',1470,.5,.4,50],
  forest:['The Hunt in the Forest','Paolo Uccello',1470,.5,.8,88],
  garden:['The Agony in the Garden','Giovanni Bellini',1465,.6,.3,25],
  francis:['Saint Francis in the Desert','Giovanni Bellini',1480,.5,.4,20],
  philosophers:['The Three Philosophers','Giorgione',1508,.8,.4,40],
  darius:['The Family of Darius before Alexander','Paolo Veronese',1567,.5,.5,60],
  fire:['The Forest Fire','Piero di Cosimo',1505,.7,.5,70],
  banker:['The Moneylender and His Wife','Quentin Massys',1514,.5,.4,30],
  birdtrap:['Winter Landscape with a Bird Trap','Pieter Bruegel',1565,.5,.5,45],
  census:['The Census at Bethlehem','Pieter Bruegel',1566,.4,.3,35],
  herd:['The Return of the Herd','Pieter Bruegel',1565,.3,.5,50],
  gloomy:['The Gloomy Day','Pieter Bruegel',1565,.4,.3,20],
  hay:['Haymaking','Pieter Bruegel',1565,.5,.3,25],
  icarus:['Landscape with the Fall of Icarus','Pieter Bruegel',1560,.6,.4,45],
  wedding:['The Peasant Wedding','Pieter Bruegel',1567,.6,.5,50],
  cards:['The Cardsharps','Caravaggio',1594,.4,.2,18],
  emmaus:['The Supper at Emmaus','Caravaggio',1601,.5,.3,35],
  toledo:['View of Toledo','El Greco',1599,.6,.3,30],
  stars:['The Flight into Egypt','Adam Elsheimer',1609,.7,.7,80]};
/* The painting that comes with each theme. Another one can be chosen, and the theme remembers it. */
export const FIT={Butter:'harvest',Paper:'athens',Peach:'athens',Mint:'baptist',Sky:'baptist',Lilac:'hunters',Rose:'athens',Sepia:'harvest',Stone:'babel',Dusk:'hunters',Midnight:'issus',Forest:'baptist',Ember:'jerome',Black:'annunciation',Contrast:'matthew'};
export const hung=name=>{const k=A.S.paintings?.[name];return ART[k]?k:FIT[name]||'annunciation'},theme=()=>document.documentElement.dataset.theme;
export function hang(k){const n=theme(),P={...A.S.paintings};if(k===FIT[n])delete P[n];else P[n]=k;save('paintings',P)}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function paint(c,im,[px,py],t,dark){
  const g=c.getContext('2d'),w=c.width,h=c.height,k=Math.max(w/im.width,h/im.height),[r,G,b]=rgb(t.bg).map(x=>Math.round(x*255)),veil=a=>`rgba(${r},${G},${b},${a})`;
  g.imageSmoothingQuality='high';g.drawImage(im,(w-im.width*k)*px,(h-im.height*k)*py,im.width*k,im.height*k);
  g.fillStyle=veil(dark?.2:.16);g.fillRect(0,0,w,h);                                     // a thin veil of the page color ties the painting to the theme
  const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,veil(dark?.5:.4));v.addColorStop(.2,veil(0));v.addColorStop(.6,veil(0));v.addColorStop(1,veil(dark?.45:.3));g.fillStyle=v;g.fillRect(0,0,w,h);
  /* the thin construction lines of an old master's drawing: golden sections, diagonals and circles */
  const p=.618,X=w*p,Y=h*(1-p),L=(...a)=>{g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.stroke()},O=R=>{g.beginPath();g.arc(X,Y,R,0,7);g.stroke()};
  g.strokeStyle=dark?'rgba(255,244,214,.17)':'rgba(255,252,240,.42)';g.lineWidth=Math.max(1,w/2200);
  L(X,0,X,h);L(0,Y,w,Y);L(0,h,X,Y);L(w,h,X,Y);L(0,0,X,Y);L(w,0,X,Y);for(const R of[h*.146,h*.236,h*.382,h*.618])O(R)}
let last='',now,wait;
export function art(t,dark,name){
  if(A.phone)return A.phone.art(hung(name),t,dark);
  now=[t,dark,name];const c=$('#art'),w=Math.min(2560,Math.round(innerWidth*devicePixelRatio)),h=Math.round(w*innerHeight*(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--art'))||1)/innerWidth),which=hung(name),look=which+t.bg,key=look+'|'+w+'|'+h;if(key===last)return;
  const fresh=last.split('|')[0]!==look,im=new Image;last=key;im.src=`/paintings/${which}.webp`;
  im.decode().then(()=>{if(last!==key)return;c.width=w;c.height=h;paint(c,im,ART[which].slice(3),t,dark);document.documentElement.dataset.art='painting';if(fresh&&A.S.motion)c.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'})}).catch(()=>{})}
addEventListener('resize',()=>{clearTimeout(wait);wait=setTimeout(()=>now&&art(...now),250)});
