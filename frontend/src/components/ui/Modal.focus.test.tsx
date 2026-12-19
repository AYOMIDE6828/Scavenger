import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { describe, it, expect, vi } from 'vitest'

import { Modal } from './Modal'

// Issue #1838: focus traps and focus management for modals.

function Harness({ onClose = vi.fn() }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button ref={triggerRef} onClick={() => setOpen(true)}>
        open settings
      </button>
      <Modal
        open={open}
        onClose={() => {
          onClose()
          setOpen(false)
        }}
        title="Settings"
        description="Change preferences"
        triggerRef={triggerRef}
      >
        <input aria-label="display name" />
        <button>save</button>
      </Modal>
    </>
  )
}

describe('Modal focus management (#1838)', () => {
  it('exposes the dialog with its title and description', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open settings' }))

    const dialog = await screen.findByRole('dialog', { name: 'Settings' })
    expect(dialog).toHaveAccessibleDescription('Change preferences')
  })

  it('keeps Tab focus inside the dialog', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'open settings' }))
    const dialog = await screen.findByRole('dialog', { name: 'Settings' })

    // Walk forward through every tab stop; focus must never leave the dialog.
    for (let i = 0; i < 6; i++) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
  })

  it('closes on Escape and calls onClose', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: 'open settings' }))
    await screen.findByRole('dialog', { name: 'Settings' })

    await user.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('restores focus to the trigger element after closing', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'open settings' })
    await user.click(trigger)
    await screen.findByRole('dialog', { name: 'Settings' })

    await user.keyboard('{Escape}')

    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
