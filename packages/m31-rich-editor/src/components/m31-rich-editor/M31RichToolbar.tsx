'use client'

import type { Editor } from '@tiptap/react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Eraser,
  Expand,
  Eye,
  Image as ImageIcon,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  MoreHorizontal,
  Outdent,
  Redo,
  Strikethrough,
  Underline,
  Undo,
  Unlink,
  Video,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { ColorPickerButton } from './ColorPickerButton'
import {
  M31_FONT_FAMILIES,
  M31_FONT_SIZES,
  m31RichEditorCopy,
  type M31RichEditorLocale,
} from './copy'
import type { M31RichEditorPreset } from './build-extensions'
import { M31ImageContextToolbar } from './M31ImageContextToolbar'
import { TableToolbarMenus } from './TableToolbarMenus'
import { DropdownItem, ToolbarDropdown } from './ToolbarDropdown'

function TbBtn({
  title,
  active,
  onClick,
  children,
}: {
  title: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={`m31-re-btn${active ? ' is-active' : ''}`}
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function parseFontSizePx(raw: string): string {
  const m = /^(\d+(?:\.\d+)?)\s*px$/i.exec(raw.trim())
  return m ? m[1]! : ''
}

function BasicFontSizeControls({
  editor,
  copy,
  activeFontSize,
}: {
  editor: Editor
  copy: ReturnType<typeof m31RichEditorCopy>
  activeFontSize: string
}) {
  const [draft, setDraft] = useState('')

  useEffect(() => {
    setDraft(parseFontSizePx(activeFontSize))
  }, [activeFontSize])

  const applyPx = (raw: string) => {
    const n = Number(String(raw).trim())
    if (!Number.isFinite(n) || n < 8 || n > 96) {
      editor.chain().focus().unsetFontSize().run()
      setDraft('')
      return
    }
    const rounded = Math.round(n)
    editor.chain().focus().setFontSize(`${rounded}px`).run()
    setDraft(String(rounded))
  }

  return (
    <div className="m31-re-group m31-re-font-size-basic">
      <ToolbarDropdown
        label={copy.fontSize}
        valueLabel={activeFontSize || copy.themeDefault}
        title={copy.fontSize}
      >
        {(close) => (
          <>
            <DropdownItem
              key="theme-default-size-basic"
              active={!activeFontSize}
              onPick={() => {
                editor.chain().focus().unsetFontSize().run()
                setDraft('')
                close()
              }}
            >
              {copy.themeDefault}
            </DropdownItem>
            {M31_FONT_SIZES.map((sz) => (
              <DropdownItem
                key={sz}
                active={activeFontSize === sz}
                onPick={() => {
                  editor.chain().focus().setFontSize(sz).run()
                  setDraft(parseFontSizePx(sz))
                  close()
                }}
              >
                {sz}
              </DropdownItem>
            ))}
          </>
        )}
      </ToolbarDropdown>
      <label className="m31-re-font-size-num">
        <span className="m31-re-font-size-num-label">{copy.fontSizePx}</span>
        <input
          type="number"
          className="m31-re-font-size-input"
          min={8}
          max={96}
          step={1}
          value={draft}
          placeholder="16"
          title={copy.fontSizePxHint}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => applyPx(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              applyPx(draft)
              ;(e.target as HTMLInputElement).blur()
            }
          }}
        />
        <span className="m31-re-font-size-unit">px</span>
      </label>
    </div>
  )
}

const BLOCKS = [
  { id: 'p', labelKey: 'paragraph' as const, level: 0 },
  { id: 'h1', labelKey: 'heading1' as const, level: 1 },
  { id: 'h2', labelKey: 'heading2' as const, level: 2 },
  { id: 'h3', labelKey: 'heading3' as const, level: 3 },
  { id: 'h4', labelKey: 'heading4' as const, level: 4 },
  { id: 'h5', labelKey: 'heading5' as const, level: 5 },
  { id: 'h6', labelKey: 'heading6' as const, level: 6 },
  { id: 'blockquote', labelKey: 'blockquote' as const, level: -1 },
]

