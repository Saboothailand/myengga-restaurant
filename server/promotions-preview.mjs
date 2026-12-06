// Adapted from the owner-supplied Myeongga Course & Set.html (2026-12-06).
const template=`<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>명가 Course &amp; Set</title>
<meta name="robots" content="noindex,nofollow"><style>
/* VOICE occasion, warm and appetising but premium, like the restaurant itself
   IDEA a Korean BBQ house's wall menu board, black lacquer with ember light
   PICTURE a charcoal grill seen from above, meat sizzling, ember glow
   COLOUR lacquer black ground, rice-paper ink, ember red accent, celadon support
   TYPE Noto Serif KR display + Noto Sans KR / Thai text
   LAYOUT grill band on top, title in its quiet corner; tier trio row; then grouped set rows; phone stacks */
:root{color-scheme:dark;--bg:#0f0d0c;--panel:#1a1716;--line:#3a3330;--ink:#f3ede4;--soft:#b9aea2;--ember:#e2492f;--cel:#8fb9a8}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Noto Sans KR","Noto Sans Thai",system-ui,sans-serif;overflow-x:clip}
.band{padding:clamp(28px,4vw,56px) max(5vw,16px)}
.wrap{max-width:1240px;margin:0 auto}
h1,h2,.nm{font-family:"Noto Serif KR",serif;letter-spacing:-.02em;line-height:1.1}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style>
<style>
@font-face{font-family:MGSerif;src:url('/assets/menu-myeongjo.ttf') format('truetype');font-display:swap}
:root{--bg:#22221f;--panel:#2c2923;--line:#66573f;--ink:#f5eedf;--soft:#c6bba7;--ember:#d4b67a;--cel:#d4b67a}
html{scroll-behavior:smooth;scroll-padding-top:80px}body{font-family:"Noto Sans Thai",system-ui,sans-serif}h1,h2,.nm,.now{font-family:MGSerif,Georgia,serif}.hero{height:440px}.hero-photo{width:100%;height:100%;object-fit:cover;object-position:center 58%}.hero-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,9,8,.94),rgba(10,9,8,.6) 45%,rgba(10,9,8,.08)),linear-gradient(0deg,rgba(10,9,8,.5),transparent)}.promotion-logo{position:absolute;left:max(5vw,16px);top:40px;width:165px;height:auto}.hcopy{bottom:45px;max-width:700px}.hcopy h1{font-size:clamp(32px,4.5vw,54px);font-weight:400;color:#f8f1df}.hcopy p{max-width:530px;line-height:1.7}.langs button[aria-pressed=true]{color:#201b13}.promotion-jump{display:flex;gap:22px;align-items:center;flex-wrap:wrap;padding:18px max(5vw,16px);background:#191917;border-bottom:1px solid var(--line)}.promotion-jump a{color:var(--soft);font:13px/1.5 Georgia,serif;text-decoration:none}.promotion-jump a:hover{color:var(--ember)}.promotion-jump button{margin-left:auto;color:var(--ink);background:transparent;border:1px solid var(--line);padding:10px 18px;cursor:pointer;font:inherit;font-size:13px}.card{padding:0;border-radius:3px;overflow:hidden;gap:0}.card.rec{border:1px solid var(--ember);box-shadow:0 0 0 3px #d4b67a20}.card-copy{padding:24px;display:flex;flex-direction:column;gap:13px;flex:1}.tag{border-radius:0;letter-spacing:.08em;font-size:12px}.rec .tag{color:#231e16}.nm{font-weight:400;font-size:26px;line-height:1.4}.alt{font-size:12px;line-height:1.65}.comp{font-size:14px;line-height:1.8}.line{line-height:1.65}.now{font-weight:400;font-size:36px;color:var(--ember)}.price{padding-top:18px;margin-top:auto;gap:9px}.was{font-size:12px}.off{font-size:12px;border-radius:2px;color:#201b13}.saving{display:block;width:100%;font-size:12px;color:var(--cel)}.dish-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;background:#161614}.dish-gallery figure{margin:0;position:relative;height:92px;overflow:hidden}.dish-gallery .dish-primary{grid-column:1/-1;height:240px}.dish-gallery img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}.dish-gallery figure:hover img{transform:scale(1.035)}.dish-gallery figcaption{position:absolute;bottom:0;left:0;right:0;padding:15px 7px 5px;background:linear-gradient(transparent,#000c);color:white;font-size:10px;line-height:1.3}.dish-gallery:has(figure:only-child) .dish-primary{height:300px}.tiers .dish-primary{height:265px}.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.tiers{gap:24px}.band{padding-top:50px;padding-bottom:50px}h2{color:var(--ember);font-weight:400;font-size:30px}.lead{line-height:1.8}.box{border-radius:3px;padding:26px}.box li{padding:7px 0;line-height:1.8}.up{padding:15px 0}.up b{color:var(--ember)}.review-note{margin:0 auto 40px;padding:24px;border:1px dashed var(--line);color:var(--soft);font-size:13px;line-height:1.8}.review-note strong{color:var(--ember)}button:focus-visible,a:focus-visible{outline:2px solid #efdba6;outline-offset:4px}
@media(max-width:860px){.tiers{grid-template-columns:1fr}.grid{grid-template-columns:1fr}.hero{height:390px}.hero-photo{object-position:65% center}.promotion-logo{width:135px;top:75px}.langs{top:16px}.promotion-jump{gap:14px;padding:15px 16px}.promotion-jump a{font-size:11px}.promotion-jump button{margin-left:0}.hcopy{bottom:28px}.card-copy{padding:22px}.review-note{margin:0 16px 25px}.dish-gallery .dish-primary,.tiers .dish-primary{height:280px}}
@media print{.langs,.promotion-jump,.review-note{display:none!important}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}.hero{height:220px}.promotion-logo{top:25px}.hcopy{bottom:20px}.hcopy h1{font-size:30px}.tiers,.grid{display:block}.card{break-inside:avoid;margin-bottom:18px}.dish-gallery .dish-primary,.tiers .dish-primary{height:180px}.band{padding:20px 0}.wrap{max-width:100%}.card-copy{padding:18px}.box{break-inside:avoid}@page{size:A4;margin:12mm}}
</style><style>@font-face{font-family:"Noto Sans Thai";src:url("/fonts/print/noto-sans-thai-thai-400-normal.woff2") format("woff2");font-weight:400;font-display:swap}@font-face{font-family:"Noto Sans Thai";src:url("/fonts/print/noto-sans-thai-thai-700-normal.woff2") format("woff2");font-weight:700;font-display:swap}@font-face{font-family:"Noto Sans KR";src:url("/fonts/print/noto-sans-kr-korean-400-normal.woff2") format("woff2");font-weight:400;font-display:swap}@font-face{font-family:"Noto Sans KR";src:url("/fonts/print/noto-sans-kr-korean-700-normal.woff2") format("woff2");font-weight:700;font-display:swap}@font-face{font-family:"Noto Sans";src:url("/fonts/print/noto-sans-latin-400-normal.woff2") format("woff2");font-weight:400;font-display:swap}@font-face{font-family:"Noto Sans";src:url("/fonts/print/noto-sans-latin-700-normal.woff2") format("woff2");font-weight:700;font-display:swap}body{font-family:"Noto Sans","Noto Sans KR","Noto Sans Thai",sans-serif}.dish-gallery{display:block}.dish-gallery .dish-primary{height:265px}.dish-thumbs{display:flex;overflow-x:auto;gap:2px;scrollbar-color:#8f7951 #201e19;scrollbar-width:thin}.dish-thumbs figure{flex:0 0 33%;height:95px}.dish-gallery:has(figure:only-child) .dish-primary{height:265px}.dish-gallery figcaption{font-family:"Noto Sans KR","Noto Sans Thai",sans-serif} @media(max-width:860px){.dish-gallery .dish-primary{height:280px}}</style><style>.off{display:none!important}body.show-discount .off{display:inline-block!important}.promotion-jump .discount-toggle{margin-left:auto}.promotion-jump .discount-toggle+button{margin-left:0}@media print{body.show-discount .off{display:none!important}}</style></head>
<body>

<style>
.hero{position:relative;height:clamp(260px,34vw,380px);overflow:hidden;border-bottom:1px solid var(--line)}
.hero svg{position:absolute;inset:0;width:100%;height:100%}
.hcopy{position:absolute;left:max(5vw,16px);bottom:28px;max-width:min(560px,90%)}
.hcopy h1{font-size:clamp(34px,5vw,52px);margin:0 0 8px;font-weight:900}
.hcopy p{margin:0;color:var(--soft);font-size:16px}
.langs{position:absolute;right:max(5vw,16px);top:20px;display:flex;gap:6px}
.langs button{min-height:44px;min-width:56px;padding:0 14px;border-radius:22px;border:1px solid var(--line);background:rgba(15,13,12,.75);color:var(--ink);font:700 15px "Noto Sans KR","Noto Sans Thai",sans-serif;cursor:pointer}
.langs button[aria-pressed=true]{background:var(--ember);border-color:var(--ember)}
.langs button:focus-visible{outline:2px solid var(--cel);outline-offset:2px}
.spark{animation:rise 2.6s ease-in infinite}
@keyframes rise{from{transform:translateY(0);opacity:.9}to{transform:translateY(-60px);opacity:0}}
</style>
<header class="hero">
  <img class="hero-photo" src="/assets/beef-grill-v2.jpg" alt="명가 숯불구이"><div class="hero-shade"></div><img class="promotion-logo" src="/assets/myeongga-calligraphy-gold.svg?v=2" alt="명가">
  <div class="langs" role="group" aria-label="Language">
    <button id="l-ko" data-l="ko" aria-pressed="true">한국어</button>
    <button id="l-en" data-l="en" aria-pressed="false">EN</button>
    <button id="l-th" data-l="th" aria-pressed="false">ไทย</button>
  </div>
  <div class="hcopy">
    <h1 id="t-title">명가 Course &amp; Set</h1>
    <p id="t-sub">숯불 위의 명가를 코스와 세트로. 모든 가격은 바트입니다.</p>
  </div>
</header>

<style>
.tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:stretch}
.card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:22px;display:flex;flex-direction:column;gap:10px;position:relative}
.card.rec{border:2px solid var(--ember);box-shadow:0 0 0 6px rgba(226,73,47,.12)}
.tag{display:inline-block;align-self:flex-start;font-size:13px;font-weight:700;padding:3px 10px;border-radius:12px;background:#2a2421;color:var(--soft)}
.rec .tag{background:var(--ember);color:#fff}
.nm{font-size:clamp(24px,2.4vw,30px);font-weight:900;margin:0}
.alt{font-size:13px;color:var(--soft);line-height:1.45}
.line{color:var(--cel);font-size:15px;margin:0}
.comp{font-size:15px;color:var(--ink);margin:0;opacity:.92}
.price{margin-top:auto;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;padding-top:10px;border-top:1px dashed var(--line)}
.now{font-family:"Noto Serif KR",serif;font-size:34px;font-weight:900;white-space:nowrap}
.was{color:var(--soft);text-decoration:line-through;white-space:nowrap;font-size:15px}
.off{margin-left:auto;background:var(--ember);color:#fff;font-weight:700;border-radius:10px;padding:2px 10px;white-space:nowrap;font-size:15px}
.meta{font-size:13px;color:var(--soft)}
h2{font-size:clamp(24px,3vw,32px);margin:0 0 6px}
.lead{color:var(--soft);margin:0 0 20px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}
@media(max-width:860px){.tiers{grid-template-columns:minmax(0,1fr)}}
</style>
<nav class="promotion-jump" aria-label="프로모션 섹션"><a href="#tiers-section">01 · Charcoal Courses</a><a href="#group-section">02 · Gathering & Pairing</a><a href="#light-section">03 · Lunch & Casual</a><a href="#choices-section">04 · Choices & Upgrades</a><button type="button" class="discount-toggle" aria-pressed="false" onclick="const visible=document.body.classList.toggle('show-discount');this.setAttribute('aria-pressed',String(visible));this.textContent=visible?'할인율 숨기기 · 관리자':'할인율 확인 · 관리자'">할인율 확인 · 관리자</button><button type="button" onclick="window.print()">인쇄 / PDF</button></nav><main>
  <section class="band" id="tiers-section"><div class="wrap">
    <h2 id="t-tier">2인 고기 세트</h2>
    <p class="lead" id="t-tierlead">고기 + 찌개 + 냉면 + 밥까지 한 번에. 가운데가 명가 추천입니다.</p>
    <div class="tiers" id="tiers"></div>
  </div></section>

  <section class="band" id="group-section" style="padding-top:0"><div class="wrap">
    <h2 id="t-group">여럿이, 그리고 한잔</h2>
    <p class="lead" id="t-grouplead">모임과 술자리를 위한 세트입니다.</p>
    <div class="grid" id="g-group"></div>
  </div></section>

  <section class="band" id="light-section" style="padding-top:0"><div class="wrap">
    <h2 id="t-light">점심과 가볍게</h2>
    <p class="lead" id="t-lightlead">평일 점심 정식, 처음 오신 분, 분식이 당길 때.</p>
    <div class="grid" id="g-light"></div>
  </div></section>

<style>
.opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px}
.box{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:20px}
.box h3{margin:0 0 10px;font-size:18px}
.box ul{margin:0;padding-left:1.1em}
.box li{margin:4px 0}
.up{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line)}
.up:last-child{border-bottom:0}
.up b{white-space:nowrap;color:var(--ember)}
.note{font-size:13px;color:var(--soft);margin-top:20px}
footer{border-top:1px solid var(--line)}
</style>
  <section class="band" style="padding-top:0"><div class="wrap">
    <div class="opts" id="choices-section">
      <div class="box"><h3 id="t-choose">고르는 메뉴 (추가금 없음)</h3><ul id="choose"></ul></div>
      <div class="box"><h3 id="t-upg">업그레이드</h3><div id="upg"></div></div>
    </div>
    <p class="note" id="t-note">세트명·구성·가격은 확정 전 시안입니다. 다른 할인·쿠폰과 함께 쓸 수 없습니다.</p>
  </div></section>
</main>
<aside class="review-note wrap"><strong>관리자 검토용 · Draft for review</strong><p>첨부 Course & Set의 11종과 3개 언어를 유지한 시안입니다. 실제 주문·가격·할인은 변경하지 않습니다. 사진은 사이트 메뉴 원본을 사용하며, 선택 메뉴는 대표 사진입니다.</p><p>확인 사항: 소맥 단품 합계 550바트 · 점심 판매 시간 · 음료 선택 범위 · 원가와 최종 판매 승인. 구성 고기 변경 불가. 자동 계산한 할인율은 반올림 표기입니다.</p></aside><footer class="band"><div class="wrap meta">명가 Myeongga · myengga.m31.app</div></footer>

<script>
{
const T={
 ko:{title:"명가 Course & Set",sub:"숯불 위의 명가를 코스와 세트로. 모든 가격은 바트입니다.",tier:"2인 숯불 코스",tierlead:"숯불구이에 찌개, 냉면, 밥까지 이어지는 한 상. Signature가 명가 추천입니다.",group:"Gathering & Pairing",grouplead:"모임을 위한 코스와 한국 술 페어링입니다.",light:"Lunch & Casual",lightlead:"평일 점심 정식, 처음 오신 분을 위한 코스, 가벼운 분식.",choose:"고르는 메뉴 (추가금 없음)",upg:"업그레이드",note:"세트명·구성·가격은 확정 전 시안입니다. 다른 할인·쿠폰과 함께 쓸 수 없습니다.",was:"단품",rec:"명가 추천",tiers:["Classic","Signature · 명가 추천","Prestige"],min2:"2인부터",min4:"4인부터",lunch:"평일 점심",withset:"세트 주문 시",any:"누구나",
  ch:["찌개: 된장찌개 · 김치찌개 · 순두부찌개 중 1","냉면: 물냉면 · 비빔냉면 중 1","음료(찌개 정식): 콜라 · 사이다 · 소다 · 둥굴레차 중 1"],
  up:[["물냉면 → 회냉면","+80"],["기본 찌개 → 해물된장","+130"],["공깃밥 → 알밥 (1개당)","+270"]]},
 en:{title:"Myeongga Course & Set",sub:"Myeongga over charcoal, served as courses and sets. Prices in Thai baht.",tier:"Charcoal Courses for Two",tierlead:"Charcoal-grilled meat followed by stew, cold noodles and rice. Signature is our pick.",group:"Gathering & Pairing",grouplead:"Courses for gatherings and Korean drink pairings.",light:"Lunch & Casual",lightlead:"Weekday lunch, a course for first-timers, and Korean street food.",choose:"Your choice (no extra charge)",upg:"Upgrades",note:"Names, items and prices are a draft. Cannot be combined with other discounts or coupons.",was:"à la carte",rec:"Our pick",tiers:["Classic","Signature · Our pick","Prestige"],min2:"From 2 people",min4:"From 4 people",lunch:"Weekday lunch",withset:"With a set",any:"Anyone",
  ch:["Stew: soybean, kimchi or soft tofu","Cold noodles: in broth or spicy mixed","Drink (stew lunch): cola, sprite, soda or barley tea"],
  up:[["Cold noodles → raw fish cold noodles","+80"],["Stew → seafood soybean stew","+130"],["Rice → fish roe rice (each)","+270"]]},
 th:{title:"มยองกา คอร์ส & เซ็ต",sub:"มยองกาบนเตาถ่าน ในแบบคอร์สและเซ็ต ราคาเป็นบาท",tier:"คอร์สย่างถ่าน 2 ท่าน",tierlead:"เนื้อย่างถ่าน ตามด้วยซุป บะหมี่เย็น และข้าว ซิกเนเจอร์คือเมนูแนะนำ",group:"Gathering & Pairing",grouplead:"คอร์สสำหรับงานเลี้ยงและเครื่องดื่มเกาหลีที่เข้าคู่กัน",light:"Lunch & Casual",lightlead:"ชุดกลางวันวันธรรมดา คอร์สสำหรับมาครั้งแรก และสตรีทฟู้ดเกาหลี",choose:"เลือกได้ (ไม่มีค่าใช้จ่ายเพิ่ม)",upg:"อัปเกรด",note:"ชื่อชุด รายการ และราคาเป็นฉบับร่าง ใช้ร่วมกับส่วนลดหรือคูปองอื่นไม่ได้",was:"ราคาปกติ",rec:"เมนูแนะนำ",tiers:["คลาสสิก","ซิกเนเจอร์ · แนะนำ","เพรสทีจ"],min2:"ตั้งแต่ 2 ท่าน",min4:"ตั้งแต่ 4 ท่าน",lunch:"กลางวันวันธรรมดา",withset:"สั่งพร้อมชุด",any:"ทุกคน",
  ch:["ซุปจิเกะ: เต้าเจี้ยว กิมจิ หรือเต้าหู้อ่อน เลือก 1","บะหมี่เย็น: แบบน้ำ หรือแบบคลุกซอส เลือก 1","เครื่องดื่ม (ชุดจิเกะ): โคล่า สไปรท์ โซดา หรือชาข้าวบาร์เลย์"],
  up:[["บะหมี่เย็น → บะหมี่เย็นปลาดิบ","+80"],["ซุป → ซุปเต้าเจี้ยวทะเล","+130"],["ข้าวสวย → ข้าวไข่ปลา (ต่อถ้วย)","+270"]]}
};
const S=[
 {id:"P2",grp:"tier",ti:0,was:1250,now:1090,min:"min2",
  n:{ko:"Classic 삼겹 코스 (2인)",en:"Classic Pork Course for Two",th:"คลาสสิก พอร์ค คอร์ส 2 ท่าน"},
  l:{ko:"숯불에 구운 두툼한 삼겹살, 가장 한국적인 저녁",en:"Thick-cut pork belly over charcoal, the classic Korean dinner",th:"หมูสามชั้นหนานุ่มย่างบนถ่าน มื้อเย็นแบบเกาหลีแท้"},
  c:{ko:"삼겹살 2인분 · 찌개 택1 · 냉면 택1 · 공깃밥 2",en:"Pork belly ×2 · stew (pick 1) · cold noodles (pick 1) · rice ×2",th:"หมูสามชั้น 2 ที่ · ซุปจิเกะ (เลือก 1) · บะหมี่เย็น (เลือก 1) · ข้าวสวย 2"}},
 {id:"B2",grp:"tier",ti:1,rec:1,was:1940,now:1690,min:"min2",
  n:{ko:"Signature 갈비 코스 (2인)",en:"Signature Galbi Course for Two",th:"ซิกเนเจอร์ คัลบี คอร์ส 2 ท่าน"},
  l:{ko:"명가가 가장 자신 있는 갈비, 두 가지 방식으로",en:"Our finest galbi, served two ways",th:"คัลบีที่ดีที่สุดของเรา เสิร์ฟสองแบบ"},
  c:{ko:"갈비살 · 양념갈비 · 찌개 택1 · 냉면 택1 · 공깃밥 2",en:"Beef rib finger · marinated galbi · stew (pick 1) · cold noodles (pick 1) · rice ×2",th:"เนื้อซี่โครง · คัลบีหมัก · ซุปจิเกะ (เลือก 1) · บะหมี่เย็น (เลือก 1) · ข้าวสวย 2"}},
 {id:"PR2",grp:"tier",ti:2,was:2750,now:2390,min:"min2",
  n:{ko:"Prestige 명가 코스 (2인)",en:"Prestige Course for Two",th:"เพรสทีจ คอร์ส 2 ท่าน"},
  l:{ko:"등심·생갈비·육회, 특별한 날을 위한 구성",en:"Sirloin, fresh galbi and beef tartare for a special evening",th:"สันนอก คัลบีสด และยุกฮเว สำหรับค่ำคืนพิเศษ"},
  c:{ko:"등심 · 생갈비 · 육회 · 찌개 택1 · 냉면 택1 · 공깃밥 2 · 아이스크림 2",en:"Sirloin · fresh galbi · beef tartare · stew · cold noodles · rice ×2 · ice cream ×2",th:"สันนอก · คัลบีสด · ยุกฮเว · ซุปจิเกะ · บะหมี่เย็น · ข้าวสวย 2 · ไอศกรีม 2"}},
 {id:"F4",grp:"group",was:3780,now:3190,min:"min4",
  n:{ko:"Grand Table 4인 코스",en:"Grand Table Course for Four",th:"แกรนด์เทเบิล คอร์ส 4 ท่าน"},
  l:{ko:"모임의 중심이 되는 넉넉한 한 상",en:"A generous table for gatherings",th:"โต๊ะใหญ่จัดเต็มสำหรับงานเลี้ยง"},
  c:{ko:"삼겹살 2인분 · 양념갈비 · 차돌박이 · 파전 · 부대찌개 · 물냉면 2 · 공깃밥 4 · 아이스크림 4",en:"Pork belly ×2 · marinated galbi · beef brisket · pajeon · army stew · cold noodles ×2 · rice ×4 · ice cream ×4",th:"หมูสามชั้น 2 ที่ · คัลบีหมัก · เนื้อชาดล · พาจอน · บูเดจิเกะ · บะหมี่เย็น 2 · ข้าวสวย 4 · ไอศกรีม 4"}},
 {id:"SJ2",grp:"group",was:600,now:500,min:"withset",
  n:{ko:"Soju Pairing (2병)",en:"Soju Pairing ×2",th:"โซจู แพร์ริ่ง 2 ขวด"},
  l:{ko:"Grand Table 코스와 함께하는 소주 두 병",en:"Two bottles of soju to pair with the Grand Table",th:"โซจู 2 ขวด คู่กับแกรนด์เทเบิล"},
  c:{ko:"소주 2병",en:"Soju ×2",th:"โซจู 2 ขวด"}},
 {id:"D1",grp:"group",was:650,now:550,min:"any",
  n:{ko:"막걸리 & 전 Pairing",en:"Makgeolli & Jeon Pairing",th:"มักกอลลี & จอน แพร์ริ่ง"},
  l:{ko:"고소한 전과 부드러운 막걸리의 오랜 짝",en:"A time-honored pairing of savory jeon and makgeolli",th:"คู่ขวัญดั้งเดิม จอนหอมกรุ่นกับมักกอลลี"},
  c:{ko:"파전 · 막걸리",en:"Green onion pancake · makgeolli",th:"พาจอน · มักกอลลี"}},
 {id:"SM",grp:"group",was:550,now:450,min:"withset",
  n:{ko:"소맥 Pairing",en:"Somaek Pairing",th:"โซแมก แพร์ริ่ง"},
  l:{ko:"소주와 맥주, 한국식 건배의 정석",en:"Soju and beer, the Korean way to toast",th:"โซจูกับเบียร์ สูตรชนแก้วแบบเกาหลี"},
  c:{ko:"소주 · 카스",en:"Soju · Cass beer",th:"โซจู · เบียร์ Cass"}},
 {id:"L1",grp:"light",was:680,now:550,min:"lunch",
  n:{ko:"명가 Lunch · 냉면 & 떡갈비",en:"Lunch Set · Naengmyeon & Tteokgalbi",th:"ชุดกลางวัน บะหมี่เย็น & ต็อกคัลบี"},
  l:{ko:"시원한 냉면과 숯불 떡갈비",en:"Chilled noodles with a charcoal-grilled galbi patty",th:"บะหมี่เย็นกับต็อกคัลบีย่างถ่าน"},
  c:{ko:"냉면 택1 · 떡갈비",en:"Cold noodles (pick 1) · grilled galbi patty",th:"บะหมี่เย็น (เลือก 1) · ต็อกคัลบี"}},
 {id:"L2",grp:"light",was:490,now:390,min:"lunch",
  n:{ko:"명가 Lunch · 찌개 정식",en:"Lunch Set · Jjigae Table",th:"ชุดกลางวัน จิเกะ"},
  l:{ko:"정성껏 끓인 찌개와 김밥, 음료",en:"Slow-simmered stew with kimbap and a drink",th:"ซุปจิเกะเคี่ยวนาน คิมบับ และเครื่องดื่ม"},
  c:{ko:"찌개 택1 · 김밥 · 음료",en:"Stew (pick 1) · kimbap · drink",th:"ซุปจิเกะ (เลือก 1) · คิมบับ · เครื่องดื่ม"}},
 {id:"K2",grp:"light",was:1380,now:1190,min:"min2",
  n:{ko:"Korean Discovery 코스 (2인)",en:"Korean Discovery Course for Two",th:"ดิสคัฟเวอรี่ คอร์ส อาหารเกาหลี 2 ท่าน"},
  l:{ko:"불고기·비빔밥·잡채·떡볶이로 만나는 한식",en:"Bulgogi, bibimbap, japchae and tteokbokki: a first taste of Korea",th:"บุลโกกิ บิบิมบับ จับแช และต็อกบกกี รสชาติเกาหลีครั้งแรก"},
  c:{ko:"불고기 · 비빔밥 · 잡채 · 떡볶이",en:"Bulgogi · bibimbap · japchae · tteokbokki",th:"บุลโกกิ · บิบิมบับ · จับแช · ต็อกบกกี"}},
 {id:"S1",grp:"light",was:750,now:620,min:"any",
  n:{ko:"Seoul Street 분식 세트",en:"Seoul Street Set",th:"ชุดโซลสตรีท"},
  l:{ko:"서울 골목의 맛을 그대로",en:"The flavors of Seoul's backstreets",th:"รสชาติตรอกซอยโซล"},
  c:{ko:"치즈떡볶이 · 김밥 · 떡라면",en:"Cheese tteokbokki · kimbap · rice-cake ramyeon",th:"ต็อกบกกีชีส · คิมบับ · รามยอนต็อก"}}
];
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const fmt=n=>n.toLocaleString("en-US");
const others=l=>["ko","en","th"].filter(x=>x!==l);
const card=(s,l)=>{const t=T[l];const pct=((s.was-s.now)/s.was*100).toFixed(0);
 const tag=s.grp==="tier"?t.tiers[s.ti]:t[s.min];
 return \`<article class="card\${s.rec?" rec":""}" lang="\${l}" data-set="\${s.id}">
 <div class="dish-gallery">\${(PHOTO_DATA[s.id]||[]).map((p,i)=>\`\${i===1?'<div class="dish-thumbs">':''}<figure class="\${i===0?"dish-primary":""}"><img src="\${esc(p.src)}" alt="\${esc(p[l]||p.ko)}" loading="lazy" width="640" height="440"><figcaption>\${esc(p[l]||p.ko)}</figcaption></figure>\`).join("")}\${(PHOTO_DATA[s.id]||[]).length>1?"</div>":""}</div><div class="card-copy">
  <span class="tag">\${esc(tag)}</span>
  <h3 class="nm">\${esc(s.n[l])}</h3>
  <div class="alt">\${others(l).map(o=>esc(s.n[o])).join("<br>")}</div>
  <p class="line">\${esc(s.l[l])}</p>
  <p class="comp">\${esc(s.c[l])}</p>
  <div class="price"><span class="now">฿\${fmt(s.now)}</span><span class="was">\${esc(t.was)} ฿\${fmt(s.was)}</span><span class="off">−\${pct}%</span><span class="saving">\${l==="ko"?"절약":l==="th"?"ประหยัด":"Save"} ฿\${fmt(s.was-s.now)}</span></div></div>
 </article>\`};
const PHOTO_DATA=__PROMOTION_PHOTOS__;
let lang="ko";
try{lang=localStorage.getItem("mg-promotion-lang")||"ko"}catch(e){}
const render=()=>{if(!T[lang])lang="ko";const t=T[lang];document.documentElement.lang=lang;
 for(const k of ["title","sub","tier","tierlead","group","grouplead","light","lightlead","choose","upg","note"]){const el=document.getElementById("t-"+k);if(el)el.textContent=t[k]}
 document.getElementById("tiers").innerHTML=S.filter(s=>s.grp==="tier").map(s=>card(s,lang)).join("");
 document.getElementById("g-group").innerHTML=S.filter(s=>s.grp==="group").map(s=>card(s,lang)).join("");
 document.getElementById("g-light").innerHTML=S.filter(s=>s.grp==="light").map(s=>card(s,lang)).join("");
 document.getElementById("choose").innerHTML=t.ch.map(x=>\`<li>\${esc(x)}</li>\`).join("");
 document.getElementById("upg").innerHTML=t.up.map(([a,b])=>\`<div class="up"><span>\${esc(a)}</span><b>\${esc(b)}</b></div>\`).join("");
 for(const b of document.querySelectorAll(".langs button"))b.setAttribute("aria-pressed",String(b.dataset.l===lang));
};
for(const b of document.querySelectorAll(".langs button"))b.addEventListener("click",()=>{lang=b.dataset.l;try{localStorage.setItem("mg-promotion-lang",lang)}catch(e){}render()});
render();
}
</script>
</body>
</html>
`;
const dishes={"P2": ["삼겹살", "된장찌개", "물냉면", "공깃밥"], "B2": ["갈비살", "양념갈비", "김치찌개", "물냉면", "공깃밥"], "PR2": ["등심", "생갈비", "육회", "순두부찌개", "물냉면", "공깃밥", "아이스크림"], "F4": ["양념갈비", "삼겹살", "차돌박이", "파전", "부대찌개", "물냉면", "공깃밥", "아이스크림"], "SJ2": ["소주"], "D1": ["파전", "막걸리"], "SM": ["소주", "맥주"], "L1": ["물냉면", "떡갈비"], "L2": ["김치찌개", "김밥", "소다"], "K2": ["불고기", "비빔밥", "잡채", "떡볶이"], "S1": ["치즈떡볶이", "김밥", "떡라면"]};
export function buildPromotionPreview(menu, options={}){
 const items=menu.flatMap(category=>category.items||[]);
 const photos=Object.fromEntries(Object.entries(dishes).map(([id,names])=>[id,names.map(name=>{
  const item=items.find(item=>item.ko===name);
  if(!item)return null;
  const raw=String(item.image||'');
  const src=raw.startsWith('/')?raw:'/'+raw;
  if(!/^\/(?:assets|media)\/[a-zA-Z0-9_./%-]+$/.test(src)||src.includes('..'))return null;
  return {src,ko:item.ko,en:item.en||item.ko,th:item.th||item.ko};
 }).filter(Boolean)]));
 let html=template.replace('__PROMOTION_PHOTOS__',JSON.stringify(photos).replace(/</g,'\\u003c'));
 if(options.admin===false)html=html.replace(/<button[^>]*class="discount-toggle"[\s\S]*?<\/button>/,'').replace(/<aside class="review-note wrap">[\s\S]*?<\/aside>/,'');
 return html;
}
