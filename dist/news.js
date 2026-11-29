(()=>{
let items=[],filter='all';
const tx=o=>typeof o==='string'?o:o?.[lang()]||o?.ko||'';
const grid=$('#news-list');
function link(title,href){const a=el('a','under-link',title);a.href=href;return a}
function sourceFooter(n){
 const footer=el('footer','portfolio-source');
 if(n.publisher)footer.append(el('small','news-source',t('출처')+' · '+tx(n.publisher)+' · '+t('게시일')+' '+(n.publishedAt||n.date).replaceAll('-','.')));
 if(n.video){const a=link(t('방송 영상 보기 ↗'),n.video);a.target='_blank';a.rel='noopener';footer.append(a)}
 if(n.source){const a=link(t('원문 기사 보기 ↗'),n.source);a.target='_blank';a.rel='noopener';footer.append(a)}
 return footer;
}
function render(){
 grid.replaceChildren();
 const id=new URLSearchParams(location.hash.slice(1)).get('article')||window.__MG_PAGE?.articleID;
 const article=items.find(n=>n.id===id);
 const list=article?[article]:items.filter(n=>filter==='all'||(filter==='archive'?n.year<2026:n.year===2026));
 list.forEach((n,i)=>{
  const card=el('article',article?'magazine-article':'news-card'+(i===0?' news-lead':''));
  card.id='portfolio-'+n.id;
  if(n.image){
   const figure=el('figure','news-photo'),img=el('img','magazine-thumbnail');
   img.src=n.image;img.alt=tx(n.imageCaption||n.title);img.loading='lazy';
   figure.append(img);
   if(n.imageCaption)figure.append(el('figcaption',null,tx(n.imageCaption)));
   card.append(figure);
  }
  const body=el('div','news-card-body'),date=el('time',null,n.date.replaceAll('-','.'));date.dateTime=n.date;
  if(article)body.append(link(t('전체 활동'),window.__MG_PAGE?'/'+lang()+'/magazine':'events.html'));
  body.append(el('span','news-kind',t(i===0&&filter!=='archive'?'최신 소식':'활동 기록')),date,el(article?'h1':'h2',null,tx(n.title)),el('p','magazine-summary',tx(n.summary)));
  const content=el('div','portfolio-body');
  for(const paragraph of tx(n.body).split(/\n\s*\n/))if(paragraph.trim())content.append(el('p',null,paragraph));
  body.append(content,sourceFooter(n));card.append(body);grid.append(card);
 });
 if(!list.length)grid.append(el('p','no-photo',t('등록된 소식이 없습니다.')));
}
$$('[data-news-filter]').forEach(b=>b.addEventListener('click',()=>{
 filter=b.dataset.newsFilter;
 if(location.hash)history.replaceState(null,'',location.pathname);
 $$('[data-news-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});
 render();
}));
fetch('news.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
 items=data.filter(x=>!x.status||x.status==='published').sort((a,b)=>b.date.localeCompare(a.date));render();
}).catch(()=>grid.append(el('p','no-photo',t('소식을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.'))));
document.addEventListener('languagechange',render);addEventListener('hashchange',render);
})();
