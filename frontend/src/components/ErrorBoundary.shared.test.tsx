import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { ErrorBoundary } from './ErrorBoundary'

// Issue #1837: one shared ErrorBoundary + fallback. These tests pin the
// public contract (fallback markup, retry, resetKeys, custom fallback and
// onError) so duplicate boundaries can be replaced without behavior drift.

let shouldThrow = true

function Flaky() {
  if (shouldThrow) throw new Error('Boom from child.')
  return <div>child ok</div>
}

describe('shared ErrorBoundary and fallback (#1837)', () => {
  beforeEach(() => {
    shouldThrow = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders the shared fallback as an alert with the error message', () => {
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>
    )

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Something went wrong.')
    expect(alert).toHaveTextContent('boom from child')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('uses the generic description when the error has no message', () => {
    function Silent() {
      throw new Error('')
    }
    render(
      <ErrorBoundary>
        <Silent />
      </ErrorBoundary>
    )
    expect(screen.getByRole('alert')).toHaveTextContent('An unexpected error occurred.')
  })

  it('re-renders children after "Try again" once the cause is fixed', async () => {
    const user = userEvent.setup()
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>
    )

    shouldThrow = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(screen.getByText('child ok')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('renders a custom fallback instead of the shared one when provided', () => {
    render(
      <ErrorBoundary fallback={<p>custom fallback</p>}>
        <Flaky />
      </ErrorBoundary>
    )
    expect(screen.getByText('custom fallback')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('calls onError with the thrown error and component info', () => {
    const onError = vi.fn()
    render(
      <ErrorBoundary onError={onError}>
        <Flaky />
      </ErrorBoundary>
    )
    expect(onError).toHaveBeenCalledTimes(1)
    const [error, info] = onError.mock.calls[0]
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe('boom from child')
    expect(info).toHaveProperty('componentStack')
  })

  it('resets automatically when resetKeys change', () => {
    function Harness() {
      const [key, setKey] = useState('a')
      return (
        <>
          <button onClick={() => setKey('b')}>change key</button>
          <ErrorBoundary resetKeys={[key]}>
            <Flaky />
          </ErrorBoundary>
        </>
      )
    }
    render(<Harness />)
    expect(screen.getByRole('alert')).toBeInTheDocument()

    shouldThrow = false
    // Changing the reset key should clear the error state without a click on "Try again".
    act(() => {
      screen.getByRole('button', { name: 'change key' }).click()
    })
    expect(screen.getByText('child ok')).toBeInTheDocument()
  })
})
