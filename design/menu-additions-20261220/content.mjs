export const additions=[
 {id:'charcoal-story',ko:'숯불 위에 담은 명가의 정성',en:'Crafted over charcoal, served with heritage.',th:'ความใส่ใจของมยองกาบนเตาถ่าน',type:'A',image:'mb-add-01-hero-ai.jpg'},
 {id:'saenggalbi-signature',ko:'생갈비',en:'Fresh Beef Short Rib',th:'ซี่โครงเนื้อไม่หมัก',type:'A',image:'mb-add-02-saenggalbi-ai.jpg'},
 {id:'myeongga-table',ko:'명가에서 즐기는 순서',en:'The Myeongga Table',th:'ลำดับความอร่อยที่มยองกา',type:'A',image:'mb-add-03-table-ai.jpg'},
 {id:'lunch-sample',ko:'점심특선',en:'Lunch Specials',th:'เมนูพิเศษมื้อกลางวัน',type:'dark-B',image:'mb-add-04-lunch-ai.jpg'},
 {id:'signature-dishes',ko:'명가의 요리',en:'Myeongga Specialties',th:'อาหารจานพิเศษของมยองกา',type:'dark-B',image:'mb-add-05-dishes-ai.jpg'},
 {id:'korean-spirits',ko:'한국의 술',en:'Korean Spirits',th:'สุราเกาหลี',type:'dark-B',image:'mb-add-06-sul-ai.jpg'}
];
export const lunch=['갈비탕','육회비빔밥','국밥','물냉면','비빔냉면'];
export const dishes=['갈비찜','육회','구절판','간장게장','양념게장','해물탕'];
export const spirits=['화요 17도','화요 25도','화요 41도','복분자','설중매','백세주','청하','막걸리'];
export const supporting=['등심','생갈비','안창살','갈비살','육회','된장찌개','물냉면','비빔냉면'];
export const pending=['점심 시간','불고기 한상 구성(공깃밥 또는 물냉면)','불고기 한상 세트 가격','점심특선 실제 운영 여부','최종 삽입 위치'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderAdditions(menu,thumbs={}){
 const all=menu.flatMap(c=>c.items),item=name=>{const m=all.find(m=>m.ko===name);if(!m?.price)throw Error('Current menu price required: '+name);return m};
 const photo=file=>'/assets/menu-book-additions/'+file;
 const price=(name,cls='')=>{const m=item(name);return `<span class="price ${cls}" data-price-source="${esc(name)}" data-price-value="${esc(m.price)}">${m.price.startsWith('S ')?m.price.split(' · ').map(s=>`<span>${esc(s)} <small>฿</small></span>`).join(''):esc(m.price)+' <small>฿</small>'}</span>`};
 const lines=(ko,en,th,cls='')=>`<div class="${cls}"><div lang="ko">${ko}</div><div lang="en" class="english">${en}</div><div lang="th" class="thai">${th}</div></div>`;
 const logo=`<img class="logo" src="/assets/myeongga-calligraphy-gold.svg" alt="명가">`;
 const foot=n=>`<footer class="page-foot"><span>MYEONG GA · ADDITIONAL MENU SAMPLE</span><span>연출 이미지 · ${String(n).padStart(2,'0')}</span></footer>`;
 const heading=p=>`<header class="list-heading">${lines(esc(p.ko),esc(p.en),esc(p.th))}</header>`;
 const menuRow=(name,{thumb=true}={})=>{const m=item(name);return `<div class="menu-row ${thumb?'':'no-thumb'}" data-menu="${esc(name)}">${thumb?`<img class="round-photo" src="${photo(thumbs[name])}" alt="${esc(m.ko)}">`:''}${lines(esc(m.ko),esc(m.en),esc(m.th),'menu-name')}${price(name)}</div>`};
 const tag=`<span class="proof-tag">추가 메뉴 샘플</span>`;
 const visual=(p,cls='')=>`<div class="visual ${cls}"><img src="${photo(p.image)}" alt="${esc(p.ko)} · AI 연출 이미지"></div>`;
 const sheets=[];
 {
  const p=additions[0];sheets.push(`${visual(p,'hero-photo')}${logo}${tag}<div class="hero-copy opening-copy"><h1 lang="ko">숯불 위에 담은<br>명가의 정성</h1><p class="subtitle" lang="en">${p.en}</p><p class="thai subtitle" lang="th">${p.th}</p><div class="gold-rule"></div><p class="lead" lang="ko">좋은 고기를 숯불에 굽는 일,<br>그 단순한 일을 제대로 합니다.<br>중요한 자리에 어울리는 한식당, 명가입니다.</p><p class="body-en" lang="en">Good meat, carefully grilled over charcoal.<br>Myeongga is a Korean restaurant for the occasions that matter.</p><p class="thai body-th" lang="th">ย่างเนื้ออย่างใส่ใจบนเตาถ่าน<br>มยองกา ร้านอาหารเกาหลีสำหรับมื้อสำคัญของคุณ</p></div>${foot(1)}`);
 }
 {
  const p=additions[1];sheets.push(`${visual(p,'rib-photo')}${logo}${tag}<div class="hero-copy rib-copy"><div class="hero-name">${lines(`<h1>${p.ko}</h1>`,p.en,p.th)}${price('생갈비','hero-price')}</div><div class="gold-rule"></div><p class="lead" lang="ko">양념 없이 고기 본연의 맛으로.<br>뼈째 숯불에 올려 겉은 고소하게,<br>속은 촉촉하게 구워 드립니다.</p><p class="body-en" lang="en">Unmarinated, to let the beef speak for itself.<br>Grilled bone-in over charcoal for a savoury crust and a juicy centre.</p><p class="thai body-th" lang="th">ไม่หมักซอส เพื่อให้ได้รสเนื้อแท้ ๆ<br>ย่างติดกระดูกบนเตาถ่าน ให้ด้านนอกหอมและด้านในฉ่ำ</p><aside class="pairing"><strong>함께 즐기기 좋은 메뉴</strong><span>${['등심','안창살','갈비살'].map(n=>`${esc(n)} ${price(n)}`).join('<i>·</i>')}</span></aside></div>${foot(2)}`);
 }
 {
  const p=additions[2],steps=[['①','숯불구이','Begin with charcoal-grilled beef','เริ่มด้วยเนื้อย่างเตาถ่าน',['등심','생갈비','안창살']],['②','곁들임','Add a little variety','เติมรสชาติด้วยจานเคียง',['육회','된장찌개']],['③','마무리','Finish with cold noodles','ปิดท้ายด้วยบะหมี่เย็น',['물냉면','비빔냉면']]];
  sheets.push(`${visual(p,'table-photo')}${logo}${tag}<div class="table-copy">${heading(p)}<div class="steps">${steps.map(([n,ko,en,th,names])=>`<section class="step"><span class="step-number">${n}</span>${lines(`<h2>${ko}</h2>`,en,th)}<ul>${names.map(name=>`<li><span>${name}</span>${price(name)}</li>`).join('')}</ul></section>`).join('')}</div></div>${foot(3)}`);
 }
 {
  const p=additions[3];sheets.push(`${visual(p,'split-photo lunch-photo')}${logo}${tag}<div class="split-copy lunch-copy">${heading(p)}<p class="lunch-time">점심 시간 <b>[사장님 확인]</b></p><section class="feature-set"><div class="feature-top"><img class="round-photo" src="${photo(p.image)}" alt="불고기 한상 연출 이미지">${lines('<h2>불고기 한상</h2>','Bulgogi Lunch Set','ชุดบูลโกกิ')}<span class="pending">가격<br>[사장님 확인]</span></div><p lang="ko">불고기 + 된장찌개 + 공깃밥<br>(또는 물냉면) · 구성 [사장님 확인]</p><p class="english" lang="en">Bulgogi + soybean paste stew + rice<br>(or cold noodles) · Set to be confirmed</p><p class="thai" lang="th">บูลโกกิ + ซุปเต้าเจี้ยว + ข้าว<br>(หรือบะหมี่เย็น) · รอยืนยันชุดและราคา</p></section><div class="menu-list">${lunch.map(n=>menuRow(n)).join('')}</div><p class="list-note">※ 점심특선 구성과 시간은 매장 사정에 따라 바뀔 수 있습니다.<br><span lang="en">Lunch set details and hours may vary.</span><br><span class="thai" lang="th">ชุดอาหารกลางวันและเวลาอาจเปลี่ยนแปลงได้</span></p></div>${foot(4)}`);
 }
 {
  const p=additions[4];sheets.push(`${visual(p,'split-photo dishes-photo')}${logo}${tag}<div class="split-copy dishes-copy">${heading(p)}<div class="menu-list">${dishes.map(n=>menuRow(n)).join('')}</div></div>${foot(5)}`);
 }
 {
  const p=additions[5];sheets.push(`${visual(p,'split-photo spirits-photo')}${logo}${tag}<div class="split-copy spirits-copy">${heading(p)}<div class="menu-list">${spirits.map(n=>{const m=item(n);return `<div class="menu-row no-thumb" data-menu="${esc(n)}">${lines(esc(m.ko),esc(m.en),esc(m.th),'menu-name')}${price(n)}${n.startsWith('화요')?'<span class="bottle-pending">개별 사진 준비 중</span>':''}</div>`}).join('')}</div><p class="list-note">상표 없는 연출 사진 · 화요 개별 병 사진 준비 중<br><span lang="en">Unlabelled still life · Hwayo bottle photos pending</span><br><span class="thai" lang="th">ภาพจัดฉากไม่มีฉลาก · รอภาพขวดฮวาโย</span></p></div>${foot(6)}`);
 }
 return sheets.map((content,i)=>`<article class="sheet" data-addition="${additions[i].id}" aria-label="추가 ${i+1}. ${additions[i].ko}"><div class="trim">${content}</div></article>`).join('\n');
}
