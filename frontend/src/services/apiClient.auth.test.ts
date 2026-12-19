import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { setSessionToken } from '@/store/auth'

import { apiClient } from './apiClient'

// The default client must send the in-memory session token and never a token
// read from localStorage (#1944).

describe('apiClient default auth header', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    localStorage.clear()
    setSessionToken(null)
    fetchMock = vi.fn(async () => Response.json({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    setSessionToken(null)
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  function sentHeaders(): Record<string, string> {
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit
    return Object.fromEntries(new Headers(init.headers).entries())
  }

  it('does not send a token that only exists in localStorage', async () => {
    localStorage.setItem('auth_token', 'legacy-token')
    localStorage.setItem('token', 'legacy-token-2')

    await apiClient.get('/health')

    expect(sentHeaders().authorization).toBeUndefined()
  })

  it('sends the in-memory session token as a bearer header', async () => {
    setSessionToken('session-123')

    await apiClient.get('/health')

    expect(sentHeaders().authorization).toBe('Bearer session-123')
  })

  it('sends no Authorization header when there is no session', async () => {
    await apiClient.get('/health')
    expect(sentHeaders().authorization).toBeUndefined()
  })
})
