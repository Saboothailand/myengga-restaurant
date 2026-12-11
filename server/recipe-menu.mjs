import {catalog} from './pos-catalog.mjs';

// Internal recipe starters: not orderable products and no invented selling price.
const SIDES=[
 ['baechu-kimchi','배추김치','Napa cabbage kimchi','กิมจิผักกาดขาว'],
 ['kkakdugi','깍두기','Radish kimchi','กิมจิหัวไชเท้า'],
 ['oi-sobagi','오이소박이','Stuffed cucumber kimchi','กิมจิแตงกวายัดไส้'],
 ['kongnamul','콩나물무침','Seasoned soybean sprouts','ถั่วงอกปรุงรส'],
 ['sigeumchi','시금치나물','Seasoned spinach','ผักโขมปรุงรส'],
 ['musaengchae','무생채','Spicy radish salad','ยำหัวไชเท้า'],
 ['oi-muchim','오이무침','Seasoned cucumber salad','ยำแตงกวา'],
 ['gamja-jorim','감자조림','Braised potatoes','มันฝรั่งตุ๋นซีอิ๊ว'],
 ['eomuk-bokkeum','어묵볶음','Stir-fried fish cakes','ลูกชิ้นปลาแผ่นผัด'],
 ['myeolchi-bokkeum','멸치볶음','Stir-fried anchovies','ปลาเล็กแห้งผัด'],
 ['gyeran-mari','계란말이','Rolled omelette','ไข่ม้วน'],
 ['yangpa-jangajji','양파절임','Pickled onions','หัวหอมดอง'],
];

export async function recipeMenu(env){
 const {categories}=await catalog(env,{english:true});
 const existing=new Set(categories.flatMap(c=>c.items.map(i=>i.name.ko.replace(/\s/g,''))));
 const items=SIDES.filter(([,ko])=>!existing.has(ko.replace(/\s/g,''))).map(([slug,ko,en,th])=>{
  const id='banchan-'+slug;
  return {id,number:'',name:{ko,en,th,my:ko},image:'',recipeOnly:true,variants:[{id:id+'-0',label:'기본',priceMinor:null}]};
 });
 return items.length?[...categories,{id:'recipe-banchan',name:{ko:'반찬',en:'Side dishes',th:'เครื่องเคียง',my:'반찬'},recipeOnly:true,items}]:categories;
}
