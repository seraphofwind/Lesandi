// Options, Voice, Your phone: the computer makes the speech for the phone. The phone has its own file with this name.
import {$,api,esc,ic,toast} from '/core.js';
let last=null;const clock=t=>new Date(t*1000).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
class Link extends HTMLElement{
  connectedCallback(){this.onchange=e=>{e.stopPropagation();this.ask({on:e.target.checked})};
    this.onclick=e=>{const d=e.target.closest('button')?.dataset;if(d?.forget)this.ask({forget:d.forget});else if(d&&'more'in d){this.more=true;this.draw()}};this.draw();this.ask();this.timer=setInterval(()=>this.ask(),2000)}
  disconnectedCallback(){clearInterval(this.timer)}
  async ask(body){try{const r=await api('link',body);if(last&&r.phones.length>last.phones.length){this.more=false;toast('Your phone is connected')}last=r}catch{return}if(this.isConnected)this.draw()}
  draw(){const s=last||{phones:[],at:[]},news=!s.phones.length||this.more,
    h=`<div class="opt"><label><span>Make speech for my phone</span><input type="checkbox" class="tg" ${s.on?'checked':''}></label><small>This computer makes the speech and your phone plays it. That saves the phone’s battery. It works for Sebastian and the Quick voices.</small>${s.on||s.here!==false?'':'<small>The first time, 92 MB is downloaded.</small>'}${s.on&&s.error?`<small class="bad">${esc(s.error)}</small>`:''}${s.part!=null?`<div class="bar"><i style="width:${Math.max(2,s.part*100)}%"></i></div>`:''}</div>`
    +(s.open?s.phones.map(p=>`<div class="opt"><div class="lab"><span translate="no">${esc(p.name)}</span><button class="btn" data-forget="${p.id}">Disconnect</button></div><small>${p.seen?`Last seen at ${clock(p.seen)}`:'Connected'}</small></div>`).join('')
      +(news?`<div class="opt"><div class="lab"><span>Code for your phone</span><b class="code" translate="no">${s.code.slice(0,3)} ${s.code.slice(3)}</b></div><small>On the phone, open Options, then Voice, then Speech from my computer. Type this code there.</small><small>Both need the same Wi-Fi, and Lesandi must stay open here. If Windows asks about the network, choose Allow.</small>${s.at.length?`<small>Address: ${s.at[0]}</small>`:''}</div>`
        :`<div class="opt"><button class="btn" data-more>${ic('plus')}Connect another phone</button></div>`):'');
    if(h!==this.was){const f=this.contains(document.activeElement)&&document.activeElement.matches('.tg');this.innerHTML=this.was=h;if(f)$('.tg',this).focus()}}}
customElements.define('speech-link',Link);
