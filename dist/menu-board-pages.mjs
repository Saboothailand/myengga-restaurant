// Coordinates retain the photo/text arrangements of the supplied original menus.
// Names locate live products; prices and images always come from the menu document.
const p=(name,x,y,w,h)=>({name,x,y,w,h});
const r=(name,x,y,options={})=>({name,x,y,w:685,...options});
const stack=(names,x,y,h,gap=20,w=685)=>names.map((name,i)=>p(name,x,y+i*(h+gap),w,h));
const rows=(names,x,y,step,options={})=>names.map((name,i)=>r(name,x,y+i*step,options));
const grid=(names,x,y,w,h,gap=18)=>names.map((name,i)=>p(name,x+(i%2)*(w+gap),y+Math.floor(i/2)*(h+gap),w,h));
export const menuBoardSpecs=[
 {key:'beef',category:'소고기',ko:'소고기',en:'PREMIUM BEEF',num:'01',titleY:295,
  photos:stack(['등심','생갈비','양념갈비','안창살','갈비찜'],91,435,360,20,560),
  rows:[...rows(['등심','생갈비','양념갈비','안창살'],715,495,380,{w:794}),r('갈비찜',715,1980,{w:794,priceMode:'first',variants:[{amount:1,label:'Large / 대'}]})]},
 {key:'beef-bbq',category:'소고기',ko:'숯불구이',en:'KOREAN CHARCOAL BBQ',num:'02',titleY:295,
  photos:[...stack(['L.A. 갈비','우설','갈비살','차돌박이'],91,435,310),p('떡갈비',824,1550,685,360),p('육회',824,1930,685,360)],
  rows:[...rows(['막창','L.A. 갈비','우설','갈비살','차돌박이','떡갈비'],824,435,175),...rows(['야채불고기','불고기','숯불고기','육회'],91,1755,145,{compact:true})]},
 {key:'pork',category:'돼지고기',ko:'돼지고기',en:'PORK SELECTION',num:'03',titleY:295,
  photos:[...stack(['삼겹살','고추장삼겹살','목살'],91,435,390),...grid(['항정살','돼지생갈비','보쌈','돼지갈비'],824,1393,334,404)],
  rows:[...rows(['보쌈','돼지생갈비','돼지갈비'],91,1689,208),...rows(['삼겹살','항정살','고추장삼겹살','목살'],824,435,231)]},
 {key:'grill',category:'구이',ko:'구이',en:'GRILL & SPECIALTIES',num:'04',titleY:295,
  photos:[...stack(['아롱사태 수육','오리주물럭','새우구이'],91,435,380),...grid(['닭주물럭','시사모구이','오징어구이','오징어숙회'],824,1545,334,380)],
  rows:[...rows(['시사모구이','오징어구이','오징어숙회'],91,1645,220),...rows(['아롱사태 수육','오리주물럭','닭주물럭','닭불고기','새우구이'],824,435,218)]},
 {key:'soups',category:'탕',ko:'탕류',en:'KOREAN SOUPS',num:'05',titleY:703,
  photos:[p('삼계탕',91,295,696,380),p('갈비탕',813,295,696,380),...stack(['꼬리곰탕','설렁탕','육개장','국밥'],824,842,347,19)],
  rows:[r('삼계탕',91,842,{priceMode:'last',variants:[{amount:0,label:'Small / 소'}]}),...rows(['갈비탕','꼬리곰탕','설렁탕','육개장','국밥'],91,1075,233)]},
 {key:'soups-2',category:'탕',ko:'탕류',en:'SOUPS & HOT POTS',num:'06',titleY:703,
  photos:[p('닭개장',91,295,696,380),p('우거지탕',813,295,696,380),...stack(['콩나물김치국','황태찌개','해물탕'],91,1315,310),p('감자탕',824,842,685,500)],
  rows:[...rows(['닭개장','우거지탕'],91,842,233),...rows(['콩나물김치국','황태찌개','해물탕','감자탕'],824,1375,225)]},
 {key:'stews',category:'찌개',ko:'찌개와 구이',en:'STEW & GRILL',num:'07',titleY:295,
  photos:[p('된장찌개',91,435,696,340),p('순두부찌개',813,435,696,340),p('부대찌개',91,1905,685,400),...stack(['김치찌개','생선구이'],824,805,340)],
  rows:[...rows(['된장찌개','순두부찌개','김치찌개','콩비지찌개','도가니탕'],91,805,210),...rows(['부대찌개','해물된장','생선구이'],824,1535,260)]},
 {key:'noodles',category:'면',ko:'면류',en:'NOODLES',num:'08',titleY:703,
  photos:[p('물냉면',91,295,696,380),p('비빔냉면',813,295,696,380),...stack(['회냉면','칡냉면','잔치국수','콩국수'],824,842,347,19)],
  rows:rows(['물냉면','비빔냉면','회냉면','칡냉면','잔치국수','콩국수','칼국수'],91,842,200)},
 {key:'rice',category:'밥 · 국',ko:'밥과 국',en:'RICE & SOUP',num:'09',titleY:295,
  photos:stack(['알밥','육회비빔밥','비빔밥','돌솥비빔밥','불고기비빔밥','김치돌솥비빔밥','오징어비빔밥','미역국'],91,435,215,20,350),
  rows:rows(['알밥','육회비빔밥','비빔밥','돌솥비빔밥','불고기비빔밥','김치돌솥비빔밥','오징어비빔밥','미역국'],495,449,235,{w:1014})},
 {key:'sides',category:'요리 · 전',ko:'요리와 전',en:'KOREAN SPECIALTIES',num:'10',titleY:295,
  photos:[...stack(['두부김치','잡채'],91,435,330),p('파전',824,435,685,430),p('낙지볶음',824,1680,685,350),...grid(['녹두전','김치전'],824,2050,334,270)],
  rows:[r('제육볶음',91,1150,{description:'Stir-fried pork with vegetables'}),...rows(['두부김치','잡채','낙지볶음'],91,1420,270),...rows(['오징어볶음','파전','녹두전','김치전'],824,900,190)]},
 {key:'snacks',category:'분식',ko:'분식과 별미',en:'KOREAN FAVOURITES',num:'11',titleY:295,
  photos:[...stack(['떡만두국','떡라면','김밥','떡볶이'],91,435,285),p('구절판',824,435,685,500)],
  rows:[r('떡볶이',91,1685,{variants:[{name:'치즈떡볶이',label:'치즈떡볶이 / Cheese'}]}),r('회무침',91,2050),...rows(['구절판','떡만두국','떡라면','짜장면'],824,975,245),r('김밥',824,1955,{variants:[{name:'갈비김밥',label:'갈비김밥 / Galbi Gimbap'}]})]},
 {key:'sashimi',category:'회 · 별미',ko:'회와 별미',en:'SEAFOOD SPECIALTIES',num:'12',titleY:755,
  photos:[p('활어회 (대)',91,295,1418,430),...stack(['활어회 (중)','연어장','간장새우'],91,895,350,20),p('양념게장',91,2025,460,300),p('간장게장',570,2025,460,300),p('보리비빔밥',1049,2025,460,300)],
  rows:[r('활어회 (대)',824,895,{heading:'활어회',roman:'Hwe',priceNames:['활어회 (대)','활어회 (중)'],description:'Live sashimi · Large / Medium'}),r('회덮밥',824,1075,{}),r('보리비빔밥',824,1255,{}),r('연어장',824,1435,{}),r('간장게장',824,1615,{heading:'간장·양념게장',roman:'Gae Jang',priceNames:['간장게장','양념게장'],description:'Soy-marinated crab / Spicy marinated crab'}),r('간장새우',824,1795,{})]},
 {key:'drinks',category:'음료 · 주류',ko:'음료 및 주류',en:'BEVERAGES & SPIRITS',num:'13',titleY:295,
  photos:[...['소주','맥주','막걸리'].map((name,i)=>({...p(name,91+i*299,496,280,188),fit:'contain',sourceBox:{x:91+i*479,y:435,w:460,h:310}}))],
  artworks:[{image:'assets/hwayo-promo-20261211.jpg',alt:'화요 17도 · 25도 · 41도',x:988,y:435,w:521,h:310}],
  sections:[{x:91,y:785,label:'KOREAN SPIRITS'},{x:837,y:785,label:'TEA & REFRESHMENTS'}],
  rows:[r('소주',91,805),r('맥주',91,975,{variants:[{name:'삿포로 맥주',label:'Sapporo / 삿포로'}]}),r('막걸리',91,1220),r('화요 17도',91,1390,{heading:'화요',roman:'Hwayo',hidePrice:true,description:'Premium Korean distilled soju',variants:[{name:'화요 17도',label:'17°'},{name:'화요 25도',label:'25°'},{name:'화요 41도',label:'41°'}]}),...rows(['백세주','복분자','설중매'],91,1760,185),...rows(['오렌지 주스','인삼차','둥굴레차','소다','콜라 / 사이다','공깃밥','청하','물'],837,805,190,{w:672})]},
];

export function menuBoardPlans(menu){
 const all=menu.flatMap(c=>c.items),lookup=name=>all.find(m=>m.ko===name);
 return menuBoardSpecs.map(spec=>{
  const names=new Set([...spec.photos.map(p=>p.name),...spec.rows.flatMap(r=>[r.name,...(r.priceNames||[]),...(r.variants||[]).map(v=>v.name).filter(Boolean)])]);
  const items=[...names].map(lookup).filter(Boolean);
  return {...spec,items,photos:spec.photos.filter(p=>lookup(p.name)),rows:spec.rows.filter(r=>lookup(r.name))};
 }).filter(p=>p.items.length);
}
