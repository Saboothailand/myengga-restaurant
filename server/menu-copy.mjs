export const myCategories={'소고기':'အမဲသား','돼지고기':'ဝက်သား','구이':'အကင်','탕':'ဟင်းရည်','찌개':'ဟင်းအိုး','면':'ခေါက်ဆွဲ','밥 · 국':'ထမင်းနှင့်ဟင်းရည်','요리 · 전':'ဟင်းလျာနှင့်မုန့်ကြော်','분식':'အဆာပြေ','회 · 별미':'ငါးအစိမ်းနှင့် အထူးဟင်းလျာ','음료 · 주류':'အချိုရည်နှင့်အရက်'};

export async function menuDescriptions(env){
 const source=await env.ASSETS.fetch(new Request('https://assets.local/menu-descriptions.js')).then(r=>r.text());
 const entries=source.matchAll(/"([^"]+)":\s*\{\s*ko:\s*("(?:[^"\\]|\\.)*"),\s*th:\s*("(?:[^"\\]|\\.)*"),\s*en:\s*("(?:[^"\\]|\\.)*")\s*\}/g);
 return Object.fromEntries([...entries].map(([,key,ko,th,en])=>[key,{ko:JSON.parse(ko),th:JSON.parse(th),en:JSON.parse(en)}]));
}

async function assetJSON(env,path){
 const response=await env.ASSETS.fetch(new Request('https://assets.local/'+path));
 return response.json();
}

export async function menuCopy(env){
 const [descriptions,names,myDescriptions]=await Promise.all([
  menuDescriptions(env),assetJSON(env,'menu-my.json'),assetJSON(env,'menu-my-descriptions.json'),
 ]);
 return Object.fromEntries(Object.entries(names).map(([name,my])=>[name,{
  my,
  description:{...descriptions[name],my:myDescriptions[name]},
 }]));
}
