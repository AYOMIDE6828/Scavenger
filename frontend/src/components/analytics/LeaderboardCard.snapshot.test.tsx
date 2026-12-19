import { render, screen, within } from '@testing-library/react'

import { LeaderboardCard } from './LeaderboardCard'

describe('LeaderboardCard', () => {
  it('renders the title and every ranked participant with formatted points', () => {
    render(<LeaderboardCard />)

    expect(screen.getByText('Top Participants')).toBeInTheDocument()

    expect(screen.getByText('EcoCollector Pro')).toBeInTheDocument()
    expect(screen.getByText('15,420')).toBeInTheDocument()
    expect(screen.getByText('Rank #1')).toBeInTheDocument()

    expect(screen.getByText('Eco Champion')).toBeInTheDocument()
    expect(screen.getByText('8,720')).toBeInTheDocument()
    expect(screen.getByText('Rank #5')).toBeInTheDocument()
  })

  it('lists participants in rank order', () => {
    const { container } = render(<LeaderboardCard />)
    const names = within(container)
      .getAllByText(/^Rank #\d$/)
      .map((el) => el.textContent)

    expect(names).toEqual(['Rank #1', 'Rank #2', 'Rank #3', 'Rank #4', 'Rank #5'])
  })
})
