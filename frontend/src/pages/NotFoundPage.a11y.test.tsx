import { render, screen } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import { describe, it, expect, vi } from 'vitest'

import { NotFoundPage } from './NotFoundPage'

expect.extend(toHaveNoViolations)

// Issue #1839: landmarks, aria labels and jest-axe checks for page markup.

vi.mock('react-router-dom', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>
}))

describe('NotFoundPage accessibility (#1839)', () => {
  it('has no axe violations', async () => {
    const { container } = render(<NotFoundPage />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('exposes a single top-level heading for the error message', () => {
    render(<NotFoundPage />)
    const headings = screen.getAllByRole('heading')
    expect(headings.length).toBeGreaterThan(0)
    expect(headings.filter((h) => h.tagName === 'H1')).toHaveLength(1)
  })

  it('gives the home link an accessible name', () => {
    render(<NotFoundPage />)
    const link = screen.getByRole('link')
    expect(link).toHaveAccessibleName()
    expect(link).toHaveAttribute('href')
  })
})
