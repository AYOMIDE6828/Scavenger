import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useAsync, useAsyncOperation } from './useAsync'
import { useResource } from './useResource'

describe.each([
  { name: 'useAsync', useOperation: useAsync },
  { name: 'useAsyncOperation', useOperation: useAsyncOperation }
])('$name compatibility', ({ useOperation }) => {
  it('keeps the last value on failure and clears it on reset', async () => {
    const fetcher = vi.fn(async (id: number) => id * 2)
    const { result } = renderHook(() => useOperation(fetcher))
    expect(fetcher).not.toHaveBeenCalled()

    await act(async () => {
      expect(await result.current.run(3)).toBe(6)
    })
    expect(result.current).toMatchObject({ status: 'success', data: 6, error: null })

    fetcher.mockRejectedValueOnce('offline')
    await act(async () => {
      expect(await result.current.run(4)).toBeUndefined()
    })
    expect(result.current).toMatchObject({ status: 'error', data: 6, isLoading: false })
    expect(result.current.error).toEqual(new Error('Offline.'))

    act(() => result.current.reset())
    expect(result.current).toMatchObject({ status: 'idle', data: null, error: null })
  })
})

describe('useResource compatibility', () => {
  it('ignores a late failure from a previous dependency after the new resource loads', async () => {
    let rejectOld!: (error: Error) => void
    const oldRequest = new Promise<string>((_, reject) => {
      rejectOld = reject
    })
    const { result, rerender } = renderHook(
      (id) => useResource(() => (id === 'old' ? oldRequest : Promise.resolve(id)), [id]),
      { initialProps: 'old' }
    )
    expect(result.current.isLoading).toBe(true)
    rerender('new')
    await waitFor(() => expect(result.current.data).toBe('new'))

    await act(async () => {
      rejectOld(new Error('Expired.'))
      await oldRequest.catch(() => undefined)
    })
    expect(result.current).toMatchObject({
      status: 'success',
      data: 'new',
      error: null,
      isLoading: false
    })
  })
})
