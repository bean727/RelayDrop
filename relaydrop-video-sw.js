// Only intercept RelayDrop's temporary, page-owned video streams.
self.addEventListener('install', e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e=>{
  const url=new URL(e.request.url),scope=new URL(self.registration.scope);
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname+'__relaydrop_video/'))return;
  e.respondWith(serve(e,url.pathname.slice((scope.pathname+'__relaydrop_video/').length)));
});
async function serve(e,token){
  if(!/^[a-f0-9]{32}$/.test(token)||!['GET','HEAD'].includes(e.request.method))return new Response(null,{status:404});
  const client=await self.clients.get(e.clientId);if(!client)return new Response(null,{status:404});
  const channel=new MessageChannel(),port=channel.port1;
  function ask(data){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Video stream timed out')),65000);port.onmessage=ev=>{clearTimeout(timer);ev.data?.error?reject(Error(ev.data.error)):resolve(ev.data)};port.postMessage(data)})}
  const infoPromise=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Video unavailable')),5000);port.onmessage=ev=>{clearTimeout(timer);resolve(ev.data)}});
  client.postMessage({type:'relaydrop-video',token},[channel.port2]);
  let info;try{info=await infoPromise}catch{port.close();return new Response(null,{status:404})}
  if(!info?.size||!Number.isSafeInteger(info.size)||!/^video\/[\w.+-]+$/.test(info.mime)){port.close();return new Response(null,{status:404})}
  const size=info.size,range=e.request.headers.get('Range');let start=0,end=size-1,partial=false;
  if(range){const m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m||(!m[1]&&!m[2])){port.close();return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}})}
    if(!m[1])start=Math.max(0,size-Number(m[2]));else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=size){port.close();return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}})}partial=true;
  }
  const headers={'Content-Type':info.mime,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Cache-Control':'no-store'};
  if(partial)headers['Content-Range']=`bytes ${start}-${end}/${size}`;
  if(e.request.method==='HEAD'){port.close();return new Response(null,{status:partial?206:200,headers})}
  let offset=start,cancelled=false;
  const stream=new ReadableStream({async pull(controller){if(cancelled)return;if(offset>end){controller.close();port.close();return}try{const data=await ask({offset,length:Math.min(262144,end-offset+1)});if(cancelled)return;const bytes=new Uint8Array(data.bytes);if(!bytes.length||offset+bytes.length>end+1)throw Error('Invalid video data');offset+=bytes.length;controller.enqueue(bytes)}catch(err){if(!cancelled)controller.error(err);port.close()}},cancel(){cancelled=true;port.close()}});
  return new Response(stream,{status:partial?206:200,headers});
}

