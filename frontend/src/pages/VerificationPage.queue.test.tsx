import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { WasteType } from '@/api/types'

import { VerificationPage } from './VerificationPage'

const { wallet, getParticipantWastes, getMaterial } = vi.hoisted(() => ({
  wallet: { address: '' },
  getParticipantWastes: vi.fn(),
  getMaterial: vi.fn()
}))

// eslint-disable-next-line no-restricted-imports -- justified: packages/types is outside frontend/ and has no alias; mirrors the source module path.
vi.mock('@/api/types', () => import('../../../packages/types/src/index'))
vi.mock('@/context/WalletContext', () => ({ useWallet: () => wallet }))
vi.mock('@/context/ContractContext', () => ({ useContract: () => ({ config: {} }) }))
vi.mock('@/lib/stellar', () => ({ networkConfig: { networkPassphrase: 'test' } }))
vi.mock('@/api/client', () => ({
  ScavengerClient: class {
    getParticipantWastes = getParticipantWastes
    getMaterial = getMaterial
  }
}))

function renderQueue() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } }
  })
  return render(<VerificationPage />, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  })
}

describe('verification queue', () => {
  beforeEach(() => {
    wallet.address = 'GOWNER'
    getParticipantWastes.mockReset()
    getMaterial.mockReset()
  })

  it('waits for a wallet before requesting participant data', () => {
    wallet.address = ''
    renderQueue()
    expect(screen.getByText(/connect your wallet/i)).toBeInTheDocument()
    expect(getParticipantWastes).not.toHaveBeenCalled()
  })

  it('loads only the latest 20 IDs and excludes missing and verified materials', async () => {
    getParticipantWastes.mockResolvedValue(Array.from({ length: 21 }, (_, i) => i + 1))
    getMaterial.mockImplementation(async (id: bigint) => {
      if (id === 2n) return null
      return {
        id: Number(id),
        verified: id !== 21n,
        waste_type: WasteType.Paper,
        weight: 500,
        submitter: 'GSUBMITTER',
        submitted_at: 1700000000
      }
    })

    renderQueue()
    expect(screen.getByText(/loading queue/i)).toBeInTheDocument()
    expect(await screen.findByText('Material #21')).toBeInTheDocument()
    expect(screen.getByText('1 pending')).toBeInTheDocument()
    expect(getParticipantWastes).toHaveBeenCalledWith('GOWNER')
    expect(getMaterial).toHaveBeenCalledTimes(20)
    expect(getMaterial).not.toHaveBeenCalledWith(1n)
    expect(getMaterial).toHaveBeenCalledWith(2n)
  })

  it('replaces the previous queue when the connected account changes', async () => {
    getParticipantWastes.mockResolvedValueOnce([7]).mockResolvedValueOnce([])
    getMaterial.mockResolvedValue({
      id: 7,
      verified: false,
      waste_type: WasteType.Glass,
      weight: 400,
      submitter: 'GSUBMITTER',
      submitted_at: 1700000000
    })

    const { rerender } = renderQueue()
    expect(await screen.findByText('Material #7')).toBeInTheDocument()
    wallet.address = 'GOTHER'
    rerender(<VerificationPage />)
    expect(await screen.findByText(/queue is empty/i)).toBeInTheDocument()
    expect(getParticipantWastes).toHaveBeenLastCalledWith('GOTHER')
    expect(screen.queryByText('Material #7')).not.toBeInTheDocument()
  })
})
