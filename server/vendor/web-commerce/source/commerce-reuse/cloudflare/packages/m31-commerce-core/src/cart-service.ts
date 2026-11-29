import { assertSiteScopeMatch } from './assert-scope'
import {
  M31CommerceCatalogError,
  M31CommerceScopeError,
} from './cart-errors'
import type { CommerceDbClient } from './db-client'
import { sanitizeLiveSourceMetadata } from './metadata-contract'
import type {
  M31CommerceCartIdentity,
  M31CommerceCartLineInput,
  M31CommerceCartLineRow,
  M31CommerceCartRow,
  M31CommerceSiteScope,
} from './types'

export type CommerceCartCatalogValidator = {
  validateLine(scope: M31CommerceSiteScope, line: M31CommerceCartLineInput): Promise<void>
}

export type CommerceCartServiceDeps = {
  getClient: () => CommerceDbClient
  hashGuestToken: (raw: string) => string
  catalog: CommerceCartCatalogValidator
}

const MEMBER_CART_TTL_DAYS = 90
const GUEST_CART_TTL_DAYS = 30

function cartExpiresAt(identity: M31CommerceCartIdentity): string {
  const days = identity.kind === 'member' ? MEMBER_CART_TTL_DAYS : GUEST_CART_TTL_DAYS
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}

