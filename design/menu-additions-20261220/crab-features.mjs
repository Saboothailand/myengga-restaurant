// Keep the approved nine-page sample intact; append two large-photo crab features.
export const crabFeatures=[
 {id:'yangnyeom-gejang-feature',ko:'양념게장',en:'Spicy marinated crab',th:'ปูดองซอสเผ็ด',type:'A',image:'assets/yangnyeom-gejang-v2.jpg',
  copy:{ko:['매콤한 양념을 입힌 게장.','게살과 양념을 함께 즐겨 보세요.'],en:['Crab dressed in a spicy sauce.','Enjoy the crab meat with its rich seasoning.'],th:['ปูดองคลุกซอสเผ็ด','อร่อยกับเนื้อปูและซอสเข้มข้น']}},
 {id:'ganjang-gejang-feature',ko:'간장게장',en:'Soy marinated crab',th:'ปูดองซีอิ๊ว',type:'A',image:'assets/ganjang-gejang-plated-v2.jpg',
  copy:{ko:['간장 양념에 담근 게장.','게살에 스며든 짭조름한 풍미를 즐겨 보세요.'],en:['Crab marinated in soy sauce.','Savour the crab and its soy-sauce marinade.'],th:['ปูดองในซีอิ๊ว','อร่อยกับเนื้อปูและรสกลมกล่อมของซีอิ๊ว']}}
];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderCrabFeatures(menu,{start=10}={}){
 const all=menu.flatMap(c=>c.items);
 return crabFeatures.map((plan,index)=>{
  const m=all.find(m=>m.ko===plan.ko);
  if(!m?.price||m.image!==plan.image)throw Error('Current crab menu item/photo required: '+plan.ko);
  const n=start+index;
  return `<article class="sheet crab-feature" data-addition="${plan.id}" aria-label="추가 ${n}. ${esc(m.ko)}"><div class="trim">
<div class="visual crab-feature-photo"><img src="/${esc(m.image)}" alt="${esc(m.ko)} · 기존 메뉴 이미지"></div>
<img class="logo" src="/assets/myeongga-calligraphy-gold.svg" alt="명가"><span class="proof-tag">추가 메뉴 샘플</span>
<div class="hero-copy crab-feature-copy"><div class="crab-kicker">명가의 해물 요리</div><div class="hero-name"><div class="crab-menu-name"><h1 lang="ko">${esc(m.ko)}</h1><div class="english" lang="en">${esc(m.en)}</div><div class="thai" lang="th">${esc(m.th)}</div></div><span class="price hero-price" data-price-source="${esc(m.ko)}" data-price-value="${esc(m.price)}">${esc(m.price)} <small>฿</small></span></div><div class="gold-rule"></div>
${['ko','en','th'].map(lang=>`<p class="${lang==='ko'?'lead':lang==='en'?'body-en':'thai body-th'}" lang="${lang}">${plan.copy[lang].map(esc).join('<br>')}</p>`).join('\n')}</div>
<footer class="page-foot"><span>MYEONG GA · ADDITIONAL MENU SAMPLE</span><span>기존 메뉴 이미지 · ${String(n).padStart(2,'0')}</span></footer>
</div></article>`;
 }).join('\n');
}
