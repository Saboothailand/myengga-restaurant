// Explicit byte serving: Workers static assets can ignore Range, which iOS media probes need.
const soundPath=/^\/sounds\/pb\/page-turn-(?:soft-[12]|heavy-1|magazine-1|chime-1)\.mp3$/;
export async function pageAudio(req,env){
 const url=new URL(req.url);if(!soundPath.test(url.pathname))return null;
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
 const asset=await env.ASSETS.fetch(new Request(new URL(url.pathname,url.origin)));if(!asset.ok)return asset;
 const bytes=new Uint8Array(await asset.arrayBuffer()),length=bytes.byteLength;
 const headers=new Headers({'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(length),'Cache-Control':'public, no-cache, must-revalidate'});
 for(const key of ['ETag','Last-Modified'])if(asset.headers.has(key))headers.set(key,asset.headers.get(key));
 const requested=req.headers.get('Range'),ifRange=req.headers.get('If-Range');
 const canRange=!ifRange||ifRange===headers.get('ETag')||ifRange===headers.get('Last-Modified');
 if(req.method==='GET'&&requested&&canRange){
  const match=/^bytes=(\d*)-(\d*)$/.exec(requested.trim());
  // Unsupported/multiple ranges are ignored, as HTTP permits; single ranges are exact.
  if(match&&(match[1]||match[2])){
   const suffix=!match[1],count=Number(match[2]);const start=suffix?Math.max(0,length-count):Number(match[1]);const end=suffix||!match[2]?length-1:Math.min(length-1,Number(match[2]));
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=length||start>end||(suffix&&count===0)){
    headers.set('Content-Range','bytes */'+length);headers.set('Content-Length','0');return new Response(null,{status:416,headers});
   }
   headers.set('Content-Range',`bytes ${start}-${end}/${length}`);headers.set('Content-Length',String(end-start+1));return new Response(bytes.slice(start,end+1),{status:206,headers});
  }
 }
 return new Response(req.method==='HEAD'?null:bytes,{headers});
}
