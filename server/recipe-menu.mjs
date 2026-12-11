import {catalog} from './pos-catalog.mjs';
import * as dal from './pos-dal.mjs';
export const MENU_KIND='recipe_menu_item';
export const menuRecordId=menuId=>'rmenu-'+menuId;
export async function menuRecords(env){return ((await env.DB.prepare('SELECT * FROM pos_records WHERE company_id=? AND site_id=? AND kind=? ORDER BY created_at,id').bind(dal.company(env),dal.site,MENU_KIND).all()).results||[]).map(r=>({...r,body:JSON.parse(r.body)}))}

// Internal recipe starters: not orderable products and no invented selling price.
const SIDES=[
 ['baechu-kimchi','김치','Kimchi','กิมจิผักกาดขาว'],
 ['baek-kimchi','백김치','White kimchi','กิมจิขาว'],
 ['oi-sobagi','오이김치','Cucumber kimchi','กิมจิแตงกวา'],
 ['mu-jangajji','무장아찌','Pickled radish','หัวไชเท้าดองปรุงรส'],
 ['quail-eggs','메추리알 장조림','Soy braised quail eggs','ไข่นกกระทาตุ๋นซีอิ๊ว'],
 ['ojingeo-jeotgal','오징어젓갈','Salted squid','ปลาหมึกดอง'],
 ['eomuk-bokkeum','오뎅볶음','Stir-fried fish cake','ผัดลูกชิ้นปลาเกาหลี'],
 ['lotus-peanut','연근땅콩조림','Braised lotus root with peanuts','รากบัวตุ๋นถั่วลิสง'],
 ['gyeran-jjim','달걀찜','Steamed egg custard','ไข่ตุ๋นเกาหลี'],
 ['gochuji','고추지','Pickled green chili','พริกดองเกาหลี'],
 ['mumallaengi','무말랭이','Seasoned dried radish','หัวไชเท้าแห้งปรุงรส'],
 ['seoritae','서리태콩조림','Braised black soybeans','ถั่วดำเกาหลีตุ๋น'],
 ['myeolchi-bokkeum','멸치볶음','Stir-fried anchovies','ปลาเล็กแห้งผัดหวาน'],
 ['kkaennip','깻잎무침','Seasoned perilla leaves','ใบงาปรุงรสเกาหลี'],
 ['garlic-scapes','마늘쫑 양념무침','Seasoned garlic scapes','ก้านกระเทียมปรุงรสเกาหลี'],
];
// Preserve IDs of earlier starters so saved recipes and their versions remain accessible.
const OTHER_SIDES=[
 ['kkakdugi','깍두기','Radish kimchi','กิมจิหัวไชเท้า'],
 ['kongnamul','콩나물무침','Seasoned soybean sprouts','ถั่วงอกปรุงรส'],
 ['sigeumchi','시금치나물','Seasoned spinach','ผักโขมปรุงรส'],
 ['musaengchae','무생채','Spicy radish salad','ยำหัวไชเท้า'],
 ['oi-muchim','오이무침','Seasoned cucumber salad','ยำแตงกวา'],
 ['gamja-jorim','감자조림','Braised potatoes','มันฝรั่งตุ๋นซีอิ๊ว'],
 ['gyeran-mari','계란말이','Rolled omelette','ไข่ม้วน'],
 ['yangpa-jangajji','양파절임','Pickled onions','หัวหอมดอง'],
];

export async function recipeMenu(env){
 const {categories}=await catalog(env,{english:true});
 const makeItems=rows=>rows.map(([slug,ko,en,th])=>{
  const id='banchan-'+slug;
  return {id,number:'',name:{ko,en,th,my:ko},image:'',recipeOnly:true,variants:[{id:id+'-0',label:'기본',priceMinor:null}]};
 });
 const stewNames=new Set(['콩비지찌개','우거지탕']);
 const stews=categories.flatMap(c=>c.items).filter(i=>stewNames.has(i.name.ko)).sort((a,b)=>['콩비지찌개','우거지탕'].indexOf(a.name.ko)-['콩비지찌개','우거지탕'].indexOf(b.name.ko));
 const menu=[
  {id:'recipe-banchan',name:{ko:'반찬',en:'Banchan',th:'เครื่องเคียง',my:'반찬'},recipeOnly:true,items:makeItems(SIDES)},
  ...(stews.length?[{id:'recipe-weekly-stew',name:{ko:'주간 찌개 메뉴',en:'Weekly stew menu',th:'เมนูซุปประจำสัปดาห์',my:'주간 찌개 메뉴'},items:stews}]:[]),
  ...categories.map(c=>({...c,items:c.items.filter(i=>!stewNames.has(i.name.ko))})).filter(c=>c.items.length),
  {id:'recipe-other-banchan',name:{ko:'기타 반찬',en:'Other side dishes',th:'เครื่องเคียงอื่น ๆ',my:'기타 반찬'},recipeOnly:true,items:makeItems(OTHER_SIDES)},
 ];
 const records=await menuRecords(env),byMenu=new Map(records.map(r=>[r.body.menuId,r]));
 const known=new Set(menu.flatMap(c=>c.items.map(i=>i.id)));
 for(const c of menu)c.items=c.items.filter(i=>!byMenu.get(i.id)?.deleted_at).map(i=>({...i,menuRevision:byMenu.get(i.id)?.revision||0}));
 for(const r of records){if(r.deleted_at||known.has(r.body.menuId))continue;const category=menu.find(c=>c.id===r.body.categoryId);if(category)category.items.push({...r.body.item,menuRevision:r.revision})}
 return menu;
}
