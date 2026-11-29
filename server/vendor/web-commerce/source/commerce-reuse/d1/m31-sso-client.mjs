// Reused web.m31 PKCE client, scoped to the current Accounts provider. Original Web client remains untouched.
// Same-origin client sessions; never share credentials or cookies with every subdomain.
export const SESSION_COOKIE_SECONDS=34560000;
const AUTH_ORIGIN='https://accounts.m31.app';
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
export function cookieValue(request,name){const values=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='));if(values.length!==1)return null;return values[0].slice(name.length+1);}
const cookie=(name,value,seconds,sameSite='Strict')=>`${name}=${value}; Path=/; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=${seconds}`;
const json=(data,status=200,extra={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer',...extra}});
// A storefront return target is always a public route on this exact origin.
// Decode repeatedly for validation so encoded separators cannot hide a second origin.
export function safeStorefrontReturn(value){
 if(typeof value!=='string'||!value||value.length>2048)return null;
 let decoded=value;
 try{for(let i=0;i<4;i++){if(/[\\\x00-\x20\x7f]/.test(decoded)||!decoded.startsWith('/')||decoded.startsWith('//'))return null;const next=decodeURIComponent(decoded);if(next===decoded)break;if(i===3)return null;decoded=next;}}catch{return null;}
 const base='https://store.invalid';let target;
 try{target=new URL(decoded,base);}catch{return null;}
 if(target.origin!==base||/^\/(?:api|auth|login|signup|dashboard|admin|__web)(?:\/|$)/i.test(target.pathname)||/^\/account\/(?:login|register)(?:\/|$)/i.test(target.pathname))return null;
 return value;
}
export function createM31Client({clientId,origin,cookieName,fetcher=fetch,now=Date.now,allowedCentralUserId=null,workspaceId=null}){
 const stateCookie=cookieName+'_state';
 const central=(action,body,ticket)=>fetcher(new Request(AUTH_ORIGIN+'/api/auth/sso/'+action,{method:'POST',headers:{'content-type':'application/json',...(ticket?{authorization:'Bearer '+ticket}:{})},body:JSON.stringify({...body,client_id:clientId}),redirect:'manual',signal:AbortSignal.timeout(10000)}));
 async function verify(request){const ticket=cookieValue(request,cookieName);if(!ticket||!/^[a-f0-9]{64}$/.test(ticket))return null;const r=await central('verify',{},ticket);if(r.status===401)return null;if(!r.ok)throw Error('Common sign-in unavailable');const d=await r.json();if(d.authenticated!==true||d.client_id!==clientId||typeof d.user_id!=='string'||typeof d.username!=='string'||!Number.isFinite(d.expires_at)||(d.expires_at!==0&&d.expires_at<=now()))return null;const centralId=d.central_user_id??d.user_id;if(typeof centralId!=='string'||!centralId||allowedCentralUserId&&centralId!==allowedCentralUserId||workspaceId&&d.company_id!==workspaceId)return null;return {sub:'m31-account:'+centralId,email:d.username,username:d.username,expires_at:d.expires_at};}
 const retry=(clearName)=>new Response(null,{status:302,headers:{location:'/?signin=retry','Cache-Control':'no-store','Referrer-Policy':'no-referrer',...(clearName?{'Set-Cookie':cookie(clearName,'',0)}:{})}});
 async function handle(request){const url=new URL(request.url);if(url.origin!==origin)return json({error:{message:'Invalid sign-in origin'}},403);const action=url.pathname.split('/api/auth/')[1];
  if(['start','prepare'].includes(action)&&request.method==='GET'){
   const values=url.searchParams.getAll('returnTo'),returnTo=values.length?safeStorefrontReturn(values[0]):null;if(values.length>1||values.length&&!returnTo)return json({error:{message:'Invalid sign-in return path'}},400);
   const providers=url.searchParams.getAll('provider'),provider=providers[0];if(providers.length>1||provider!==undefined&&!['line','google'].includes(provider))return json({error:{message:'Use LINE or Google to sign in to this shop.'}},400);
   const state=random(),verifier=random(),challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
   const value=b64(new TextEncoder().encode(JSON.stringify({state,verifier,expires:now()+300000,...(returnTo?{returnTo}:{})})));if(value.length>2048)return json({error:{message:'Invalid sign-in return path'}},400);const target=new URL(AUTH_ORIGIN+'/api/auth/sso/authorize');target.searchParams.set('client_id',clientId);if(workspaceId)target.searchParams.set('company_id',workspaceId);target.searchParams.set('state',state);target.searchParams.set('code_challenge',challenge);target.searchParams.set('code_challenge_method','S256');const destination=provider?new URL(AUTH_ORIGIN+'/api/auth/'+provider+'/start?'+new URLSearchParams({lang:['ko','en','th'].includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):'th',next:target.pathname+target.search})):target;if(action==='prepare')return json({authorization_url:destination.href},200,{'Set-Cookie':cookie(stateCookie+'_'+state,value,300,'Lax')});return new Response(null,{status:302,headers:{location:destination.href,'Set-Cookie':cookie(stateCookie+'_'+state,value,300,'Lax'),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
  }
  if(action==='callback'&&request.method==='GET'){
   const returnedState=url.searchParams.get('state');const flowCookie=/^[A-Za-z0-9_-]{43}$/.test(returnedState||'')?stateCookie+'_'+returnedState:null;const flowValue=flowCookie?cookieValue(request,flowCookie):null;const usedCookie=flowValue?flowCookie:stateCookie;const value=flowValue||cookieValue(request,stateCookie);let saved;try{if(!value||value.length>2048)throw Error();saved=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));}catch{return retry(usedCookie);}
   if(saved.state!==url.searchParams.get('state')||!Number.isFinite(saved.expires)||saved.expires<=now()||!/^[A-Za-z0-9_-]{43}$/.test(saved.verifier||'')||!/^[a-f0-9]{64}$/.test(url.searchParams.get('code')||''))return retry(usedCookie);
   if(saved.returnTo!==undefined&&!safeStorefrontReturn(saved.returnTo))return retry(usedCookie);
   const r=await central('exchange',{code:url.searchParams.get('code'),code_verifier:saved.verifier});if(!r.ok)return retry(usedCookie);
   const d=await r.json();if(d.authenticated!==true||d.client_id!==clientId||!/^[a-f0-9]{64}$/.test(d.token||'')||!Number.isFinite(d.expires_at)||(d.expires_at!==0&&d.expires_at<=now()))return json({error:{message:'Invalid sign-in response'}},503);
   const centralId=d.central_user_id??d.user_id;if(allowedCentralUserId&&centralId!==allowedCentralUserId||workspaceId&&d.company_id!==workspaceId)return json({error:{message:'Trial account or workspace is not permitted'}},403);const headers=new Headers({location:saved.returnTo||'/', 'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});headers.append('Set-Cookie',cookie(cookieName,d.token,SESSION_COOKIE_SECONDS));headers.append('Set-Cookie',cookie(usedCookie,'',0));return new Response(null,{status:302,headers});
  }
  if(action==='status'&&request.method==='GET'){const user=await verify(request);return json({authenticated:!!user,username:user?.username||null},200,user?{'Set-Cookie':renewCookie(request)}:{});}
  if(action==='logout'&&request.method==='POST'){
   if(request.headers.get('origin')!==origin)return json({error:{message:'Origin rejected'}},403);const ticket=cookieValue(request,cookieName);let revoked=true;try{if(ticket){const r=await central('logout',{},ticket);revoked=r.ok||r.status===401;}}catch{revoked=false;}return json({authenticated:false,session_revoked:revoked},200,{'Set-Cookie':cookie(cookieName,'',0)});
  }
  return json({error:{message:'Unknown authentication action'}},404);
 }
 function renewCookie(request){const value=cookieValue(request,cookieName);return value&&/^[a-f0-9]{64}$/.test(value)?cookie(cookieName,value,SESSION_COOKIE_SECONDS):null;}
 return{verify,handle,renewCookie};
}
