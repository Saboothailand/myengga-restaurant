export { default as M31RichEditor } from './components/m31-rich-editor/M31RichEditor'
export type {
  M31RichEditorHandle,
  M31RichEditorProps,
  M31RichEditorProductImage,
} from './components/m31-rich-editor/M31RichEditor'

export { m31RichEditorCopy, M31_FONT_FAMILIES, M31_FONT_SIZES } from './components/m31-rich-editor/copy'
export type { M31RichEditorLocale, M31RichEditorCopyStrings } from './components/m31-rich-editor/copy'

export { buildM31RichEditorExtensions } from './components/m31-rich-editor/build-extensions'
export type { M31RichEditorPreset } from './components/m31-rich-editor/build-extensions'

export { normalizeM31RichEditorHtml } from './lib/normalize-editor-html'
export { cleanPastedHtml } from './lib/paste-allowlist'
export {
  m31EditorLinkHref,
  normalizeEditorLinkHref,
  stripEditorInternalLocalePrefix,
  isMailtoOrTel,
} from './lib/editor-link-href'
export type { M31EditorLinkKind } from './lib/editor-link-href'

export { applyImageWrapperStyles, ensureImageWrapper } from './lib/image-wrapper-styles'
export type { DcImageAlign, DcImageLayout } from './lib/image-wrapper-styles'

export {
  BOARD_IMAGE_WRAPPER_CLASS,
  BOARD_RESIZABLE_IMAGE_CLASS,
  BOARD_STYLE_ALLOWED_PROPS,
  BOARD_IMAGE_WRAPPER_ATTRS,
  BOARD_VIDEO_WRAPPER_CLASS,
  BOARD_IFRAME_ATTRS,
} from './lib/board-body-html-allowlist'

export {
  analyzeM31RichEditorHtmlCompat,
} from './lib/html-editor-compat'
export type { M31RichEditorCompatIssue } from './lib/html-editor-compat'

export {
  isAllowedM31VideoEmbedSrc,
  resolveVideoEmbedSrc,
  buildM31VideoEmbedHtml,
  M31_VIDEO_WRAPPER_CLASS,
} from './lib/video-embed'
export type { M31VideoEmbedAttrs } from './lib/video-embed'

export { countHtmlImagesMissingAlt } from './lib/editor-alt-audit'

export { bodyHasBlobOrDataImages, htmlHasBlobOrDataImages } from './lib/html-body-blob-check'

export {
  M31_BOARD_INLINE_IMAGE_MAX,
  sanitizeM31RichEditorBodyHtml,
  sanitizeM31RichEditorBodyForDisplay,
} from './lib/sanitize-board-body-html'
export type { SanitizeM31RichEditorBodyOptions } from './lib/sanitize-board-body-html'