export function createCommerceCartService(deps: CommerceCartServiceDeps) {
  function client(): CommerceDbClient {
    return deps.getClient()
  }

  async function getCartWithLines(
    scope: M31CommerceSiteScope,
    cartId: string,
  ): Promise<{ cart: M31CommerceCartRow; lines: M31CommerceCartLineRow[] } | null> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const svc = client() as any
    const { data: cart, error } = await svc
      .from('m31_commerce_carts')
      .select('*')
      .eq('id', cartId)
      .eq('company_id', scope.companyId)
      .eq('site_id', scope.siteId)
      .eq('status', 'active')
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (!cart) return null

    const { data: lines, error: linesErr } = await svc
      .from('m31_commerce_cart_lines')
      .select('*')
      .eq('cart_id', cartId)
      .eq('company_id', scope.companyId)
      .eq('site_id', scope.siteId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    if (linesErr) throw new Error(linesErr.message)

    return {
      cart: cart as M31CommerceCartRow,
      lines: (lines ?? []) as M31CommerceCartLineRow[],
    }
  }

  async function getOrCreateCommerceCart(
    scope: M31CommerceSiteScope,
    identity: M31CommerceCartIdentity,
  ): Promise<M31CommerceCartRow> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const svc = client() as any
    const expiresAt = cartExpiresAt(identity)

    if (identity.kind === 'member') {
      const { data: existing } = await svc
        .from('m31_commerce_carts')
        .select('*')
        .eq('company_id', scope.companyId)
        .eq('site_id', scope.siteId)
        .eq('member_id', identity.memberId)
        .eq('status', 'active')
        .maybeSingle()
      if (existing) {
        await svc
          .from('m31_commerce_carts')
          .update({ expires_at: expiresAt, updated_at: new Date().toISOString() })
          .eq('id', existing.id)
        return existing as M31CommerceCartRow
      }

      const { data, error } = await svc
        .from('m31_commerce_carts')
        .insert({
          company_id: scope.companyId,
          site_id: scope.siteId,
          member_id: identity.memberId,
          status: 'active',
          expires_at: expiresAt,
        })
        .select('*')
        .single()
      if (error) throw new Error(error.message)
      return data as M31CommerceCartRow
    }

    const guestHash = deps.hashGuestToken(identity.guestToken)
    const { data: existing } = await svc
      .from('m31_commerce_carts')
      .select('*')
      .eq('company_id', scope.companyId)
      .eq('site_id', scope.siteId)
      .eq('guest_token_hash', guestHash)
      .eq('status', 'active')
      .maybeSingle()
    if (existing) {
      await svc
        .from('m31_commerce_carts')
        .update({ expires_at: expiresAt, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
      return existing as M31CommerceCartRow
    }

    const { data, error } = await svc
      .from('m31_commerce_carts')
      .insert({
        company_id: scope.companyId,
        site_id: scope.siteId,
        guest_token_hash: guestHash,
        status: 'active',
        expires_at: expiresAt,
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return data as M31CommerceCartRow
  }

  async function addCommerceCartLine(input: {
    scope: M31CommerceSiteScope
    cartId: string
    line: M31CommerceCartLineInput
  }): Promise<M31CommerceCartLineRow> {
    assertSiteScopeMatch(input.scope, input.scope.siteId)
    await deps.catalog.validateLine(input.scope, input.line)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const svc = client() as any
    const cart = await getCartWithLines(input.scope, input.cartId)
    if (!cart) throw new M31CommerceScopeError('Cart not found')

    if (input.line.addIdempotencyKey) {
      const { data: dup } = await svc
        .from('m31_commerce_cart_lines')
        .select('*')
        .eq('cart_id', input.cartId)
        .eq('add_idempotency_key', input.line.addIdempotencyKey)
        .maybeSingle()
      if (dup) return dup as M31CommerceCartLineRow
    }

    const { data: existingLine } = await svc
      .from('m31_commerce_cart_lines')
      .select('*')
      .eq('cart_id', input.cartId)
      .eq('product_id', input.line.productId)
      .eq('variant_id', input.line.variantId)
      .maybeSingle()

    const sourceMetadata = sanitizeLiveSourceMetadata(input.line.sourceMetadata)
    const now = new Date().toISOString()

    if (existingLine) {
      const nextQty = Number(existingLine.quantity) + input.line.quantity
      await deps.catalog.validateLine(input.scope, { ...input.line, quantity: nextQty })
      const { data, error } = await svc
        .from('m31_commerce_cart_lines')
        .update({
          quantity: nextQty,
          source_metadata: Object.keys(sourceMetadata).length
            ? sourceMetadata
            : existingLine.source_metadata,
          updated_at: now,
        })
        .eq('id', existingLine.id)
        .select('*')
        .single()
      if (error) throw new Error(error.message)
      return data as M31CommerceCartLineRow
    }

    const { data, error } = await svc
      .from('m31_commerce_cart_lines')
      .insert({
        company_id: input.scope.companyId,
        site_id: input.scope.siteId,
        cart_id: input.cartId,
        product_id: input.line.productId,
        variant_id: input.line.variantId,
        quantity: input.line.quantity,
        sort_order: cart.lines.length,
        add_idempotency_key: input.line.addIdempotencyKey ?? null,
        source_metadata: sourceMetadata,
      })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return data as M31CommerceCartLineRow
  }

  async function updateCommerceCartLineQty(input: {
    scope: M31CommerceSiteScope
    cartId: string
    lineId: string
    quantity: number
  }): Promise<M31CommerceCartLineRow | null> {
    if (input.quantity <= 0) {
      await removeCommerceCartLine(input)
      return null
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const svc = client() as any
    const { data: row, error: fetchErr } = await svc
      .from('m31_commerce_cart_lines')
      .select('*')
      .eq('id', input.lineId)
      .eq('cart_id', input.cartId)
      .eq('company_id', input.scope.companyId)
      .eq('site_id', input.scope.siteId)
      .maybeSingle()
    if (fetchErr) throw new Error(fetchErr.message)
    if (!row) throw new M31CommerceScopeError('Cart line not found')

    await deps.catalog.validateLine(input.scope, {
      productId: row.product_id as string,
      variantId: row.variant_id as string,
      quantity: input.quantity,
    })

    const { data, error } = await svc
      .from('m31_commerce_cart_lines')
      .update({
        quantity: input.quantity,
        updated_at: new Date().toISOString(),
      })
      .eq('id', input.lineId)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    return data as M31CommerceCartLineRow
  }

  async function removeCommerceCartLine(input: {
    scope: M31CommerceSiteScope
    cartId: string
    lineId: string
  }): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const svc = client() as any
    const { error } = await svc
      .from('m31_commerce_cart_lines')
      .delete()
      .eq('id', input.lineId)
      .eq('cart_id', input.cartId)
      .eq('company_id', input.scope.companyId)
      .eq('site_id', input.scope.siteId)
    if (error) throw new Error(error.message)
  }

  async function mergeGuestCartIntoMember(input: {
    scope: M31CommerceSiteScope
    guestCartId: string
    memberCartId: string
  }): Promise<void> {
    if (input.guestCartId === input.memberCartId) return

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const svc = client() as any
    const { data: guestLines, error: glErr } = await svc
      .from('m31_commerce_cart_lines')
      .select('*')
      .eq('cart_id', input.guestCartId)
      .eq('company_id', input.scope.companyId)
      .eq('site_id', input.scope.siteId)
    if (glErr) throw new Error(glErr.message)

    for (const row of guestLines ?? []) {
      await addCommerceCartLine({
        scope: input.scope,
        cartId: input.memberCartId,
        line: {
          productId: String(row.product_id),
          variantId: String(row.variant_id),
          quantity: Number(row.quantity),
          sourceMetadata: (row.source_metadata as Record<string, unknown>) ?? {},
        },
      })
    }

    await svc
      .from('m31_commerce_carts')
      .update({ status: 'merged', updated_at: new Date().toISOString() })
      .eq('id', input.guestCartId)
      .eq('company_id', input.scope.companyId)
      .eq('site_id', input.scope.siteId)
  }

  async function markCommerceCartCheckedOut(
    scope: M31CommerceSiteScope,
    cartId: string,
  ): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const svc = client() as any
    const { error } = await svc
      .from('m31_commerce_carts')
      .update({ status: 'checked_out', updated_at: new Date().toISOString() })
      .eq('id', cartId)
      .eq('company_id', scope.companyId)
      .eq('site_id', scope.siteId)
    if (error) throw new Error(error.message)
  }

  function cartLinesToShopInputs(
    lines: M31CommerceCartLineRow[],
  ): Array<{ productId: string; variantId: string; qty: number }> {
    return lines.map((row) => ({
      productId: row.product_id,
      variantId: row.variant_id,
      qty: row.quantity,
    }))
  }

  return {
    getCartWithLines,
    getOrCreateCommerceCart,
    addCommerceCartLine,
    updateCommerceCartLineQty,
    removeCommerceCartLine,
    mergeGuestCartIntoMember,
    markCommerceCartCheckedOut,
    cartLinesToShopInputs,
  }
}

export type CommerceCartService = ReturnType<typeof createCommerceCartService>
