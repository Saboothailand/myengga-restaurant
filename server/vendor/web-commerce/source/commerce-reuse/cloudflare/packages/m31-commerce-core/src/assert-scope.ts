import type { M31CommerceSiteScope } from './types'

export function assertSiteScopeMatch(
  scope: M31CommerceSiteScope,
  siteId: string,
  companyId?: string,
): void {
  if (siteId !== scope.siteId) {
    throw new Error('Store scope mismatch')
  }
  if (companyId && companyId !== scope.companyId) {
    throw new Error('Company scope mismatch')
  }
}
