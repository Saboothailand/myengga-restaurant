import {invoiceDriveSettings,invoiceDriveArchive} from './invoice-drive.mjs';
import {bookingRestaurantName} from '../dist/reservation-restaurants.mjs';
import {reservationDateRange} from '../dist/reservation-calendar.mjs';
import {reservationGoogleCalendar} from './reservation-google-calendar.mjs';
import {reservationDriveArchive,reservationDriveSettings,confirmationPDFResponse} from './reservation-drive.mjs';
import {bannerGalleryAPI} from './banner-gallery.mjs';
import {bannerGalleryPage} from './banner-gallery-page.mjs';
import {publishedHeroSlides} from './public-hero.mjs';
import {publicFiscalReceipt} from './fiscal.mjs';
import {todayReport} from './today.mjs';
import {workforceAPI} from './workforce.mjs';
import {checklistAPI} from './checklists.mjs';
import {translateAPI} from './translate.mjs';
import {customersAPI,rememberCustomer,expireCustomers,customerContext} from './customers.mjs';
import {businessCardsAPI} from './business-cards.mjs';
import {seatingAPI,overlapping} from './seating.mjs';
import {stockAPI} from './stock-api.mjs';
import {liquorAPI} from './liquor.mjs';
import {profitAPI} from './profit.mjs';
import {requestButtonPolicy,saveRequestButtons} from './request-buttons.mjs';
import {selfAttendanceAPI} from './self-attendance.mjs';
import {importsAPI} from './imports.mjs';
import photoProvenance from './data/photo-provenance.json' with {type:'json'};
import {businessHours} from '../dist/business-hours.mjs';
import {buildPromotionPreview} from './promotions-preview.mjs';
import {kitchenAPI} from './kitchen-api.mjs';
import {pageAudio} from './page-audio.mjs';
import {menuBookView} from './menu-book.mjs';
import {OrderSessionChanged,clear as clearOrderSession} from './pos-auth.mjs';
import {menuCopy,myCategories} from './menu-copy.mjs';
import {createSnapshot} from './backups.mjs';
import {kitchenPrintAPI} from './kitchen-print.mjs';
import {posAPI} from './pos-api.mjs';
import {recipesAPI} from './recipes.mjs';
import {reservationCalendar} from './reservation-calendar.mjs';
import {recordPageRequest} from './traffic.mjs';
import {json,body,need,sameOrigin,digest,HttpError} from './security.mjs';
import {admin,auth,passwordSignIn,upgradeAdminSession} from './auth.mjs';
import * as db from './dal.mjs';
import {validate,booking,reservationSpecialNotes} from './validation.mjs';
import {localizedPage,sitemap,categorySlug} from './seo.mjs';
const publicPages=new Set(['/','/index.html','/menu.html','/events.html','/privacy.html','/book.html','/index','/menu','/events','/privacy','/book']);
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date());
async function limited(req,env,type,max){const ip=req.headers.get('CF-Connecting-IP')||'local';await db.rate(env,type+':'+await digest(ip+'|'+day()+'|myengga'),max)}
async function seedSite(env){const site=(await db.document(env,'site')).body;return {...site,hero:publishedHeroSlides(site.hero)}}
async function route(req,env,ctx){const u=new URL(req.url),p=u.pathname;
 if(['GET','HEAD'].includes(req.method)&&(p==='/plan'||p.startsWith('/plan/'))){
  const target=new URL((p.slice(5)||'/')+u.search,'https://myeongga-group-2027.poweryongin.workers.dev');
  const upstream=await fetch(target,{method:req.method,redirect:'follow',headers:{Accept:req.headers.get('Accept')||'*/*'}});
  const headers=new Headers(upstream.headers);headers.delete('Set-Cookie');headers.delete('Content-Length');headers.delete('Content-Encoding');
  if(req.method==='GET'&&(headers.get('Content-Type')||'').includes('text/html')){headers.delete('ETag');headers.set('Cache-Control','no-cache');const html=(await upstream.text()).replace(/(href|src)="\/assets\//g,'$1="/plan/assets/');return new Response(html,{status:upstream.status,headers});}
  return new Response(upstream.body,{status:upstream.status,headers});
 }
 const publicDocument=/^\/(?:$|(?:ko|en|th)(?:\/|$)|(?:index|menu|book|events|privacy|terms|contact|magazine|menu-qr|table-order|myeongga\/menu-book)(?:\.html)?(?:\/|$)|(?:sitemap\.xml|robots\.txt|llms\.txt)$|downloads\/)/.test(p);
 if(env.PUBLIC_ORIGIN&&u.hostname==='myengga.m31.app'&&['GET','HEAD'].includes(req.method)&&publicDocument)return Response.redirect(new URL(p+u.search,env.PUBLIC_ORIGIN).href,301);
 if(u.hostname==='www.myeong-ga.com'||(u.hostname==='myeong-ga.com'&&u.protocol==='http:'))return Response.redirect('https://myeong-ga.com'+p+u.search,308);
 const sound=await pageAudio(req,env);if(sound)return sound;
 if(req.method==='GET'&&['/api/menu-book','/api/publishing/view/myeongga/menu-book'].includes(p)){const view=await menuBookView(env);return json(view||{error:'Not found'},view?200:404);}
 if(req.method==='GET'&&p==='/myeongga/menu-book')return Response.redirect(u.origin+'/th/menu-book',302);
 if(['GET','HEAD'].includes(req.method)&&(p==='/downloads/Myeongga_Menu_15Pages.pdf'||p.startsWith('/assets/menu-book-20')||p.startsWith('/assets/menu-book-additions/page-add-')||p==='/assets/arong-suyuk-adobe-20261222/page-09.jpg')){const view=await menuBookView(env);if(!view||(p.endsWith('.pdf')&&!view.download_pdf_url))return new Response('Not found',{status:404});}
 if(p==='/menu-book-config.json')return new Response('Not found',{status:404});
 const galleryAPI=await bannerGalleryAPI(req,env);if(galleryAPI)return galleryAPI;
 const galleryPage=await bannerGalleryPage(req,env);if(galleryPage)return galleryPage;
 const kitchen=await kitchenAPI(req,env);if(kitchen)return kitchen;
 if(p==='/checklists'){const r=await env.ASSETS.fetch(new Request(new URL('/checklists',req.url),req));return new Response(r.body,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex,nofollow'}})}
 if(p==='/attendance'){const r=await env.ASSETS.fetch(new Request(new URL('/attendance',req.url),req));return new Response(r.body,{status:r.status,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex,nofollow'}})}
 if(p==='/kitchen'){const r=await env.ASSETS.fetch(new Request(new URL('/kitchen',req.url),req));const h=new Headers(r.headers);h.set('Cache-Control','no-store');h.set('X-Robots-Tag','noindex,nofollow');return new Response(r.body,{status:r.status,headers:h})}
 const printing=await kitchenPrintAPI(req,env);if(printing)return printing;
 if(p.startsWith('/api/employee/')){const result=await workforceAPI(req,env)||await checklistAPI(req,env);if(result)return result;}
 const punch=await selfAttendanceAPI(req,env);if(punch)return punch;
 const imported=await importsAPI(req,env);if(imported)return imported;
 const receipt=await publicFiscalReceipt(req,env);if(receipt)return receipt;
 const pos=await posAPI(req,env);if(pos)return pos;
 const recipes=await recipesAPI(req,env);if(recipes)return recipes;
 if(req.method==='GET'&&/^\/(ko|th|en)(?:\/.*)?\/$/.test(p))return Response.redirect(u.origin+p.replace(/\/+$/,'')+u.search,301);
 if(req.method==='GET'&&p==='/sitemap.xml')return sitemap(env);
 if(req.method==='GET'&&p==='/robots.txt')return new Response('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /table-order\nDisallow: /kitchen-print/\nDisallow: /recipes\nDisallow: /search\nDisallow: /*?q=\nSitemap: '+(env.PUBLIC_ORIGIN||env.APP_ORIGIN)+'/sitemap.xml\n',{headers:{'Content-Type':'text/plain'}});
 if(req.method==='GET'&&p==='/llms.txt')return new Response('# Myeongga · Korean restaurant in Bangkok\n\nร้านอาหารเกาหลี โคเรียนทาวน์ สุขุมวิท 12 กรุงเทพฯ. Public restaurant information, Korean menu and prices in THB, seating and cultural activities.\n\n- Home: '+(env.PUBLIC_ORIGIN||env.APP_ORIGIN)+'/th\n- Menu: '+(env.PUBLIC_ORIGIN||env.APP_ORIGIN)+'/th/menu\n- Magazine: '+(env.PUBLIC_ORIGIN||env.APP_ORIGIN)+'/th/magazine\n- Contact: '+(env.PUBLIC_ORIGIN||env.APP_ORIGIN)+'/th/contact\n- Sitemap: '+(env.PUBLIC_ORIGIN||env.APP_ORIGIN)+'/sitemap.xml\n\nReservations require restaurant confirmation. Do not infer opening hours or live availability.\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}});
 if(req.method==='GET'&&/^\/(ko|th|en)(?:\/.*)?\/$/.test(p))return Response.redirect(u.origin+p.replace(/\/+$/,'')+u.search,301);
 if(req.method==='GET'&&p==='/downloads/Myeongga_Menu_15Pages_CoverA.pdf')return Response.redirect(u.origin+'/downloads/Myeongga_Menu_15Pages.pdf',302);
 if(req.method==='GET'&&/^\/(ko|th|en)(?:\/|$)/.test(p))return localizedPage(req,env);
 if(req.method==='GET'&&['/','/index','/index.html','/menu','/menu.html','/events','/events.html','/privacy','/privacy.html','/book','/book.html','/terms','/terms.html','/contact','/magazine'].includes(p)){let target=p.includes('menu')?'menu':p.includes('events')?'magazine':p.includes('privacy')?'privacy':p.includes('book')?'menu-book':p.includes('terms')?'terms':p.includes('contact')?'contact':p.includes('magazine')?'magazine':'';if(target==='menu'&&u.searchParams.has('category')){const categories=(await db.document(env,'menu')).body;const i=Number(u.searchParams.get('category'));if(Number.isInteger(i)&&i>=0&&i<categories.length)target+='/'+categorySlug(categories[i],i)}return Response.redirect(u.origin+'/th'+(target?'/'+target:''),301)}
 if(p==='/api/auth/password'){sameOrigin(req);need(req.method==='POST',405);return passwordSignIn(req,env,await body(req,2048))}
 if(p==='/api/auth/start'||p==='/api/auth/callback'){need(req.method==='GET',405);return Response.redirect(u.origin+'/admin',303)}
 if(p==='/api/auth/logout'){sameOrigin(req);need(req.method==='POST',405);return auth(req,env,p)}
 if(p==='/favicon.ico'&&req.method==='GET'){const s=await seedSite(env),icon=s.settings.faviconURL;if(icon&&!/^\/?favicon\.(svg|ico)(?:\?|$)/.test(icon)){const target=new URL(icon,u.origin);if(target.pathname!==p)return Response.redirect(target.href,302)}return env.ASSETS.fetch(new Request(new URL('/favicon-default.ico',u.origin)))}
 if(p==='/api/public/site'){need(req.method==='GET',405);const s=await seedSite(env);return json({fields:s.fields,hero:s.hero,settings:{kakaoId:s.settings.kakaoId||'',lineId:s.settings.lineId||'',faviconURL:s.settings.faviconURL||'/favicon.svg?v=3',gaId:s.settings.gaId,photoReplacements:s.settings.photoReplacements||{},businessHours:businessHours(s.settings.businessHours),mapURL:s.settings.mapURL,privacyEmail:s.settings.privacyEmail,reservationRetentionDays:s.settings.reservationRetentionDays}})}
 if((p==='/menu.json'||p==='/news.json')&&req.method==='GET'){const d=await db.document(env,p==='/menu.json'?'menu':'magazine');return json(p==='/news.json'?d.body.filter(x=>!x.status||x.status==='published'):d.body)}
 if(p==='/api/booking-config'){
  need(req.method==='GET',405);
  const settings=(await seedSite(env)).settings;
  return json({ready:true,timezone:'Asia/Bangkok',businessHours:businessHours(settings.businessHours)});
 }
 if(p==='/api/reservations'){
  sameOrigin(req);need(req.method==='POST',405);await limited(req,env,'booking',8);
  const b=booking(await body(req,8192));
  const saved=await db.insertBooking(env,b);
  if(saved.status==='pending'){
   const customer=rememberCustomer(env,b).catch(()=>{});
   if(ctx?.waitUntil)ctx.waitUntil(customer);else await customer;
  }
  const date=new Date(b.date+'T'+b.time+':00+07:00'),fmt=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const calendar=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Myeongga//Reservation//EN','BEGIN:VEVENT','UID:'+b.requestId+'@myengga.m31.app','DTSTAMP:'+fmt(new Date()),'DTSTART:'+fmt(date),'DTEND:'+fmt(new Date(date.getTime()+7200000)),'SUMMARY:'+bookingRestaurantName(b.restaurant,b.language)+' reservation request','STATUS:TENTATIVE','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  return json({ok:true,status:saved.status,requestId:b.requestId,calendar,notice:'매장 확인 후 예약이 확정됩니다.'});
 }
 if(p==='/api/visit-stats'){sameOrigin(req);need(req.method==='POST',405);let c;try{c=JSON.parse(decodeURIComponent((req.headers.get('Cookie')||'').split(/;\s*/).find(x=>x.startsWith('myeongga_cookie_consent='))?.split('=').slice(1).join('=')))}catch{}need(c?.stats===true,403);const d=await body(req,1024);need(publicPages.has(d.path)||/^\/(ko|th|en)(?:\/(?:menu|magazine|banner-gallery|privacy|contact|terms|menu-book)(?:\/[a-z0-9-]+)?)?$/.test(d.path),400);await limited(req,env,'stats',100);const country=/^[A-Z]{2}$/.test(req.cf?.country||'')?req.cf.country:'XX',device=/Mobile|Android|iPhone/i.test(req.headers.get('User-Agent')||'')?'mobile':'desktop';await db.visits(env,day(),d.path==='/'?'/index.html':d.path,country,device);return json({ok:true})}
 if(p==='/admin/promotions-preview'){need(req.method==='GET',405);need(env.PROMOTION_PREVIEW_PUBLIC==='true',404,'Not found');const menu=(await db.document(env,'menu')).body;return new Response(buildPromotionPreview(menu,{admin:false}),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"frame-ancestors 'self'"}})}
 if(p==='/api/integrations/reservation-calendar')return reservationGoogleCalendar(req,env);
 if(p==='/api/integrations/invoice-drive')return invoiceDriveArchive(req,env);
 if(p==='/api/integrations/reservation-drive')return reservationDriveArchive(req,env);
 if(p.startsWith('/api/admin/')){const a=await admin(req,env);if(req.method!=='GET')sameOrigin(req);
  if(p==='/api/admin/today'){need(req.method==='GET',405);return json(await todayReport(env))}
  for(const handler of [workforceAPI,checklistAPI,customersAPI,businessCardsAPI,seatingAPI,translateAPI]){const result=await handler(req,env,a);if(result)return result;}
  const liquor=await liquorAPI(req,env,a);if(liquor)return liquor;const stock=await stockAPI(req,env,a);if(stock)return stock;const profit=await profitAPI(req,env,a);if(profit)return profit;
  if(p==='/api/admin/promotions/preview'){need(req.method==='GET',405);const menu=(await db.document(env,'menu')).body;return new Response(buildPromotionPreview(menu),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"frame-ancestors 'self'"}})}
  if(p==='/api/admin/photo-provenance'){need(req.method==='GET',405);return json(photoProvenance)}
  if(p==='/api/admin/state'){need(req.method==='GET',405);const entries=await Promise.all(['site','menu','magazine'].map(async k=>[k,await db.document(env,k)]));return json({user:{name:a.name||a.user_id,local:!!a.local},documents:Object.fromEntries(entries),storage:'D1 · R2'})}
  if(p==='/api/admin/request-buttons'){if(req.method==='GET')return json(await requestButtonPolicy(env));need(req.method==='POST',405);return json(await saveRequestButtons(env,a.user_id,await body(req,50000)))}
  if(p==='/api/admin/menu-copy'){need(req.method==='GET',405);return json({items:await menuCopy(env),categories:myCategories})}
  if(p==='/api/admin/document'){need(req.method==='PUT',405);const d=await body(req);validate(d.key,d.body);need(Number.isInteger(d.revision)&&d.revision>=0);const revision=await db.save(env,d.key,d.body,d.revision,a.user_id);return json({ok:true,revision})}
  if(p==='/api/admin/upload'){need(req.method==='POST',405);need(Number(req.headers.get('Content-Length')||0)<=8*1024*1024,413,'이미지는 8MB 이하로 올려 주세요.');const data=new Uint8Array(await req.arrayBuffer());need(data.length>8&&data.length<=8*1024*1024,413);let type,ext;if(data[0]===255&&data[1]===216&&data[2]===255){type='image/jpeg';ext='jpg'}else if(data.slice(0,8).join(',')==='137,80,78,71,13,10,26,10'){type='image/png';ext='png'}else if(new TextDecoder().decode(data.slice(0,4))==='RIFF'&&new TextDecoder().decode(data.slice(8,12))==='WEBP'){type='image/webp';ext='webp'}need(type,415,'JPG·PNG·WebP 파일만 업로드할 수 있습니다.');const key='uploads/'+crypto.randomUUID()+'.'+ext;await env.MEDIA.put(key,data,{httpMetadata:{contentType:type,cacheControl:'public,max-age=31536000,immutable'}});return json({url:'/media/'+key},201)}
  if(p==='/api/admin/invoice-drive')return invoiceDriveSettings(req,env,a);
  if(p==='/api/admin/reservation-drive')return reservationDriveSettings(req,env,a);
  if(p==='/api/admin/reservation-calendar'){need(req.method==='GET',405);return json(await reservationCalendar(env,u.searchParams.get('period')||undefined,u.searchParams.get('scope')))}
  if(p==='/api/admin/reservation-confirmation'){
   need(req.method==='GET',405);
   const id=u.searchParams.get('id');
   need(typeof id==='string'&&/^[a-f0-9-]{20,60}$/i.test(id),400);
   const row=await db.getBooking(env,id);need(row,404);
   const booking=JSON.parse(row.body);
   need(row.status==='confirmed'&&booking.visitStatus!=='no_show',409,'확정된 예약만 확인서를 받을 수 있습니다.');
   return confirmationPDFResponse(env,row);
  }
  if(p==='/api/admin/reservations'){
   if(req.method==='GET')return json(await db.listBookings(env));
   need(req.method==='POST',405);await limited(req,env,'admin-booking',60);
   const b=booking(await body(req,8192),{admin:true});
   const saved=await db.insertBooking(env,b,{status:b.initialStatus});
   return json({ok:true,requestId:b.requestId,status:saved.status});
  }
  if(p==='/api/admin/reservation'){
   need(req.method==='POST',405);
   const d=await body(req,8192),row=await db.getBooking(env,d.id);need(row,404);
   const b=JSON.parse(row.body);
   if(d.action==='schedule'){
    need(row.status!=='cancelled',409,'취소된 예약입니다.');
    need(d.updated_at===row.updated_at,409,'예약이 변경되었습니다. 새로고침해 주세요.');
    const changed={...b};
    if(Object.hasOwn(d,'specialNotes')){
     const note=reservationSpecialNotes(d.specialNotes);
     if(note)changed.specialNotes=note;
     else delete changed.specialNotes;
    }
    if(d.date!==undefined||d.time!==undefined||d.durationMinutes!==undefined){
     try{reservationDateRange(d.date,'day')}catch{need(false,400,'예약 날짜를 확인해 주세요.')}
     need(typeof d.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time)&&Number.isInteger(d.durationMinutes)&&d.durationMinutes>=30&&d.durationMinutes<=720,400,'예약 시간과 이용 시간을 확인해 주세요.');
     if(d.date!==b.date||d.time!==b.time||d.durationMinutes!==(b.durationMinutes||120)){
      need(!b.visitStatus,409,'종료된 예약의 시간을 변경할 수 없습니다.');
      const start=Date.parse(d.date+'T'+d.time+':00+07:00'),now=Date.now();
      need(start>now&&start<now+366*86400000,400,'예약 가능한 방문 날짜와 시간을 선택해 주세요.');
      Object.assign(changed,{date:d.date,time:d.time,durationMinutes:d.durationMinutes});
      if(b.assignment?.tableIds?.length){
       const collision=(await db.listBookings(env,{all:true})).some(r=>r.id!==row.id&&r.status!=='cancelled'&&r.body.visitStatus!=='no_show'&&r.body.assignment?.tableIds?.some(id=>b.assignment.tableIds.includes(id))&&overlapping(changed,r.body));
       need(!collision,409,'변경할 시간에 배정된 테이블이 다른 예약과 겹칩니다.');
      }
     }
    }
    if(JSON.stringify(changed)!==row.body)await db.updateBookingDetails(env,d.id,changed,a.user_id,'예약 시간 또는 특이사항 변경',row);
    return json({ok:true});
   }
   if(['no_show','visited'].includes(d.action)){
    need(row.status==='confirmed',409);
    await db.updateBookingDetails(env,d.id,{...b,visitStatus:d.action},a.user_id,'예약 방문 결과 '+d.action);
    return json({ok:true});
   }
   if(d.action==='confirm'||d.action==='cancel'){
    const status=d.action==='confirm'?'confirmed':'cancelled';
    await db.statusBooking(env,d.id,status,a.user_id);
    return json({ok:true,status});
   }
   throw new HttpError(400,'예약 작업을 확인해 주세요.');
  }
  if(p==='/api/admin/traffic'){need(req.method==='GET',405);return json(await db.traffic(env))}
  if(p==='/api/admin/stats'){need(req.method==='GET',405);return json(await db.stats(env))}throw new HttpError(404,'요청을 찾을 수 없습니다.')
 }
 if(p.startsWith('/media/')){need(req.method==='GET',405);const key=p.slice(7);need(/^uploads\/[a-f0-9-]+\.(jpg|png|webp)$/.test(key),404);const object=await env.MEDIA.get(key);need(object,404);const headers=new Headers({'X-Content-Type-Options':'nosniff'});object.writeHttpMetadata(headers);return new Response(object.body,{headers})}
 if(['/order','/order.html','/table-order','/cashier','/cashier.html'].includes(p)){const response=await env.ASSETS.fetch(new Request(new URL(p.startsWith('/cashier')?'/cashier':'/order',req.url),req));const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex,nofollow');return new Response(response.body,{status:response.status,headers})}
 if(['/recipes','/recipes.html','/admin/recipes','/recipes-admin','/recipes-admin.html'].includes(p)){const response=await env.ASSETS.fetch(new Request(new URL(p==='/recipes'||p==='/recipes.html'?'/recipes':'/recipes-admin',req.url),req));const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex,nofollow');return new Response(response.body,{status:response.status,headers})}
 if(p==='/admin'||p==='/admin.html'){const response=await env.ASSETS.fetch(new Request(new URL('/admin',req.url),req));const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex, nofollow');return new Response(response.body,{status:response.status,headers})}
 if(p.startsWith('/api/'))throw new HttpError(404,'요청을 찾을 수 없습니다.');
 // site.json contains notification addresses. Serve only the public projection.
 if(p==='/site.json'){const s=await seedSite(env);return json({fields:s.fields,hero:s.hero,settings:{kakaoId:s.settings.kakaoId||'',lineId:s.settings.lineId||'',faviconURL:s.settings.faviconURL||'/favicon.svg?v=3',gaId:s.settings.gaId,photoReplacements:s.settings.photoReplacements||{},businessHours:businessHours(s.settings.businessHours),mapURL:s.settings.mapURL,privacyEmail:s.settings.privacyEmail,reservationRetentionDays:s.settings.reservationRetentionDays}})}
 return env.ASSETS.fetch(req)
}
export default {async fetch(req,env,ctx){try{const r=await route(req,env,ctx);recordPageRequest(req,r,env,ctx);const h=new Headers(r.headers);if(r.status<400)await upgradeAdminSession(req,env,h);h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','strict-origin-when-cross-origin');const url=new URL(req.url);const adminPage=['/admin','/admin.html'].includes(url.pathname);h.set('Permissions-Policy',`camera=${adminPage?'(self)':'()'}, microphone=${adminPage?'(self)':'()'}, geolocation=()`);if(url.protocol==='https:')h.set('Strict-Transport-Security','max-age=31536000');return new Response(r.body,{status:r.status,headers:h})}catch(e){const response=json({error:e instanceof HttpError?e.message:'일시적인 서버 오류입니다.',...(e instanceof HttpError&&e.message==='invoice_duplicate_or_refunded'?{invoiceNumber:e.invoiceNumber||null,refunded:!!e.refunded}:{})},e.status||500);if(e instanceof OrderSessionChanged)response.headers.append('Set-Cookie',clearOrderSession());return response}},async scheduled(event,env,ctx){ctx.waitUntil((async()=>{if(event.cron==='0 8 * * *')return;if(env.MYEONGGA_COMMERCE_ENGINE==='web-v1')await createSnapshot(env);await db.cleanup(env);await expireCustomers(env)})())}};
