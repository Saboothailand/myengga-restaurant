/**
 * M31site shipping countries — config-driven (P-3). v1: THB only; currency field reserved.
 * flatAmount null = 0 THB for now (admin can confirm / notify the customer separately).
 * Checkout stays open when the country is enabled.
 */

export type M31SiteShippingQtyTier = {
  /** Inclusive minimum total cart quantity. */
  minQty: number
  /** Inclusive maximum; null = no upper limit. */
  maxQty: number | null
  fee: number
}

export type M31SiteShippingFreePromoRule =
  | 'subtotal'
  | 'qty'
  | 'qty_or_subtotal'
  | 'qty_and_subtotal'

export type M31SiteShippingFreePromo = {
  enabled: boolean
  rule: M31SiteShippingFreePromoRule
  minSubtotal: number | null
  minQty: number | null
  /** Show standard fee in promo copy (e.g. "Free shipping — normally 60 THB"). */
  showStandardFee: boolean
  tr?: Partial<Record<'en' | 'th' | 'ko', { active?: string; nudge?: string }>>
}

export type M31SiteShippingFee = {
  /** null = treat as 0 THB at checkout when no qty tier matches; admin may confirm later. */
  flatAmount: number | null
  /** When set, cart total qty picks the first matching tier; else uses flatAmount. */
  qtyTiers?: M31SiteShippingQtyTier[]
  /** @deprecated Prefer freePromo — kept for stored configs. */
  freeShippingEnabled: boolean
  /** @deprecated Prefer freePromo.minSubtotal */
  freeThreshold: number | null
  freePromo?: M31SiteShippingFreePromo
  /** v1 always THB; reserved for future multi-currency. */
  currency: string
}

export type M31SiteShippingCountryTr = {
  name: string
  deliveryNote?: string
}

/** Optional province/region fee override — matched to checkout address region id. */
export type M31SiteShippingZone = {
  regionId: string
  /** null = use country default flatAmount */
  flatAmount: number | null
  enabled?: boolean
}

export type M31SiteShippingCountry = {
  weightCarrierKey?: string
  id: string
  enabled: boolean
  sortOrder: number
  /** ISO 3166-1 alpha-2 — admin picker label only, not code branching. */
  iso3166?: string
  tr: Partial<Record<'en' | 'th' | 'ko', M31SiteShippingCountryTr>>
  fee: M31SiteShippingFee
  zones?: M31SiteShippingZone[]
}

export type M31SiteShippingConfig = {
  defaultCountryId?: string
  unsupportedMessage?: Partial<Record<'en' | 'th' | 'ko', string>>
  /** Shown when fee is blank — checkout still proceeds; admin can notify later. */
  notConfiguredMessage?: Partial<Record<'en' | 'th' | 'ko', string>>
  countries?: M31SiteShippingCountry[]
}

export type M31SiteShippingFeeResult = {
  configured: boolean
  /** null when not configured; 0 when free (tier/promo/explicit 0). */
  amount: number | null
  /** Fee before free-shipping promo zeros it out. */
  standardAmount: number | null
  freePromoApplied: boolean
  cartQty: number
  promoNudge: M31SiteShippingPromoNudge | null
}

export type M31SiteShippingPromoNudge = {
  rule: M31SiteShippingFreePromoRule
  remainSubtotal: number | null
  remainQty: number | null
  minSubtotal: number | null
  minQty: number | null
  standardAmount: number
}

function parseOptionalAmount(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return raw
  if (typeof raw === 'string' && raw.trim() !== '') {
    const n = Number(raw)
    if (Number.isFinite(n) && n >= 0) return n
  }
  return null
}

function parseQtyTier(raw: unknown): M31SiteShippingQtyTier | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const minQty = parseOptionalAmount(o.minQty)
  const fee = parseOptionalAmount(o.fee ?? o.amount)
  if (minQty === null || minQty < 1 || fee === null) return null
  const maxRaw = parseOptionalAmount(o.maxQty)
  const maxQty = maxRaw === null ? null : Math.max(minQty, maxRaw)
  return { minQty: Math.floor(minQty), maxQty, fee }
}

function normalizeQtyTiers(raw: unknown): M31SiteShippingQtyTier[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const tiers = raw
    .map((row) => parseQtyTier(row))
    .filter((row): row is M31SiteShippingQtyTier => row != null)
    .sort((a, b) => a.minQty - b.minQty || (a.maxQty ?? Infinity) - (b.maxQty ?? Infinity))
  return tiers.length ? tiers : undefined
}

