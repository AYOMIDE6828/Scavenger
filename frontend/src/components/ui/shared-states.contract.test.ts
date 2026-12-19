import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const src = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(fileURLToPath(new URL(path, src)), 'utf8')

describe('shared loading and empty-state adoption', () => {
  it.each([
    ['components/CalendarGrid.tsx', '@/components/ui/EmptyState'],
    ['components/SubscriptionCalendar.tsx', '@/components/ui/EmptyState'],
    ['components/ErrorBoundary.tsx', './ui/EmptyState'],
    ['components/ui/TransferTimeline.tsx', './EmptyState']
  ])('%s imports the shared EmptyState', (path, canonicalImport) => {
    const source = read(path)
    expect(source).toContain(canonicalImport)
  })

  it.each(['pages/ProfilePage.tsx', 'pages/IncentivesMarketplacePage.tsx'])(
    '%s uses shared loading skeletons',
    (path) => {
      const source = read(path)
      expect(source).toContain('@/components/ui/Skeletons')
      expect(source).not.toMatch(/function (?:ProfileHeaderSkeleton|IncentiveSkeletonCard)\s*\(/)
    }
  )
})
