import { describe, it, expect } from 'vitest'

import { mapError, getErrorMessage, type AppError } from './errorMapper'

describe('mapError', () => {
  it('returns an already-normalised AppError unchanged', () => {
    const original: AppError = {
      code: 'NETWORK_ERROR',
      message: 'connection lost'
    }
    expect(mapError(original)).toBe(original)
  })

  it('maps a TimeoutError to TIMEOUT', () => {
    const err = Object.assign(new Error('Timed out.'), { name: 'TimeoutError' })
    const result = mapError(err)
    expect(result.code).toBe('TIMEOUT')
    expect(result.cause).toBe(err)
  })

  it('maps an AbortError to NETWORK_ERROR with cancelled message', () => {
    const err = Object.assign(new Error('Aborted.'), { name: 'AbortError' })
    const result = mapError(err)
    expect(result.code).toBe('NETWORK_ERROR')
    expect(result.message).toMatch(/cancelled/i)
    expect(result.cause).toBe(err)
  })

  it('maps an object with numeric status to HTTP_ERROR and uses explicit message', () => {
    const err = { status: 403, message: 'Forbidden' }
    const result = mapError(err)
    expect(result.code).toBe('HTTP_ERROR')
    expect(result.status).toBe(403)
    expect(result.message).toBe('Forbidden')
  })

  it('maps a 404 object without an explicit message to the status default', () => {
    const result = mapError({ status: 404 })
    expect(result.code).toBe('HTTP_ERROR')
    expect(result.status).toBe(404)
    expect(result.message).toMatch(/not found/i)
  })

  it('maps a TypeError (fetch network failure) to NETWORK_ERROR', () => {
    const err = new TypeError('Failed to fetch')
    const result = mapError(err)
    expect(result.code).toBe('NETWORK_ERROR')
    expect(result.cause).toBe(err)
  })

  it('maps a SyntaxError to PARSE_ERROR', () => {
    const err = new SyntaxError('Unexpected token')
    const result = mapError(err)
    expect(result.code).toBe('PARSE_ERROR')
    expect(result.cause).toBe(err)
  })

  it('maps a plain Error to UNKNOWN_ERROR using its message', () => {
    const err = new Error('something went wrong')
    const result = mapError(err)
    expect(result.code).toBe('UNKNOWN_ERROR')
    expect(result.message).toBe('something went wrong')
  })

  it('maps a thrown string to UNKNOWN_ERROR', () => {
    const result = mapError('string failure')
    expect(result.code).toBe('UNKNOWN_ERROR')
    expect(result.message).toBe('string failure')
  })

  it('maps null to UNKNOWN_ERROR', () => {
    const result = mapError(null)
    expect(result.code).toBe('UNKNOWN_ERROR')
  })

  it('maps undefined to UNKNOWN_ERROR', () => {
    const result = mapError(undefined)
    expect(result.code).toBe('UNKNOWN_ERROR')
  })

  describe('HTTP status code messages', () => {
    it.each([
      [400, /invalid/i],
      [401, /not authorized|sign in/i],
      [409, /conflict/i],
      [500, /server error/i],
      [503, /unavailable/i]
    ])('status %i produces a user-facing message matching %s', (status, pattern) => {
      const result = mapError({ status })
      expect(result.message).toMatch(pattern)
    })
  })
})

describe('getErrorMessage', () => {
  it('returns the message from a normalised AppError', () => {
    const err: AppError = { code: 'TIMEOUT', message: 'timed out' }
    expect(getErrorMessage(err)).toBe('timed out')
  })

  it('returns the message from a plain Error', () => {
    expect(getErrorMessage(new Error('Boom.'))).toBe('boom')
  })

  it('returns a fallback string for null', () => {
    expect(typeof getErrorMessage(null)).toBe('string')
  })
})
