import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'

import { useSupplyChainStats } from './useSupplyChainStats'

/**
 * Issue #1846: Replace useEffect data fetching with a query library.
 * useSupplyChainStats must serve server state through TanStack Query: one
 * shared request per cache key, loading and error state from the query, and
 * the same return shape as before.
 */

const { getSupplyChainStats } = vi.hoisted(() => ({ getSupplyChainStats: vi.fn() }))

vi.mock('@/api/client', () => ({
  ScavengerClient: vi.fn(function () {
    return { getSupplyChainStats }
  })
}))

vi.mock('@/config', () => ({
  config: { contractId: 'CTEST123' }
}))

vi.mock('@/lib/stellar', () => ({
  networkConfig: {
    rpcUrl: 'https://soroban-testnet.stellar.org',
    networkPassphrase: 'Test SDF Network ; September 2015'
  }
}))

const STATS = {
  total_wastes: 12n,
  total_weight: 340n,
  total_tokens: 9n
}

function makeWrapper(qc: QueryClient) {
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: qc }, children)
}

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

describe('useSupplyChainStats with TanStack Query (#1846)', () => {
  beforeEach(() => {
    getSupplyChainStats.mockReset()
  })

  it('starts loading and then returns the fetched totals', async () => {
    getSupplyChainStats.mockResolvedValue(STATS)
    const qc = newClient()

    const { result } = renderHook(() => useSupplyChainStats(), { wrapper: makeWrapper(qc) })

    expect(result.current.isLoading).toBe(true)

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.totalWastes).toBe(12n)
    expect(result.current.totalWeight).toBe(340n)
    expect(result.current.totalTokens).toBe(9n)
  })

  it('shares one request between consumers that use the same query client', async () => {
    getSupplyChainStats.mockResolvedValue(STATS)
    const qc = newClient()

    const { result } = renderHook(() => ({ a: useSupplyChainStats(), b: useSupplyChainStats() }), {
      wrapper: makeWrapper(qc)
    })

    await waitFor(() => expect(result.current.a.isLoading).toBe(false))
    expect(result.current.b.totalWastes).toBe(12n)
    expect(getSupplyChainStats).toHaveBeenCalledTimes(1)
  })

  it('reports a failed fetch through the query error state', async () => {
    getSupplyChainStats.mockRejectedValue(new Error('Rpc unavailable.'))
    const qc = newClient()

    const { result } = renderHook(() => useSupplyChainStats(), { wrapper: makeWrapper(qc) })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.totalWastes).toBe(0n)
  })

  it('keeps the previous return shape', async () => {
    getSupplyChainStats.mockResolvedValue(STATS)
    const qc = newClient()

    const { result } = renderHook(() => useSupplyChainStats(), { wrapper: makeWrapper(qc) })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(Object.keys(result.current).sort()).toEqual(
      expect.arrayContaining(['isLoading', 'totalTokens', 'totalWastes', 'totalWeight'])
    )
  })
})
