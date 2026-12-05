// The supplied QR catalogue presents the book immediately in a measured viewport.
const config=window.__MG_PAGE||{};
if(!(Number.isInteger(config.category)&&config.category>=0)){
 const language=config.language||document.documentElement.lang||'th';
 const words={ko:['명가 메뉴북','메뉴 검색 · 분류별 보기','책자 새 창으로 보기','QR 코드'],en:['Myeong Ga menu book','Search · Browse by category','Open menu book','QR code'],th:['หนังสือเมนูมยองกา','ค้นหา · ดูตามหมวดหมู่','เปิดหนังสือเมนู','QR']};
 const t=words[language]||words.en,main=document.getElementById('main'),header=document.querySelector('.site-header');
 if(main&&header){
  const browse=document.createElement('details');browse.className='menu-browse-options';
  const summary=document.createElement('summary');summary.textContent=t[1];browse.append(summary);
  while(main.firstChild)browse.append(main.firstChild);
  const reader=document.createElement('section');reader.className='menu-catalog-reader';reader.setAttribute('aria-label',t[0]);
  const frame=document.createElement('iframe');frame.title=t[0];frame.src=`/${language}/menu-book?embedded=1`;frame.allow='fullscreen';reader.append(frame);
  const actions=document.createElement('div');actions.className='menu-reader-links';
  for(const [href,label] of [[`/${language}/menu-book`,t[2]],['/menu-qr',t[3]]]){const link=document.createElement('a');link.href=href;link.textContent=label;actions.append(link);}
  main.append(reader,actions,browse);document.body.classList.add('catalog-reader-page');
  const measure=()=>document.documentElement.style.setProperty('--menu-header-height',`${Math.ceil(header.getBoundingClientRect().height)}px`);
  new ResizeObserver(measure).observe(header);measure();
 }
}
