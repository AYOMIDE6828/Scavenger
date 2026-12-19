import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, it, expect } from 'vitest'
import { expectTypeOf } from 'vitest'

import type { UiState, NotificationItem, TableColumn, ModalProps, FormFieldProps } from '@/types'

/**
 * Issue #1849: Consolidate shared types in types/.
 * Type definitions must live once, be exported through the single
 * `src/types/index.ts` barrel, and must not be re-declared by feature modules.
 */

const SRC = resolve(__dirname, '..')
const EXPORTED_TYPE = /^export\s+(?:interface|type)\s+([A-Za-z_][A-Za-z0-9_]*)/gm

function collectTypeFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry === '__tests__' || entry === 'test-utils') continue
      out.push(...collectTypeFiles(full))
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.(test|spec|stories)\.(ts|tsx)$/.test(entry)) {
      out.push(full)
    }
  }
  return out
}

function exportedTypeNames(file: string): string[] {
  const source = readFileSync(file, 'utf8')
  return [...source.matchAll(EXPORTED_TYPE)].map((m) => m[1])
}

describe('shared type consolidation (#1849)', () => {
  it('exports UI types through the single src/types barrel', () => {
    expectTypeOf<UiState['theme']>().toEqualTypeOf<'light' | 'dark' | 'system'>()
    expectTypeOf<NotificationItem['type']>().toEqualTypeOf<
      'success' | 'error' | 'warning' | 'info'
    >()
    expectTypeOf<ModalProps['size']>().toEqualTypeOf<'sm' | 'md' | 'lg' | 'xl' | undefined>()
    expectTypeOf<FormFieldProps['required']>().toEqualTypeOf<boolean | undefined>()
    expectTypeOf<TableColumn['sortable']>().toEqualTypeOf<boolean | undefined>()
  })

  it('does not re-declare the same exported type name in more than one module', () => {
    const owners = new Map<string, string[]>()
    for (const file of collectTypeFiles(join(SRC, 'types')).concat(
      collectTypeFiles(join(SRC, 'features'))
    )) {
      for (const name of exportedTypeNames(file)) {
        const list = owners.get(name) ?? []
        list.push(file.slice(SRC.length + 1))
        owners.set(name, list)
      }
    }
    const duplicates = [...owners.entries()]
      .filter(([, files]) => files.length > 1)
      .map(([name, files]) => `${name}: ${files.join(', ')}`)
    expect(duplicates).toEqual([])
  })

  it('keeps the barrel as the only place that re-exports the shared package', () => {
    const offenders = collectTypeFiles(SRC)
      .filter((f) => !f.endsWith(join('types', 'index.ts')))
      .filter((f) => /export\s+\*\s+from\s+['"]@scavngr\/types['"]/.test(readFileSync(f, 'utf8')))
      .map((f) => f.slice(SRC.length + 1))
    expect(offenders).toEqual([])
  })
})
