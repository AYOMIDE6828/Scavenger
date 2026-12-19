import { existsSync, readFileSync } from 'fs'
import path from 'path'
import type { Manifest } from 'vite'
import { describe, expect, it } from 'vitest'

describe('Bundle Size Analysis', () => {
  describe('Code-splitting implementation', () => {
    const pages = ['CollectorDashboardPage', 'WasteMapPage', 'WasteMarketplacePage']
    const router = readFileSync(path.join(__dirname, 'router.tsx'), 'utf8')

    it.each(pages)('uses a dynamic import for %s', (page) => {
      expect(router).toContain(`import('@/pages/${page}')`)
      expect(router).not.toContain(`from '@/pages/${page}'`)
    })

    // Generate the optional production artifact with vite build --manifest.
    const dist = path.resolve(__dirname, '../dist')
    const manifestPath = path.join(dist, '.vite/manifest.json')
    it.skipIf(!existsSync(manifestPath))('defers page bytes outside the initial JS graph', () => {
      const manifest: Manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
      const startup = new Set<string>()
      function collectStaticImports(key: string) {
        const chunk = manifest[key]
        if (!chunk) throw new Error(`Missing manifest entry for ${key}`)
        if (startup.has(chunk.file)) return
        startup.add(chunk.file)
        chunk.imports?.forEach(collectStaticImports)
      }
      collectStaticImports('index.html')

      const deferred = new Set<string>()
      for (const page of pages) {
        const chunk = manifest[`src/pages/${page}.tsx`]
        expect(chunk?.isDynamicEntry, page).toBe(true)
        if (!chunk) throw new Error(`Missing manifest entry for ${page}`)
        expect(startup.has(chunk.file), page).toBe(false)
        deferred.add(chunk.file)
      }
      expect(deferred.size).toBe(pages.length)

      const bytes = (files: Set<string>) =>
        Array.from(files).reduce((sum, file) => sum + readFileSync(path.join(dist, file)).length, 0)
      expect(bytes(startup)).toBeLessThan(bytes(new Set([...startup, ...deferred])))
    })
  })
})
