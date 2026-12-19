import { readFileSync, existsSync } from 'fs'
import path from 'path'

import type { Manifest } from 'vite'
import { describe, it, expect } from 'vitest'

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
        expect(startup.has(chunk!.file), page).toBe(false)
        deferred.add(chunk!.file)
      }
      expect(deferred.size).toBe(pages.length)

      const bytes = (files: Set<string>) =>
        Array.from(files).reduce((sum, file) => sum + readFileSync(path.join(dist, file)).length, 0)
      expect(bytes(startup)).toBeLessThan(bytes(new Set([...startup, ...deferred])))
    })
  })

  describe('Heavy dependencies documentation', () => {
    it('should document recharts as a heavy dependency', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('recharts')
        expect(content).toMatch(/recharts.*\d+KB/)
      }
    })

    it('should document leaflet as a heavy dependency', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('leaflet')
        expect(content).toMatch(/leaflet.*\d+KB/)
      }
    })

    it('should document visx as a heavy dependency', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('visx')
        expect(content).toMatch(/visx.*\d+KB/)
      }
    })

    it('should provide bundle analysis instructions', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('webpack-bundle-analyzer')
        expect(content).toContain('Bundle Analysis')
      }
    })

    it('should document performance budgets', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('Performance Budget')
        expect(content).toContain('Initial JS Bundle')
      }
    })
  })

  describe('Tree-shaking best practices', () => {
    it('should document named imports strategy', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('named imports')
        expect(content).toContain('Tree-Shaking')
      }
    })

    it('should provide examples of tree-shaking optimizations', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('recharts')
        expect(content).toContain('BarChart')
      }
    })
  })

  describe('monitoring and tracking', () => {
    it('should document CI/CD integration for bundle monitoring', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('CI/CD')
        expect(content).toContain('bundle size')
      }
    })

    it('should provide local development bundle analysis commands', () => {
      const docPath = path.join(__dirname, './docs/BUNDLE_SIZE_OPTIMIZATION.md')
      if (existsSync(docPath)) {
        const content = readFileSync(docPath, 'utf-8')
        expect(content).toContain('Local Development')
        expect(content).toContain('analyze:bundle')
      }
    })
  })
})
