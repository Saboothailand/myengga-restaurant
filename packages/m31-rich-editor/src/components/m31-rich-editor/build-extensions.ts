import CharacterCount from '@tiptap/extension-character-count'
import Color from '@tiptap/extension-color'
import FontFamily from '@tiptap/extension-font-family'
import Highlight from '@tiptap/extension-highlight'
import Placeholder from '@tiptap/extension-placeholder'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'
import type { Extensions } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'

import {
  M31DcTable,
  M31TableCell,
  M31TableHeader,
  M31TableRow,
} from './extensions/m31-dc-table'
import { M31BasicEnterLineBreak } from './extensions/m31-basic-enter-line-break'
import { M31FontSize } from './extensions/m31-font-size'
import { M31HardBreak } from './extensions/m31-hard-break'
import { M31ImageWrapper } from './extensions/m31-image-wrapper'
import { M31Paragraph } from './extensions/m31-paragraph-indent'
import { M31PasteCleanup } from './extensions/m31-paste-cleanup'
import { M31PreBlock } from './extensions/m31-pre-block'
import { M31StyledLink } from './extensions/m31-styled-link'

import { M31VideoEmbed } from './extensions/m31-video-embed'

const DEFAULT_HEADING_LEVELS = [1, 2, 3, 4, 5, 6] as const

export type M31RichEditorPreset = 'full' | 'basic'

export function buildM31RichEditorExtensions(opts: {
  placeholder?: string
  headingLevels?: readonly (1 | 2 | 3 | 4 | 5 | 6)[]
  preset?: M31RichEditorPreset
}): Extensions {
  if (opts.preset === 'basic') {
    return [
      StarterKit.configure({
        heading: false,
        hardBreak: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        link: false,
        underline: false,
      }),
      M31HardBreak,
      M31BasicEnterLineBreak,
      TextStyle,
      M31FontSize,
      Underline,
      M31StyledLink,
      M31PasteCleanup,
      Placeholder.configure({ placeholder: opts.placeholder ?? 'Enter content…' }),
      CharacterCount,
    ] as Extensions
  }

  const headingLevels = opts.headingLevels?.length
    ? ([...opts.headingLevels] as (1 | 2 | 3 | 4 | 5 | 6)[])
    : [...DEFAULT_HEADING_LEVELS]
  return [
    StarterKit.configure({
      heading: { levels: headingLevels },
      hardBreak: false,
      paragraph: false,
      codeBlock: false,
      link: false,
      underline: false,
    }),
    M31Paragraph,
    M31PreBlock,
    M31HardBreak,
    Underline,
    TextStyle,
    Color,
    Highlight.configure({ multicolor: true }),
    FontFamily,
    M31FontSize,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    M31StyledLink,
    M31ImageWrapper,
    M31VideoEmbed,
    M31DcTable,
    M31TableRow,
    M31TableHeader,
    M31TableCell,
    M31PasteCleanup,
    Placeholder.configure({ placeholder: opts.placeholder ?? 'Enter content…' }),
    CharacterCount,
  ] as Extensions
}
