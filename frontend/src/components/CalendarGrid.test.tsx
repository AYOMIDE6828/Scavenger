// Tests for CalendarGrid rendering and date helpers (#1844).
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

import { CalendarGrid } from './CalendarGrid'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key })
}))

describe('CalendarGrid', () => {
  const month = new Date(2026, 1, 1) // February 2026, 28 days

  it('renders one labelled cell per day of the month', () => {
    render(<CalendarGrid month={month} />)

    expect(screen.getByRole('grid')).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: /February 2026 28/ })).toBeInTheDocument()
    expect(screen.getAllByRole('gridcell', { name: /February 2026/ })).toHaveLength(28)
  })

  it('renders seven weekday column headers', () => {
    render(<CalendarGrid month={month} />)

    expect(screen.getAllByRole('columnheader')).toHaveLength(7)
  })

  it('marks the active day as selected', () => {
    render(<CalendarGrid month={month} activeDay={14} />)

    const cell = screen.getByRole('gridcell', { name: 'February 2026 14' })
    expect(cell).toHaveAttribute('aria-selected', 'true')
  })

  it('shows the loading state instead of the grid while loading', () => {
    render(<CalendarGrid month={month} loading />)

    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
    expect(screen.getByText('calendar.loading')).toBeInTheDocument()
  })

  it('renders renderDayContent output inside each day cell', () => {
    render(
      <CalendarGrid
        month={month}
        renderDayContent={(day) => <span data-testid="dot">{day}</span>}
      />
    )

    expect(screen.getAllByTestId('dot')).toHaveLength(28)
  })
})
