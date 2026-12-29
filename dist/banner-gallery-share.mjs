export function galleryShareURL(platform,{caption='',url}){
 const target=new URL(url);if(!['http:','https:'].includes(target.protocol))throw Error('Invalid share URL');
 if(platform==='Facebook')return 'https://www.facebook.com/sharer/sharer.php?'+new URLSearchParams({u:target.href});
 if(platform==='Threads')return 'https://www.threads.com/intent/post?'+new URLSearchParams({text:caption+'\n\n'+target.href});
 if(platform==='X')return 'https://x.com/intent/tweet?'+new URLSearchParams({text:caption,url:target.href});
 if(platform==='Instagram')return 'https://www.instagram.com/';
 throw Error('Unsupported platform');
}
