import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ImageComparison } from './ImageComparison'

describe('ImageComparison image delivery', () => {
  it('defers both comparison images while preserving their descriptions', () => {
    render(<ImageComparison materialId={7} />)

    const before = screen.getByRole('img', { name: 'Before image for material 7' })
    const after = screen.getByRole('img', { name: 'After image for material 7' })
    for (const image of [before, after]) {
      expect(image).toHaveAttribute('loading', 'lazy')
      expect(image).toHaveAttribute('decoding', 'async')
      expect(image).toHaveAttribute('src')
    }
  })

  it('keeps lazy image delivery when switching to slider mode', () => {
    render(<ImageComparison materialId={7} />)
    fireEvent.click(screen.getByRole('button', { name: 'Slider comparison view' }))

    expect(
      screen.getByRole('slider', { name: 'Drag to compare before and after images' })
    ).toBeInTheDocument()
    for (const image of screen.getAllByRole('img')) {
      expect(image).toHaveAttribute('loading', 'lazy')
      expect(image).toHaveAttribute('decoding', 'async')
    }
  })
})
