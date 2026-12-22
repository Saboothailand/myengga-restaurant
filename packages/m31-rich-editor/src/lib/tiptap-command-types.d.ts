/**
 * Tiptap 3: StarterKit nests its own @tiptap/core, so extension side-effect imports
 * duplicate core types. Declare shared chain commands here for tsc (runtime unchanged).
 */
declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    bold: {
      setBold: () => ReturnType
      toggleBold: () => ReturnType
      unsetBold: () => ReturnType
    }
    italic: {
      setItalic: () => ReturnType
      toggleItalic: () => ReturnType
      unsetItalic: () => ReturnType
    }
    strike: {
      setStrike: () => ReturnType
      toggleStrike: () => ReturnType
      unsetStrike: () => ReturnType
    }
    underline: {
      setUnderline: () => ReturnType
      toggleUnderline: () => ReturnType
      unsetUnderline: () => ReturnType
    }
    heading: {
      setHeading: (attributes: { level: number }) => ReturnType
      toggleHeading: (attributes: { level: number }) => ReturnType
    }
    paragraph: {
      setParagraph: () => ReturnType
    }
    bulletList: {
      toggleBulletList: () => ReturnType
    }
    orderedList: {
      toggleOrderedList: () => ReturnType
    }
    blockquote: {
      toggleBlockquote: () => ReturnType
    }
    horizontalRule: {
      setHorizontalRule: () => ReturnType
    }
    codeBlock: {
      toggleCodeBlock: () => ReturnType
    }
    textAlign: {
      setTextAlign: (alignment: 'left' | 'center' | 'right' | 'justify') => ReturnType
      unsetTextAlign: () => ReturnType
    }
    link: {
      setLink: (attributes: { href: string; target?: string | null; rel?: string | null }) => ReturnType
      unsetLink: () => ReturnType
      extendMarkRange: (typeOrName: string) => ReturnType
    }
    color: {
      setColor: (color: string) => ReturnType
      unsetColor: () => ReturnType
    }
    highlight: {
      setHighlight: (attributes?: { color?: string }) => ReturnType
      unsetHighlight: () => ReturnType
    }
    fontFamily: {
      setFontFamily: (fontFamily: string) => ReturnType
      unsetFontFamily: () => ReturnType
    }
    table: {
      insertTable: (options?: {
        rows?: number
        cols?: number
        withHeaderRow?: boolean
      }) => ReturnType
      addColumnAfter: () => ReturnType
      addColumnBefore: () => ReturnType
      deleteColumn: () => ReturnType
      addRowAfter: () => ReturnType
      addRowBefore: () => ReturnType
      deleteRow: () => ReturnType
      deleteTable: () => ReturnType
      mergeCells: () => ReturnType
      splitCell: () => ReturnType
      toggleHeaderCell: () => ReturnType
      setCellAttribute: (name: string, value: unknown) => ReturnType
    }
    undoRedo: {
      undo: () => ReturnType
      redo: () => ReturnType
    }
  }
}

export {}
