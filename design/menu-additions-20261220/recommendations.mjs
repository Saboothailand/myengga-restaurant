// Owner-approved provisional recommendations; these are not product grades or prices.
export const recommendations={'생갈비':3,'등심':2,'갈비찜':1};
export function applyRecommendations(levels){
 const ns='http://www.w3.org/2000/svg';
 document.querySelectorAll('.recommended-photo').forEach(w=>{const photo=w.querySelector('.round-photo');if(photo)w.replaceWith(photo)});
 document.querySelectorAll('[data-recommendation-menu]').forEach(n=>n.remove());
 function badge(name,kind){
  const count=levels[name];if(!Number.isInteger(count)||count<1||count>3)throw Error('Recommendation crowns must be 1 to 3: '+name);
  const node=document.createElement('span');node.className='recommendation-badge recommendation-'+kind;node.dataset.recommendationMenu=name;node.dataset.crowns=String(count);node.setAttribute('role','img');node.setAttribute('aria-label',name+' · 추천 왕관 '+count+'개 · Recommended · แนะนำ');
  const crowns=document.createElement('span');crowns.className='recommendation-crowns';crowns.setAttribute('aria-hidden','true');
  for(let i=0;i<count;i++){const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 28 24');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(ns,'path');path.setAttribute('d','M3 7 8 11 14 3 20 11 25 7 22 20H6L3 7ZM6 23H22');path.setAttribute('fill','currentColor');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.25');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.append(path);crowns.append(svg)}
  node.append(crowns);
  if(kind!=='micro'){const label=document.createElement('span');label.className='recommendation-label';label.innerHTML='<span lang="ko">추천</span><span class="english" lang="en">Recommended</span>';const thai=document.createElement('span');thai.lang='th';thai.className='thai recommendation-thai';thai.textContent='แนะนำ';node.append(label,thai)}
  return node;
 }
 for(const sheet of document.querySelectorAll('.sheet')){
  if(sheet.dataset.addition==='saenggalbi-signature'&&levels['생갈비'])sheet.querySelector('.trim').append(badge('생갈비','hero'));
  for(const li of sheet.querySelectorAll('.step li')){const name=li.querySelector('[data-price-source]')?.dataset.priceSource;if(levels[name]){const label=li.querySelector(':scope>span:first-child');label.classList.add('recommendation-step-name');label.prepend(badge(name,'micro'))}}
  for(const row of sheet.querySelectorAll('.menu-row[data-menu]')){
   const name=row.dataset.menu,photo=row.querySelector('.round-photo');if(!levels[name]||!photo)continue;
   const wrap=document.createElement('span');wrap.className='recommended-photo';photo.replaceWith(wrap);wrap.append(badge(name,'thumbnail'),photo);
  }
 }
}
