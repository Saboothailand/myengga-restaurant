/** Post-process editor HTML for legacy TinyMCE / board table colgroup parity. */

function tableColumnCount(table: HTMLTableElement): number {
  let max = 0
  for (const row of Array.from(table.rows)) {
    let cols = 0
    for (const cell of Array.from(row.cells)) {
      cols += Number(cell.colSpan) || 1
    }
    max = Math.max(max, cols)
  }
  return max || 1
}

export function ensureDcTableColgroup(table: HTMLTableElement): void {
  const colCount = tableColumnCount(table)
  let colgroup = table.querySelector('colgroup')
  const existingCols = colgroup ? colgroup.querySelectorAll('col') : null
  if (colgroup && existingCols && existingCols.length !== colCount) {
    colgroup.remove()
    colgroup = null
  }
  if (!colgroup) {
    colgroup = document.createElement('colgroup')
    const firstRow = table.rows[0]
    for (let i = 0; i < colCount; i++) {
      const col = document.createElement('col')
      const cell = firstRow?.cells[i] as HTMLTableCellElement | undefined
      const w = cell?.getAttribute('colwidth') || cell?.style.width
      if (w) col.style.width = w.endsWith('%') || w.endsWith('px') ? w : `${w}px`
      colgroup.appendChild(col)
    }
    table.insertBefore(colgroup, table.firstChild)
  }
}

export function normalizeM31RichEditorHtml(html: string): string {
  if (!html?.trim() || typeof document === 'undefined') return html
  const wrap = document.createElement('div')
  wrap.innerHTML = html
  for (const table of Array.from(wrap.querySelectorAll('table'))) {
    table.classList.add('dc-resizable-table')
    ensureDcTableColgroup(table as HTMLTableElement)
  }
  return wrap.innerHTML
}
