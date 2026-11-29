import {nativeStripeOrderMetadata} from './native-stripe-order.mjs';
export const COPY_DATABASE_ID='ac00e33f-9f72-4d36-ac2f-87b6b186a811';
export const COPY_MEDIA_BUCKET='m31-commerce-copy-assets';
export const COPY_ORIGIN='https://m31-commerce-copy.poweryongin.workers.dev';
export function trialWritesConfigured(env){return env.M31_TRIAL_COMMERCE_WRITES==='true'&&env.M31_COMMERCE_COPY_DATABASE_ID===COPY_DATABASE_ID&&env.M31_COMMERCE_COPY_BUCKET===COPY_MEDIA_BUCKET&&env.M31_COMMERCE_ORIGIN===COPY_ORIGIN&&env.M31_DISABLE_OUTBOUND_NOTIFICATIONS==='true'&&/^[a-zA-Z0-9_-]{8,80}$/.test(env.M31_TRIAL_RUN_ID||'');}
export function trialRouteAllowed(request,surface='api'){
 const p=new URL(request.url).pathname,m=request.method;
 if(surface==='storefront')return m==='POST'&&/^\/api\/store\/(?:cart\/(?:lines(?:\/bundle)?|merge)|quote|checkout|payment\/slip\/(?:lookup|upload)|orders\/guest-lookup)$/.test(p)||['PATCH','DELETE'].includes(m)&&/^\/api\/store\/cart\/lines\/[a-zA-Z0-9-]{1,64}$/.test(p);
 return ['GET','HEAD'].includes(m)&&p==='/v1/carts'||m==='POST'&&(/^\/v1\/carts\/(?:lines(?:\/bundle)?|merge|quote|checkout)$/.test(p)||p==='/v1/orders'||/^\/v1\/payment\/slip\/(?:lookup|upload)$/.test(p)||/^\/v1\/storefront\/sites\/[a-z0-9-]+\/orders\/guest-lookup$/.test(p))||['PATCH','DELETE'].includes(m)&&/^\/v1\/carts\/lines\/[a-zA-Z0-9-]{1,64}$/.test(p);
}
export async function verifyCopyWriteBinding(db,env){if(!trialWritesConfigured(env))return false;const identity=await db.prepare('SELECT database_id FROM commerce_copy_identity WHERE singleton=1').first();if(identity?.database_id!==COPY_DATABASE_ID)throw Error('trial_copy_database_mismatch');return true;}
export function trialOrderMetadata(context,metadata={}){if(context?.webStripeLive)return nativeStripeOrderMetadata(context,metadata,()=>metadata);if(!context?.trialWrites)return metadata;return {...metadata,m31_trial:{is_test:true,run_id:context.env.M31_TRIAL_RUN_ID,database_id:COPY_DATABASE_ID,cleanup_required:true}};}
export async function assertTrialOrderWrite(context,orderId){if(!context?.trialWrites)return;const row=await context.db.prepare('SELECT metadata,company_id,site_id FROM m31_shop_orders WHERE id=?').bind(orderId).first();const mark=row&&JSON.parse(row.metadata||'{}').m31_trial;if(!row||!mark?.is_test||mark.run_id!==context.env.M31_TRIAL_RUN_ID||!context.scope||row.company_id!==context.scope.companyId||row.site_id!==context.scope.siteId)throw Error('trial_order_write_denied');}
