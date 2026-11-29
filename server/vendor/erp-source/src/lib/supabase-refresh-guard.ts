/**
 * Global Supabase Refresh Token Rate-Limit Guard
 *
 * Problem: When a refresh token request receives 429, Supabase internally calls
 * _removeSession → _notifyAllSubscribers → Realtime setAuth → getSession →
 * _callRefreshToken → 429 again → infinite loop.
 *
 * Solution: Intercept the fetch at the network level. On 429:
 *  1. Mark global backoff (blocks ALL subsequent refresh calls)
 *  2. Clear all Supabase auth tokens from localStorage
 *  3. Redirect to /login?session_expired=1 to break the loop
 *
 * Key: Use sessionStorage to persist redirect state across page reloads,
 * preventing re-redirect on the login page itself.
 */

const SESSION_GUARD_KEY = 'sb-guard-redirected'

// --- Shared state across all Supabase client instances ---
let refreshBackoffUntil = 0
let hasRedirectedToLogin = false
let _sessionStorageChecked = false

/** Lazily restore the redirect state from sessionStorage on first use */
function ensureSessionStorageChecked() {
  if (_sessionStorageChecked) return
  _sessionStorageChecked = true
  if (typeof window === 'undefined') return
  try {
    if (sessionStorage.getItem(SESSION_GUARD_KEY) === '1') {
      hasRedirectedToLogin = true
    }
  } catch { /* sessionStorage unavailable */ }
}

