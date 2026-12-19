import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { Input } from './Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'

it('submits the edited input and select value under their field names', () => {
  render(
    <form aria-label="Waste submission">
      <label htmlFor="weight">Weight</label>
      <Input id="weight" name="weight" type="number" min="1" required />
      <Select name="material" defaultValue="pet">
        <SelectTrigger aria-label="Material">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="glass">Glass</SelectItem>
          <SelectItem value="pet">PET plastic</SelectItem>
        </SelectContent>
      </Select>
      <Input name="internalId" defaultValue="draft" disabled />
    </form>
  )

  const form = screen.getByRole<HTMLFormElement>('form', { name: 'Waste submission' })
  const weight = screen.getByRole('spinbutton', { name: 'Weight' })
  expect(form.checkValidity()).toBe(false)
  fireEvent.change(weight, { target: { value: '5' } })
  expect(form.checkValidity()).toBe(true)
  expect(screen.getByRole('combobox', { name: 'Material' })).toHaveTextContent('PET plastic')
  expect(Object.fromEntries(new FormData(form))).toEqual({ weight: '5', material: 'pet' })
})
