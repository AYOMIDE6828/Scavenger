import { render, screen } from '@testing-library/react'

import { MonthlyTrendsChart } from './MonthlyTrendsChart'

describe('MonthlyTrendsChart', () => {
  it('renders the "Monthly Trends" card title', () => {
    render(<MonthlyTrendsChart />)
    expect(screen.getByText('Monthly Trends')).toBeInTheDocument()
    expect(screen.getAllByText('Plastic').length).toBeGreaterThan(0)
  })
})