function RightToolbarGroups({
  editor,
  copy,
  onLink,
  onImage,
  onMedia,
  showMedia,
  locale,
}: {
  editor: Editor
  copy: ReturnType<typeof m31RichEditorCopy>
  onLink: () => void
  onImage: () => void
  onMedia?: () => void
  showMedia?: boolean
  locale: M31RichEditorLocale
}) {
  return (
    <>
      <span className="m31-re-sep" />
      <div className="m31-re-group">
        <TbBtn title={copy.bulletList} active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.orderedList} active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.outdent} onClick={() => editor.chain().focus().outdentParagraph().run()}>
          <Outdent className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.indent} onClick={() => editor.chain().focus().indentParagraph().run()}>
          <Indent className="m31-re-icon" />
        </TbBtn>
      </div>
      <span className="m31-re-sep" />
      <div className="m31-re-group">
        <TbBtn title={copy.link} onClick={onLink}>
          <Link2 className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.unlink} onClick={() => editor.chain().focus().unsetLink().run()}>
          <Unlink className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.image} onClick={onImage}>
          <ImageIcon className="m31-re-icon" />
        </TbBtn>
        {showMedia && onMedia ? (
          <TbBtn title={copy.media} onClick={onMedia}>
            <Video className="m31-re-icon" />
          </TbBtn>
        ) : null}
      </div>
      <span className="m31-re-sep" />
      <TableToolbarMenus editor={editor} locale={locale} />
    </>
  )
}

function Stage3MoreTools({
  copy,
  htmlSourceMode,
  onHtmlSource,
  onPreview,
  onFullscreen,
}: {
  copy: ReturnType<typeof m31RichEditorCopy>
  htmlSourceMode: boolean
  onHtmlSource: () => void
  onPreview: () => void
  onFullscreen: () => void
}) {
  return (
    <>
      <TbBtn title={copy.htmlSource} active={htmlSourceMode} onClick={onHtmlSource}>
        <Code2 className="m31-re-icon" />
      </TbBtn>
      <TbBtn title={copy.preview} onClick={onPreview}>
        <Eye className="m31-re-icon" />
      </TbBtn>
      <TbBtn title={copy.fullscreen} onClick={onFullscreen}>
        <Expand className="m31-re-icon" />
      </TbBtn>
    </>
  )
}

