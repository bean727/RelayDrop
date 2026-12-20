(function(){
  'use strict';
  const mobile=()=>matchMedia('(max-width: 768px), (pointer: coarse)').matches;
  const narrow=matchMedia('(max-width:600px) and (orientation:portrait)');
  const $=id=>document.getElementById(id);
  function shareButton(blob,name,label='Share file'){
    if(!mobile()||!navigator.share||!navigator.canShare||typeof File==='undefined')return null;
    const file=blob instanceof File&&blob.name===name?blob:new File([blob],name,{type:blob.type||'application/octet-stream'});
    try{if(!navigator.canShare({files:[file]}))return null}catch{return null}
    const b=document.createElement('button');
    b.type='button';b.className='mobile-native-share button secondary small';b.textContent=label;
    b.onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')b.textContent='Share unavailable — use Save'}};
    return b;
  }
  function goToPreview(node){if(mobile()&&node)node.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})}
  window.MobileUX={mobile,shareButton,goToPreview};
  function launcher(){
    const grid=document.querySelector('.channel-grid');if(!grid)return;
    const root=document.documentElement,cards=[...grid.querySelectorAll('.channel:not(.channel-next)')];
    cards.forEach((c,i)=>c.dataset.page=String(Math.floor(i/6)));
    const count=Math.max(1,Math.ceil(cards.length/6));let page=0;
    const nav=document.createElement('nav');nav.className='mobile-pager';nav.setAttribute('aria-label','Launcher pages');
    const prev=document.createElement('button'),next=document.createElement('button'),dots=document.createElement('div');
    prev.type=next.type='button';prev.textContent='‹';next.textContent='›';prev.setAttribute('aria-label','Previous page');next.setAttribute('aria-label','Next page');
    const items=[];for(let i=0;i<count;i++){const b=document.createElement('button');b.type='button';b.dataset.dot='';b.setAttribute('aria-label','Page '+(i+1)+' of '+count);b.onclick=()=>setPage(i);items.push(b);dots.append(b)}
    nav.append(prev,dots,next);grid.after(nav);
    function setPage(n){page=Math.max(0,Math.min(count-1,n));root.dataset.mobilePage=page;prev.disabled=page===0;next.disabled=page===count-1;for(const [i,b] of items.entries())b.setAttribute('aria-current',String(i===page))}
    prev.onclick=()=>setPage(page-1);next.onclick=()=>setPage(page+1);setPage(0);
    let start;grid.addEventListener('touchstart',e=>{if(e.touches.length===1)start={x:e.touches[0].clientX,y:e.touches[0].clientY};else start=null},{passive:true});
    grid.addEventListener('touchcancel',()=>start=null,{passive:true});
    grid.addEventListener('touchend',e=>{if(!start||!narrow.matches||root.dataset.hubMode!=='console')return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>1.4*Math.abs(dy))setPage(page+(dx<0?1:-1))},{passive:true});
    grid.addEventListener('keydown',e=>{if(!narrow.matches||root.dataset.hubMode!=='console')return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setPage(page+(e.key==='ArrowRight'?1:-1));cards.find(c=>c.dataset.page===String(page)&&c.matches('a'))?.focus()}});
  }
  function studioPickers(){
    if(!document.body.dataset.app)return;
    for(const input of document.querySelectorAll('input[type=file]')){
      if(input.closest('.mobile-picker'))continue;
      const wrapper=document.createElement('label');wrapper.className='mobile-picker';
      const title=document.createElement('strong'),summary=document.createElement('span');
      title.textContent=input.multiple?'Choose files':'Choose file';
      summary.textContent='No files selected';input.setAttribute('aria-label',title.textContent);
      input.before(wrapper);wrapper.append(title,summary,input);
      const update=()=>{const list=[...input.files];summary.textContent=list.length===1?list[0].name:list.length?list.length+' files selected':'No files selected'};
      input.addEventListener('change',update);
    }
  }
  function touchTool(){
    if(!mobile())return;
    const drop=$('dropZone');if(drop){const h=drop.querySelector('h2'),p=drop.querySelector('p');if(h)h.textContent='Choose files';if(p)p.textContent='Select from your device, camera roll or Files app.'}
    const folder=$('folderInput'),chooseFolder=$('chooseFolder');
    if(folder&&chooseFolder&&!('webkitdirectory' in folder))chooseFolder.hidden=true;
    for(const id of ['receiveLink','room']){const node=$(id);if(node){node.autocapitalize='off';node.autocomplete='off';node.spellcheck=false;node.setAttribute('enterkeyhint','go')}}
  }
  function wakeControls(){
    const share=$('activeShare'),receive=$('receiveActive'),pair=$('connection');
    if(!share&&!receive&&!pair)return;
    let active=false,enabled=true,lock=null,requesting=false,lastError='';
    try{enabled=localStorage.getItem('relay-mobile-awake')!=='off'}catch{}
    const boxes=[];
    function makeBox(container){
      const block=document.createElement('div');block.className='mobile-wake';
      const l=document.createElement('label'),check=document.createElement('input'),note=document.createElement('small');
      check.type='checkbox';check.checked=enabled;l.append(check,document.createTextNode('Keep screen awake during transfers'));block.append(l,note);
      if(container===pair)container.after(block);else container.prepend(block);
      boxes.push({block,check,note});check.onchange=()=>{enabled=check.checked;try{localStorage.setItem('relay-mobile-awake',enabled?'on':'off')}catch{}for(const b of boxes)b.check.checked=enabled;sync()};
    }
    for(const target of [share,receive,pair])if(target)makeBox(target);
    const isActive=()=>Boolean((share&&!share.hidden)||(receive&&!receive.hidden)||(pair&&/^(Waiting|Connected|Receiving|Sending|Sent|Received|Connecting|Creating)/i.test(pair.textContent)));
    function notes(msg){for(const b of boxes)b.note.textContent=msg}
    async function sync(){
      active=isActive();if(!mobile()){if(lock){await lock.release().catch(()=>{});lock=null}return}
      if(!enabled||!active||document.visibilityState!=='visible'){
        if(lock){const old=lock;lock=null;await old.release().catch(()=>{})}
        notes(active?'Keep this page open; background transfers may pause.':'');return;
      }
      if(!navigator.wakeLock?.request){notes('Screen lock control is unavailable in this browser. Keep this page open.');return}
      if(lock&&!lock.released){notes('Screen will stay awake while active.');return}
      if(requesting)return;requesting=true;
      try{const pending=await navigator.wakeLock.request('screen');if(!enabled||!isActive()||document.visibilityState!=='visible'){await pending.release();return}lock=pending;lastError='';pending.addEventListener('release',()=>{if(lock===pending)lock=null;notes('Keep this page open; background transfers may pause.')});notes('Screen will stay awake while active.')}
      catch(e){lastError=e.message;notes('Could not keep screen awake. Keep this page open.')}finally{requesting=false}
    }
    const observer=new MutationObserver(sync);for(const target of [share,receive,pair])if(target)observer.observe(target,{attributes:true,attributeFilter:['hidden'],childList:target===pair,subtree:target===pair,characterData:target===pair});
    document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{if(lock)lock.release().catch(()=>{})});sync();
  }
  function start(){launcher();studioPickers();touchTool();wakeControls()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
