export type DcImageAlign = 'left' | 'center' | 'right'
export type DcImageLayout =
  | 'inline'
  | 'wrap-left'
  | 'wrap-right'
  | 'break-text'
  | 'behind'
  | 'infront'

export function parseWidthPercent(img: HTMLImageElement | null, fallback = 100): number {
  const raw = img?.getAttribute('data-width-percent')
  const n = raw ? Number(raw) : fallback
  return Math.max(5, Math.min(100, Number.isFinite(n) ? n : fallback))
}

function readAlign(wrapper: HTMLElement): DcImageAlign {
  const a = wrapper.getAttribute('data-align')
  if (a === 'left' || a === 'right') return a
  return 'center'
}

function readLayout(wrapper: HTMLElement): DcImageLayout {
  const l = wrapper.getAttribute('data-layout')
  if (
    l === 'inline' ||
    l === 'wrap-left' ||
    l === 'wrap-right' ||
    l === 'break-text' ||
    l === 'behind' ||
    l === 'infront'
  ) {
    return l
  }
  return 'break-text'
}

/** Apply block/float layout + left/center/right (Word-style, not absolute x/y). */
function readMarginPx(wrapper: HTMLElement): number {
  const raw = wrapper.getAttribute('data-margin')
  const n = raw ? Number(raw) : 10
  return Number.isFinite(n) ? Math.max(0, Math.min(120, Math.round(n))) : 10
}

export function applyImageWrapperStyles(
  wrapper: HTMLElement,
  opts?: { align?: DcImageAlign; layout?: DcImageLayout; widthPercent?: number; marginPx?: number },
): void {
  const align = opts?.align ?? readAlign(wrapper)
  const layout = opts?.layout ?? readLayout(wrapper)
  const img = wrapper.querySelector('img') as HTMLImageElement | null
  const pct = opts?.widthPercent ?? parseWidthPercent(img)
  const marginPx = opts?.marginPx ?? readMarginPx(wrapper)
  wrapper.setAttribute('data-margin', String(marginPx))

  wrapper.setAttribute('data-align', align)
  wrapper.setAttribute('data-layout', layout)
  wrapper.contentEditable = 'false'
  wrapper.style.setProperty('--img-max', `${pct}%`)

  if (img) {
    if (!img.classList.contains('resizable-image')) img.classList.add('resizable-image')
    img.setAttribute('data-width-percent', String(Math.round(pct)))
    img.style.width = '100%'
    img.style.height = 'auto'
    img.style.display = 'block'
    img.style.maxWidth = '100%'
    img.style.margin = '0'
  }

  if (layout === 'wrap-left') {
    wrapper.style.cssText = `float: left; clear: left; margin: ${marginPx}px 15px ${marginPx}px 0; max-width: ${pct}%; width: auto; display: block;`
    wrapper.style.setProperty('--img-max', `${pct}%`)
    return
  }
  if (layout === 'wrap-right') {
    wrapper.style.cssText = `float: right; clear: right; margin: ${marginPx}px 0 ${marginPx}px 15px; max-width: ${pct}%; width: auto; display: block;`
    wrapper.style.setProperty('--img-max', `${pct}%`)
    return
  }
  if (layout === 'behind') {
    wrapper.style.cssText = `position: absolute; z-index: -1; opacity: 0.3; max-width: ${pct}%; width: auto; display: block;`
    return
  }
  if (layout === 'infront') {
    wrapper.style.cssText = `position: relative; z-index: 10; max-width: ${pct}%; width: fit-content; margin: ${marginPx}px auto; display: block;`
    return
  }

  wrapper.style.cssText = ''
  wrapper.style.setProperty('--img-max', `${pct}%`)
  wrapper.setAttribute('data-width-percent', String(Math.round(pct)))
  wrapper.style.display = 'block'
  const blockPct = Math.max(5, Math.min(100, pct))
  if (blockPct >= 99) {
    wrapper.style.width = '100%'
    wrapper.style.maxWidth = '100%'
  } else {
    wrapper.style.width = `${blockPct}%`
    wrapper.style.maxWidth = `${blockPct}%`
  }
  if (layout === 'break-text') {
    wrapper.style.clear = 'both'
  } else {
    wrapper.style.removeProperty('clear')
  }

  if (align === 'left') {
    wrapper.style.margin = `${marginPx}px auto ${marginPx}px 0`
    wrapper.style.marginRight = 'auto'
    wrapper.style.marginLeft = '0'
  } else if (align === 'center') {
    wrapper.style.margin = `${marginPx}px auto`
  } else {
    wrapper.style.margin = `${marginPx}px 0 ${marginPx}px auto`
    wrapper.style.marginLeft = 'auto'
    wrapper.style.marginRight = '0'
  }
}

