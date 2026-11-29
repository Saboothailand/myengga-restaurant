/** Place the authored prose in the buybox without moving or reloading detail media. */
export function productDescriptionLayout(doc) {
  if (doc.body.dataset.store !== 'saboomall') return;
  const anchor = 'sf-product-description';
  const media = 'img,picture,video,audio,iframe,.image-wrapper,.m31-video-responsive';
  const waitsForHydration = doc.querySelector('script[src*="/_m31/native-core-104.js"]');
  let body, current;

  function createPanel(section, source) {
    if (!source.textContent.trim()) return null;
    const prose = doc.createElement('div');
    prose.className = source.className;
    const moves = [];
    function moveText(from, to) {
      const start = moves.length;
      for (const node of Array.from(from.childNodes)) {
        if (node.nodeType !== 1 && node.nodeType !== 3) continue;
        if (node.nodeType === 1 && node.matches(media)) continue;
        if (node.nodeType === 1 && node.querySelector(media)) {
          // Keep media links, captions, lists and tables together. Split only simple wrappers.
          if (!node.matches('p,div,span,blockquote,section,article')) continue;
          const wrapper = node.cloneNode(false);
          wrapper.removeAttribute('id');
          if (moveText(node, wrapper)) to.append(wrapper);
        } else {
          const marker = doc.createComment('product description');
          node.replaceWith(marker);
          to.append(node);
          moves.push({node, marker});
        }
      }
      if (to.textContent.trim()) return true;
      for (const {marker, node} of moves.splice(start)) marker.replaceWith(node);
      return false;
    }
    if (!moveText(source, prose)) return null;

    const panel = doc.createElement('details');
    panel.className = 'sf-pdp-acc-item';
    panel.id = anchor;
    panel.open = true;
    const title = doc.createElement('summary');
    title.className = 'sf-pdp-acc-trigger';
    const lang = doc.documentElement.lang.split('-')[0].toLowerCase();
    title.textContent = {th: 'รายละเอียดสินค้า', ko: '제품설명'}[lang] || 'Product description';
    const icon = doc.createElement('span');
    icon.className = 'sf-pdp-acc-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '−';
    panel.addEventListener('toggle', () => { icon.textContent = panel.open ? '−' : '+'; });
    title.append(icon);
    const content = doc.createElement('div');
    content.className = 'sf-pdp-acc-panel';
    content.append(prose);
    panel.append(title, content);

    section.removeAttribute('id');
    section.setAttribute('data-m31-description-media', '');
    const display = section.style.getPropertyValue('display');
    const priority = section.style.getPropertyPriority('display');
    if (!source.querySelector(media)) section.style.setProperty('display', 'none', 'important');
    return {panel, moves, restore() {
      panel.remove();
      for (const {marker, node} of moves) marker.replaceWith(node);
      section.id = anchor;
      section.removeAttribute('data-m31-description-media');
      section.style.setProperty('display', display, priority);
    }};
  }

  function reveal() {
    if (current && doc.defaultView.location.hash === '#' + anchor) {
      current.panel.open = true;
      current.panel.scrollIntoView?.();
    }
  }

  function sync(records = []) {
    if (waitsForHydration && doc.documentElement.dataset.m31NativeHydrated !== 'true') return;
    const section = doc.querySelector('section.sf-pdp-description:is(#' + anchor + ',[data-m31-description-media])');
    const buybox = section && doc.querySelector('.sf-pdp .sf-pdp-buybox');
    const next = buybox && section?.querySelector('.sf-pdp-description-body');
    // Retained navigation can replace the rich HTML without replacing its container.
    const replaced = records.some(record => record.target === next && (current
      ? current.moves.some(({marker}) => !next.contains(marker))
      : Array.from(record.addedNodes).some(node => node.nodeType !== 8) &&
        !Array.from(record.removedNodes).some(node => node.nodeType === 8)));
    const changed = next !== body || replaced;
    if (changed) {
      current?.restore();
      body = next;
      current = next ? createPanel(section, next) : null;
    }
    if (!current) return;
    const accordion = buybox.querySelector('.sf-pdp-accordion');
    const returns = accordion?.querySelector('[id$="-trigger-detail-shippingReturns"],[id$="-trigger-shipping-returns"]')?.closest('.sf-pdp-acc-item');
    if (returns) {
      if (returns.nextElementSibling !== current.panel) returns.after(current.panel);
    } else if ((accordion || buybox).lastElementChild !== current.panel) {
      (accordion || buybox).append(current.panel);
    }
    if (changed) reveal();
  }

  return {sync, reveal, dispose: () => current?.restore()};
}