function parseFreePromo(raw: unknown): M31SiteShippingFreePromo | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const o = raw as Record<string, unknown>
  if (o.enabled !== true) return undefined
  const ruleRaw = String(o.rule ?? 'subtotal')
  const rule: M31SiteShippingFreePromoRule =
    ruleRaw === 'qty'
    || ruleRaw === 'qty_or_subtotal'
    || ruleRaw === 'qty_and_subtotal'
      ? ruleRaw
      : 'subtotal'
  const trRaw = o.tr
  let tr: M31SiteShippingFreePromo['tr']
  if (trRaw && typeof trRaw === 'object') {
    tr = {}
    for (const lang of ['en', 'th', 'ko'] as const) {
      const row = (trRaw as Record<string, unknown>)[lang]
      if (!row || typeof row !== 'object') continue
      const r = row as Record<string, unknown>
      tr[lang] = {
        active: typeof r.active === 'string' ? r.active : undefined,
        nudge: typeof r.nudge === 'string' ? r.nudge : undefined,
      }
    }
  }
  return {
    enabled: true,
    rule,
    minSubtotal: parseOptionalAmount(o.minSubtotal),
    minQty: parseOptionalAmount(o.minQty),
    showStandardFee: o.showStandardFee !== false,
    tr,
  }
}

function parseFee(raw: unknown): M31SiteShippingFee {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const currency =
    typeof o.currency === 'string' && o.currency.trim() ? o.currency.trim().toUpperCase() : 'THB'

  // Legacy P-3 draft: mode + flatAmount 0 default → treat missing flatAmount as null
  const legacyMode = o.mode === 'free_over_threshold' ? 'free_over_threshold' : 'flat'
  let flatAmount = parseOptionalAmount(o.flatAmount)
  if (flatAmount === null && legacyMode === 'flat' && !('flatAmount' in o)) {
    flatAmount = null
  }

  let freeShippingEnabled = o.freeShippingEnabled === true
  let freeThreshold = parseOptionalAmount(o.freeThreshold)

  if (legacyMode === 'free_over_threshold') {
    freeShippingEnabled = true
    if (freeThreshold === null) {
      freeThreshold = parseOptionalAmount(o.freeThreshold)
    }
  }

  return {
    flatAmount,
    qtyTiers: normalizeQtyTiers(o.qtyTiers),
    freeShippingEnabled,
    freeThreshold,
    freePromo: parseFreePromo(o.freePromo),
    currency,
  }
}

function parseCountryTr(raw: unknown): Partial<Record<'en' | 'th' | 'ko', M31SiteShippingCountryTr>> {
  if (!raw || typeof raw !== 'object') return {}
  const o = raw as Record<string, unknown>
  const langs = ['en', 'th', 'ko'] as const
  const out: Partial<Record<'en' | 'th' | 'ko', M31SiteShippingCountryTr>> = {}
  for (const lang of langs) {
    const row = o[lang]
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    out[lang] = {
      name: String(r.name ?? ''),
      deliveryNote: typeof r.deliveryNote === 'string' ? r.deliveryNote : undefined,
    }
  }
  return out
}

function parseZone(raw: unknown): M31SiteShippingZone | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const regionId = String(o.regionId ?? '').trim()
  if (!regionId) return null
  return {
    regionId,
    flatAmount: parseOptionalAmount(o.flatAmount),
    enabled: o.enabled !== false,
  }
}

export function parseShippingCountry(raw: unknown, fallbackId: string): M31SiteShippingCountry | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const id = String(o.id ?? fallbackId).trim()
  if (!id) return null
  const zones = Array.isArray(o.zones)
    ? o.zones.map((z) => parseZone(z)).filter((z): z is M31SiteShippingZone => z != null)
    : undefined
  return {
    id,
    enabled: o.enabled !== false,
    weightCarrierKey:typeof o.weightCarrierKey==='string'?o.weightCarrierKey:undefined,
    sortOrder: typeof o.sortOrder === 'number' && Number.isFinite(o.sortOrder) ? o.sortOrder : 0,
    iso3166: typeof o.iso3166 === 'string' ? o.iso3166.trim().toUpperCase() : undefined,
    tr: parseCountryTr(o.tr),
    fee: parseFee(o.fee),
    zones: zones?.length ? zones : undefined,
  }
}

