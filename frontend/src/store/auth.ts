/**
 * store/auth.ts — Auth slice
 *
 * Manages wallet-based authentication state:
 *   address, name, role, and session loading.
 *
 * Persisted to localStorage under 'scavngr_user'.
 */

export interface AuthUser {
  address: string
  role?: string
  name?: string
}

export interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
}

export type AuthAction =
  { type: 'AUTH_LOADING' } | { type: 'AUTH_LOGIN'; payload: AuthUser } | { type: 'AUTH_LOGOUT' }

const STORAGE_KEY = 'scavngr_user'

export const authInitialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true
}

export function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_LOADING':
      return { ...state, isLoading: true }

    case 'AUTH_LOGIN':
      return {
        user: action.payload,
        isAuthenticated: true,
        isLoading: false
      }

    case 'AUTH_LOGOUT':
      return {
        user: null,
        isAuthenticated: false,
        isLoading: false
      }

    default:
      return state
  }
}

/* ── Session token (in memory only) ──────────────────────────── */

/**
 * Bearer token for API calls (#1944). Kept in module memory and never written
 * to web storage: anything on the page can read localStorage, so a token there
 * is exposed to XSS. It is lost on reload, which is the intended trade-off.
 */
let sessionToken: string | null = null

export function setSessionToken(token: string | null): void {
  sessionToken = token || null
}

export function getSessionToken(): string | null {
  return sessionToken
}

/* ── Persistence helpers ─────────────────────────────────────── */

/** Legacy keys that earlier builds may have written tokens under. */
const LEGACY_TOKEN_KEYS = ['auth_token', 'token'] as const

/**
 * Keep only the non-secret profile fields. Anything else (a token, a password
 * hash, extra data) is dropped, so a tampered or older blob cannot smuggle
 * secrets into the persisted record.
 */
export function sanitizeAuthUser(value: unknown): AuthUser | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (typeof record.address !== 'string' || record.address.length === 0) return null

  const user: AuthUser = { address: record.address }
  if (typeof record.role === 'string') user.role = record.role
  if (typeof record.name === 'string') user.name = record.name
  return user
}

export function persistAuth(user: AuthUser): void {
  const safe = sanitizeAuthUser(user)
  if (!safe) return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(safe))
}

export function clearPersistedAuth(): void {
  localStorage.removeItem(STORAGE_KEY)
  setSessionToken(null)
}

export function loadPersistedAuth(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? sanitizeAuthUser(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

/**
 * Remove tokens that older builds wrote to localStorage. Run once on startup so
 * existing sessions stop leaving a readable secret behind.
 */
export function purgeLegacyAuthTokens(): void {
  try {
    for (const key of LEGACY_TOKEN_KEYS) {
      localStorage.removeItem(key)
    }
  } catch {
    // Storage unavailable (privacy mode): nothing was persisted to remove.
  }
}
