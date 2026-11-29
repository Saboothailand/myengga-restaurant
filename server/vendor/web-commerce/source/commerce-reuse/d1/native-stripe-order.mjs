// Trusted context extension for the existing D1 order transaction. Never read this from a browser body.
export function nativeStripeOrderMetadata(context,metadata,legacy){
 const live=context?.webStripeLive;if(!live)return legacy(context,metadata);
 if(context.trialWrites!==false||context.webStorefrontBinding!==true||context.trustedCredential!==true||context.writesEnabled!==true||context.scope?.companyId!==live.companyId||context.scope?.siteId!==live.siteId||!Number.isFinite(Date.parse(live.expiresAt))||live.privacyConsent?.purpose!=='order_fulfillment')throw Error('invalid_native_stripe_order_context');
 return {...metadata,web_stripe_live:true,web_stripe_source:'installed',web_hold_expires_at:live.expiresAt,privacy_consent:live.privacyConsent};
}
