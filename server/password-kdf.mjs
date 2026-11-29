import {pbkdf2Async} from '@noble/hashes/pbkdf2.js';
import {sha256} from '@noble/hashes/sha2.js';

// Workers' native PBKDF2 rejects >100,000 rounds. Preserve existing hashes
// (310,000 rounds) with the same PBKDF2-SHA256 algorithm and output length.
export async function passwordKey(password,salt,iterations){
 if(iterations>100000)return pbkdf2Async(sha256,new TextEncoder().encode(password),salt,{c:iterations,dkLen:32,asyncTick:10});
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations,hash:'SHA-256'},material,256));
}