export function M31RichToolbar({
  editor,
  locale,
  onLink,
  onImage,
  onMedia,
  showMedia,
  showStage3Tools,
  htmlSourceMode,
  onHtmlSource,
  onPreview,
  onFullscreen,
  onImageAdvancedEdit,
  headingLevels,
  overflowMode,
  selectionRevision,
  preset = 'full',
}: {
  editor: Editor
  locale: M31RichEditorLocale
  onLink: () => void
  onImage: () => void
  onMedia?: () => void
  showMedia?: boolean
  showStage3Tools?: boolean
  htmlSourceMode?: boolean
  onHtmlSource?: () => void
  onPreview?: () => void
  onFullscreen?: () => void
  onImageAdvancedEdit?: () => void
  headingLevels?: readonly (1 | 2 | 3 | 4 | 5 | 6)[]
  overflowMode: boolean
  selectionRevision: number
  preset?: M31RichEditorPreset
}) {
  const copy = m31RichEditorCopy(locale)
  const [moreOpen, setMoreOpen] = useState(false)
  const [lastTextColor, setLastTextColor] = useState('#222f3e')
  const [lastBgColor, setLastBgColor] = useState('#ffff00')

  const activeBlock = useMemo(() => {
    if (editor.isActive('blockquote')) return 'blockquote'
    for (let l = 1; l <= 6; l++) {
      if (editor.isActive('heading', { level: l })) return `h${l}`
    }
    return 'p'
  }, [editor, selectionRevision])

  const activeFontFamily = useMemo(() => {
    void selectionRevision
    const ff = editor.getAttributes('textStyle').fontFamily as string | undefined
    return ff?.trim() || ''
  }, [editor, selectionRevision])

  const activeFontSize = useMemo(() => {
    void selectionRevision
    const sz = editor.getAttributes('textStyle').fontSize as string | undefined
    return sz?.trim() || ''
  }, [editor, selectionRevision])

  const allowedBlocks = useMemo(() => {
    if (!headingLevels?.length) return BLOCKS
    const allowed = new Set(headingLevels.map((l) => `h${l}`))
    return BLOCKS.filter((b) => b.id === 'p' || b.id === 'blockquote' || allowed.has(b.id))
  }, [headingLevels])

  const blockLabel = copy[allowedBlocks.find((b) => b.id === activeBlock)?.labelKey ?? 'paragraph']

  if (preset === 'basic') {
    return (
      <div className="m31-re-toolbar-wrap">
        <div className="m31-re-toolbar">
          <div className="m31-re-group">
            <TbBtn title={`${copy.undo} (Ctrl+Z)`} onClick={() => editor.chain().focus().undo().run()}>
              <Undo className="m31-re-icon" />
            </TbBtn>
            <TbBtn title={`${copy.redo} (Ctrl+Shift+Z)`} onClick={() => editor.chain().focus().redo().run()}>
              <Redo className="m31-re-icon" />
            </TbBtn>
          </div>
          <span className="m31-re-sep" />
          <BasicFontSizeControls editor={editor} copy={copy} activeFontSize={activeFontSize} />
          <span className="m31-re-sep" />
          <div className="m31-re-group">
            <TbBtn title={copy.bold} active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
              <Bold className="m31-re-icon" />
            </TbBtn>
            <TbBtn title={copy.italic} active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
              <Italic className="m31-re-icon" />
            </TbBtn>
            <TbBtn title={copy.underline} active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
              <Underline className="m31-re-icon" />
            </TbBtn>
          </div>
          <span className="m31-re-sep" />
          <div className="m31-re-group">
            <TbBtn title={copy.link} onClick={onLink}>
              <Link2 className="m31-re-icon" />
            </TbBtn>
            <TbBtn title={copy.unlink} onClick={() => editor.chain().focus().unsetLink().run()}>
              <Unlink className="m31-re-icon" />
            </TbBtn>
          </div>
          <span className="m31-re-sep" />
          <div className="m31-re-group">
            <TbBtn title={copy.bulletList} active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
              <List className="m31-re-icon" />
            </TbBtn>
            <TbBtn title={copy.orderedList} active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
              <ListOrdered className="m31-re-icon" />
            </TbBtn>
          </div>
        </div>
        <p className="m31-re-basic-hint">{copy.basicEnterHint}</p>
      </div>
    )
  }

  const setBlock = (id: string) => {
    if (id === 'p') editor.chain().focus().setParagraph().run()
    else if (id === 'blockquote') editor.chain().focus().toggleBlockquote().run()
    else {
      const level = Number(id.replace('h', '')) as 1 | 2 | 3 | 4 | 5 | 6
      editor.chain().focus().toggleHeading({ level }).run()
    }
  }

  const primary = (
    <>
      <div className="m31-re-group">
        <TbBtn title={`${copy.undo} (Ctrl+Z)`} onClick={() => editor.chain().focus().undo().run()}>
          <Undo className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={`${copy.redo} (Ctrl+Shift+Z)`} onClick={() => editor.chain().focus().redo().run()}>
          <Redo className="m31-re-icon" />
        </TbBtn>
      </div>
      <span className="m31-re-sep" />
      <div className="m31-re-group">
        <ToolbarDropdown label={copy.paragraph} valueLabel={blockLabel} title={copy.paragraph}>
          {(close) =>
            allowedBlocks.map((b) => (
              <DropdownItem
                key={b.id}
                active={activeBlock === b.id}
                style={
                  b.id.startsWith('h')
                    ? {
                        fontFamily: "'Playfair Display', Georgia, serif",
                        fontSize: `${1.75 - (Number(b.id.replace('h', '')) - 1) * 0.15}rem`,
                      }
                    : undefined
                }
                onPick={() => {
                  setBlock(b.id)
                  close()
                }}
              >
                {copy[b.labelKey]}
              </DropdownItem>
            ))
          }
        </ToolbarDropdown>
        <ToolbarDropdown
          label={copy.fontFamily}
          valueLabel={activeFontFamily ? M31_FONT_FAMILIES.find((f) => f.value === activeFontFamily)?.label ?? activeFontFamily : copy.themeDefault}
          title={copy.fontFamily}
          widthClass="m31-re-dd--font"
        >
          {(close) => (
            <>
              <DropdownItem
                key="theme-default-font"
                active={!activeFontFamily}
                onPick={() => {
                  editor.chain().focus().unsetFontFamily().run()
                  close()
                }}
              >
                {copy.themeDefault}
              </DropdownItem>
              {M31_FONT_FAMILIES.map((f) => (
                <DropdownItem
                  key={f.value}
                  active={activeFontFamily === f.value}
                  style={{ fontFamily: f.value }}
                  onPick={() => {
                    editor.chain().focus().setFontFamily(f.value).run()
                    close()
                  }}
                >
                  {f.label}
                </DropdownItem>
              ))}
            </>
          )}
        </ToolbarDropdown>
        <ToolbarDropdown
          label={copy.fontSize}
          valueLabel={activeFontSize || copy.themeDefault}
          title={copy.fontSize}
        >
          {(close) => (
            <>
              <DropdownItem
                key="theme-default-size"
                active={!activeFontSize}
                onPick={() => {
                  editor.chain().focus().unsetFontSize().run()
                  close()
                }}
              >
                {copy.themeDefault}
              </DropdownItem>
              {M31_FONT_SIZES.map((sz) => (
                <DropdownItem
                  key={sz}
                  active={activeFontSize === sz}
                  onPick={() => {
                    editor.chain().focus().setFontSize(sz).run()
                    close()
                  }}
                >
                  {sz}
                </DropdownItem>
              ))}
            </>
          )}
        </ToolbarDropdown>
      </div>
      <span className="m31-re-sep" />
      <div className="m31-re-group">
        <TbBtn title={copy.bold} active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.italic} active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.underline} active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.strikethrough} active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough className="m31-re-icon" />
        </TbBtn>
        <ColorPickerButton
          locale={locale}
          lastTextColor={lastTextColor}
          lastBgColor={lastBgColor}
          textActive={editor.isActive('textStyle', { color: lastTextColor })}
          bgActive={editor.isActive('highlight', { color: lastBgColor })}
          onApplyText={(c) => {
            setLastTextColor(c)
            editor.chain().focus().setColor(c).run()
          }}
          onApplyBackground={(c) => {
            setLastBgColor(c)
            editor.chain().focus().setHighlight({ color: c }).run()
          }}
          onClearText={() => editor.chain().focus().unsetColor().run()}
          onClearBackground={() => editor.chain().focus().unsetHighlight().run()}
        />
      </div>
      <span className="m31-re-sep" />
      <div className="m31-re-group">
        <TbBtn title={copy.alignLeft} active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
          <AlignLeft className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.alignCenter} active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
          <AlignCenter className="m31-re-icon" />
        </TbBtn>
        <TbBtn title={copy.alignRight} active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
          <AlignRight className="m31-re-icon" />
        </TbBtn>
      </div>
      {!overflowMode ? (
        <RightToolbarGroups
          editor={editor}
          copy={copy}
          onLink={onLink}
          onImage={onImage}
          onMedia={onMedia}
          showMedia={showMedia}
          locale={locale}
        />
      ) : null}
    </>
  )

  return (
    <div className="m31-re-toolbar-wrap">
      <div className="m31-re-toolbar">
        {primary}
        {!overflowMode ? (
          <>
            <span className="m31-re-toolbar-spacer" />
            <TbBtn title={copy.more} active={moreOpen} onClick={() => setMoreOpen((v) => !v)}>
              <MoreHorizontal className="m31-re-icon" />
            </TbBtn>
          </>
        ) : null}
      </div>
      {overflowMode ? (
        <div className="m31-re-toolbar m31-re-toolbar--second">
          <TbBtn title={copy.more} active={moreOpen} onClick={() => setMoreOpen((v) => !v)}>
            <MoreHorizontal className="m31-re-icon" />
          </TbBtn>
          <RightToolbarGroups
            editor={editor}
            copy={copy}
            onLink={onLink}
            onImage={onImage}
            onMedia={onMedia}
            showMedia={showMedia}
            locale={locale}
          />
          {moreOpen ? (
            <>
              <span className="m31-re-sep" />
              {showStage3Tools ? (
                <Stage3MoreTools
                  copy={copy}
                  htmlSourceMode={Boolean(htmlSourceMode)}
                  onHtmlSource={onHtmlSource ?? (() => {})}
                  onPreview={onPreview ?? (() => {})}
                  onFullscreen={onFullscreen ?? (() => {})}
                />
              ) : null}
              <TbBtn
                title={copy.clearFormat}
                onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
              >
                <Eraser className="m31-re-icon" />
              </TbBtn>
            </>
          ) : null}
        </div>
      ) : moreOpen ? (
        <div className="m31-re-toolbar m31-re-toolbar--second">
          {showStage3Tools ? (
            <Stage3MoreTools
              copy={copy}
              htmlSourceMode={Boolean(htmlSourceMode)}
              onHtmlSource={onHtmlSource ?? (() => {})}
              onPreview={onPreview ?? (() => {})}
              onFullscreen={onFullscreen ?? (() => {})}
            />
          ) : null}
          <TbBtn
            title={copy.clearFormat}
            onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
          >
            <Eraser className="m31-re-icon" />
          </TbBtn>
        </div>
      ) : null}
      <M31ImageContextToolbar
        editor={editor}
        selectionRevision={selectionRevision}
        onAdvancedEdit={onImageAdvancedEdit}
      />
    </div>
  )
}
