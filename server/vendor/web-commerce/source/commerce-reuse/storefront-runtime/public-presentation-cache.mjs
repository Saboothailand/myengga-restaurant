// Public presentation only. No session, product, stock, payment or order data.
const bindings=new WeakMap();
const allowed=new Set(['/__web/product-presentation','/__web/search-metadata']);
export async function publicPresentation(binding,target,{ttl=10000,timeoutMs=2000,now=Date.now()}={}){
 const url=new URL(target);
 if(url.origin!=='https://web.m31.app'||!allowed.has(url.pathname))throw Error('Not a public presentation endpoint.');
 let entries=bindings.get(binding);if(!entries){entries=new Map();bindings.set(binding,entries);}
 const key=url.href,old=entries.get(key);if(old&&old.until>now)return old.pending.then(value=>structuredClone(value));
 for(const [key,value]of entries)if(value.until<=now)entries.delete(key);
 if(entries.size>=64)entries.delete(entries.keys().next().value);
 const controller=new AbortController();let timer;
 const entry={until:now+ttl,pending:null};
 const remove=()=>{if(entries.get(key)===entry)entries.delete(key);};
 entry.pending=Promise.race([
  Promise.resolve().then(()=>binding.fetch(new Request(url,{signal:controller.signal}))).then(async response=>{if(response.ok)return response.json();await response.body?.cancel();return null;}),
  new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(null);},timeoutMs);})
 ]).catch(()=>null).then(value=>{if(!value)remove();return value;}).finally(()=>clearTimeout(timer));
 entries.set(key,entry);return entry.pending.then(value=>structuredClone(value));
}
