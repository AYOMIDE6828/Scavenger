import { render, screen } from '@testing-library/react'

import { RecyclingRateChart } from './RecyclingRateChart'

describe('RecyclingRateChart', () => {
  it('renders the "Recycling Rate Over Time" card title', () => {
    render(<RecyclingRateChart />)
    expect(screen.getByText('Recycling Rate Over Time')).toBeInTheDocument()
    expect(screen.getAllByText('Jan').length).toBeGreaterThan(0)
  })
})
