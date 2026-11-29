import {publicPresentation} from './public-presentation-cache.mjs';
const authPaths=['account','login','signup','register','logout','auth','dashboard','admin'];
export function authRobotsLines(root=''){
 return ['','en/','th/','ko/','kr/'].flatMap(prefix=>authPaths.flatMap(name=>['Disallow: '+root+'/'+prefix+name+'$','Disallow: '+root+'/'+prefix+name+'?','Disallow: '+root+'/'+prefix+name+'/']));
}
export function robotsFor(origin){const privatePaths=['api','cart','checkout','orders','wishlist','search','_next','_m31','__analytics'];return ['User-agent: *','Allow: /',...authRobotsLines(),...['','en/','th/','ko/'].flatMap(prefix=>privatePaths.flatMap(name=>['Disallow: /'+prefix+name+'$','Disallow: /'+prefix+name+'/'])),'Disallow: /shop?q=','Disallow: /en/shop?q=','Disallow: /*?*preview=','Disallow: /*?*draft=','Sitemap: '+new URL('/sitemap.xml',origin).href,''].join('\n');}
export async function seoIndexResponse(request,env){const u=new URL(request.url);if(env.M31_STOREFRONT_PATH_LANGUAGES!=='th-en-v1'||env.STOREFRONT_DEV_HOST&&u.hostname!==env.STOREFRONT_DEV_HOST||!['GET','HEAD'].includes(request.method)||!['/robots.txt','/sitemap.xml','/cms-sitemap.xml'].includes(u.pathname))return null;
 if(u.pathname!=='/robots.txt')return env.WEB_SITE_BACKEND.fetch(new Request('https://web.m31.app/__web/seo-sitemap'+(u.pathname==='/cms-sitemap.xml'?'?cms=1':''),{method:request.method}));
 const settings=await publicPresentation(env.WEB_SITE_BACKEND,'https://web.m31.app/__web/search-metadata?path=/&settings=1&lang=th');if(!settings?.origin)return new Response('SEO settings unavailable',{status:503,headers:{'cache-control':'no-store'}});return new Response(request.method==='HEAD'?null:robotsFor(settings.origin),{headers:{'content-type':'text/plain;charset=utf-8','cache-control':'public,max-age=300'}});
}
