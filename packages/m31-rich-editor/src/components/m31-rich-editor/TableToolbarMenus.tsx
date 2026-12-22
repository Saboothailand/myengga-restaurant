'use client'

import type { Editor } from '@tiptap/react'
import { Table2, Trash2 } from 'lucide-react'
import { useState } from 'react'

import type { M31RichEditorLocale } from './copy'
import { m31RichEditorCopy } from './copy'
import { DropdownItem, ToolbarDropdown } from './ToolbarDropdown'
import { TableInsertGrid } from './TableInsertGrid'

function TbBtn({
  title,
  onClick,
  children,
}: {
  title: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className="m31-re-btn"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

export function TableToolbarMenus({ editor, locale }: { editor: Editor; locale: M31RichEditorLocale }) {
  const copy = m31RichEditorCopy(locale)
  const [gridOpen, setGridOpen] = useState(false)
  const inTable = editor.isActive('table')

  const insertTable = (rows: number, cols: number) => {
    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run()
  }

  return (
    <div className="m31-re-group m31-re-table-tools">
      <div className="m31-re-dd m31-re-table-insert">
        <TbBtn title={copy.table} onClick={() => setGridOpen((v) => !v)}>
          <Table2 className="m31-re-icon" />
        </TbBtn>
        <TableInsertGrid
          open={gridOpen}
          locale={locale}
          onClose={() => setGridOpen(false)}
          onInsert={insertTable}
        />
      </div>
      {inTable ? (
        <>
          <ToolbarDropdown label={copy.table} valueLabel={copy.tableCell} title={copy.tableCell}>
            {(close) => (
              <>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().mergeCells().run()
                    close()
                  }}
                >
                  {copy.mergeCells}
                </DropdownItem>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().splitCell().run()
                    close()
                  }}
                >
                  {copy.splitCell}
                </DropdownItem>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().toggleHeaderCell().run()
                    close()
                  }}
                >
                  {copy.toggleHeaderCell}
                </DropdownItem>
              </>
            )}
          </ToolbarDropdown>
          <ToolbarDropdown label={copy.tableRow} valueLabel={copy.tableRow} title={copy.tableRow}>
            {(close) => (
              <>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().addRowBefore().run()
                    close()
                  }}
                >
                  {copy.addRowBefore}
                </DropdownItem>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().addRowAfter().run()
                    close()
                  }}
                >
                  {copy.addRowAfter}
                </DropdownItem>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().deleteRow().run()
                    close()
                  }}
                >
                  {copy.deleteRow}
                </DropdownItem>
              </>
            )}
          </ToolbarDropdown>
          <ToolbarDropdown label={copy.tableColumn} valueLabel={copy.tableColumn} title={copy.tableColumn}>
            {(close) => (
              <>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().addColumnBefore().run()
                    close()
                  }}
                >
                  {copy.addColumnBefore}
                </DropdownItem>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().addColumnAfter().run()
                    close()
                  }}
                >
                  {copy.addColumnAfter}
                </DropdownItem>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().deleteColumn().run()
                    close()
                  }}
                >
                  {copy.deleteColumn}
                </DropdownItem>
              </>
            )}
          </ToolbarDropdown>
          <ToolbarDropdown label={copy.tableProps} valueLabel={copy.tableProps} title={copy.tableProps}>
            {(close) => (
              <>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().setCellAttribute('style', 'background-color: #f8fafc').run()
                    close()
                  }}
                >
                  {copy.tableCellShade}
                </DropdownItem>
                <DropdownItem
                  onPick={() => {
                    editor.chain().focus().setCellAttribute('style', null).run()
                    close()
                  }}
                >
                  {copy.clearCellShade}
                </DropdownItem>
              </>
            )}
          </ToolbarDropdown>
          <TbBtn title={copy.deleteTable} onClick={() => editor.chain().focus().deleteTable().run()}>
            <Trash2 className="m31-re-icon" />
          </TbBtn>
        </>
      ) : null}
    </div>
  )
}