function clearSupabaseStorage() {
  if (typeof window === 'undefined') return
  try {
    const keys = Object.keys(localStorage).filter(k => k.startsWith('sb-'))
    keys.forEach(k => localStorage.removeItem(k))
  } catch { /* localStorage unavailable */ }
  try {
    const keys = Object.keys(sessionStorage).filter(k => k.startsWith('sb-'))
    keys.forEach(k => sessionStorage.removeItem(k))
  } catch { /* sessionStorage unavailable */ }
  try {
    document.cookie.split(';').forEach(c => {
      const name = c.trim().split('=')[0]
      if (name.startsWith('sb-')) {
        document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`
        document.cookie = `${name}=; path=/; domain=${window.location.hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT`
      }
    })
  } catch { /* cookie clearing failed */ }
}

function redirectToLogin() {
  if (typeof window === 'undefined') return

  // If already on the login page, do NOT redirect again — just block refreshes silently.
  // This prevents the infinite reload loop: login page → 429 → redirect → login page → ...
  if (window.location.pathname === '/login' || window.location.pathname.startsWith('/login/')) {
    console.warn('[Supabase Guard] Already on /login — skipping redirect, just blocking refresh')
    return
  }

  ensureSessionStorageChecked()
  if (hasRedirectedToLogin) return
  hasRedirectedToLogin = true

  // Persist in sessionStorage so the flag survives the page reload to /login
  try { sessionStorage.setItem(SESSION_GUARD_KEY, '1') } catch { /* ignore */ }

  // Use replace so user can't go "back" into the broken session
  window.location.replace('/login?session_expired=1')
}

// Network-error backoff: prevents rapid retry spam when Supabase is unreachable
let networkErrorBackoffUntil = 0
const NETWORK_ERROR_BACKOFF_MS = 15_000 // 15 s backoff on network failure

/**
 * Creates a custom fetch function that intercepts refresh token requests.
 * Apply this as `global.fetch` in your Supabase client options.
 *
 * Handles three failure classes:
 *  1. Pre-flight backoff  — 429 / network-error cooldown already active
 *  2. HTTP 429            — rate limited; back off without clearing session
 *  3. HTTP 401 invalid_grant — definitively invalid token; clear & redirect
 *  4. Network failure (TypeError/fetch error) — back off silently; do NOT
 *     propagate the throw, because Supabase treats it as AuthRetryableFetchError
 *     and eventually emits SIGNED_OUT, which our layout-client would redirect to
 *     /login even though the user's session is perfectly fine (just temporarily
 *     unreachable due to DNS/IPv6/network hiccup).
 */
export function createGuardedFetch(): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : (input as Request).url

    const isRefresh = url.includes('grant_type=refresh_token')

    if (isRefresh) {
      // Lazily restore persisted state on first refresh attempt
      ensureSessionStorageChecked()

      // If we're in rate-limit or network-error backoff, block immediately.
      // IMPORTANT: Return 503 (not 429) so Supabase treats this as AuthRetryableFetchError
      // and retries later WITHOUT clearing the session. Returning 429 caused Supabase to
      // call _removeSession() → SIGNED_OUT → unexpected logout.
      if (Date.now() < refreshBackoffUntil || Date.now() < networkErrorBackoffUntil) {
        console.warn('[Supabase Guard] Refresh blocked by backoff — returning 503 to preserve session')
        return new Response(
          JSON.stringify({ error: 'service_unavailable', error_description: 'Temporary backoff — will retry' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
      }

      // If we already redirected (or are on login page), block the request entirely
      if (hasRedirectedToLogin && typeof window !== 'undefined') {
        const isOnLogin = window.location.pathname === '/login' || window.location.pathname.startsWith('/login/')
        if (isOnLogin) {
          console.warn('[Supabase Guard] On login page — blocking refresh token request')
          return new Response(
            JSON.stringify({ error: 'session_cleared', error_description: 'Session was cleared, please log in again' }),
            { status: 401, headers: { 'Content-Type': 'application/json' } }
          )
        }
      }
    }

    let response: Response
    try {
      response = await fetch(input, init)
    } catch (networkErr: any) {
      // Network failure: Failed to fetch, ERR_NETWORK, etc.
      // For refresh requests: absorb the error and back off silently so Supabase
      // does NOT emit SIGNED_OUT (which would incorrectly log the user out).
      if (isRefresh) {
        networkErrorBackoffUntil = Date.now() + NETWORK_ERROR_BACKOFF_MS
        console.warn(
          `[Supabase Guard] Network error on token refresh ("${networkErr?.message}"). ` +
          `Backing off ${NETWORK_ERROR_BACKOFF_MS}ms — session preserved, NOT logging out.`
        )
        // Return 503 so Supabase treats it as a retryable error, not an invalid token
        return new Response(
          JSON.stringify({ error: 'service_unavailable', error_description: 'Network error — will retry after backoff' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
      }
      // Non-refresh requests (login, sign-up, etc.): re-throw so the caller handles it
      throw networkErr
    }

    if (isRefresh && response.status === 429) {
      // Parse retry-after header if present
      const retryAfter = parseInt(response.headers.get('retry-after') || '30', 10)
      // Back off for retry-after duration (max 2 min) — do NOT clear session.
      // 429 means rate-limited, NOT invalid token. Clearing session would log the user out
      // unnecessarily. The client will retry after backoff and the session is still valid.
      const backoffMs = Math.min(retryAfter * 1000, 120_000)
      refreshBackoffUntil = Date.now() + backoffMs

      console.warn(
        `[Supabase Guard] 429 on token refresh. Backing off ${backoffMs}ms — session preserved.`
      )
    }

    // Only redirect to login on a definitive auth error (401 with invalid_grant or session_not_found)
    if (isRefresh && response.status === 401) {
      let body: any = {}
      try { body = await response.clone().json() } catch { /* ignore */ }
      if (body?.error === 'invalid_grant' || body?.error === 'session_not_found') {
        console.error('[Supabase Guard] Invalid refresh token — clearing session and redirecting.')
        clearSupabaseStorage()
        setTimeout(redirectToLogin, 300)
      }
    }

    return response
  }
}

/** Reset guard state after successful login */
export function resetRefreshGuard() {
  refreshBackoffUntil = 0
  networkErrorBackoffUntil = 0
  hasRedirectedToLogin = false
  _sessionStorageChecked = false
  try { sessionStorage.removeItem(SESSION_GUARD_KEY) } catch { /* ignore */ }
}

/** Whether a refresh request should currently be blocked */
export function isRefreshBlocked() {
  return Date.now() < refreshBackoffUntil
}
