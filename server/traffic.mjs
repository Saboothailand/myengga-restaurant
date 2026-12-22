// Aggregate successful public HTML requests. No cookies or visitor identifiers.
export function recordPageRequest(req,response,env,ctx){
 const path=new URL(req.url).pathname;
 if(req.method!=='GET'||response.status!==200||!response.headers.get('Content-Type')?.includes('text/html')||!/^\/(ko|th|en)(?:\/(?:menu|magazine|banner-gallery|privacy|contact|terms|menu-book)(?:\/[a-z0-9-]+)?)?\/?$/.test(path))return;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date());
 const page=path.replace(/\/$/,'');
 const write=env.DB.prepare('INSERT INTO daily_page_requests(site_id,day,page,requests) VALUES(?,?,?,1) ON CONFLICT(site_id,day,page) DO UPDATE SET requests=requests+1').bind('myengga',day,page).run().catch(()=>{console.error('Page request aggregate unavailable')});
 ctx.waitUntil(write);
}