export function sortShippingCountries(countries: M31SiteShippingCountry[]): M31SiteShippingCountry[] {
  return [...countries].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
}

export function hasShippingCountries(config: M31SiteShippingConfig | undefined | null): boolean {
  return Array.isArray(config?.countries) && config.countries.length > 0
}

export function normalizeShippingConfig(
  shipping: M31SiteShippingConfig | undefined | null,
): M31SiteShippingConfig {
  const base: M31SiteShippingConfig = { ...(shipping ?? {}) }
  const countries = (base.countries ?? [])
    .map((c, i) => parseShippingCountry(c, `country-${i}`))
    .filter((c): c is M31SiteShippingCountry => c != null)

  const sorted = sortShippingCountries(countries)
  let defaultCountryId = base.defaultCountryId?.trim() ?? ''
  if (!defaultCountryId || !sorted.some((c) => c.id === defaultCountryId && c.enabled)) {
    defaultCountryId = sorted.find((c) => c.enabled)?.id ?? sorted[0]?.id ?? ''
  }

  return {
    ...base,
    defaultCountryId,
    unsupportedMessage: base.unsupportedMessage ?? defaultUnsupportedShippingMessage(),
    notConfiguredMessage: base.notConfiguredMessage ?? defaultShippingNotConfiguredMessage(),
    countries: sorted,
  }
}

export function getEnabledShippingCountries(
  shipping: M31SiteShippingConfig | undefined | null,
): M31SiteShippingCountry[] {
  const countries = shipping?.countries ?? []
  return sortShippingCountries(countries.filter((c) => c.enabled))
}

export function resolveShippingCountryById(
  shipping: M31SiteShippingConfig | undefined | null,
  countryId: string | undefined | null,
): M31SiteShippingCountry | null {
  if (!countryId?.trim()) return null
  const countries = shipping?.countries ?? []
  return countries.find((c) => c.id === countryId && c.enabled) ?? null
}

const SHIPPING_COUNTRY_ISO_LABELS: Record<string, Record<'en' | 'th' | 'ko', string>> = {
  TH: { en: 'Thailand', th: 'ประเทศไทย', ko: '태국' },
  KR: { en: 'Korea', th: 'เกาหลี', ko: '한국' },
}

export function shippingCountryLabel(country: M31SiteShippingCountry, lang: 'en' | 'th' | 'ko'): string {
  const tr = country.tr ?? {}
  const named = tr[lang]?.name?.trim() || tr.en?.name?.trim() || ''
  if (named && named.toLowerCase() !== country.id.toLowerCase()) return named
  const iso = (country.iso3166 || '').trim().toUpperCase()
  if (SHIPPING_COUNTRY_ISO_LABELS[iso]) return SHIPPING_COUNTRY_ISO_LABELS[iso][lang]
  const id = country.id.trim().toLowerCase()
  if (id === 'th' || id.startsWith('th-') || id.includes('thailand')) {
    return SHIPPING_COUNTRY_ISO_LABELS.TH[lang]
  }
  if (id === 'kr' || id.startsWith('kr-') || id.includes('korea')) {
    return SHIPPING_COUNTRY_ISO_LABELS.KR[lang]
  }
  return named || country.id
}

/** Admin list/detail — blank fee is still checkout-ready (0 THB until admin sets a value). */
export function isShippingFeeConfigured(country: M31SiteShippingCountry | null | undefined): boolean {
  if (!country) return false
  return country.enabled
}

export function shippingFeeAdminSummary(country: M31SiteShippingCountry): string {
  if (!country.enabled) return 'Hidden at checkout'
  const tiers = country.fee.qtyTiers?.length ?? 0
  const flat = country.fee.flatAmount
  let base = ''
  if (tiers > 0) {
    base = `${tiers} qty tier${tiers === 1 ? '' : 's'}`
  } else if (flat === null || flat === undefined || !Number.isFinite(flat)) {
    base = '0 THB · confirm later'
  } else if (flat === 0) {
    base = 'Free (0 THB)'
  } else {
    base = `${flat} THB`
  }
  const promo = resolveEffectiveFreePromo(country.fee)
  if (promo) {
    const bits: string[] = []
    if (promo.minSubtotal != null && promo.minSubtotal > 0) bits.push(`${promo.minSubtotal}+ THB`)
    if (promo.minQty != null && promo.minQty > 0) bits.push(`${promo.minQty}+ qty`)
    if (bits.length) base += ` · free: ${bits.join(` ${promo.rule === 'qty_and_subtotal' ? '+' : '/'} `)}`
  } else if (
    country.fee.freeShippingEnabled
    && country.fee.freeThreshold != null
    && country.fee.freeThreshold > 0
  ) {
    base += ` · free over ${country.fee.freeThreshold} THB`
  }
  return base
}

