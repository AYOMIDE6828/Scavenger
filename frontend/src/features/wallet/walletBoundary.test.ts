// Tests that Freighter stays behind the wallet service boundary (#1845).
// Components and hooks must reach the wallet only through features/wallet/service.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, it, expect } from 'vitest'

const SRC_ROOT = resolve(__dirname, '../..')
const SERVICE_FILE = resolve(__dirname, 'service.ts')

function listSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) return listSourceFiles(full)
    return /\.(ts|tsx)$/.test(entry) && !/\.(test|spec|stories)\.(ts|tsx)$/.test(entry)
      ? [full]
      : []
  })
}

describe('wallet service boundary', () => {
  const productionFiles = listSourceFiles(SRC_ROOT)

  it('imports @stellar/freighter-api only from the wallet service', () => {
    const importers = productionFiles.filter((file) =>
      readFileSync(file, 'utf8').includes("from '@stellar/freighter-api'")
    )

    expect(importers).toEqual([SERVICE_FILE])
  })

  it('exports the wallet operations components depend on', () => {
    const required = [
      'checkWalletInstalled',
      'getWalletPublicKey',
      'getNetworkMismatchMessage',
      'connectWallet',
      'signTransactionXDR',
      'watchWalletAccount'
    ] as const

    const serviceSource = readFileSync(SERVICE_FILE, 'utf8')
    for (const name of required) {
      expect(serviceSource, name).toMatch(new RegExp(`export (async )?function ${name}\\b`))
    }
  })

  it('keeps the initial wallet state shape that the store relies on', () => {
    const serviceSource = readFileSync(SERVICE_FILE, 'utf8')
    const block =
      serviceSource.match(/export const initialWalletState[^=]*= \{([\s\S]*?)\}/)?.[1] ?? ''
    const keys = [...block.matchAll(/^\s*(\w+):/gm)].map((m) => m[1]).sort()
    expect(keys).toEqual(['address', 'error', 'isConnected', 'isInstalled', 'isLoading'])
  })
})
