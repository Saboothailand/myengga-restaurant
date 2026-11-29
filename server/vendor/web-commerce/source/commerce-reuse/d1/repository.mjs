import {schema} from './schema.mjs';
const stateTables=new Set(['m31_shop_orders','m31_shop_order_items','m31_shop_order_private','m31_shop_order_discount_applications','m31_shop_order_discount_allocations','m31_shop_inventory_balances','m31_shop_stock_moves','m31_shop_payment_events','m31_commerce_payments','m31_site_member_points','m31_order_audit_events','m31_order_idempotency_keys','m31_commerce_number_counters']);
const ownership=new Set(['id','company_id','site_id','user_id','auth_user_id','order_id','cart_id','product_id','variant_id','theme_id','board_id','post_id','member_id','unit_id']);
const q=name=>'"'+name+'"';
export function encodeValue(column,value){
 if(value===null){if(!column.nullable)throw Error('null_not_allowed');return null;}
 switch(column.kind){
 case 'json':if(typeof value==='string'){JSON.parse(value);return value;}return JSON.stringify(value);
 case 'boolean':if(value!==true&&value!==false&&value!==0&&value!==1)throw Error('invalid_boolean');return Number(value);
 case 'integer':if(!Number.isSafeInteger(value))throw Error('invalid_integer');return value;
 case 'real':if(typeof value!=='number'||!Number.isFinite(value))throw Error('invalid_real');return value;
 case 'decimal':{const v=String(value);if(!/^-?\d+(?:\.\d+)?$/.test(v)||typeof value==='number'&&!Number.isFinite(value))throw Error('invalid_decimal');return v;}
 default:if(typeof value!=='string')throw Error('invalid_text');return value;
 }
}
export function decodeRow(table,row){const out={...row};for(const [key,c]of Object.entries(schema[table].columns)){if(out[key]==null)continue;if(c.kind==='json'&&typeof out[key]==='string')out[key]=JSON.parse(out[key]);if(c.kind==='boolean')out[key]=out[key]===1||out[key]===true;}return out;}
// A server-side port only. A caller must first resolve SSO and canonical company/site.
// Protected financial/state tables use dedicated transaction services, never generic CRUD.
export function createCommerceRepository(db,scope){
 if(!scope?.companyId||!scope?.siteId)throw Error('canonical_scope_required');
 function model(table){if(!Object.hasOwn(schema,table))throw Error('unsupported_table');return schema[table];}
 function col(table,name){if(!Object.hasOwn(model(table).columns,name))throw Error('unsupported_column');return q(name);}
 function where(table,filters={},options={}){
  const m=model(table),values=[],terms=[];
  if(Object.hasOwn(m.columns,'company_id')){terms.push('company_id = ?');values.push(scope.companyId);}else throw Error('table_requires_special_scope_repository');
  if(Object.hasOwn(m.columns,'site_id')){terms.push('site_id = ?');values.push(scope.siteId);}
  for(const [key,value]of Object.entries(filters)){
   if(key==='company_id'&&value!==scope.companyId||key==='site_id'&&value!==scope.siteId)throw Error('scope_mismatch');
   const c=m.columns[key];col(table,key);
   if(value===null)terms.push(col(table,key)+' IS NULL');
   else if(Array.isArray(value)){if(!value.length)terms.push('0');else{terms.push(col(table,key)+' IN ('+value.map(()=>'?').join(',')+')');values.push(...value.map(v=>encodeValue(c,v)));}}
   else {terms.push(col(table,key)+' = ?');values.push(encodeValue(c,value));}
  }
  return {sql:terms.join(' AND '),values};
 }
 function row(table,input,{insert=false}={}){
  const m=model(table),value={...input};
  for(const key of ['company_id','site_id'])if(Object.hasOwn(m.columns,key)){
   const expected=key==='company_id'?scope.companyId:scope.siteId;if(Object.hasOwn(value,key)&&value[key]!==expected)throw Error('scope_mismatch');if(insert)value[key]=expected;
  }
  if(insert)for(const [key,c]of Object.entries(m.columns))if(!Object.hasOwn(value,key)&&c.default==='gen_random_uuid()')value[key]=crypto.randomUUID();
  return Object.entries(value).map(([key,v])=>{col(table,key);return [key,encodeValue(m.columns[key],v)];});
 }
 function writable(table){model(table);if(stateTables.has(table))throw Error('transaction_service_required');}
 async function run(table,sql,values){const r=await db.prepare(sql).bind(...values).all();return (r.results||[]).map(v=>decodeRow(table,v));}
 return {
  async list(table,filters={},options={}){const w=where(table,filters),limit=options.limit??100,offset=options.offset??0;if(!Number.isSafeInteger(limit)||limit<1||limit>1000||!Number.isSafeInteger(offset)||offset<0)throw Error('invalid_pagination');const fields=options.fields?.map(k=>col(table,k)).join(',')||'*';const order=options.order?` ORDER BY ${col(table,options.order)} ${options.ascending===false?'DESC':'ASC'}`:'';return run(table,`SELECT ${fields} FROM ${q(table)} WHERE ${w.sql}${order} LIMIT ? OFFSET ?`,[...w.values,limit,offset]);},
  async insert(table,input){writable(table);const entries=row(table,input,{insert:true});return run(table,`INSERT INTO ${q(table)} (${entries.map(([k])=>q(k)).join(',')}) VALUES (${entries.map(()=>'?').join(',')}) RETURNING *`,entries.map(([,v])=>v));},
  async update(table,filters,input){writable(table);if(!Object.keys(filters||{}).some(k=>!['company_id','site_id'].includes(k)))throw Error('explicit_row_filter_required');if(Object.keys(input).some(k=>ownership.has(k)))throw Error('ownership_immutable');const entries=row(table,input);if(!entries.length)throw Error('empty_patch');const w=where(table,filters);return run(table,`UPDATE ${q(table)} SET ${entries.map(([k])=>q(k)+' = ?').join(',')} WHERE ${w.sql} RETURNING *`,[...entries.map(([,v])=>v),...w.values]);},
  async delete(table,filters){writable(table);if(!Object.keys(filters||{}).some(k=>!['company_id','site_id'].includes(k)))throw Error('explicit_row_filter_required');const w=where(table,filters);return run(table,`DELETE FROM ${q(table)} WHERE ${w.sql} RETURNING *`,w.values);},
 };
}
