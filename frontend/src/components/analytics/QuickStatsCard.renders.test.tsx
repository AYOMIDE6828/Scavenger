import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Profiler, useState, type ProfilerOnRenderCallback } from 'react'
import { describe, it, expect } from 'vitest'

import { TOP_MATERIALS } from '@/lib/analytics'

import { QuickStatsCard } from './QuickStatsCard'

// Issue #1840: record render counts for analytics components so memo/useMemo
// changes can be measured before and after. Baseline (no memoization):
// mount = 1 commit, an unrelated parent update = 1 more commit.

function Parent({ onRender }: { onRender: ProfilerOnRenderCallback }) {
  const [tick, setTick] = useState(0)
  return (
    <div>
      <button onClick={() => setTick((t) => t + 1)}>tick {tick}</button>
      <Profiler id="quick-stats" onRender={onRender}>
        <QuickStatsCard stats={TOP_MATERIALS} />
      </Profiler>
    </div>
  )
}

describe('QuickStatsCard render counts (#1840)', () => {
  it('renders each material once on mount', () => {
    render(<Parent onRender={() => {}} />)
    for (const { label } of TOP_MATERIALS) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
  })

  it('records the mount and unrelated-update render counts', async () => {
    const user = userEvent.setup()
    const commits: string[] = []
    const onRender: ProfilerOnRenderCallback = (id, phase) => {
      commits.push(`${id}:${phase}`)
    }

    render(<Parent onRender={onRender} />)
    expect(commits).toEqual(['quick-stats:mount'])

    await user.click(screen.getByRole('button', { name: /tick/ }))
    act(() => {})

    // Baseline before memoization: the card re-renders on every parent update.
    expect(commits).toEqual(['quick-stats:mount', 'quick-stats:update'])
  })
})
