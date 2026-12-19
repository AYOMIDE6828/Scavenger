/**
 * Accessibility tests for LoginPage (#1908).
 *
 * Uses jest-axe to catch serious WCAG violations on the page's rendered markup
 * in the initial (wallet-disconnected) state.
 */
import { render, screen } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import { describe, it, expect, vi } from 'vitest'

import { LoginPage } from './LoginPage'

expect.extend(toHaveNoViolations)

vi.mock('react-router-dom', () => ({
  useNavigate: vi.fn(() => vi.fn())
}))

vi.mock('@/context/WalletContext', () => ({
  useWallet: vi.fn(() => ({
    address: null,
    isConnected: false,
    connect: vi.fn(),
    isLoading: false,
    error: null
  }))
}))

vi.mock('@/context/AuthContext', () => ({
  useAuth: vi.fn(() => ({ login: vi.fn() }))
}))

vi.mock('@/hooks/useRegisterParticipant', () => ({
  useRegisterParticipant: vi.fn(() => ({ mutate: vi.fn(), isError: false, isPending: false }))
}))

vi.mock('@/hooks/useAppTitle', () => ({ useAppTitle: vi.fn() }))

vi.mock('@/lib/contract', () => ({
  ScavengerClient: vi.fn(() => ({
    isParticipantRegistered: vi.fn(),
    getParticipant: vi.fn()
  }))
}))

vi.mock('@/config', () => ({ config: { contractId: 'TEST' } }))
vi.mock('@/lib/stellar', () => ({
  networkConfig: { rpcUrl: '', networkPassphrase: '' }
}))

describe('LoginPage accessibility (#1908)', () => {
  it('has no axe violations', async () => {
    const { container } = render(<LoginPage />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('has a single top-level h1 heading', () => {
    render(<LoginPage />)
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
  })

  it('renders a connect-wallet button with an accessible name', () => {
    render(<LoginPage />)
    const btn = screen.getByRole('button')
    expect(btn).toHaveAccessibleName()
  })
})
