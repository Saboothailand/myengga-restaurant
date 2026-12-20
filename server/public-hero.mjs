// Upgrade the original storefront banner in the public view without rewriting CMS data.
// Owner-selected replacement images and all following slides retain their saved values.
export function publishedHeroSlides(slides){
 if(!Array.isArray(slides))return [];
 return slides.map((slide,index)=>index===0&&/^\/?assets\/storefront-original\.jpg$/.test(slide.image||'')
  ?{...slide,image:'assets/hero-charcoal-20261220-ai.webp',layout:'charcoal'}:slide);
}