export function ensureImageWrapper(img: HTMLImageElement): HTMLElement {
  let wrapper = img.closest('.image-wrapper') as HTMLElement | null
  if (!wrapper) {
    wrapper = document.createElement('div')
    wrapper.className = 'image-wrapper'
    wrapper.setAttribute('data-align', 'center')
    wrapper.setAttribute('data-layout', 'break-text')
    img.parentNode?.insertBefore(wrapper, img)
    wrapper.appendChild(img)
  }
  applyImageWrapperStyles(wrapper, {})
  return wrapper
}

export function normalizeEditorImages(container: HTMLElement): void {
  container.querySelectorAll('img').forEach(node => {
    const img = node as HTMLImageElement
    const wrapper = img.closest('.image-wrapper') as HTMLElement | null
    if (wrapper) applyImageWrapperStyles(wrapper, {})
    else ensureImageWrapper(img)
  })
}

/** Preview / print — mirrors editor `.rich-text-editor .image-wrapper` rules */
export const DC_IMAGE_WRAPPER_PRINT_CSS = `
  .qp-print-text .image-wrapper,
  .qp-section-blocks .image-wrapper {
    position: relative;
    display: block;
    max-width: var(--img-max, 100%);
    page-break-inside: avoid;
  }
  .qp-print-text .image-wrapper[data-width-percent="100"],
  .qp-section-blocks .image-wrapper[data-width-percent="100"] {
    width: 100%;
    max-width: 100%;
  }
  .qp-print-text .image-wrapper[data-align="left"],
  .qp-section-blocks .image-wrapper[data-align="left"] {
    margin: 10px auto 10px 0;
  }
  .qp-print-text .image-wrapper[data-align="center"],
  .qp-section-blocks .image-wrapper[data-align="center"] {
    margin: 10px auto;
  }
  .qp-print-text .image-wrapper[data-align="right"],
  .qp-section-blocks .image-wrapper[data-align="right"] {
    margin: 10px 0 10px auto;
  }
  .qp-print-text .image-wrapper[data-layout="wrap-left"],
  .qp-section-blocks .image-wrapper[data-layout="wrap-left"] {
    float: left;
    clear: left;
    margin: 5px 15px 10px 0;
    width: auto;
  }
  .qp-print-text .image-wrapper[data-layout="wrap-right"],
  .qp-section-blocks .image-wrapper[data-layout="wrap-right"] {
    float: right;
    clear: right;
    margin: 5px 0 10px 15px;
    width: auto;
  }
  .qp-print-text .image-wrapper[data-layout="break-text"],
  .qp-section-blocks .image-wrapper[data-layout="break-text"] {
    clear: both;
  }
  .qp-print-text .image-wrapper img,
  .qp-print-text .image-wrapper .resizable-image,
  .qp-section-blocks .image-wrapper img,
  .qp-section-blocks .image-wrapper .resizable-image {
    display: block;
    width: 100%;
    height: auto;
    max-width: 100%;
    margin: 0;
    page-break-inside: avoid;
  }
  .qp-print-text td .image-wrapper,
  .qp-print-text th .image-wrapper,
  .qp-section-blocks td .image-wrapper,
  .qp-section-blocks th .image-wrapper {
    margin: 5px auto;
    float: none;
    clear: none;
  }
`
