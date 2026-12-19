import { render, screen } from '@testing-library/react'

import { TopMaterialsChart } from './TopMaterialsChart'

describe('TopMaterialsChart', () => {
  it('renders the "Top Materials by Volume" card title', () => {
    render(<TopMaterialsChart />)
    expect(screen.getByText('Top Materials by Volume')).toBeInTheDocument()
  })
})
