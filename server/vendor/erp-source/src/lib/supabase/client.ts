import { createBrowserClient } from '@supabase/ssr'
import { ENV } from '../env'
import { createGuardedFetch } from '../supabase-refresh-guard'

// Singleton: reuse the same client instance across all calls.
// Multiple instances caused race conditions — both would try to refresh the access token
// at the same time, triggering 429 rate limits from Supabase which previously nuked the session.
let _client: ReturnType<typeof createBrowserClient> | null = null

export function createClient() {
  if (_client) return _client

  _client = createBrowserClient(
    ENV.SUPABASE_URL,
    ENV.SUPABASE_ANON_KEY,
    {
      auth: {
        // DO NOT set storageKey — must match server client default (sb-[project-ref]-auth-token)
        // Custom storageKey causes cookie mismatch and 310 redirect loops on Vercel
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,

        // Web Locks API — prevents multiple tabs from refreshing simultaneously
        lock: async (name, acquireTimeout, fn) => {
          if (typeof navigator !== 'undefined' && navigator.locks) {
            try {
              return await Promise.race([
                navigator.locks.request(name, { mode: 'exclusive' }, fn),
                new Promise<never>((_, reject) =>
                  setTimeout(
                    () => reject(new Error(`Lock "${name}" timed out`)),
                    8_000   // increased from 5s — gives slow connections more time
                  )
                ),
              ])
            } catch {
              // Lock timed out — run without lock to unblock the session
              return await fn()
            }
          }
          return await fn()
        },
      },

      global: {
        // Shared guard: blocks refresh loops on 429
        fetch: createGuardedFetch(),
      },
    }
  )

  return _client
}
















