import { describe, expect, it } from 'vitest'

import styles from '../index.css?raw'
import { colors, semanticTokens, spacing, themeCssVariables } from './tokens'

function declarations(selector: string) {
  const block = styles.split(selector + ' {')[1]?.split('}')[0]
  if (!block) throw new Error('Missing theme selector ' + selector)
  return Object.fromEntries(
    Array.from(block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g), ([, name, value]) => [
      name,
      value?.trim()
    ])
  )
}

describe('design tokens and application styles', () => {
  it('uses the spacing scale for responsive page gutters', () => {
    expect(declarations(':root')).toMatchObject({
      '--layout-gutter-xs': spacing[3],
      '--layout-gutter': spacing[4],
      '--layout-gutter-tablet': spacing[6]
    })
  })

  it.each(['light', 'dark'] as const)(
    'exposes the complete palette and spacing in %s mode',
    (mode) => {
      const variables = themeCssVariables(mode)
      for (const [color, shades] of Object.entries(colors)) {
        for (const [shade, value] of Object.entries(shades)) {
          expect(variables[`--color-${color}-${shade}`]).toBe(value)
        }
      }
      for (const [step, value] of Object.entries(spacing)) {
        expect(variables[`--spacing-${step.replace('.', '-')}`]).toBe(value)
      }
    }
  )

  it.each(['light', 'dark'] as const)('keeps %s surface and primary colors in sync', (mode) => {
    const css = declarations(mode === 'light' ? ':root' : '.dark')
    const variables = themeCssVariables(mode)
    for (const key of [
      'background',
      'foreground',
      'card',
      'card-foreground',
      'primary',
      'primary-foreground'
    ] as const) {
      expect(css[`--${key}`]).toBe(semanticTokens[mode][key])
      expect(variables[`--${key}`]).toBe(css[`--${key}`])
    }
    expect(variables['--destructive']).toBe(variables['--status-danger'])
  })
})
