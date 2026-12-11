import * as dal from './pos-dal.mjs';
const KIND='recipe_ingredient';
const GROUPS={
 vegetable:[['napa-cabbage','배추','Napa cabbage'],['radish','무','Radish'],['onion','양파','Onion'],['spring-onion','대파','Spring onion'],['chives','쪽파','Chives'],['carrot','당근','Carrot'],['cucumber','오이','Cucumber'],['cabbage','양배추','Cabbage'],['zucchini','애호박','Zucchini'],['potato','감자','Potato'],['soybean-sprouts','콩나물','Soybean sprouts'],['spinach','시금치','Spinach'],['green-chili','청양고추','Green chili'],['shiitake','표고버섯','Shiitake mushroom']],
 meat:[['beef','소고기','Beef'],['pork','돼지고기','Pork'],['chicken','닭고기','Chicken'],['pork-belly','삼겹살','Pork belly'],['short-ribs','갈비','Short ribs'],['brisket','차돌박이','Beef brisket']],
 herb:[['garlic','마늘','Garlic'],['ginger','생강','Ginger'],['perilla','깻잎','Perilla leaves'],['minari','미나리','Water dropwort']],
 sauce:[['soy-sauce','간장','Soy sauce','ml'],['gochujang','고추장','Red chili paste'],['doenjang','된장','Soybean paste'],['chili-powder','고춧가루','Chili powder'],['sesame-oil','참기름','Sesame oil','ml'],['cooking-oil','식용유','Cooking oil','ml'],['vinegar','식초','Vinegar','ml'],['salt','소금','Salt'],['sugar','설탕','Sugar'],['fish-sauce','멸치액젓','Anchovy fish sauce','ml']],
 other:[['tofu','두부','Tofu'],['egg','달걀','Egg','ea'],['sesame-seed','깨','Sesame seeds']],
};
const norm=s=>String(s||'').replace(/\s/g,'').toLowerCase();
export async function ensureIngredientStarters(env,who){
 const company=dal.company(env),site=dal.site;
 const existing=(await env.DB.prepare('SELECT id,body FROM pos_records WHERE company_id=? AND site_id=? AND kind=?').bind(company,site,KIND).all()).results||[];
 const ids=new Set(existing.map(r=>r.id)),names=new Set(existing.map(r=>norm(JSON.parse(r.body).name?.ko))),batch=crypto.randomUUID(),stamp=new Date().toISOString(),rows=[];
 for(const [category,items] of Object.entries(GROUPS))for(const [slug,ko,en,unit='g'] of items){const id='recipe-ingredient-'+slug;if(ids.has(id)||names.has(norm(ko)))continue;rows.push({id,auditId:crypto.randomUUID(),body:{name:{ko,en,th:'',my:''},category,unit,packQuantity:1,packPriceMinor:null,priceUpdatedAt:'',supplier:'',note:'실제 구매 수량과 가격을 입력해 주세요.',starterBatch:batch}})}
 if(!rows.length)return;
 // Three transactional statements initialize the complete list and its history;
 // no per-item round trips, overwritten prices, or recreated soft-deleted rows.
 const data=JSON.stringify(rows),reason='기본 재료 목록 자동 등록';
 await env.DB.batch([
  env.DB.prepare(`INSERT INTO pos_records(company_id,site_id,id,kind,body,revision,created_at,updated_at,deleted_at)
   SELECT ?,?,json_extract(value,'$.id'),?,json_extract(value,'$.body'),1,?,?,NULL FROM json_each(?) WHERE 1 ON CONFLICT DO NOTHING`).bind(company,site,KIND,stamp,stamp,data),
  env.DB.prepare(`INSERT INTO gmp_record_revisions(company_id,app,record_type,record_id,revision,actor_id,recorded_at,reason,before_json,after_json)
   SELECT company_id,?,kind,id,1,?,?,?,NULL,body FROM pos_records WHERE company_id=? AND site_id=? AND kind=? AND json_extract(body,'$.starterBatch')=?`).bind(site+'-pos',who,stamp,reason,company,site,KIND,batch),
  env.DB.prepare(`INSERT INTO gmp_audit_events(id,company_id,app,record_type,record_id,revision,action,actor_id,occurred_at,reason)
   SELECT json_extract(e.value,'$.auditId'),p.company_id,?,p.kind,p.id,1,'created',?,?,? FROM json_each(?) e JOIN pos_records p ON p.id=json_extract(e.value,'$.id')
   WHERE p.company_id=? AND p.site_id=? AND p.kind=? AND json_extract(p.body,'$.starterBatch')=?`).bind(site+'-pos',who,stamp,reason,data,company,site,KIND,batch),
 ]);
}