export function resolveEffectiveFreePromo(fee: M31SiteShippingFee): M31SiteShippingFreePromo | null {
  if (fee.freePromo?.enabled) return fee.freePromo
  if (fee.freeShippingEnabled && fee.freeThreshold != null && fee.freeThreshold > 0) {
    return {
      enabled: true,
      rule: 'subtotal',
      minSubtotal: fee.freeThreshold,
      minQty: null,
      showStandardFee: true,
    }
  }
  return null
}

function resolveFlatBase(
  country: M31SiteShippingCountry,
  regionId?: string | null,
): number | null {
  let flatBase = country.fee.flatAmount
  const rid = regionId?.trim()
  if (rid && country.zones?.length) {
    const zone = country.zones.find((z) => z.regionId === rid && z.enabled !== false)
    if (zone && zone.flatAmount !== null && zone.flatAmount !== undefined && Number.isFinite(zone.flatAmount)) {
      flatBase = zone.flatAmount
    }
  }
  return flatBase
}

function resolveQtyTierFee(fee: M31SiteShippingFee, cartQty: number): number | null {
  const tiers = fee.qtyTiers
  if (!tiers?.length) return null
  const qty = Math.max(0, Math.floor(cartQty))
  for (const tier of tiers) {
    const max = tier.maxQty ?? Number.POSITIVE_INFINITY
    if (qty >= tier.minQty && qty <= max) return Math.max(0, tier.fee)
  }
  return null
}

function promoSubtotalMet(promo: M31SiteShippingFreePromo, subtotal: number): boolean {
  return promo.minSubtotal != null && promo.minSubtotal > 0 && subtotal >= promo.minSubtotal
}

function promoQtyMet(promo: M31SiteShippingFreePromo, cartQty: number): boolean {
  return promo.minQty != null && promo.minQty > 0 && cartQty >= promo.minQty
}

export function qualifiesFreeShippingPromo(
  promo: M31SiteShippingFreePromo,
  subtotalAfterDiscount: number,
  cartQty: number,
): boolean {
  const subOk = promoSubtotalMet(promo, subtotalAfterDiscount)
  const qtyOk = promoQtyMet(promo, cartQty)
  switch (promo.rule) {
    case 'subtotal':
      return subOk
    case 'qty':
      return qtyOk
    case 'qty_or_subtotal':
      return subOk || qtyOk
    case 'qty_and_subtotal':
      return subOk && qtyOk
    default:
      return false
  }
}

function buildPromoNudge(
  promo: M31SiteShippingFreePromo,
  subtotalAfterDiscount: number,
  cartQty: number,
  standardAmount: number,
): M31SiteShippingPromoNudge | null {
  const remainSubtotal =
    promo.minSubtotal != null && promo.minSubtotal > 0
      ? Math.max(0, promo.minSubtotal - subtotalAfterDiscount)
      : null
  const remainQty =
    promo.minQty != null && promo.minQty > 0 ? Math.max(0, promo.minQty - cartQty) : null
  const qualified = qualifiesFreeShippingPromo(promo, subtotalAfterDiscount, cartQty)
  if (qualified) return null
  const needsSub =
    promo.rule === 'subtotal' || promo.rule === 'qty_or_subtotal' || promo.rule === 'qty_and_subtotal'
  const needsQty = promo.rule === 'qty' || promo.rule === 'qty_or_subtotal' || promo.rule === 'qty_and_subtotal'
  if (needsSub && (remainSubtotal == null || remainSubtotal <= 0) && needsQty && (remainQty == null || remainQty <= 0)) {
    return null
  }
  if (promo.rule === 'subtotal' && (remainSubtotal == null || remainSubtotal <= 0)) return null
  if (promo.rule === 'qty' && (remainQty == null || remainQty <= 0)) return null
  return {
    rule: promo.rule,
    remainSubtotal: needsSub ? remainSubtotal : null,
    remainQty: needsQty ? remainQty : null,
    minSubtotal: promo.minSubtotal,
    minQty: promo.minQty,
    standardAmount: promo.showStandardFee ? standardAmount : 0,
  }
}

