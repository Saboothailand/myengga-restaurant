/**
 * Legacy placeholder used in early CRM seeds (Villa Market VM0001, etc.).
 * Replaced by canonical Saboo Thailand company_id in 20260706_005 migration.
 */
export const LEGACY_PLACEHOLDER_COMPANY_ID = '550e8400-e29b-41d4-a716-446655440000'

/** Canonical Saboo Thailand tenant (post–multi-tenant backfill). */
export const SABOO_THAILAND_COMPANY_ID = '5b0d172e-0e29-417d-b318-5cd9dec94f65'

/** Legacy companies.id before 5b0d172e… canonical (JWT / app_users may still reference). */
export const LEGACY_SABOO_THAILAND_ROW_ID = '29e94567-85b1-40e7-b80d-5c8eed588339'

const LEGACY_SET = new Set([
  LEGACY_PLACEHOLDER_COMPANY_ID,
  SABOO_THAILAND_COMPANY_ID,
  LEGACY_SABOO_THAILAND_ROW_ID,
])

/** Saboo ERP rows may use canonical UUID, env override, or legacy placeholder interchangeably. */
export function sabooPlatformCompanyIdSet(): Set<string> {
  const ids = new Set<string>([SABOO_THAILAND_COMPANY_ID, LEGACY_PLACEHOLDER_COMPANY_ID])
  const fromEnv = process.env.NEXT_PUBLIC_SABOO_COMPANY_ID?.trim()
  if (fromEnv) ids.add(fromEnv)
  return ids
}

export function isSabooPlatformCompanyId(companyId: string | null | undefined): boolean {
  if (!companyId) return false
  if (LEGACY_SET.has(companyId)) return true
  return sabooPlatformCompanyIdSet().has(companyId)
}

/** True when row company_id belongs to this tenant (current or legacy placeholder). */
export function isTenantCompanyId(
  rowCompanyId: string | null | undefined,
  sessionCompanyId: string | null | undefined,
): boolean {
  if (!rowCompanyId) return true
  if (!sessionCompanyId) return true
  if (rowCompanyId === sessionCompanyId) return true
  if (LEGACY_SET.has(rowCompanyId) && LEGACY_SET.has(sessionCompanyId)) return true
  if (rowCompanyId === LEGACY_PLACEHOLDER_COMPANY_ID) return true
  if (
    isSabooPlatformCompanyId(rowCompanyId)
    && isSabooPlatformCompanyId(sessionCompanyId)
  ) {
    return true
  }
  return false
}

/** PostgREST .or() filter: current tenant + NULL + legacy placeholder (+ Saboo when ERP legacy session). */
export function companyIdTenantOrFilter(companyId: string): string {
  const parts = new Set([
    `company_id.eq.${companyId}`,
    'company_id.is.null',
    `company_id.eq.${LEGACY_PLACEHOLDER_COMPANY_ID}`,
  ])
  if (LEGACY_SET.has(companyId) || isSabooPlatformCompanyId(companyId)) {
    for (const id of sabooPlatformCompanyIdSet()) {
      parts.add(`company_id.eq.${id}`)
    }
  }
  return [...parts].join(',')
}

/** Apply tenant-safe company_id filter (session + NULL + legacy). Use on reads, not writes. */
export function applyTenantCompanyFilter<T extends { or: (filter: string) => T }>(
  query: T,
  companyId: string,
): T {
  return query.or(companyIdTenantOrFilter(companyId))
}
