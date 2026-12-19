import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { StoreProvider, useAuthStore, useUiStore, useWalletStore } from './index'

function useStores() {
  return { auth: useAuthStore(), wallet: useWalletStore(), ui: useUiStore() }
}

describe('StoreProvider state ownership', () => {
  afterEach(() => {
    localStorage.removeItem('scavngr_user')
    localStorage.removeItem('wallet_address')
  })

  it('hydrates the session and keeps wallet and UI state independent of logout', () => {
    const user = { address: 'GACCOUNT', name: 'Alice' }
    localStorage.setItem('scavngr_user', JSON.stringify(user))
    const { result } = renderHook(useStores, { wrapper: StoreProvider })
    expect(result.current.auth.state).toEqual({ user, isAuthenticated: true, isLoading: false })

    act(() => {
      result.current.wallet.dispatch({ type: 'WALLET_CONNECTED', payload: 'GWALLET' })
      result.current.ui.dispatch({ type: 'UI_MODAL_OPEN', payload: 'settings' })
    })
    expect(result.current.auth.state.user).toEqual(user)
    act(() => result.current.auth.dispatch({ type: 'AUTH_LOGOUT' }))

    expect(result.current.auth.state.user).toBeNull()
    expect(localStorage.getItem('scavngr_user')).toBeNull()
    expect(result.current.wallet.state).toMatchObject({ address: 'GWALLET', isConnected: true })
    expect(localStorage.getItem('wallet_address')).toBe('GWALLET')
    expect(result.current.ui.state.activeModal).toBe('settings')
  })

  it('clears only wallet persistence on disconnect and restores the session on remount', () => {
    const user = { address: 'GACCOUNT' }
    const { result, unmount } = renderHook(useStores, { wrapper: StoreProvider })
    act(() => {
      result.current.auth.dispatch({ type: 'AUTH_LOGIN', payload: user })
      result.current.wallet.dispatch({ type: 'WALLET_CONNECTED', payload: user.address })
      result.current.ui.dispatch({ type: 'UI_SIDEBAR_OPEN' })
    })
    expect(localStorage.getItem('wallet_address')).toBe(user.address)
    act(() => result.current.wallet.dispatch({ type: 'WALLET_DISCONNECTED' }))
    expect(localStorage.getItem('wallet_address')).toBeNull()
    expect(result.current.auth.state.isAuthenticated).toBe(true)
    expect(result.current.ui.state.sidebarOpen).toBe(true)
    unmount()

    const restored = renderHook(useStores, { wrapper: StoreProvider })
    expect(restored.result.current.auth.state.user).toEqual(user)
    expect(restored.result.current.wallet.state.isConnected).toBe(false)
    expect(restored.result.current.ui.state.sidebarOpen).toBe(false)
  })
})