export function createEmptyShippingQtyTier(minQty = 1): M31SiteShippingQtyTier {
  return { minQty, maxQty: null, fee: 0 }
}

/**
 * Compute shipping fee in THB from country config, cart subtotal (after discounts), and total qty.
 * When regionId matches a zone with a numeric fee, that overrides the country flat amount (qty tiers still apply).
 */
export function computeShippingFee(
  country: M31SiteShippingCountry | null | undefined,
  subtotalAfterDiscount: number,
  regionId?: string | null,
  cartQty = 0,
): M31SiteShippingFeeResult {
  const qty = Math.max(0, Math.floor(cartQty))
  if (!country || !country.enabled) {
    return {
      configured: false,
      amount: null,
      standardAmount: null,
      freePromoApplied: false,
      cartQty: qty,
      promoNudge: null,
    }
  }

  const tierFee = resolveQtyTierFee(country.fee, qty)
  const flatBase = resolveFlatBase(country, regionId)
  let standardAmount: number
  if (tierFee != null) {
    standardAmount = tierFee
  } else if (flatBase === null || flatBase === undefined || !Number.isFinite(flatBase)) {
    standardAmount = 0
  } else {
    standardAmount = Math.max(0, flatBase)
  }

  const promo = resolveEffectiveFreePromo(country.fee)
  const freePromoApplied = promo ? qualifiesFreeShippingPromo(promo, subtotalAfterDiscount, qty) : false
  const amount = freePromoApplied ? 0 : standardAmount
  const promoNudge =
    promo && !freePromoApplied
      ? buildPromoNudge(promo, subtotalAfterDiscount, qty, standardAmount)
      : null

  return {
    configured: true,
    amount,
    standardAmount,
    freePromoApplied,
    cartQty: qty,
    promoNudge,
  }
}

export function createEmptyShippingCountry(sortOrder?: number): M31SiteShippingCountry {
  return {
    id: `ship-${Date.now().toString(36)}`,
    enabled: true,
    sortOrder: sortOrder ?? 0,
    iso3166: '',
    tr: {
      en: { name: 'New country', deliveryNote: '' },
      th: { name: '', deliveryNote: '' },
      ko: { name: '', deliveryNote: '' },
    },
    fee: {
      flatAmount: null,
      qtyTiers: undefined,
      freeShippingEnabled: false,
      freeThreshold: null,
      freePromo: undefined,
      currency: 'THB',
    },
  }
}

export function reindexShippingCountries(countries: M31SiteShippingCountry[]): M31SiteShippingCountry[] {
  return sortShippingCountries(countries).map((c, i) => ({ ...c, sortOrder: i }))
}

export function nextShippingCountrySortOrder(countries: M31SiteShippingCountry[]): number {
  if (!countries.length) return 0
  return Math.max(...countries.map((c) => c.sortOrder ?? 0)) + 1
}

export function defaultUnsupportedShippingMessage(): Partial<Record<'en' | 'th' | 'ko', string>> {
  return {
    en: 'We do not ship to this country yet. Please choose a supported country or contact us.',
    th: 'ยังไม่จัดส่งไปยังประเทศนี้ กรุณาเลือกประเทศที่รองรับหรือติดต่อเรา',
    ko: '해당 국가로는 배송하지 않습니다. 지원 국가를 선택하거나 문의해 주세요.',
  }
}

export function defaultShippingNotConfiguredMessage(): Partial<Record<'en' | 'th' | 'ko', string>> {
  return {
    en: 'Shipping is 0 THB for now. The store may confirm the final shipping fee with you after the order.',
    th: 'ค่าจัดส่งคิด 0 บาทชั่วคราว ร้านอาจยืนยันค่าจัดส่งจริงกับคุณหลังสั่งซื้อ',
    ko: '배송비는 우선 0 THB입니다. 주문 후 매장에서 최종 배송비를 안내할 수 있습니다.',
  }
}

export function shippingNotConfiguredMessage(
  shipping: M31SiteShippingConfig | undefined | null,
  lang: 'en' | 'th' | 'ko',
): string {
  const cfg = normalizeShippingConfig(shipping)
  return (
    cfg.notConfiguredMessage?.[lang] ||
    cfg.notConfiguredMessage?.en ||
    defaultShippingNotConfiguredMessage().en ||
    ''
  )
}
