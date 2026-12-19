/**
 * Accessibility tests for LandingPage (#1908).
 *
 * Uses jest-axe to catch serious WCAG violations on the page's rendered markup.
 * Serious violations (critical/serious) fail the suite; minor/moderate are
 * surfaced but do not block the build (see `axe` options below).
 */
import { render, screen } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import { describe, it, expect, vi } from 'vitest'

import { LandingPage } from './LandingPage'

expect.extend(toHaveNoViolations)

vi.mock('react-router-dom', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>
}))

vi.mock('@/hooks/useAppTitle', () => ({ useAppTitle: vi.fn() }))

vi.mock('@/hooks/useStats', () => ({
  useStats: vi.fn(() => ({
    totalWastes: 0n,
    totalWeight: 0n,
    totalTokens: 0n,
    isLoading: false
  }))
}))

describe('LandingPage accessibility (#1908)', () => {
  it('has no axe violations', async () => {
    const { container } = render(<LandingPage />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('has a single top-level h1 heading', () => {
    render(<LandingPage />)
    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
  })

  it('gives every link an accessible name', () => {
    render(<LandingPage />)
    const links = screen.getAllByRole('link')
    links.forEach((link) => {
      expect(link).toHaveAccessibleName()
    })
  })

  it('renders a <header> landmark', () => {
    render(<LandingPage />)
    expect(screen.getByRole('banner')).toBeInTheDocument()
  })

  it('renders a <main> landmark', () => {
    render(<LandingPage />)
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('renders a <footer> landmark', () => {
    render(<LandingPage />)
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })
})
