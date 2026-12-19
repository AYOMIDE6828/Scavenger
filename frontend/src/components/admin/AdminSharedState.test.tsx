import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { AuditLogTab } from './AuditLogTab'
import { MOCK_USERS } from './mockData'
import { UsersTab } from './UsersTab'

it('shares actions with the audit tab in reverse order after the users tab unmounts', async () => {
  const user = userEvent.setup()
  const [alice, bob] = MOCK_USERS
  const { rerender } = render(<UsersTab initialUsers={[alice, bob]} />)
  const search = screen.getByRole('textbox', { name: 'Search users' })

  await user.type(search, bob.name)
  await user.click(screen.getByRole('button', { name: 'Suspend user' }))
  expect(screen.getByRole('button', { name: 'Reactivate user' })).toBeInTheDocument()

  await user.clear(search)
  await user.click(screen.getByRole('button', { name: 'Suspend user' }))
  expect(screen.getAllByRole('button', { name: 'Reactivate user' })).toHaveLength(2)

  rerender(<AuditLogTab />)
  expect(screen.getAllByText('toggle_user_status')).toHaveLength(2)
  const targets = screen.getAllByText(/^Target:/)
  expect(targets.map((target) => target.textContent)).toEqual([
    `Target: ${alice.address}`,
    `Target: ${bob.address}`
  ])
})
