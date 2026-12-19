// Tests for locale key consistency (#1843).
// Flags keys missing from a locale and keys used in source but absent from en.json.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, it, expect } from 'vitest'

const LOCALES = ['en', 'es', 'fr', 'ar', 'zh'] as const

function loadLocale(code: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(__dirname, 'locales', `${code}.json`), 'utf8'))
}

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return value && typeof value === 'object' && !Array.isArray(value)
      ? flattenKeys(value as Record<string, unknown>, path)
      : [path]
  })
}

function keysUsedIn(source: string): string[] {
  const matches = source.matchAll(/\bt\(\s*['"]([a-zA-Z0-9_.]+)['"]/g)
  return [...matches].map((m) => m[1])
}

describe('locale key detection', () => {
  const enKeys = new Set(flattenKeys(loadLocale('en')))

  it('finds the same keys in every locale (no missing translations)', () => {
    for (const code of LOCALES) {
      const keys = new Set(flattenKeys(loadLocale(code)))
      const missing = [...enKeys].filter((k) => !keys.has(k))
      expect(missing, `${code}.json is missing keys`).toEqual([])
    }
  })

  it('reports no locale key that exists outside en.json', () => {
    for (const code of LOCALES) {
      const extra = flattenKeys(loadLocale(code)).filter((k) => !enKeys.has(k))
      expect(extra, `${code}.json has keys not in en.json`).toEqual([])
    }
  })

  it('finds every key used by CalendarGrid in en.json', () => {
    const source = readFileSync(resolve(__dirname, '../components/CalendarGrid.tsx'), 'utf8')
    const used = keysUsedIn(source)
    expect(used.length).toBeGreaterThan(0)

    const unresolved = used.filter((k) => !enKeys.has(k))
    expect(unresolved).toEqual([])
  })
})
