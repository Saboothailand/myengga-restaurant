export class M31CommerceScopeError extends Error {
  readonly code = 'SCOPE_MISMATCH' as const
}

export class M31CommerceCatalogError extends Error {
  readonly code = 'CATALOG_MISS' as const
}

export class M31CommerceStockError extends Error {
  readonly code = 'INSUFFICIENT_STOCK' as const

  constructor(
    message: string,
    readonly available: number,
  ) {
    super(message)
  }
}

export function isMissingCommerceCartSchemaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err)
  return (
    msg.includes('42P01')
    || msg.includes('m31_commerce_carts')
    || msg.includes('m31_commerce_cart_lines')
    || msg.includes('does not exist')
  )
}
