/** Lossless storage codec for large audit snapshots. Legacy JSON remains readable. */
const FORMAT='m31-copy-snapshot-gzip-v1',MIN_BYTES=64*1024,MAX_BYTES=64*1024*1024;
const encoder=new TextEncoder();
async function sha256(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');}
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);}
export async function decodeJournalJson(stored){
 const value=JSON.parse(stored);if(value?.format!==FORMAT)return stored;
 if(!Number.isSafeInteger(value.bytes)||value.bytes<1||value.bytes>MAX_BYTES||typeof value.data!=='string'||!/^[a-f0-9]{64}$/.test(value.sha256))throw Error('Invalid compressed journal snapshot.');
 let bytes;try{bytes=Uint8Array.from(atob(value.data),c=>c.charCodeAt(0));}catch{throw Error('Invalid compressed journal data.');}
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();let parts=[],length=0;
 try{for(;;){const {done,value:chunk}=await reader.read();if(done)break;length+=chunk.length;if(length>value.bytes||length>MAX_BYTES)throw Error('Journal snapshot size mismatch.');parts.push(chunk);}}finally{await reader.cancel().catch(()=>{});}
 const raw=new Uint8Array(length);let offset=0;for(const part of parts){raw.set(part,offset);offset+=part.length;}
 if(length!==value.bytes||await sha256(raw)!==value.sha256)throw Error('Journal snapshot integrity mismatch.');
 const json=new TextDecoder('utf-8',{fatal:true}).decode(raw);JSON.parse(json);return json;
}
export async function encodeJournalJson(json){
 const value=JSON.parse(json);if(value?.format===FORMAT){await decodeJournalJson(json);return json;}
 const raw=encoder.encode(json);if(raw.length<MIN_BYTES)return json;if(raw.length>MAX_BYTES)throw Error('Journal snapshot exceeds lossless codec limit.');
 const compressed=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
 const stored=JSON.stringify({format:FORMAT,bytes:raw.length,sha256:await sha256(raw),data:base64(compressed)});
 if(encoder.encode(stored).length>=raw.length)return json;
 if(await decodeJournalJson(stored)!==json)throw Error('Journal snapshot round-trip failed.');return stored;
}
export async function encodeJournalSnapshot(snapshot){return encodeJournalJson(JSON.stringify(snapshot));}
export async function decodeJournalSnapshot(stored){return JSON.parse(await decodeJournalJson(stored));}
