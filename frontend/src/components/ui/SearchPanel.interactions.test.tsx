import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { deleteFilterPreset, getFilterPresets } from '@/lib/searchStorage'

import { DEFAULT_FILTERS, SearchPanel } from './SearchPanel'

// eslint-disable-next-line no-restricted-imports -- justified: packages/types is outside frontend/ and has no alias; mirrors the source module path.
vi.mock('@/api/types', () => import('../../../../packages/types/src/index'))

function ControlledPanel() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  return <SearchPanel filters={filters} onChange={setFilters} />
}

function clickButton(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

describe('advanced search filters', () => {
  afterEach(() => {
    for (const preset of getFilterPresets()) deleteFilterPreset(preset.id)
  })

  it('counts selected types as one field and keeps filters when collapsed', () => {
    render(<ControlledPanel />)
    clickButton(/Advanced Filters/)
    fireEvent.click(screen.getByLabelText('Paper'))
    fireEvent.click(screen.getByLabelText('Glass'))
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-01-10' } })

    clickButton(/Advanced Filters 2/)
    expect(screen.queryByLabelText('Paper')).not.toBeInTheDocument()
    clickButton(/Advanced Filters 2/)
    expect(screen.getByLabelText('Paper')).toBeChecked()
    expect(screen.getByLabelText('Glass')).toBeChecked()
    expect(screen.getByLabelText('From date')).toHaveValue('2026-01-10')

    clickButton('Clear all')
    expect(screen.getByLabelText('Paper')).not.toBeChecked()
    expect(screen.getByLabelText('Glass')).not.toBeChecked()
    expect(screen.getByLabelText('From date')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Advanced Filters' })).toBeInTheDocument()
  })

  it('restores a saved filter after remount and persists deletion', () => {
    const panel = render(<ControlledPanel />)
    clickButton(/Advanced Filters/)
    fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'Harbor' } })
    fireEvent.click(screen.getByLabelText('Metal'))
    clickButton('Save as preset')
    const name = screen.getByPlaceholderText(/Preset name/)
    fireEvent.change(name, { target: { value: '   ' } })
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    fireEvent.change(name, { target: { value: '  Harbor metals  ' } })
    fireEvent.keyDown(name, { key: 'Enter' })
    panel.unmount()

    render(<ControlledPanel />)
    clickButton(/Advanced Filters/)
    expect(screen.getByLabelText('Location')).toHaveValue('')
    clickButton('Harbor metals')
    expect(screen.getByLabelText('Location')).toHaveValue('Harbor')
    expect(screen.getByLabelText('Metal')).toBeChecked()

    clickButton('Delete preset Harbor metals')
    expect(screen.queryByText('Harbor metals')).not.toBeInTheDocument()
    expect(getFilterPresets()).toEqual([])
  })
})
