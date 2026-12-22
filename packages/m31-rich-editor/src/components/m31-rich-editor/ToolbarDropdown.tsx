'use client'

import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export function ToolbarDropdown({
  label,
  valueLabel,
  title,
  widthClass = 'm31-re-dd--wide',
  children,
}: {
  label: string
  valueLabel: ReactNode
  title: string
  widthClass?: string
  children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const btnId = useId()

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <div className={`m31-re-dd ${widthClass}`} ref={rootRef}>
      <button
        type="button"
        id={btnId}
        className="m31-re-dd-trigger"
        title={title}
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="m31-re-dd-label">{label}</span>
        <span className="m31-re-dd-value">{valueLabel}</span>
        <ChevronDown className="m31-re-dd-chevron" aria-hidden />
      </button>
      {open ? (
        <div className="m31-re-dd-panel" role="listbox" aria-labelledby={btnId}>
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  )
}

export function DropdownItem({
  active,
  onPick,
  children,
  style,
}: {
  active?: boolean
  onPick: () => void
  children: ReactNode
  style?: React.CSSProperties
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      className={`m31-re-dd-item${active ? ' is-active' : ''}`}
      style={style}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPick}
    >
      <span className="m31-re-dd-item-text">{children}</span>
      {active ? <Check className="m31-re-dd-check" aria-hidden /> : null}
    </button>
  )
}
