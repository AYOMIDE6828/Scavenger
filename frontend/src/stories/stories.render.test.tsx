import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import React from 'react'

/**
 * Issue #1848: Clean up Storybook stories.
 * Every story file must be current (it points at a real component), every
 * story must have valid args, and every story must render without throwing.
 */

type AnyStoryModule = {
  default: {
    title?: string
    component?: React.ComponentType<Record<string, unknown>>
    args?: Record<string, unknown>
  }
  [exportName: string]: unknown
}

const storyModules = import.meta.glob<AnyStoryModule>('./*.stories.{ts,tsx}', { eager: true })

const storyEntries = Object.entries(storyModules).map(([path, mod]) => ({ path, mod }))

describe('Storybook stories (#1848)', () => {
  it('discovers at least one story file', () => {
    expect(storyEntries.length).toBeGreaterThan(0)
  })

  it.each(storyEntries.map((e) => [e.path, e] as const))(
    '%s has a title and a live component',
    (_path, { mod }) => {
      expect(typeof mod.default.title).toBe('string')
      expect(mod.default.title?.length).toBeGreaterThan(0)
      expect(typeof mod.default.component).toBe('function')
    }
  )

  it.each(storyEntries.map((e) => [e.path, e] as const))(
    '%s exports at least one story',
    (_path, { mod }) => {
      const stories = Object.keys(mod).filter((k) => k !== 'default')
      expect(stories.length).toBeGreaterThan(0)
    }
  )

  const renderCases = storyEntries.flatMap(({ path, mod }) =>
    Object.keys(mod)
      .filter((k) => k !== 'default')
      .map((name) => ({
        id: `${path} > ${name}`,
        meta: mod.default,
        story: mod[name] as { args?: Record<string, unknown> }
      }))
  )

  it.each(renderCases.map((c) => [c.id, c] as const))(
    '%s renders with its merged args',
    (_id, { meta, story }) => {
      const Component = meta.component as React.ComponentType<Record<string, unknown>>
      const args = { ...(meta.args ?? {}), ...(story.args ?? {}) }
      const { container } = render(React.createElement(Component, args))
      expect(container.childNodes.length).toBeGreaterThan(0)
    }
  )

  it('does not keep story args that the component does not accept', () => {
    const offenders: string[] = []
    for (const { path, mod } of storyEntries) {
      const Component = mod.default.component as { propTypes?: Record<string, unknown> } | undefined
      const declared = Object.keys(Component?.propTypes ?? {})
      if (declared.length === 0) continue
      for (const [name, story] of Object.entries(mod)) {
        if (name === 'default') continue
        const args = Object.keys({
          ...(mod.default.args ?? {}),
          ...((story as { args?: object }).args ?? {})
        })
        for (const key of args) {
          if (!declared.includes(key) && !key.startsWith('on'))
            offenders.push(`${path} > ${name}: ${key}`)
        }
      }
    }
    expect(offenders).toEqual([])
  })
})
