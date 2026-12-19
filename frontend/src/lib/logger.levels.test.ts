import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { logger, setLogLevel, createLogger } from './logger'

/**
 * Issue #1847: Create lib/logger with levels and replace console calls.
 * The logger routes each level to the matching console method, filters by the
 * configured minimum level, and production source must go through it.
 */

describe('lib/logger levels (#1847)', () => {
  let spies: Record<'debug' | 'info' | 'warn' | 'error', ReturnType<typeof vi.spyOn>>

  beforeEach(() => {
    spies = {
      debug: vi.spyOn(console, 'debug').mockImplementation(() => {}),
      info: vi.spyOn(console, 'info').mockImplementation(() => {}),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
      error: vi.spyOn(console, 'error').mockImplementation(() => {})
    }
    setLogLevel('debug')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('routes each level to the matching console method', () => {
    logger.debug('d')
    logger.info('i')
    logger.warn('w')
    logger.error('e')

    expect(spies.debug).toHaveBeenCalledTimes(1)
    expect(spies.info).toHaveBeenCalledTimes(1)
    expect(spies.warn).toHaveBeenCalledTimes(1)
    expect(spies.error).toHaveBeenCalledTimes(1)
  })

  it('suppresses messages below the configured minimum level', () => {
    setLogLevel('warn')
    logger.debug('d')
    logger.info('i')
    logger.warn('w')
    logger.error('e')

    expect(spies.debug).not.toHaveBeenCalled()
    expect(spies.info).not.toHaveBeenCalled()
    expect(spies.warn).toHaveBeenCalledTimes(1)
    expect(spies.error).toHaveBeenCalledTimes(1)
  })

  it('passes extra arguments through unchanged', () => {
    const payload = { walletId: 'G-123' }
    logger.error('failed to sync', payload)
    expect(spies.error).toHaveBeenCalledWith(expect.stringContaining('failed to sync'), payload)
  })

  it('createLogger prefixes every message with its scope', () => {
    const scoped = createLogger('wallet')
    scoped.warn('reconnecting')
    expect(spies.warn).toHaveBeenCalledWith(expect.stringContaining('[wallet]'), expect.anything())
  })
})

describe('production source uses the logger instead of console (#1847)', () => {
  const SRC = resolve(__dirname, '..')
  const ALLOWED = new Set(['lib/logger.ts'])

  function listSource(dir: string): string[] {
    const out: string[] = []
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry)
      if (statSync(full).isDirectory()) {
        if (entry === 'scripts' || entry === 'test-utils' || entry === '__tests__') continue
        out.push(...listSource(full))
      } else if (/\.(ts|tsx)$/.test(entry) && !/\.(test|spec|stories)\.(ts|tsx)$/.test(entry)) {
        out.push(full)
      }
    }
    return out
  }

  it('has no direct console calls outside lib/logger', () => {
    const offenders = listSource(SRC)
      .map((f) =>
        f
          .slice(SRC.length + 1)
          .split('\\')
          .join('/')
      )
      .filter((rel) => !ALLOWED.has(rel))
      .flatMap((rel) =>
        readFileSync(join(SRC, rel), 'utf8')
          .split('\n')
          .map((line, i) => ({ line, i }))
          .filter(({ line }) => /\bconsole\.(log|debug|info|warn|error)\(/.test(line))
          .map(({ i }) => `${rel}:${i + 1}`)
      )
    expect(offenders).toEqual([])
  })
})
