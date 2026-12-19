import { render, screen } from '@testing-library/react'

import { ParticipantContributionChart } from './ParticipantContributionChart'

describe('ParticipantContributionChart', () => {
  it('renders the "Participant Contributions" card title', () => {
    render(<ParticipantContributionChart />)
    expect(screen.getByText('Participant Contributions')).toBeInTheDocument()
  })
})
