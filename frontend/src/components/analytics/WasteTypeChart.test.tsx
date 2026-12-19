import { render, screen } from '@testing-library/react'

import { WasteTypeChart } from './WasteTypeChart'

describe('WasteTypeChart', () => {
  it('renders the "Waste Type Distribution" card title', () => {
    render(<WasteTypeChart />)
    expect(screen.getByText('Waste Type Distribution')).toBeInTheDocument()
    expect(screen.getAllByText('E-Waste').length).toBeGreaterThan(0)
  })
})
