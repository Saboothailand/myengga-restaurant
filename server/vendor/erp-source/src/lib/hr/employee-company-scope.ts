import type { SupabaseClient } from '@supabase/supabase-js'
import { companyIdTenantOrFilter } from '@/lib/auth/company-id-aliases'

type DbLike = Pick<SupabaseClient, 'from'>

/** PostgREST .or() — session tenant + legacy NULL/placeholder rows (migration window). */
export function employeeCompanyScopeFilter(companyId: string): string {
  return companyIdTenantOrFilter(companyId)
}

/** Patch legacy employees missing company_id when matched under a tenant session. */
export async function backfillEmployeeCompanyIdIfMissing(
  svc: DbLike,
  employeeId: string,
  companyId: string | null,
): Promise<void> {
  if (!companyId || !employeeId) return
  await svc
    .from('employees')
    .update({ company_id: companyId })
    .eq('id', employeeId)
    .is('company_id', null)
}

/** Ensure new employee rows always carry tenant + active defaults. */
export function withEmployeeInsertDefaults(
  payload: Record<string, unknown>,
  companyId: string | null,
): Record<string, unknown> {
  const out = { ...payload }
  if (!companyId) {
    throw new Error('company_id is required for employee insert')
  }
  if (out.company_id == null) out.company_id = companyId
  if (out.employment_status == null) out.employment_status = 'active'
  if (out.is_active == null) out.is_active = true
  return out
}
