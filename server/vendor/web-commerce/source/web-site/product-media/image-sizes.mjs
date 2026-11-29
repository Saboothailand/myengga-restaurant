import {productDescriptionLayout} from './description-layout.mjs';

/** Derivatives are display-only. Product data and detail/zoom images keep originals. */
export const PRODUCT_IMAGE_WIDTHS = [160, 320, 640, 960, 1280, 1600];
const descriptionSelector = '.sf-pdp-description img:not([fetchpriority=high]):not([loading=eager])';
const thumbnailSelector = '.sf-pdp-gallery-thumbs img,.saboo-quick-thumbnails img';
const cardSelector = '.saboo-complete .pc .real-photo img,.saboo-complete .wcard .real-photo img,[data-product-card] img,.product-tile .image img,.sf-card img,.product-hover-target img,.m31-related-rail img,.web-product-related-track img';

export function originalProductImage(source) {
  try {
    const localOrigin = globalThis.location?.origin;
    const url = new URL(source, localOrigin || 'https://web.m31.app');
    const localPreview = url.origin === localOrigin && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.origin !== 'https://web.m31.app' && !localPreview || url.username || url.password || url.hash) return null;
    if (!/^\/api\/commerce-media\/[a-f0-9-]{36}\/(?:salon-microsite|m31-site-media|m31-site)\/.+\.(?:webp|png|jpe?g)$/i.test(url.pathname)) return null;
    if ([...url.searchParams.keys()].some(key => key !== 'width')) return null;
    if (url.searchParams.has('width') && (!PRODUCT_IMAGE_WIDTHS.includes(Number(url.searchParams.get('width'))) || url.searchParams.getAll('width').length !== 1)) return null;
    url.search = '';
    return url.href;
  } catch {
    return null;
  }
}

export function productImageAttributes(source, role = 'card') {
  const original = originalProductImage(source);
  if (!original) return null;
  const thumbnail = role === 'thumbnail';
  const description = role === 'description';
  const widths = thumbnail ? [160, 320] : description ? [640, 960, 1280, 1600] : [320, 640, 960];
  const preferred = thumbnail ? 160 : description ? 1280 : 640;
  const sizes = thumbnail ? '64px' : description ? '(max-width: 1100px) 100vw, 1100px' : '(max-width: 600px) 46vw, (max-width: 1100px) 30vw, 320px';
  return {
    src: original + '?width=' + preferred,
    srcset: widths.map(width => original + '?width=' + width + ' ' + width + 'w').join(', '),
    sizes,
    'data-m31-image-original': original,
    decoding: 'async',
  };
}

export function rewriteProductImages(rewriter) {
  const handler = role => ({element(element) {
    const srcset = element.getAttribute('srcset');
    if (srcset && !element.getAttribute('data-m31-image-original')) return;
    const attrs = productImageAttributes(element.getAttribute('src'), role);
    if (attrs) for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  }});
  return rewriter.on(cardSelector, handler('card')).on(thumbnailSelector, handler('thumbnail'))
    .on('.sf-pdp-description img', {element(image) {
      if (image.getAttribute('fetchpriority') === 'high') return;
      if (!image.hasAttribute('loading')) image.setAttribute('loading', 'lazy');
      if (image.getAttribute('loading') !== 'eager') handler('description').element(image);
      if (!image.hasAttribute('decoding')) image.setAttribute('decoding', 'async');
    }});
}

export function productImageResponse(response) {
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html') || typeof HTMLRewriter === 'undefined') return response;
  const headers = new Headers(response.headers);
  for (const name of ['content-length', 'content-encoding', 'etag']) headers.delete(name);
  return rewriteProductImages(new HTMLRewriter()).transform(new Response(response.body, {status: response.status, statusText: response.statusText, headers}));
}

export function mountProductImageSizes(doc = document) {
  if (doc.querySelector('[data-saboo-editor],.web-theme-editor,.web-theme-right')) return;
  const view = doc.defaultView, key = Symbol.for('m31.product-image-sizes');
  if (doc[key]) return doc[key];
  const description = productDescriptionLayout(doc);
  const syncDescription = () => description?.sync();
  const selector = cardSelector + ',' + thumbnailSelector + ',' + descriptionSelector;
  function apply(image) {
    if (image.dataset.m31ImageFallback || image.getAttribute('srcset') && !image.dataset.m31ImageOriginal) return;
    const role = image.matches(thumbnailSelector) ? 'thumbnail' : image.matches(descriptionSelector) ? 'description' : 'card';
    const attrs = productImageAttributes(image.getAttribute('src'), role);
    if (attrs) for (const [name, value] of Object.entries(attrs)) if (image.getAttribute(name) !== value) image.setAttribute(name, value);
  }
  function scan(scope) {
    if (scope.matches?.(selector)) apply(scope);
    scope.querySelectorAll?.(selector).forEach(apply);
  }
  const error = event => {
    const image = event.target;
    if (!image.matches?.('img[data-m31-image-original]')) return;
    if (image.dataset.m31ImageFallback) {
      // The original failed too. Stop here: assigning the same src again would retry forever.
      // Hide only the broken-image icon; alt text stays available to assistive technology.
      image.dataset.m31ImageFailed = 'true';
      image.style.opacity = '0';
      return;
    }
    const original = originalProductImage(image.dataset.m31ImageOriginal);
    if (!original) return;
    image.dataset.m31ImageFallback = 'true';
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
    image.src = original;
  };
  // This script can attach after the first images already failed; their error events are gone.
  const recover = image => {
    if (image.complete && image.naturalWidth === 0 && (image.currentSrc || image.getAttribute('src'))) error({target: image});
  };
  const observer = new view.MutationObserver(records => {
    if (description && records.some(record => record.type === 'childList')) description.sync(records);
    for (const record of records) {
      if (record.type === 'attributes') {
        if (record.target.matches?.(selector)) apply(record.target);
      } else for (const node of record.addedNodes) if (node.nodeType === 1) scan(node);
    }
  });
  doc.addEventListener('error', error, true);
  if (description) {
    doc.addEventListener('m31:native-hydrated', syncDescription, {once: true});
    view.addEventListener('hashchange', description.reveal);
  }
  observer.observe(doc.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['src']});
  doc.querySelectorAll('img[data-m31-image-original]').forEach(recover);
  scan(doc);
  syncDescription();
  const dispose = () => {
    observer.disconnect();
    doc.removeEventListener('error', error, true);
    doc.removeEventListener('m31:native-hydrated', syncDescription);
    if (description) {
      view.removeEventListener('hashchange', description.reveal);
      description.dispose();
    }
    delete doc[key];
  };
  doc[key] = dispose;
  return dispose;
}

/** The same policy must also run after native hydration and async recommendations. */
export function productImageSizingClient() {
  // Wrangler's keepNames transform leaves calls to this helper in serialized functions.
  return `(()=>{
    const __name=(target,name)=>Object.defineProperty(target,'name',{value:name,configurable:true});
    const PRODUCT_IMAGE_WIDTHS=${JSON.stringify(PRODUCT_IMAGE_WIDTHS)};
    const thumbnailSelector=${JSON.stringify(thumbnailSelector)},cardSelector=${JSON.stringify(cardSelector)},descriptionSelector=${JSON.stringify(descriptionSelector)};
    ${originalProductImage.toString()}
    ${productImageAttributes.toString()}
    ${productDescriptionLayout.toString()}
    ${mountProductImageSizes.toString()}
    const start=()=>mountProductImageSizes(document);
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  })();`;
}
