export type M31CommerceLiveOrderMetadata = {
  sourceType: 'live'
  storeId: string
  liveId: string
  liveChannelId: string
  influencerId: string | null
  campaignId: string | null
  attributionId: string
}

export type M31CommerceLiveCheckoutHint = {
  siteId: string
  liveSessionId: string
  influencerId?: string | null
}

export function liveAttributionFromOrderMetadata(
  metadata: Record<string, unknown> | null | undefined,
): Pick<M31CommerceLiveOrderMetadata, 'influencerId' | 'attributionId'> | null {
  const live = metadata?.live
  if (!live || typeof live !== 'object') return null
  const row = live as Record<string, unknown>
  const influencerId = typeof row.influencerId === 'string' ? row.influencerId : null
  const attributionId = typeof row.attributionId === 'string' ? row.attributionId : null
  if (!influencerId || !attributionId) return null
  return { influencerId, attributionId }
}

const CART_DISPLAY_KEYS = ['slug', 'name', 'image', 'optionLabel', 'sku'] as const

function safeDisplayValue(key: (typeof CART_DISPLAY_KEYS)[number], value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  if (key === 'image') {
    if (!/^https:\/\//i.test(trimmed) || trimmed.length > 500) return null
    return trimmed
  }
  if (key === 'slug' && !/^[a-z0-9-]{1,120}$/i.test(trimmed)) return null
  return trimmed.slice(0, 200)
}

export function sanitizeLiveSourceMetadata(
  raw: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!raw) return {}
  const out: Record<string, unknown> = {}
  if (raw.sourceType === 'live') {
    out.sourceType = 'live'
    for (const key of [
      'liveId',
      'liveChannelId',
      'siteId',
      'influencerId',
      'campaignId',
      'attributionId',
    ] as const) {
      const val = raw[key]
      if (typeof val === 'string' && val.trim()) out[key] = val.trim()
    }
  }
  for (const key of CART_DISPLAY_KEYS) {
    const val = safeDisplayValue(key, raw[key])
    if (val) out[key] = val
  }
  return out
}
