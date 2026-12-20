// 16-bit mono WAV helpers for the translation desk.
export function wav(pcm,rate){
 const out=new Uint8Array(44+pcm.length),view=new DataView(out.buffer),text=(at,s)=>{for(let i=0;i<s.length;i++)out[at+i]=s.charCodeAt(i)};
 text(0,'RIFF');view.setUint32(4,36+pcm.length,true);text(8,'WAVEfmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
 view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,pcm.length,true);out.set(pcm,44);
 return out;
}
export function floatToPcm(samples){
 const out=new Uint8Array(samples.length*2),view=new DataView(out.buffer);
 for(let i=0;i<samples.length;i++){const s=Math.max(-1,Math.min(1,samples[i]));view.setInt16(i*2,s<0?s*32768:s*32767,true)}
 return out;
}
export const fromBase64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export function toBase64(bytes){let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s)}
export const playable=audio=>new Blob([fromBase64(audio)],{type:'audio/wav'});
// Safari records MP4 and Chrome WebM. Both become 16 kHz WAV, one format for the server.
export async function recordingToWav(blob){
 const context=new AudioContext();
 try{
  const source=await context.decodeAudioData(await blob.arrayBuffer()),offline=new OfflineAudioContext(1,Math.max(1,Math.ceil(source.duration*16000)),16000),node=offline.createBufferSource();
  node.buffer=source;node.connect(offline.destination);node.start();
  return wav(floatToPcm((await offline.startRendering()).getChannelData(0)),16000);
 }finally{await context.close()}
}

// Elapsed time follows a monotonic clock, not the number of timer callbacks.
export function recordingProgress(start,now,maxMs){const duration=Math.max(0,maxMs),elapsed=Math.max(0,Math.min(duration,now-start));return {seconds:Math.floor(elapsed/1000),totalSeconds:Math.ceil(duration/1000),ratio:duration?elapsed/duration:0}}
export const recordingTime=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
