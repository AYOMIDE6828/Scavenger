// Tests for calendar date helpers extracted to lib/date (#1844).
import { describe, it, expect } from 'vitest'

import { getMonthGrid, getNextMonth, getPreviousMonth } from './date'

describe('calendar date helpers', () => {
  it('builds a grid for the requested month', () => {
    const grid = getMonthGrid(2026, 1, new Date(2026, 1, 10))

    const inMonth = grid.filter((cell) => cell.isCurrentMonth)
    expect(inMonth).toHaveLength(28)
  })

  it('moves to the previous and next month across year boundaries', () => {
    expect(getPreviousMonth(new Date(2026, 0, 15)).getFullYear()).toBe(2025)
    expect(getPreviousMonth(new Date(2026, 0, 15)).getMonth()).toBe(11)
    expect(getNextMonth(new Date(2025, 11, 15)).getFullYear()).toBe(2026)
    expect(getNextMonth(new Date(2025, 11, 15)).getMonth()).toBe(0)
  })
})
