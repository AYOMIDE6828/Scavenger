import { describe, expect, it, vi } from 'vitest'

import { ApiError, createApiClient } from './apiClient'

const baseUrl = 'https://api.example.com'

describe('typed API client', () => {
  it('encodes filters and preserves zero and false while omitting absent values', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ total: 0 }))
    const client = createApiClient({ baseUrl: baseUrl + '/', fetchImpl })

    const result = await client.get<{ total: number }>('/wastes', {
      query: { location: 'A & B', page: 0, verified: false, type: null, cursor: undefined }
    })

    const [url, options] = fetchImpl.mock.calls[0]
    expect(options?.method).toBe('GET')
    const request = new URL(String(url))
    expect(request.pathname).toBe('/wastes')
    expect(Object.fromEntries(request.searchParams)).toEqual({
      location: 'A & B',
      page: '0',
      verified: 'false'
    })
    expect(result.data.total).toBe(0)
  })

  it('applies authentication and header overrides per request', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => new Response(null, { status: 204 }))
    const client = createApiClient({
      baseUrl,
      fetchImpl,
      headers: { 'X-Region': 'north' },
      getAuthToken: () => 'session'
    })

    const result = await client.patch(
      '/wastes/7',
      { weight: 20 },
      {
        headers: { 'X-Region': 'south' }
      }
    )
    await client.get('/public', { skipAuth: true })

    expect(result).toMatchObject({ status: 204, ok: true, data: undefined })
    const [, update] = fetchImpl.mock.calls[0]
    expect(update).toMatchObject({ method: 'PATCH', body: JSON.stringify({ weight: 20 }) })
    const headers = new Headers(update?.headers)
    expect(headers.get('authorization')).toBe('Bearer session')
    expect(headers.get('content-type')).toBe('application/json')
    expect(headers.get('x-region')).toBe('south')
    const publicHeaders = new Headers(fetchImpl.mock.calls[1][1]?.headers)
    expect(publicHeaders.has('authorization')).toBe(false)
    expect(publicHeaders.has('content-type')).toBe(false)
    expect(publicHeaders.get('x-region')).toBe('north')
  })

  it('retains server details on typed HTTP errors', async () => {
    const body = { message: 'Already verified', id: 7 }
    const client = createApiClient({
      baseUrl,
      fetchImpl: async () => Response.json(body, { status: 409 })
    })

    const request = client.post('/verify', { id: 7 })
    await expect(request).rejects.toBeInstanceOf(ApiError)
    await expect(request).rejects.toMatchObject({
      kind: 'http',
      status: 409,
      message: body.message,
      body,
      url: baseUrl + '/verify'
    })
  })
})
