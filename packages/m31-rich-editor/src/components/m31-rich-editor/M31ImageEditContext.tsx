'use client'

import { createContext, useContext } from 'react'

import type { M31ImageAlign, M31ImageLayout } from './extensions/m31-image-wrapper'

export type M31ImageEditPayload = {
  src: string
  alt: string
  dataAlign: M31ImageAlign
  dataLayout: M31ImageLayout
  widthPercent: number
  widthPx: number | null
  heightPx: number | null
  marginPx: number
  updateAttributes: (attrs: Record<string, unknown>) => void
}

const Ctx = createContext<((payload: M31ImageEditPayload) => void) | null>(null)

export function M31ImageEditProvider({
  onEdit,
  children,
}: {
  onEdit: (payload: M31ImageEditPayload) => void
  children: React.ReactNode
}) {
  return <Ctx.Provider value={onEdit}>{children}</Ctx.Provider>
}

export function useM31ImageEditRequest() {
  return useContext(Ctx)
}
