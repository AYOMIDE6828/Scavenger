import { beforeEach, describe, expect, it } from 'vitest'

import {
  clearPersistedAuth,
  getSessionToken,
  loadPersistedAuth,
  persistAuth,
  purgeLegacyAuthTokens,
  sanitizeAuthUser,
  setSessionToken
} from './auth'

// Auth token storage (#1944): secrets must never be read from or written to
// web storage, and the persisted profile must contain only non-secret fields.

const ADDRESS = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN'

describe('sanitizeAuthUser', () => {
  it('keeps address, role and name', () => {
    expect(sanitizeAuthUser({ address: ADDRESS, role: 'Recycler', name: 'Ada' })).toEqual({
      address: ADDRESS,
      role: 'Recycler',
      name: 'Ada'
    })
  })

  it('drops token and any other unexpected fields', () => {
    const user = sanitizeAuthUser({ address: ADDRESS, token: 'secret', password: 'x' })
    expect(user).toEqual({ address: ADDRESS })
    expect(user).not.toHaveProperty('token')
  })

  it('ignores non-string optional fields instead of persisting them', () => {
    expect(sanitizeAuthUser({ address: ADDRESS, role: 3, name: { first: 'a' } })).toEqual({
      address: ADDRESS
    })
  })

  it('rejects values without a non-empty address', () => {
    expect(sanitizeAuthUser(null)).toBeNull()
    expect(sanitizeAuthUser('GABC')).toBeNull()
    expect(sanitizeAuthUser({ address: '' })).toBeNull()
    expect(sanitizeAuthUser({ name: 'no address' })).toBeNull()
  })
})

describe('auth token storage', () => {
  beforeEach(() => {
    localStorage.clear()
    clearPersistedAuth()
  })

  it('persists only the sanitized profile, never a token', () => {
    persistAuth({ address: ADDRESS, name: 'Ada', token: 'secret' } as never)
    const raw = localStorage.getItem('scavngr_user') ?? ''
    expect(raw).not.toContain('secret')
    expect(JSON.parse(raw)).toEqual({ address: ADDRESS, name: 'Ada' })
  })

  it('persistAuth writes nothing for a profile without an address', () => {
    persistAuth({ address: '' } as never)
    expect(localStorage.getItem('scavngr_user')).toBeNull()
  })

  it('loadPersistedAuth ignores a stored blob that is not a valid profile', () => {
    localStorage.setItem('scavngr_user', '"just a string"')
    expect(loadPersistedAuth()).toBeNull()
    localStorage.setItem('scavngr_user', '{not json')
    expect(loadPersistedAuth()).toBeNull()
  })

  it('loadPersistedAuth strips secrets from an older stored blob', () => {
    localStorage.setItem('scavngr_user', JSON.stringify({ address: ADDRESS, token: 'old' }))
    expect(loadPersistedAuth()).toEqual({ address: ADDRESS })
  })

  it('purgeLegacyAuthTokens removes tokens left by older builds', () => {
    localStorage.setItem('auth_token', 'legacy-a')
    localStorage.setItem('token', 'legacy-b')
    localStorage.setItem('scavngr_user', JSON.stringify({ address: ADDRESS }))

    purgeLegacyAuthTokens()

    expect(localStorage.getItem('auth_token')).toBeNull()
    expect(localStorage.getItem('token')).toBeNull()
    // The profile itself is not a token and must survive the purge.
    expect(loadPersistedAuth()).toEqual({ address: ADDRESS })
  })

  it('keeps the session token in memory, not in localStorage', () => {
    setSessionToken('session-abc')
    expect(getSessionToken()).toBe('session-abc')
    expect(Object.keys(localStorage)).not.toContain('session-abc')
    for (let i = 0; i < localStorage.length; i++) {
      expect(localStorage.getItem(localStorage.key(i) ?? '')).not.toContain('session-abc')
    }
    setSessionToken(null)
  })

  it('clearPersistedAuth also clears the in-memory session token', () => {
    setSessionToken('session-xyz')
    clearPersistedAuth()
    expect(getSessionToken()).toBeNull()
  })

  it('treats an empty token as no token', () => {
    setSessionToken('')
    expect(getSessionToken()).toBeNull()
  })
})
