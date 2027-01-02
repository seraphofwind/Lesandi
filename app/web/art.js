// The picture behind the library: a Renaissance painting for each theme. Drawn once, then it is a still image.
import {A,$} from '/core.js';
/* All in the public domain. x and y say which part stays in view when the window has another shape. */
const PAINTINGS={
  annunciation:[.3,.5],   // Annunciation, Leonardo da Vinci
  jerome:[.6,.5],         // Saint Jerome in His Study, Antonello da Messina
  athens:[.5,.6],         // The School of Athens, Raphael
  babel:[.5,.2],          // The Tower of Babel, Pieter Bruegel
  hunters:[.5,.4],        // Hunters in the Snow, Pieter Bruegel
  harvest:[.5,.5],        // The Harvesters, Pieter Bruegel
  baptist:[.6,.3],        // Landscape with Saint John the Baptist, Herri met de Bles
  matthew:[.4,.5],        // The Calling of Saint Matthew, Caravaggio
  issus:[.5,.2]};         // The Battle of Alexander, Albrecht Altdorfer
export const FIT={Butter:'harvest',Paper:'athens',Peach:'athens',Mint:'baptist',Sky:'baptist',Lilac:'hunters',Rose:'athens',Sepia:'harvest',Stone:'babel',Dusk:'hunters',Midnight:'issus',Forest:'baptist',Ember:'jerome',Black:'annunciation',Contrast:'matthew'};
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
  if(A.phone)return A.phone.art(FIT[name]||'annunciation',t,dark);
  now=[t,dark,name];const c=$('#art'),w=Math.min(2560,Math.round(innerWidth*devicePixelRatio)),h=Math.round(w*innerHeight*(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--art'))||1)/innerWidth),which=FIT[name]||'annunciation',look=which+t.bg,key=look+'|'+w+'|'+h;if(key===last)return;
  const fresh=last.split('|')[0]!==look,im=new Image;last=key;im.src=`/paintings/${which}.webp`;
  im.decode().then(()=>{if(last!==key)return;c.width=w;c.height=h;paint(c,im,PAINTINGS[which],t,dark);document.documentElement.dataset.art='painting';if(fresh&&A.S.motion)c.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'})}).catch(()=>{})}
addEventListener('resize',()=>{clearTimeout(wait);wait=setTimeout(()=>now&&art(...now),250)});
