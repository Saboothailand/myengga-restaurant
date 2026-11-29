// Retained original Postgres migrations: 20260708_003, 20260712_004, 20260814_003.
const text=(nullable=true,extra={})=>({kind:'text',nullable,default:null,...extra});
export const analyticsSchema={salon_event_page_views:{primaryKey:['id'],columns:{
 id:text(false,{default:'gen_random_uuid()'}),company_id:text(false),path:text(false),
 referrer:text(),lang:text(true,{maxLength:10}),session_id:text(),
 viewed_at:text(false,{default:'now()',semantic:'timestamp'}),country:text(true,{maxLength:2}),
 device:text(true,{maxLength:16}),os:text(true,{maxLength:16}),browser:text(true,{maxLength:16}),visitor_id:text(),
}}};
