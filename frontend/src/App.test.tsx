import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { App, AppFallback } from './App'

// Stub the router itself: the real route tree pulls in every page. We only need
// to prove App mounts the router provider inside its query-client wrapper.
vi.mock('@/router', () => ({ router: { id: 'test-router' } }))

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>()
  const { createElement } = await import('react')
  return {
    ...actual,
    RouterProvider: () => createElement('div', { 'data-testid': 'router-provider' })
  }
})

describe('App', () => {
  it('exports App as a component', () => {
    expect(typeof App).toBe('function')
  })

  it('mounts the router provider', () => {
    render(<App />)
    expect(screen.getByTestId('router-provider')).toBeInTheDocument()
  })

  it('shows an accessible loading status while routes are suspended', () => {
    render(<AppFallback />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(status).toHaveTextContent('Loading')
  })

  it('does not render an error boundary on initial load', () => {
    render(<App />)
    expect(screen.queryByTestId('error-boundary')).not.toBeInTheDocument()
  })
})
