(function(){
  'use strict';
  let library;
  function load(){
    if(typeof window.qrcode==='function')return Promise.resolve();
    if(!library)library=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
      script.onload=()=>{if(typeof window.qrcode==='function')resolve();else{library=null;reject(Error('QR generator unavailable.'))}};
      script.onerror=()=>{script.remove();library=null;reject(Error('Could not load QR generator. Try again.'))};
      document.head.append(script);
    });
    return library;
  }
  window.PairingQR=function(button,panel,getValue){
    let generation=0;
    const box=document.createElement('div');
    box.style.cssText='display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 0';
    const caption=document.createElement('span');
    caption.style.cssText='font-size:12px;max-width:155px;line-height:1.45';
    const note='Scan with your other device. Keep this code private.';
    panel.replaceChildren(box);panel.hidden=true;panel.setAttribute('aria-live','polite');
    button.setAttribute('aria-controls',panel.id);
    function reset(){
      generation++;panel.hidden=true;box.replaceChildren();
      button.textContent='Show QR code';button.setAttribute('aria-expanded','false');
    }
    reset();
    button.addEventListener('click',async()=>{
      if(!panel.hidden){reset();return}
      const value=getValue();if(!value)return;
      const current=++generation;
      panel.hidden=false;button.textContent='Hide QR code';button.setAttribute('aria-expanded','true');
      caption.textContent='Generating QR code…';box.replaceChildren(caption);
      try{
        await load();if(current!==generation)return;
        const qr=qrcode(0,'M');qr.addData(value,'Byte');qr.make();
        const n=qr.getModuleCount(),quiet=4,scale=Math.max(3,Math.ceil(288/(n+quiet*2)));
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=(n+quiet*2)*scale;
        canvas.style.cssText='width:144px;height:144px;max-width:100%;object-fit:contain;background:white;border-radius:4px;image-rendering:pixelated;flex:none';
        canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Pairing QR code');
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';
        for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+quiet)*scale,(y+quiet)*scale,scale,scale);
        caption.textContent=note;box.replaceChildren(canvas,caption);if(window.MobileUX?.mobile()&&navigator.share&&/^https?:/i.test(value)){const share=document.createElement('button');share.type='button';share.className='button secondary small mobile-native-share';share.textContent='Share pairing link';share.onclick=async()=>{try{await navigator.share({url:value})}catch(e){if(e.name!=='AbortError')share.textContent='Use the copy button instead'}};box.append(share)}
      }catch(e){if(current===generation){caption.textContent=e.message+' Hide and reopen the QR to retry.'}}
    });
    return {reset};
  };
})();
