// Shows the app in another language. Text on the screen is swapped phrase by phrase, using words.js. Books are never touched.
import WORDS from '/words.js';import MORE from '/voicewords.js';
export const LANGS={is:'Íslenska',nb:'Norsk',fi:'Suomi',zh:'中文',en:'English'};
const RAW='[translate=no],.scroll,.big,#sect,.rtop .t b,.cover,.card h3,.card p,.rowb span,.hero h1,.hero h1 + p,.item,.brand,textarea,.prepbox span,.voice b,.fontp button,[data-fontall],[data-preset],[data-k=tag],[data-k=series],dialog p:not(#pe) b,.toasts b',OWN='.toc [data-sec]',ATTR=['title','aria-label','placeholder','alt'];
let words=null,forms=[],colon=': ';const made=new WeakMap(),known=new Map();      // known: what was looked up before
const clean=s=>s.replace(/\s+/g,' ').trim();
/* "Name: description" comes first when the description is in the list. "{}: {}" fits almost anything, so it counts only when it changes a part. */
/* One phrase in the chosen language, or the same text when it is not in the list. */
export function T(s){
  if(!words||!s)return s;if(known.has(s))return known.get(s);if(known.size>3000)known.clear();const t=find(s);known.set(s,t);return t}
function find(s){
  const k=clean(s);if(!k)return s;let t=words.get(k);const c=k.indexOf(': ');
  if(t===undefined&&c>0&&words.has(k.slice(c+2)))t=T(k.slice(0,c))+colon+words.get(k.slice(c+2));
  if(t===undefined)for(const[re,to,,any]of forms){const m=k.match(re);if(!m)continue;const got=m.slice(1).map(T);if(any&&got.every((x,i)=>x===m[i+1]))break;t=to.reduce((a,b,i)=>a+got[i-1]+b);break}
  return t===undefined?s:s.match(/^\s*/)[0]+t+s.match(/\s*$/)[0]}
function visit(n){
  if(n.nodeType===3){const p=n.parentElement;if(!p||p.matches(OWN)||made.get(n)===n.data)return;const t=T(n.data);if(t!==n.data){n.data=t;made.set(n,t)}return}
  for(const a of ATTR){const v=n.getAttribute?.(a);if(v){const t=T(v);if(t!==v)n.setAttribute(a,t)}}}
function walk(root){
  if((root.nodeType===1?root:root.parentElement)?.closest(RAW))return;visit(root);if(root.nodeType!==1)return;
  const w=document.createTreeWalker(root,5,n=>n.nodeType===1&&n.matches(RAW)?2:1);for(let n=w.nextNode();n;n=w.nextNode())visit(n)}
export function speak(code){
  document.documentElement.lang=code;const at=['en','is','nb','fi','zh'].indexOf(code);if(at<1)return;words=new Map();colon=code==='zh'?'：':': ';
  for(const l of (WORDS.trim()+'\n'+MORE.trim()).split('\n')){const c=l.split('|');if(c[0].includes('{}'))forms.push([new RegExp('^'+c[0].split('{}').map(x=>x.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('(.+?)')+'$'),c[at].split('{}'),c[0].length,c[0]==='{}: {}']);else words.set(c[0],c[at])}
  forms.sort((a,b)=>b[2]-a[2]);walk(document.body);
  new MutationObserver(L=>{for(const m of L)if(m.type==='childList')m.addedNodes.forEach(n=>n.isConnected&&walk(n));else if(!m.target.parentElement?.closest(RAW))visit(m.target)}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR})}
