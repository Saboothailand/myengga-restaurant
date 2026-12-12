export const requestLanguages = ['ko', 'th', 'en', 'my'];
export const maxRequestOptions = 12;

const presets = {
  'less-spicy': ['덜 맵게', 'เผ็ดน้อย', 'အစပ်လျှော့ပါ'],
  'sauce-on-side': ['소스 따로', 'แยกซอส', 'ဆော့စ် သီးသန့်ထည့်ပါ'],
  'dipping-sauce-on-side': ['찍어 먹는 소스 따로', 'แยกน้ำจิ้ม', 'အတို့ဆော့စ် သီးသန့်ထည့်ပါ'],
  'without-scallions': ['파 빼기', 'ไม่ใส่ต้นหอม', 'ကြက်သွန်မြိတ် မထည့်ပါနှင့်'],
  'without-onion': ['양파 빼기', 'ไม่ใส่หอมใหญ่', 'ကြက်သွန်နီ မထည့်ပါနှင့်'],
  'without-sesame': ['깨 빼기', 'ไม่โรยงา', 'နှမ်း မဖြူးပါနှင့်'],
  'no-pepper': ['후추 빼기', 'ไม่ใส่พริกไทย', 'ငရုတ်ကောင်း မထည့်ပါနှင့်'],
  'broth-on-side': ['육수 따로', 'แยกน้ำซุป', 'ဟင်းရည် သီးသန့်ထည့်ပါ'],
  'no-ice': ['얼음 빼기', 'ไม่ใส่น้ำแข็ง', 'ရေခဲ မထည့်ပါနှင့်'],
  'ice-on-side': ['얼음 따로', 'แยกน้ำแข็ง', 'ရေခဲ သီးသန့်ထည့်ပါ'],
  'without-egg-topping': ['계란 고명 빼기', 'ไม่ใส่ไข่โรยหน้า', 'အပေါ်က ကြက်ဥအလှဆင် မထည့်ပါနှင့်'],
  'without-cucumber': ['오이 고명 빼기', 'ไม่ใส่แตงกวาโรยหน้า', 'အပေါ်က သခွားသီး မထည့်ပါနှင့်'],
};

const englishRequests=["Less spicy", "Sauce on the side", "Dipping sauce on the side", "No spring onions", "No onions", "No sesame seeds", "No black pepper", "Broth on the side", "No ice", "Ice on the side", "No egg topping", "No cucumber topping"];
export const requestPresets = Object.entries(presets).map(([id,[ko,th,my]],i)=>({id,ko,th,en:englishRequests[i],my}));
export const familyRequests = [
  {id:'child-chair',ko:'유아 의자',th:'ขอเก้าอี้เด็ก',en:'High chair',my:'ကလေးထိုင်ခုံ လိုပါသည်'},
  {id:'child-tableware',ko:'어린이 식기',th:'ขอภาชนะสำหรับเด็ก',en:'Children’s tableware',my:'ကလေးသုံး ပန်းကန်နှင့်ဇွန်း လိုပါသည်'},
  {id:'child-first',ko:'아이 음식 먼저',th:'เสิร์ฟอาหารเด็กก่อน',en:'Children’s food first',my:'ကလေးအစားအစာ အရင်ချပေးပါ'},
  {id:'not-spicy',ko:'안 맵게',th:'ไม่เผ็ด',en:'Not spicy',my:'မစပ်အောင် ချက်ပေးပါ'},
  {id:'child-less-hot',ko:'덜 뜨겁게',th:'ไม่ร้อนจัด',en:'Not too hot',my:'သိပ်မပူအောင် လုပ်ပေးပါ'},
  {id:'child-small-pieces',ko:'잘게 잘라 주세요',th:'หั่นเป็นชิ้นเล็ก ๆ',en:'Cut into small pieces',my:'သေးသေးလှီးပေးပါ'},
];
requestPresets.push(...familyRequests);
const presetById = new Map(requestPresets.map(option => [option.id, option]));

const assignments = new Map();
for (const [items, options] of [
  ['등심|생갈비|안창살|곱창|막창|우설|갈비살|차돌박이|삼겹살|항정살|목살|돼지생갈비|새우구이|시사모구이|오징어구이|생선구이', ['dipping-sauce-on-side']],
  ['양념갈비|L.A. 갈비|떡갈비|갈비찜|돼지갈비|닭불고기|잡채', ['without-sesame']],
  ['야채불고기|불고기|숯불고기', ['without-onion', 'without-sesame']],
  ['육회', ['without-sesame']],
  ['보쌈|아롱사태 수육|오징어숙회|활어회 (대)|활어회 (중)|파전|녹두전|김치전|구절판', ['dipping-sauce-on-side']],
  ['고추장삼겹살|오리주물럭|닭주물럭|제육볶음|낙지볶음|오징어볶음|떡볶이|치즈떡볶이|양념게장', ['less-spicy']],
  ['닭개장|콩나물김치국|해물탕|감자탕|황태찌개|순두부찌개|김치찌개|부대찌개|해물된장|떡라면', ['less-spicy', 'without-scallions']],
  ['우거지탕|된장찌개|콩비지찌개|칼국수|미역국|반계탕|떡만두국', ['without-scallions']],
  ['도가니탕', ['without-scallions', 'no-pepper']],
  ['물냉면|칡냉면', ['without-cucumber', 'without-egg-topping']],
  ['비빔냉면|회냉면', ['sauce-on-side', 'without-cucumber']],
  ['잔치국수', ['broth-on-side', 'without-scallions']],
  ['콩국수', ['without-cucumber']],
  ['알밥|육회비빔밥|비빔밥|돌솥비빔밥|불고기비빔밥|김치돌솥비빔밥|오징어비빔밥|회덮밥|보리비빔밥', ['sauce-on-side', 'without-egg-topping']],
  ['두부김치', ['without-sesame']],
  ['짜장면', ['sauce-on-side', 'without-cucumber']],
  ['김밥', ['without-sesame']],
  ['회무침', ['less-spicy', 'without-sesame']],
  ['간장게장|간장새우', ['without-sesame']],
  ['오렌지 주스|소다|콜라|사이다|물', ['no-ice']],
  ['양주', ['ice-on-side']],
]) {
  for (const name of items.split('|')) assignments.set(name, options);
}

export function menuRequestOptions(item) {
  return (item.requestOptions ?? (assignments.get(item.ko) ?? []).map(id => ({...presetById.get(id)}))).map(option=>({...presetById.get(option.id),...option}));
}

// Service requests are available during ordering without rewriting stored menu settings.
export function orderRequestOptions(item,{food=true}={}) {
 const options=menuRequestOptions(item),ids=new Set(options.map(option=>option.id));
 return [...options,...familyRequests.filter((option,index)=>(food||index<3)&&!ids.has(option.id)).map(option=>({...option}))];
}
